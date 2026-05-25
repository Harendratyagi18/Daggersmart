import { useCart } from '@/contexts/CartContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useFavorites } from '@/contexts/FavoritesContext';
import { useProducts } from '@/hooks/useProducts';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ShoppingCart, Minus, Plus, X, Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ResolvedImage } from '@/components/ResolvedImage';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const Cart = () => {
  const { cart, updateQuantity, removeFromCart, cartCount } = useCart();
  const { formatPrice, currency } = useCurrency();
  const { toggleFavorite } = useFavorites();
  const { user } = useAuth();
  const { data: products = [] } = useProducts({ includeOutOfStock: true });
  const navigate = useNavigate();

  // Fetch variant details for cart items with variants
  const variantIds = cart
    .map(item => item.variant_id)
    .filter((id): id is string => !!id);

  const { data: variants = [] } = useQuery({
    queryKey: ['cart-variants', variantIds],
    queryFn: async () => {
      if (variantIds.length === 0) return [];
      const { data, error } = await supabase
        .from('product_variants')
        .select('id, name, price, image_urls')
        .in('id', variantIds);
      if (error) throw error;
      return data;
    },
    enabled: variantIds.length > 0,
  });

  const variantMap = new Map(variants.map(v => [v.id, v]));

  const cartProducts = cart.map(item => {
    const product = products.find(p => p.id === item.product_id);
    const variant = item.variant_id ? variantMap.get(item.variant_id) : null;
    return {
      ...item,
      product,
      variant,
      displayPrice: variant?.price ?? product?.price ?? 0,
      displayImage: variant?.image_urls?.[0] || product?.image_urls?.[0] || product?.image_url,
    };
  });

  const subtotal = cartProducts.reduce((sum, item) => 
    sum + item.displayPrice * item.quantity, 0
  );

  const shippingThreshold = currency === 'INR' ? 999 : 50;
  const shipping = subtotal >= shippingThreshold ? 0 : (currency === 'INR' ? 99 : 5);
  const tax = subtotal * (currency === 'INR' ? 0.18 : 0.08);
  // const total = subtotal + shipping + tax;
  const total = subtotal + shipping;

  const handleMoveToFavorites = async (productId: number, cartItemId: string) => {
    await toggleFavorite(productId);
    await removeFromCart(cartItemId);
  };

  return (
    <div className="min-h-screen font-inter">
      <Header />
      <main className="container mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold mb-8">Shopping Cart ({cartCount})</h1>

        {cart.length === 0 ? (
          <Card className="py-16">
            <CardContent className="text-center space-y-4">
              <ShoppingCart className="w-16 h-16 mx-auto text-muted-foreground" />
              <h2 className="text-2xl font-semibold">Your cart is empty</h2>
              <p className="text-muted-foreground">
                Add items to your cart to get started
              </p>
              <Button asChild className="mt-4">
                <a href="/">Start Shopping</a>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {cartProducts.map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-4 flex gap-4">
                    <ResolvedImage
                      url={item.displayImage}
                      alt={item.product?.name || 'Product'}
                      className="w-32 h-32 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-1">{item.product?.name}</h3>
                      <p className="text-sm text-muted-foreground mb-1">{item.product?.brand}</p>
                      {item.variant && (
                        <p className="text-sm text-muted-foreground mb-1">Variant: {item.variant.name}</p>
                      )}
                      {item.size && (
                        <p className="text-sm text-muted-foreground mb-2">Size: {item.size}</p>
                      )}
                      <p className="font-bold text-primary text-xl mb-4">
                        {formatPrice(item.displayPrice)}
                      </p>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Button variant="outline" size="icon"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          ><Minus className="h-4 w-4" />
                          </Button>

                          <span className="text-lg w-12 text-center">{item.quantity}</span>
                          <Button variant="outline" size="icon"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMoveToFavorites(item.product_id, item.id)}
                        >
                          <Heart className="h-4 w-4 mr-2" />
                          Move to Favorites
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFromCart(item.id)}
                        >
                          <X className="h-4 w-4 mr-2" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="lg:col-span-1">
              <Card className="sticky top-4">
                <CardContent className="p-6 space-y-4">
                  <h2 className="text-xl font-bold">Order Summary</h2>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatPrice(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>{shipping === 0 ? 'FREE' : formatPrice(shipping)}</span>
                    </div>
                    {subtotal < shippingThreshold && (
                      <p className="text-xs text-muted-foreground">
                        Add {formatPrice(shippingThreshold - subtotal)} more for free shipping
                      </p>
                    )}
                    {/* <div className="flex justify-between">
                      <span>{currency === 'INR' ? 'GST (18%)' : 'Tax (8%)'}</span>
                      <span>{formatPrice(tax)}</span>
                    </div> */}
                    <div className="border-t pt-2 flex justify-between text-xl font-bold">
                      <span>Total</span>
                      <span>{formatPrice(total)}</span>
                    </div>
                  </div>

                  <Button 
                    className="w-full" 
                    size="lg"
                    onClick={() => {
                      if (user) {
                        navigate('/checkout');
                      } else {
                        navigate('/auth');
                      }
                    }}
                  >
                    {user ? 'Proceed to Checkout' : 'Login to Checkout'}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Cart;