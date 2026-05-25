import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface CartItem {
  id: string;
  product_id: number;
  quantity: number;
  size?: string;
  variant_id?: string | null;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (productId: number, quantity?: number, size?: string, variantId?: string) => Promise<void>;
  removeFromCart: (id: string) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  cartCount: number;
  loading: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      loadCart();
    } else {
      const saved = localStorage.getItem('cart');
      if (saved) {
        setCart(JSON.parse(saved));
      }
      setLoading(false);
    }
  }, [user]);

  const loadCart = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('cart_items')
      .select('*')
      .eq('user_id', user.id);

    if (!error && data) {
      setCart(data);
    }
    setLoading(false);
  };

  const addToCart = async (productId: number, quantity = 1, size?: string, variantId?: string) => {
    const normalizedSize = size || null;
    const normalizedVariantId = variantId || null;

    if (user) {
      const existing = cart.find(item => 
        item.product_id === productId && (item.size || null) === normalizedSize && (item.variant_id || null) === normalizedVariantId
      );

      if (existing) {
        await updateQuantity(existing.id, existing.quantity + quantity);
      } else {
        const { data, error } = await supabase
          .from('cart_items')
          .insert({ 
            user_id: user.id, 
            product_id: productId, 
            quantity,
            size: normalizedSize,
            variant_id: normalizedVariantId,
          } as any)
          .select()
          .single();

        if (!error && data) {
          setCart([...cart, data as any]);
        }
      }
    } else {
      const existing = cart.find(item => 
        item.product_id === productId && (item.size || null) === normalizedSize && (item.variant_id || null) === normalizedVariantId
      );

      if (existing) {
        const updated = cart.map(item =>
          item.id === existing.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
        setCart(updated);
        localStorage.setItem('cart', JSON.stringify(updated));
      } else {
        const newItem: CartItem = {
          id: `temp-${Date.now()}`,
          product_id: productId,
          quantity,
          size: normalizedSize,
          variant_id: normalizedVariantId,
        };
        const updated = [...cart, newItem];
        setCart(updated);
        localStorage.setItem('cart', JSON.stringify(updated));
      }
    }

    toast({
      title: "Added to cart",
      description: "Item added to your shopping cart",
    });
  };

  const removeFromCart = async (id: string) => {
    if (user) {
      await supabase
        .from('cart_items')
        .delete()
        .eq('id', id);
    }

    const updated = cart.filter(item => item.id !== id);
    setCart(updated);
    
    if (!user) {
      localStorage.setItem('cart', JSON.stringify(updated));
    }

    toast({
      title: "Removed from cart",
      description: "Item removed from your shopping cart",
    });
  };

  const updateQuantity = async (id: string, quantity: number) => {
    if (quantity < 1) {
      await removeFromCart(id);
      return;
    }

    if (user) {
      await supabase
        .from('cart_items')
        .update({ quantity })
        .eq('id', id);
    }

    const updated = cart.map(item =>
      item.id === id ? { ...item, quantity } : item
    );
    setCart(updated);
    
    if (!user) {
      localStorage.setItem('cart', JSON.stringify(updated));
    }
  };

  const clearCart = async () => {
    if (user) {
      await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id);
    }

    setCart([]);
    localStorage.removeItem('cart');
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{ 
      cart, 
      addToCart, 
      removeFromCart, 
      updateQuantity, 
      clearCart,
      cartCount, 
      loading 
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};