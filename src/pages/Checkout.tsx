import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useCart } from '@/contexts/CartContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useProducts } from '@/hooks/useProducts';
import { ResolvedImage } from '@/components/ResolvedImage';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Loader2, Tag, X, CreditCard, Banknote, AlertCircle } from 'lucide-react';
import { z } from 'zod';

const addressSchema = z.object({
  full_name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name is too long'),
  phone: z.string().regex(/^[0-9]{10}$/, 'Phone must be 10 digits'),
  address_line1: z.string().trim().min(5, 'Address is too short').max(200, 'Address is too long'),
  address_line2: z.string().max(200, 'Address is too long').optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required').max(100, 'City name is too long'),
  state: z.string().trim().min(2, 'State is required').max(100, 'State name is too long'),
  postal_code: z.string().regex(/^[0-9]{6}$/, 'Postal code must be 6 digits'),
  country: z.string().trim().min(2, 'Country is required').max(100, 'Country name is too long'),
});

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface Address {
  id: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

interface AppliedCoupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  discount_amount: number;
}

// COD advance payment settings
const COD_MIN_ADVANCE = 99;
const COD_ADVANCE_PERCENT = 0.10;
const companyName = import.meta.env.VITE_COMPANY_NAME || 'Dog Store';

const calculateAdvance = (total: number): number => {
  const percentAdvance = total * COD_ADVANCE_PERCENT;
  return Math.max(COD_MIN_ADVANCE, Math.round(percentAdvance));
};

const CheckoutPage = () => {
  const { cart, clearCart } = useCart();
  const { data: dbProducts = [] } = useProducts();
  const { formatPrice, currency, convertPrice } = useCurrency();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Fetch variant data for cart items that have variant_id
  const variantIds = cart.filter(item => item.variant_id).map(item => item.variant_id as string);
  const { data: variants = [] } = useQuery({
    queryKey: ['cart-variants', variantIds],
    queryFn: async () => {
      if (variantIds.length === 0) return [];
      const { data, error } = await supabase
        .from('product_variants')
        .select('*')
        .in('id', variantIds);
      if (error) throw error;
      return data;
    },
    enabled: variantIds.length > 0,
  });

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [loading, setLoading] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod'>('online');
  
  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const [newAddress, setNewAddress] = useState({
    full_name: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
  });

  useEffect(() => {
    loadAddresses();
    loadRazorpayScript();
  }, []);

  const loadRazorpayScript = () => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
  };

  const loadAddresses = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setAddresses(data);
      if (data.length > 0) {
        setSelectedAddressId(data[0].id);
      }
    }
  };

  const handleSaveAddress = async () => {
    if (!user) return;

    const result = addressSchema.safeParse(newAddress);
    if (!result.success) {
      const firstError = result.error.errors[0];
      toast({
        title: 'Validation Error',
        description: firstError.message,
        variant: 'destructive',
      });
      return;
    }

    const addressData = {
      full_name: result.data.full_name,
      phone: result.data.phone,
      address_line1: result.data.address_line1,
      address_line2: result.data.address_line2 || null,
      city: result.data.city,
      state: result.data.state,
      postal_code: result.data.postal_code,
      country: result.data.country,
      user_id: user.id,
    };

    const { data, error } = await supabase
      .from('addresses')
      .insert(addressData)
      .select()
      .single();

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to save address',
        variant: 'destructive',
      });
    } else {
      setAddresses([data, ...addresses]);
      setSelectedAddressId(data.id);
      setShowNewAddress(false);
      toast({
        title: 'Address saved',
        description: 'Your address has been saved successfully',
      });
    }
  };

  const cartProducts = cart.map(item => {
    const product = dbProducts.find(p => p.id === item.product_id);
    const variant = item.variant_id ? variants.find(v => v.id === item.variant_id) : null;
    const displayPrice = variant ? Number(variant.price) : (product?.price || 0);
    const displayImage = variant?.image_urls?.[0] || product?.image_urls?.[0] || product?.image_url || null;
    const displayName = product?.name || 'Product';
    const variantName = variant?.name || null;
    return { ...item, product, variant, displayPrice, displayImage, displayName, variantName };
  });

  const subtotal = cartProducts.reduce((sum, item) => 
    sum + item.displayPrice * item.quantity, 0
  );

  const shippingThreshold = currency === 'INR' ? 999 : 50;
  const shipping = subtotal >= shippingThreshold ? 0 : (currency === 'INR' ? 99 : 5);
  const discountAmount = appliedCoupon?.discount_amount || 0;
  const taxableAmount = subtotal - discountAmount + shipping;
  const taxRate = currency === 'INR' ? 0.18 : 0.08;
  const tax = taxableAmount * taxRate;
  // const total = subtotal - discountAmount + shipping + tax;
  const total = subtotal - discountAmount + shipping;

  // COD advance calculation
  const advanceAmount = paymentMethod === 'cod' ? calculateAdvance(total) : 0;
  const balanceAmount = paymentMethod === 'cod' ? total - advanceAmount : 0;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;

    setCouponLoading(true);
    setCouponError('');

    try {
      const { data, error } = await supabase.functions.invoke('validate-coupon', {
        body: {
          coupon_code: couponCode.trim(),
          subtotal: subtotal,
        },
      });

      if (error) throw error;

      if (!data.valid) {
        setCouponError(data.error);
      } else {
        setAppliedCoupon({
          id: data.coupon.id,
          code: data.coupon.code,
          description: data.coupon.description,
          discount_type: data.coupon.discount_type,
          discount_value: data.coupon.discount_value,
          discount_amount: data.discount_amount,
        });
        setCouponCode('');
        toast({
          title: 'Coupon applied!',
          description: `You saved ${formatPrice(data.discount_amount)}`,
        });
      }
    } catch (error: any) {
      setCouponError('Failed to validate coupon');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError('');
  };

  const handlePayment = async () => {
    if (processingPayment) return; // Prevent double submission
    
    if (!selectedAddressId) {
      toast({
        title: 'Address required',
        description: 'Please select or add a delivery address',
        variant: 'destructive',
      });
      return;
    }

    setProcessingPayment(true);
    setLoading(true);

    const selectedAddress = addresses.find(a => a.id === selectedAddressId);
    const orderNumber = `ORD-${Date.now()}`;

    // Convert to INR for Razorpay (only accepts INR)
    const amountToCharge = paymentMethod === 'cod' ? advanceAmount : total;
    const amountInINR = currency === 'INR' ? amountToCharge : convertPrice(amountToCharge);

    try {
      const { data, error } = await supabase.functions.invoke('razorpay-order', {
        body: {
          amount: Math.round(amountInINR * 100), // Convert to paise
          currency: 'INR',
          receipt: orderNumber,
          items: cartProducts.map(item => ({
            product_id: item.product_id,
            product_name: item.displayName,
            product_image: item.displayImage,
            quantity: item.quantity,
            size: item.size,
            price: item.displayPrice,
            variant_id: item.variant_id || null,
            variant_name: item.variantName || null,
          })),
          shipping_address: selectedAddress,
          original_currency: currency,
          original_amount: total,
          payment_method: paymentMethod,
          coupon_code: appliedCoupon?.code || null,
          coupon_id: appliedCoupon?.id || null,
          discount_amount: discountAmount,
          subtotal_amount: subtotal,
          shipping_amount: shipping,
          tax_amount: tax,
        },
      });

      if (error) throw error;

      const paymentDescription = paymentMethod === 'cod' 
        ? `Advance Payment (Balance ₹${balanceAmount.toFixed(0)} on delivery)`
        : 'Order Payment';

      const options = {
        key: data.key_id,
        amount: data.order.amount,
        currency: 'INR',
        name: {companyName},
        description: paymentDescription,
        order_id: data.order.id,
        handler: async function (response: any) {
          const { data: verifyData, error: verifyError } = await supabase.functions.invoke('verify-payment', {
            body: {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              order_id: data.db_order_id,
            },
          });

          if (verifyError) {
            toast({
              title: 'Payment verification failed',
              description: 'Please contact support',
              variant: 'destructive',
            });
          } else {
            await clearCart();
            navigate(`/order-confirmation?order=${orderNumber}`);
          }
        },
        prefill: {
          name: selectedAddress?.full_name,
          contact: selectedAddress?.phone,
        },
        theme: {
          color: '#FF6B6B',
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error: any) {
      toast({
        title: 'Payment failed',
        description: error.message || 'Something went wrong',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setProcessingPayment(false);
    }
  };

  if (cart.length === 0) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="min-h-screen font-inter">
      <Header />
      <main className="container mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold mb-8">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Delivery Address Card */}
            <Card>
              <CardHeader>
                <CardTitle>Delivery Address</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {addresses.length > 0 && !showNewAddress && (
                  <div className="space-y-2">
                    <Label>Select Address</Label>
                    <Select value={selectedAddressId} onValueChange={setSelectedAddressId}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {addresses.map((addr) => (
                          <SelectItem key={addr.id} value={addr.id}>
                            {addr.full_name}, {addr.address_line1}, {addr.city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {(showNewAddress || addresses.length === 0) && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Full Name</Label>
                        <Input
                          value={newAddress.full_name}
                          onChange={(e) => setNewAddress({ ...newAddress, full_name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Phone</Label>
                        <Input
                          value={newAddress.phone}
                          onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Address Line 1</Label>
                      <Input
                        value={newAddress.address_line1}
                        onChange={(e) => setNewAddress({ ...newAddress, address_line1: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Address Line 2 (Optional)</Label>
                      <Input
                        value={newAddress.address_line2}
                        onChange={(e) => setNewAddress({ ...newAddress, address_line2: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>City</Label>
                        <Input
                          value={newAddress.city}
                          onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>State</Label>
                        <Input
                          value={newAddress.state}
                          onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Postal Code</Label>
                        <Input
                          value={newAddress.postal_code}
                          onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Country</Label>
                        <Input
                          value={newAddress.country}
                          onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                        />
                      </div>
                    </div>
                    <Button onClick={handleSaveAddress}>Save Address</Button>
                  </div>
                )}

                {!showNewAddress && addresses.length > 0 && (
                  <Button variant="outline" onClick={() => setShowNewAddress(true)}>
                    Add New Address
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Payment Method Card */}
            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup 
                  value={paymentMethod} 
                  onValueChange={(value) => setPaymentMethod(value as 'online' | 'cod')}
                  className="space-y-4"
                >
                  <div className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                    <RadioGroupItem value="online" id="online" />
                    <Label htmlFor="online" className="flex items-center gap-3 cursor-pointer flex-1">
                      <CreditCard className="h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium">Pay Online</p>
                        <p className="text-sm text-muted-foreground">Credit/Debit Card, UPI, Net Banking</p>
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                    <RadioGroupItem value="cod" id="cod" />
                    <Label htmlFor="cod" className="flex items-center gap-3 cursor-pointer flex-1">
                      <Banknote className="h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium">Cash on Delivery (COD)</p>
                        <p className="text-sm text-muted-foreground">Pay small advance now, rest on delivery</p>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>

                {paymentMethod === 'cod' && (
                  <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
                      <div className="text-sm">
                        <p className="font-medium text-amber-800 dark:text-amber-200">Advance Payment Required</p>
                        <p className="text-amber-700 dark:text-amber-300 mt-1">
                          Pay <strong>{formatPrice(advanceAmount)}</strong> now as advance. 
                          Remaining <strong>{formatPrice(balanceAmount)}</strong> to be paid on delivery.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Order Items Card */}
            <Card>
              <CardHeader>
                <CardTitle>Order Items</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {cartProducts.map((item) => (
                  <div key={item.id} className="flex gap-4 border-b pb-4 last:border-0">
                    <ResolvedImage
                      url={item.displayImage}
                      alt={item.displayName}
                      className="w-20 h-20 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h4 className="font-semibold">{item.displayName}</h4>
                      {item.variantName && (
                        <p className="text-sm text-muted-foreground">Variant: {item.variantName}</p>
                      )}
                      <p className="text-sm text-muted-foreground">Quantity: {item.quantity}</p>
                      {item.size && <p className="text-sm text-muted-foreground">Size: {item.size}</p>}
                      <p className="font-bold text-primary mt-1">
                        {formatPrice(item.displayPrice)}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1 space-y-4">
            {/* Coupon Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tag className="h-5 w-5" />
                  Apply Coupon
                </CardTitle>
              </CardHeader>
              <CardContent>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg">
                    <div>
                      <Badge className="bg-green-600">{appliedCoupon.code}</Badge>
                      <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                        {appliedCoupon.discount_type === 'percentage' 
                          ? `${appliedCoupon.discount_value}% off`
                          : `₹${appliedCoupon.discount_value} off`}
                        {' '}- You save {formatPrice(appliedCoupon.discount_amount)}
                      </p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={handleRemoveCoupon}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter coupon code"
                        value={couponCode}
                        onChange={(e) => {
                          setCouponCode(e.target.value.toUpperCase());
                          setCouponError('');
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                      />
                      <Button 
                        onClick={handleApplyCoupon}
                        disabled={couponLoading || !couponCode.trim()}
                      >
                        {couponLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Apply'
                        )}
                      </Button>
                    </div>
                    {couponError && (
                      <p className="text-sm text-destructive">{couponError}</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Order Summary Card */}
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  {appliedCoupon && (
                    <div className="flex justify-between text-green-600">
                      <span>Coupon ({appliedCoupon.code})</span>
                      <span>-{formatPrice(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{shipping === 0 ? 'FREE' : formatPrice(shipping)}</span>
                  </div>
                  {/* <div className="flex justify-between">
                    <span>{currency === 'INR' ? 'GST (18%)' : 'Tax (8%)'}</span>
                    <span>{formatPrice(tax)}</span>
                  </div> */}
                  <div className="border-t pt-2 flex justify-between text-xl font-bold">
                    <span>Total</span>
                    <span>{formatPrice(total)}</span>
                  </div>

                  {paymentMethod === 'cod' && (
                    <div className="border-t pt-2 mt-2 space-y-1">
                      <div className="flex justify-between text-primary font-semibold">
                        <span>Pay Now (Advance)</span>
                        <span>{formatPrice(advanceAmount)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground text-sm">
                        <span>Pay on Delivery</span>
                        <span>{formatPrice(balanceAmount)}</span>
                      </div>
                    </div>
                  )}
                </div>

                <Button 
                  className="w-full" 
                  size="lg" 
                  onClick={handlePayment}
                  disabled={loading || !selectedAddressId}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : paymentMethod === 'cod' ? (
                    `Pay ${formatPrice(advanceAmount)} Advance`
                  ) : (
                    `Pay ${formatPrice(total)}`
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

const Checkout = () => (
  <ProtectedRoute>
    <CheckoutPage />
  </ProtectedRoute>
);

export default Checkout;