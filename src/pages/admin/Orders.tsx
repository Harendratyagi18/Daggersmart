import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { OrderRowSkeleton } from "@/components/skeletons/TableSkeleton";
import { supabase } from "@/integrations/supabase/client";
import { useCurrency } from "@/contexts/CurrencyContext";
import { OrderDetailModal } from "@/components/admin/OrderDetailModal";
import { useIsMobile } from "@/hooks/use-mobile";
import { useBlitzBulkShipment } from "@/hooks/useBlitz";
import {
  Search,
  Eye,
  Truck,
  ShoppingCart,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";

interface OrderItem {
  id: string;
  product_name: string;
  product_image: string | null;
  quantity: number;
  price: number;
  size: string | null;
  variant_name: string | null;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  total_amount: number;
  currency: string;
  created_at: string;
  shipping_address: any;
  courier_name: string | null;
  tracking_number: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  estimated_delivery: string | null;
  awb_code: string | null;
  shiprocket_order_id: string | null;
  order_items: OrderItem[];
}

// const ORDER_STATUSES = ["all", "pending", "processing", "shipped", "delivered", "cancelled"];
const ORDER_STATUSES = ["all", "processing", "shipped", "delivered", "cancelled"];

const isEligibleForShipment = (order: Order) =>
  order.status === "processing" &&
  (order.payment_status === "paid" || order.payment_status === "advance_paid") &&
  !order.awb_code;

const Orders = () => {
  const { formatPrice } = useCurrency();
  const isMobile = useIsMobile();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { shipOrders, isProcessing, progress } = useBlitzBulkShipment();

  const loadOrders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("orders")
      .select(`*, order_items (*)`)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading orders:", error);
    } else {
      setOrders(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.order_number.toLowerCase().includes(search.toLowerCase()) ||
      order.shipping_address?.full_name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const eligibleOrders = filteredOrders.filter(isEligibleForShipment);
  const allEligibleSelected = eligibleOrders.length > 0 && eligibleOrders.every((o) => selectedIds.has(o.id));

  const toggleSelectAll = () => {
    if (allEligibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(eligibleOrders.map((o) => o.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleBulkShip = async () => {
    const ids = Array.from(selectedIds);
    await shipOrders(ids);
    setSelectedIds(new Set());
    loadOrders();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      // case "pending":
      //   return <Clock className="h-3.5 w-3.5" />;
      case "processing":
        return <Package className="h-3.5 w-3.5" />;
      case "shipped":
        return <Truck className="h-3.5 w-3.5" />;
      case "delivered":
        return <CheckCircle2 className="h-3.5 w-3.5" />;
      case "cancelled":
        return <XCircle className="h-3.5 w-3.5" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      // case "pending":
      //   return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800";
      case "processing":
        return "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800";
      case "shipped":
        return "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800";
      case "delivered":
        return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800";
      case "cancelled":
        return "bg-red-500/15 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const handleViewOrder = (order: Order) => {
    setSelectedOrder(order);
    setModalOpen(true);
  };

  const statusCounts = {
    // pending: orders.filter((o) => o.status === "pending").length,
    processing: orders.filter((o) => o.status === "processing").length,
    shipped: orders.filter((o) => o.status === "shipped").length,
    delivered: orders.filter((o) => o.status === "delivered").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
  };

  const statusCards = [
    // { label: "Pending", count: statusCounts.pending, icon: Clock, color: "text-amber-600", bg: "bg-amber-500/10" },
    { label: "Processing", count: statusCounts.processing, icon: Package, color: "text-blue-600", bg: "bg-blue-500/10" },
    { label: "Shipped", count: statusCounts.shipped, icon: Truck, color: "text-purple-600", bg: "bg-purple-500/10" },
    { label: "Delivered", count: statusCounts.delivered, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-500/10" },
    { label: "Cancelled", count: statusCounts.cancelled, icon: XCircle, color: "text-red-600", bg: "bg-red-500/10" },
  ];

  const renderMobileView = () => (
    <div className="space-y-3">
      {loading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4 space-y-3">
              <div className="h-4 bg-muted rounded w-1/3" />
              <div className="h-4 bg-muted rounded w-1/2" />
              <div className="h-4 bg-muted rounded w-1/4" />
            </CardContent>
          </Card>
        ))
      ) : filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <ShoppingCart className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No orders found</p>
            <p className="text-sm mt-1">Try adjusting your filters</p>
          </CardContent>
        </Card>
      ) : (
        filteredOrders.map((order) => (
          <Card key={order.id} className="overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                {isEligibleForShipment(order) && (
                  <Checkbox
                    checked={selectedIds.has(order.id)}
                    onCheckedChange={() => toggleSelect(order.id)}
                    className="mt-1"
                  />
                )}
                <div
                  className="flex-1 min-w-0 active:scale-[0.98] transition-transform"
                  onClick={() => handleViewOrder(order)}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm">{order.order_number}</span>
                    <Badge className={`text-xs border ${getStatusColor(order.status)} gap-1`}>
                      {getStatusIcon(order.status)}
                      {order.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {format(new Date(order.created_at), "dd MMM yyyy, hh:mm a")}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-base font-bold">{formatPrice(order.total_amount)}</span>
                    <Badge
                      variant="outline"
                      className={`text-xs ${order.payment_status === "paid" ? "text-emerald-600 border-emerald-300" : "text-amber-600 border-amber-300"}`}
                    >
                      {order.payment_status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {order.order_items.length} item{order.order_items.length > 1 ? "s" : ""} •{" "}
                    {order.shipping_address?.full_name || "N/A"}
                  </p>
                  {order.awb_code && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 rounded-md px-2 py-1 w-fit mt-1">
                      <Truck className="h-3 w-3" />
                      <span>{order.courier_name || "Courier"}</span>
                      <span className="font-mono">{order.awb_code}</span>
                    </div>
                  )}
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleViewOrder(order)}>
                  <Eye className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );

  const renderDesktopView = () => (
    <div className="border rounded-lg">
      <ScrollArea className="w-full">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="w-10">
                {eligibleOrders.length > 0 && (
                  <Checkbox
                    checked={allEligibleSelected}
                    onCheckedChange={toggleSelectAll}
                  />
                )}
              </TableHead>
              <TableHead>Order #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Status</TableHead>
              {/* <TableHead>Courier</TableHead> */}
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => <OrderRowSkeleton key={i} />)
            ) : filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-12 text-muted-foreground">
                  <ShoppingCart className="h-10 w-10 mx-auto mb-3 opacity-40" />
                  <p className="font-medium">No orders found</p>
                  <p className="text-sm mt-1">Try adjusting your filters</p>
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.filter((order) => order.payment_status !== "pending").map((order) => (
                <TableRow
                  key={order.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleViewOrder(order)}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    {isEligibleForShipment(order) && (
                      <Checkbox
                        checked={selectedIds.has(order.id)}
                        onCheckedChange={() => toggleSelect(order.id)}
                      />
                    )}
                  </TableCell>
                  <TableCell className="font-bold text-sm">{order.order_number}</TableCell>
                  <TableCell className="text-sm">{order.shipping_address?.full_name || "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(order.created_at), "dd MMM yyyy")}
                  </TableCell>
                  <TableCell>
                    {/* <Badge variant="secondary" className="text-xs">{order.order_items.length} items</Badge> */}
                    {order.order_items.length}
                  </TableCell>
                  <TableCell className="font-semibold">{formatPrice(order.total_amount)}</TableCell>
                  <TableCell>
                    {/* <Badge
                      variant="outline"
                      className={`text-xs ${order.payment_status === "paid" ? "text-emerald-600 border-emerald-300" : "text-amber-600 border-amber-300"}`}
                    > */}
                    {order.payment_status}
                    {/* </Badge> */}
                  </TableCell>
                  <TableCell>
                    <Badge className={`text-xs border gap-1 ${getStatusColor(order.status)}`}>
                      {getStatusIcon(order.status)}
                      {order.status}
                    </Badge>
                  </TableCell>
                  {/* <TableCell>
                    {order.awb_code ? (
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1">
                          <Truck className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs font-medium">{order.courier_name || "Courier"}</span>
                        </div>
                        <span className="text-xs text-muted-foreground font-mono">{order.awb_code}</span>
                      </div>
                    ) : order.payment_status === "paid" || order.payment_status === "advance_paid" ? (
                      <Badge variant="outline" className="text-xs text-amber-600 border-amber-300">
                        Awaiting Pickup
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell> */}
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewOrder(order);
                      }}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );

  return (
    <AdminLayout>
      <div className="space-y-4 md:space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl md:text-3xl font-bold">Orders</h1>
          <Button variant="outline" size="sm" onClick={loadOrders} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>

        {/* Status summary cards */}
        <div className="grid grid-cols-4 gap-2 md:gap-4">
          {statusCards.map((s) => (
            <button
              key={s.label}
              onClick={() => setStatusFilter(s.label.toLowerCase() === statusFilter ? "all" : s.label.toLowerCase())}
              className={`flex flex-col items-center gap-1 p-2 md:p-4 rounded-lg border transition-colors ${statusFilter === s.label.toLowerCase()
                ? "ring-2 ring-primary bg-primary/5"
                : "bg-card hover:bg-accent/50"
                }`}
            >
              <s.icon className={`h-4 w-4 md:h-5 md:w-5 ${s.color}`} />
              <span className="text-lg md:text-2xl font-bold">{s.count}</span>
              <span className="text-[10px] md:text-xs text-muted-foreground">{s.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search order # or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {ORDER_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {status === "all" ? "All Statuses" : status.charAt(0).toUpperCase() + status.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Bulk ship floating bar */}
        {selectedIds.size > 0 && (
          <div className="sticky bottom-4 z-50 bg-primary text-primary-foreground rounded-lg p-3 flex items-center justify-between gap-3 shadow-lg">
            {isProcessing ? (
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Shipping {progress.current}/{progress.total}... ({progress.succeeded} ✓ {progress.failed} ✗)
                </div>
                <Progress value={(progress.current / progress.total) * 100} className="h-1.5" />
              </div>
            ) : (
              <>
                <span className="text-sm font-medium">
                  {selectedIds.size} order{selectedIds.size > 1 ? "s" : ""} selected
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedIds(new Set())}
                  >
                    Clear
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleBulkShip}
                    className="gap-1.5"
                  >
                    <Truck className="h-4 w-4" />
                    Ship via BlitzShipz
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {isMobile ? renderMobileView() : renderDesktopView()}

        <p className="text-xs md:text-sm text-muted-foreground text-center">
          Showing {filteredOrders.length} of {orders.length} orders
        </p>

        <OrderDetailModal
          order={selectedOrder}
          open={modalOpen}
          onOpenChange={setModalOpen}
          onOrderUpdated={loadOrders}
        />
      </div>
    </AdminLayout>
  );
};

export default Orders;