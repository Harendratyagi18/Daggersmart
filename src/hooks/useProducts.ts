import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Product {
  id: number;
  name: string;
  brand: string;
  price: number;
  original_price: number | null;
  rating: number;
  reviews: number;
  image_url: string | null;
  image_urls: string[];
  video_url: string | null;
  badge: string | null;
  badge_color: string | null;
  category: string;
  pet_type: string[];
  sizes: string[];
  tags: string[];
  description: string | null;
  unit: string;
  stock_quantity: number;
  low_stock_threshold: number;
  in_stock: boolean;
  is_archived: boolean;
  is_featured: boolean;
  featured_order: number;
  weight: number | null;
  length: number | null;
  width: number | null;
  height: number | null;
  created_at: string;
  updated_at: string;
}

export type ProductInsert = Omit<Product, 'id' | 'in_stock' | 'created_at' | 'updated_at'>;
export type ProductUpdate = Partial<ProductInsert>;

export const useProducts = (options?: { 
  category?: string; 
  petType?: string; 
  includeArchived?: boolean;
  includeOutOfStock?: boolean;
}) => {
  return useQuery({
    queryKey: ['products', options],
    queryFn: async () => {
      let query = supabase.from('products').select('*');
      
      if (options?.category) {
        query = query.eq('category', options.category);
      }
      
      if (options?.petType) {
        query = query.contains('pet_type', [options.petType]);
      }
      
      if (!options?.includeArchived) {
        query = query.eq('is_archived', false);
      }
      
      if (!options?.includeOutOfStock) {
        query = query.eq('in_stock', true);
      }
      
      const { data, error } = await query.order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Product[];
    },
  });
};

export const useAllProducts = () => {
  return useQuery({
    queryKey: ['products', 'all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Product[];
    },
  });
};

export const useLowStockProducts = () => {
  return useQuery({
    queryKey: ['products', 'low-stock'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_archived', false);
      
      if (error) throw error;
      
      return (data as Product[]).filter(
        p => p.stock_quantity <= p.low_stock_threshold
      );
    },
  });
};

export const useLowStockCount = () => {
  return useQuery({
    queryKey: ['products', 'low-stock-count'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('id, stock_quantity, low_stock_threshold')
        .eq('is_archived', false);
      
      if (error) throw error;
      
      return (data || []).filter(
        p => p.stock_quantity <= p.low_stock_threshold
      ).length;
    },
  });
};

export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (product: ProductInsert) => {
      const { data, error } = await supabase
        .from('products')
        .insert(product)
        .select()
        .single();
      
      if (error) throw error;
      return data as Product;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Product created successfully');
    },
    onError: (error) => {
      toast.error('Failed to create product: ' + error.message);
    },
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: ProductUpdate }) => {
      const { data, error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data as Product;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Product updated successfully');
    },
    onError: (error) => {
      toast.error('Failed to update product: ' + error.message);
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Product deleted successfully');
    },
    onError: (error) => {
      toast.error('Failed to delete product: ' + error.message);
    },
  });
};

export const useArchiveProduct = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, archived }: { id: number; archived: boolean }) => {
      const { data, error } = await supabase
        .from('products')
        .update({ is_archived: archived })
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data as Product;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(variables.archived ? 'Product archived' : 'Product restored');
    },
    onError: (error) => {
      toast.error('Failed to update product: ' + error.message);
    },
  });
};

export const useBulkCreateProducts = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (products: ProductInsert[]) => {
      const { data, error } = await supabase
        .from('products')
        .insert(products)
        .select();
      
      if (error) throw error;
      return data as Product[];
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(`${data.length} products imported successfully`);
    },
    onError: (error) => {
      toast.error('Failed to import products: ' + error.message);
    },
  });
};

const convertToWebP = (file: File, quality = 0.85): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context unavailable'));
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('WebP conversion failed'));
        },
        'image/webp',
        quality,
      );
    };
    img.onerror = () => reject(new Error('Failed to load image for conversion'));
    img.src = URL.createObjectURL(file);
  });
};

export const uploadProductImage = async (file: File): Promise<string> => {
  // Convert to WebP before uploading
  const webpBlob = await convertToWebP(file);
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.webp`;
  const filePath = `products/${fileName}`;
  
  const { error: uploadError } = await supabase.storage
    .from('product-images')
    .upload(filePath, webpBlob, { contentType: 'image/webp' });
  
  if (uploadError) throw uploadError;
  
  const { data } = supabase.storage
    .from('product-images')
    .getPublicUrl(filePath);
  
  return data.publicUrl;
};
