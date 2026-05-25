import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ProductView {
  id: string;
  product_id: number;
  user_id: string | null;
  session_id: string;
  viewed_at: string;
  referrer: string | null;
  device_type: string | null;
  user_agent: string | null;
}

// Get or create session ID for anonymous tracking
const getSessionId = (): string => {
  const key = 'product_view_session_id';
  let sessionId = localStorage.getItem(key);
  
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    localStorage.setItem(key, sessionId);
  }
  
  return sessionId;
};

// Detect device type
const getDeviceType = (): string => {
  const userAgent = navigator.userAgent.toLowerCase();
  if (/mobile|android|iphone|ipad|ipod/.test(userAgent)) {
    return 'mobile';
  }
  if (/tablet|ipad/.test(userAgent)) {
    return 'tablet';
  }
  return 'desktop';
};

export const useLogProductView = () => {
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (productId: number) => {
      const sessionId = getSessionId();
      const deviceType = getDeviceType();
      const referrer = document.referrer || null;
      const userAgent = navigator.userAgent;
      
      const { error } = await supabase
        .from('product_views')
        .insert({
          product_id: productId,
          user_id: user?.id || null,
          session_id: sessionId,
          device_type: deviceType,
          referrer,
          user_agent: userAgent,
        });
      
      if (error) throw error;
    },
  });
};

export interface ProductViewWithProduct extends ProductView {
  product_name?: string;
  user_email?: string;
}

export const useProductViewsAdmin = (options?: { limit?: number; month?: number; year?: number }) => {
  return useQuery({
    queryKey: ['product-views', 'admin', options],
    queryFn: async () => {
      const limit = options?.limit || 500;
      const now = new Date();
      const month = options?.month ?? now.getMonth();
      const year = options?.year ?? now.getFullYear();

      const startOfMonth = new Date(year, month, 1).toISOString();
      const startOfNextMonth = new Date(year, month + 1, 1).toISOString();

      // Fetch views filtered by month/year
      const { data: views, error: viewsError } = await supabase
        .from('product_views')
        .select('*')
        .gte('viewed_at', startOfMonth)
        .lt('viewed_at', startOfNextMonth)
        .order('viewed_at', { ascending: false })
        .limit(limit);
      
      if (viewsError) throw viewsError;
      
      // Fetch product names
      const productIds = [...new Set((views || []).map(v => v.product_id))];
      const { data: products } = productIds.length > 0
        ? await supabase.from('products').select('id, name').in('id', productIds)
        : { data: [] };
      
      const productMap = new Map((products || []).map(p => [p.id, p.name] as [number, string]));
      
      // Fetch user emails for logged-in users via edge function
      const userIds = [...new Set((views || []).filter(v => v.user_id).map(v => v.user_id))];
      
      let emailMap: Record<string, string> = {};
      
      if (userIds.length > 0) {
        try {
          const { data: emailData } = await supabase.functions.invoke('get-user-emails', {
            body: { user_ids: userIds }
          });
          emailMap = emailData?.emails || {};
        } catch (e) {
          console.error('Error fetching user emails:', e);
        }
      }
      
      return (views || []).map(view => ({
        ...view,
        product_name: productMap.get(view.product_id) || 'Unknown Product',
        user_email: view.user_id ? emailMap[view.user_id] || null : null,
      })) as ProductViewWithProduct[];
    },
  });
};

export const useProductViewStats = (options?: { month?: number; year?: number }) => {
  return useQuery({
    queryKey: ['product-views', 'stats', options],
    queryFn: async () => {
      const now = new Date();
      const month = options?.month ?? now.getMonth();
      const year = options?.year ?? now.getFullYear();

      const startOfMonth = new Date(year, month, 1).toISOString();
      const startOfNextMonth = new Date(year, month + 1, 1).toISOString();

      const { data, error } = await supabase
        .from('product_views')
        .select('product_id, viewed_at')
        .gte('viewed_at', startOfMonth)
        .lt('viewed_at', startOfNextMonth);
      
      if (error) throw error;
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const viewsToday = (data || []).filter(v => new Date(v.viewed_at) >= today).length;
      const totalViews = (data || []).length;
      
      const viewsByProduct = (data || []).reduce((acc, v) => {
        acc[v.product_id] = (acc[v.product_id] || 0) + 1;
        return acc;
      }, {} as Record<number, number>);
      
      return { viewsToday, totalViews, viewsByProduct };
    },
  });
};
