import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useCurrency } from '@/contexts/CurrencyContext';
import { format } from 'date-fns';
import { ResolvedImage } from '@/components/ResolvedImage';
import { Loader2, Package, Truck, Zap } from 'lucide-react';
import { useCreateShipment } from '@/hooks/useShiprocket';
import { useBlitzCreateShipment } from '@/hooks/useBlitz';

interface OrderItem {
  id: string;
  product_name: string;
  product_image: string | null;
  quantity: number;
  price: number;
  size: string | null;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  total_amount: number;
  currency: string;
  created_at: string;
  shipping_address: {
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };
  courier_name: string | null;
  tracking_number: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  estimated_delivery: string | null;
  awb_code?: string | null;
  order_items: OrderItem[];
}

interface OrderDetailModalProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOrderUpdated: () => void;
}

export const OrderDetailModal = ({ order, open, onOpenChange, onOrderUpdated }: OrderDetailModalProps) => {
  const { formatPrice } = useCurrency();
  const { createShipment: createShiprocketShipment, isCreating: isCreatingShiprocket } = useCreateShipment();
  const { createShipment: createBlitzShipment, isCreating: isCreatingBlitz } = useBlitzCreateShipment();

  const handleCreateShiprocketShipment = async () => {
    if (!order) return;
    try {
      await createShiprocketShipment(order.id);
      toast({ title: 'Shipment Created', description: 'ShipRocket shipment created successfully.' });
      onOrderUpdated();
    } catch (error: any) {
      toast({ title: 'Shipment Failed', description: error?.error || 'Failed to create shipment', variant: 'destructive' });
    }
  };

  const handleCreateBlitzShipment = async () => {
    if (!order) return;
    const result = await createBlitzShipment(order.id);
    if (result) {
      toast({ title: 'Shipment Created', description: 'BlitzShipz shipment created successfully.' });
      onOrderUpdated();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-700';
      case 'processing': return 'bg-blue-500/20 text-blue-700';
      case 'shipped': return 'bg-purple-500/20 text-purple-700';
      case 'delivered': return 'bg-green-500/20 text-green-700';
      case 'cancelled': return 'bg-red-500/20 text-red-700';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Order {order.order_number}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Order Info */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Date:</span>
              <p className="font-medium">{format(new Date(order.created_at), 'PPp')}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Payment:</span>
              <Badge variant="outline" className={order.payment_status === 'paid' ? 'text-green-600' : 'text-yellow-600'}>
                {order.payment_status}
              </Badge>
            </div>
            <div>
              <span className="text-muted-foreground">Total:</span>
              <p className="font-medium">{formatPrice(order.total_amount)}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Status:</span>
              <Badge className={getStatusColor(order.status)}>{order.status}</Badge>
            </div>
          </div>

          {/* Order Items — shown before shipping address */}
          <div className="border rounded-lg p-4">
            <h4 className="font-medium mb-3">Order Items</h4>
            <div className="space-y-3">
              {order.order_items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <ResolvedImage
                    url={item.product_image}
                    alt={item.product_name}
                    className="w-12 h-12 object-cover rounded"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.product_name}</p>
                    <p className="text-xs text-muted-foreground">
                      Qty: {item.quantity} {item.size && `• Size: ${item.size}`}
                    </p>
                  </div>
                  <p className="font-medium text-sm">{formatPrice(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping Address */}
          <div className="border rounded-lg p-4">
            <h4 className="font-medium mb-2">Shipping Address</h4>
            <div className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground">{order.shipping_address.full_name}</p>
              <p>{order.shipping_address.phone}</p>
              <p>{order.shipping_address.address_line1}</p>
              {order.shipping_address.address_line2 && <p>{order.shipping_address.address_line2}</p>}
              <p>{order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.postal_code}</p>
              <p>{order.shipping_address.country}</p>
            </div>
          </div>

          {/* Create Shipment */}
          <div className="border rounded-lg p-4 space-y-4">
            <h4 className="font-medium flex items-center gap-2">
              <Truck className="h-4 w-4" />
              Create Shipment
            </h4>

            {order.awb_code || order.status === 'shipped' || order.status === 'delivered' || order.status === 'cancelled' ? (
              <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-700 dark:text-green-400">
                      {order.status === 'cancelled' ? 'Order Cancelled' : 'Shipment Created'}
                    </p>
                    {order.awb_code && (
                      <p className="text-xs text-muted-foreground mt-1">
                        AWB: {order.awb_code} • {order.courier_name || 'Courier'}
                      </p>
                    )}
                  </div>
                </div>
                {order.shipped_at && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Shipped on: {format(new Date(order.shipped_at), 'PPp')}
                  </p>
                )}
                {order.delivered_at && (
                  <p className="text-xs text-muted-foreground">
                    Delivered on: {format(new Date(order.delivered_at), 'PPp')}
                  </p>
                )}
              </div>
            ) : order.payment_status === 'paid' || order.payment_status === 'advance_paid' || order.payment_status === 'completed' ? (
              <div className="space-y-3">
                <div className="bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                  <p className="text-sm text-yellow-700 dark:text-yellow-400">
                    Payment confirmed. Ready to create shipment.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={handleCreateShiprocketShipment}
                    disabled={isCreatingShiprocket || isCreatingBlitz}
                    className="w-full"
                  >
                    {isCreatingShiprocket ? (
                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Creating...</>
                    ) : (
                      <><Package className="h-4 w-4 mr-2" />ShipRocket</>
                    )}
                  </Button>
                  <Button
                    onClick={handleCreateBlitzShipment}
                    disabled={isCreatingShiprocket || isCreatingBlitz}
                    variant="secondary"
                    className="w-full"
                  >
                    {isCreatingBlitz ? (
                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Creating...</>
                    ) : (
                      <><Zap className="h-4 w-4 mr-2" />BlitzShipz</>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="bg-muted rounded-lg p-3">
                <p className="text-sm text-muted-foreground">
                  Shipment can be created after payment is confirmed.
                </p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};