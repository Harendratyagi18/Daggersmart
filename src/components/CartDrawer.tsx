import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Minus, Plus, X } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useProducts } from '@/hooks/useProducts';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { ResolvedImage } from '@/components/ResolvedImage';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const CartDrawer = () => {
  const { cart, updateQuantity, removeFromCart, cartCount } = useCart();
  const { formatPrice } = useCurrency();
  const { data: products = [] } = useProducts({ includeOutOfStock: true });
  const navigate = useNavigate();

  // Collect unique variant IDs from cart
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

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <ShoppingCart className="h-5 w-5" />
          {cartCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {cartCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Shopping Cart ({cartCount})</SheetTitle>
        </SheetHeader>

        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <ShoppingCart className="w-16 h-16 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Your cart is empty</p>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {cartProducts.map((item) => (
              <div key={item.id} className="flex gap-4 border-b pb-4">
                <ResolvedImage
                  url={item.displayImage}
                  alt={item.product?.name || 'Product'}
                  className="w-20 h-20 object-cover rounded"
                />
                <div className="flex-1">
                  <h4 className="font-semibold text-sm line-clamp-2">{item.product?.name}</h4>
                  <p className="text-xs text-muted-foreground">{item.product?.brand}</p>
                  {item.variant && <p className="text-xs text-muted-foreground">Variant: {item.variant.name}</p>}
                  {item.size && <p className="text-xs text-muted-foreground">Size: {item.size}</p>}
                  <p className="font-bold text-primary mt-1">
                    {formatPrice(item.displayPrice)}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="text-sm w-8 text-center">{item.quantity}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 ml-auto"
                      onClick={() => removeFromCart(item.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            <div className="space-y-2 pt-4">
              <div className="flex justify-between text-lg font-bold">
                <span>Subtotal:</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <Button className="w-full" size="lg" onClick={() => navigate('/cart')}>
                View Cart
              </Button>
              <Button 
                className="w-full" 
                size="lg" 
                variant="outline"
                onClick={() => navigate('/checkout')}
              >
                Checkout
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};