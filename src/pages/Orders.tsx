import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useCurrency } from '@/contexts/CurrencyContext';
import { RatingModal } from '@/components/RatingModal';
import { ReturnRequestModal } from '@/components/ReturnRequestModal';
import { format } from 'date-fns';
import { Star, RotateCcw, Truck, ExternalLink, XCircle } from 'lucide-react';
import { getTrackingUrl } from '@/lib/couriers';
import { toast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface OrderItem {
  id: string;
  product_id: number;
  product_name: string;
  product_image: string;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  currency: string;
  payment_status: string;
  payment_method: string | null;
  created_at: string;
  order_items: OrderItem[];
  courier_name: string | null;
  tracking_number: string | null;
  estimated_delivery: string | null;
}

interface Review {
  product_id: number;
  order_id: string;
}

interface ReturnRequest {
  order_item_id: string;
}

const OrdersPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>([]);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [ratingModal, setRatingModal] = useState<{ open: boolean; productId: number; productName: string; orderId: string } | null>(null);
  const [returnModal, setReturnModal] = useState<{ open: boolean; orderItemId: string; productName: string; orderId: string } | null>(null);
  const { user } = useAuth();
  const { formatPrice } = useCurrency();

  useEffect(() => {
    if (user) {
      loadOrders();
      loadReviews();
      loadReturnRequests();
    }
  }, [user]);

  const loadOrders = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          id,
          product_id,
          product_name,
          product_image,
          quantity,
          price
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setOrders(data);
    }
    setLoading(false);
  };

  const loadReviews = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('product_reviews')
      .select('product_id, order_id')
      .eq('user_id', user.id);
    if (data) setReviews(data);
  };

  const loadReturnRequests = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('return_requests')
      .select('order_item_id')
      .eq('user_id', user.id);
    if (data) setReturnRequests(data);
  };

  const handleCancelOrder = async (order: Order) => {
    if (!user) return;
    setCancellingOrderId(order.id);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: 'cancelled' })
        .eq('id', order.id)
        .eq('user_id', user.id);

      if (error) throw error;

      // If payment was made online, insert a pending refund transaction to alert admin
      if (order.payment_method === 'online' && order.payment_status === 'paid') {
        await supabase.from('transactions').insert({
          order_id: order.id,
          user_id: user.id,
          type: 'refund',
          amount: order.total_amount,
          currency: order.currency || 'INR',
          status: 'pending',
          description: `Refund for cancelled order ${order.order_number}`,
        });
      }

      toast({
        title: 'Order Cancelled',
        description: order.payment_method === 'online' && order.payment_status === 'paid'
          ? 'Your payment will be refunded within 2-3 business days.'
          : 'Your order has been cancelled successfully.',
      });

      loadOrders();
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to cancel order. Please try again.', variant: 'destructive' });
    } finally {
      setCancellingOrderId(null);
    }
  };

  const hasReviewed = (productId: number, orderId: string) => {
    return reviews.some(r => r.product_id === productId && r.order_id === orderId);
  };

  const hasRequestedReturn = (orderItemId: string) => {
    return returnRequests.some(r => r.order_item_id === orderItemId);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'default';
      case 'shipped':
        return 'secondary';
      case 'processing':
        return 'secondary';
      case 'pending':
        return 'outline';
      case 'cancelled':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen font-inter">
        <Header />
        <main className="container mx-auto py-8 px-4">
          <div className="text-center py-16">Loading orders...</div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen font-inter">
      <Header />
      <main className="container mx-auto py-8 px-4">
        <h1 className="text-xl sm:text-3xl font-bold mb-8">My Orders</h1>

        {orders.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <p className="text-muted-foreground">You haven't placed any orders yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {orders.filter((order) => order.status !== 'pending').map((order) => (
              <Card key={order.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{order.order_number}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {format(new Date(order.created_at), 'PPP')}
                      </p>
                    </div>
                    <div className="text-right space-y-2">
                      <Badge variant={getStatusColor(order.status)}>
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </Badge>
                      <p className="text-lg font-bold">
                        {formatPrice(order.total_amount)}
                      </p>
                      {order.status === 'processing' && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="destructive" disabled={cancellingOrderId === order.id}>
                              <XCircle className="h-4 w-4 mr-1" />
                              Cancel Order
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Cancel Order?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to cancel order <strong>{order.order_number}</strong>?
                                {order.payment_method === 'online' && order.payment_status === 'paid' && (
                                  <span className="block mt-2 font-medium text-foreground">
                                    Your payment will be refunded within 2-3 business days.
                                  </span>
                                )}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Keep Order</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleCancelOrder(order)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Yes, Cancel Order
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </div>
                  {/* Tracking Info */}
                  {order.courier_name && order.tracking_number && (
                    <div className="mt-4 p-3 bg-muted rounded-lg flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Truck className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          <strong>{order.courier_name}</strong> • {order.tracking_number}
                        </span>
                        {order.estimated_delivery && (
                          <span className="text-sm text-muted-foreground">
                            • Est. delivery: {format(new Date(order.estimated_delivery), 'PP')}
                          </span>
                        )}
                      </div>
                      <Button size="sm" variant="outline" asChild >
                        <a href={getTrackingUrl(order.courier_name, order.tracking_number) || '#'}
                          target="_blank" rel="noopener noreferrer" >
                          Track <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {order.order_items.map((item) => (
                      <div key={item.id} className="flex gap-4 pb-4 border-b last:border-0">
                        <img
                          src={item.product_image}
                          alt={item.product_name}
                          className="w-20 h-20 object-cover rounded"
                        />
                        <div className="flex-1">
                          <h4 className="font-semibold">{item.product_name}</h4>
                          <p className="text-sm text-muted-foreground">
                            Quantity: {item.quantity}
                          </p>
                          <p className="font-bold text-primary mt-1">
                            {formatPrice(item.price)}
                          </p>
                          {order.status === 'delivered' && (
                            <div className="flex gap-2 mt-2">
                              {!hasReviewed(item.product_id, order.id) ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setRatingModal({ open: true, productId: item.product_id, productName: item.product_name, orderId: order.id })}
                                >
                                  <Star className="h-4 w-4 mr-1" /> Rate
                                </Button>
                              ) : (
                                <Badge variant="secondary">Reviewed</Badge>
                              )}
                              {!hasRequestedReturn(item.id) ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setReturnModal({ open: true, orderItemId: item.id, productName: item.product_name, orderId: order.id })}
                                >
                                  <RotateCcw className="h-4 w-4 mr-1" /> Return
                                </Button>
                              ) : (
                                <Badge variant="outline">Return Requested</Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        {ratingModal && (
          <RatingModal
            open={ratingModal.open}
            onClose={() => setRatingModal(null)}
            productId={ratingModal.productId}
            productName={ratingModal.productName}
            orderId={ratingModal.orderId}
            onSuccess={loadReviews}
          />
        )}
        {returnModal && (
          <ReturnRequestModal
            open={returnModal.open}
            onClose={() => setReturnModal(null)}
            orderItemId={returnModal.orderItemId}
            productName={returnModal.productName}
            orderId={returnModal.orderId}
            onSuccess={loadReturnRequests}
          />
        )}
      </main>
      <Footer />
    </div>
  );
};

const Orders = () => (
  <ProtectedRoute>
    <OrdersPage />
  </ProtectedRoute>
);

export default Orders;