import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface ProductVariant {
  id: string;
  product_id: number;
  sku: string;
  name: string;
  price: number;
  original_price: number | null;
  stock_quantity: number;
  low_stock_threshold: number;
  image_urls: string[];
  attributes: Record<string, string>;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export type VariantInsert = Omit<ProductVariant, 'id' | 'created_at' | 'updated_at'>;
export type VariantUpdate = Partial<VariantInsert>;

export const useProductVariants = (productId: number | undefined) => {
  return useQuery({
    queryKey: ['product-variants', productId],
    queryFn: async () => {
      if (!productId) return [];
      const { data, error } = await supabase
        .from('product_variants')
        .select('*')
        .eq('product_id', productId)
        .order('display_order', { ascending: true });
      if (error) throw error;
      return data as ProductVariant[];
    },
    enabled: !!productId,
  });
};

export const useCreateVariant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (variant: VariantInsert) => {
      const { data, error } = await supabase
        .from('product_variants')
        .insert(variant)
        .select()
        .single();
      if (error) throw error;
      return data as ProductVariant;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['product-variants', data.product_id] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Variant created');
    },
    onError: (error) => toast.error('Failed to create variant: ' + error.message),
  });
};

export const useUpdateVariant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: VariantUpdate }) => {
      const { data, error } = await supabase
        .from('product_variants')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as ProductVariant;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['product-variants', data.product_id] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Variant updated');
    },
    onError: (error) => toast.error('Failed to update variant: ' + error.message),
  });
};

export const useDeleteVariant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, productId }: { id: string; productId: number }) => {
      const { error } = await supabase
        .from('product_variants')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return productId;
    },
    onSuccess: (productId) => {
      queryClient.invalidateQueries({ queryKey: ['product-variants', productId] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Variant deleted');
    },
    onError: (error) => toast.error('Failed to delete variant: ' + error.message),
  });
};
