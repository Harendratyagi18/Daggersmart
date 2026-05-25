import { supabase } from '@/integrations/supabase/client';
import type {
  BlitzTrackingResult,
  BlitzCreateOrderParams,
  BlitzCreateOrderResult,
  BlitzCancelOrderParams,
  BlitzCancelOrderResult,
  BlitzConnectionTestResult,
  BlitzError,
} from '@/types/blitz';

class BlitzService {
  async testConnection(): Promise<BlitzConnectionTestResult> {
    const { data, error } = await supabase.functions.invoke('blitz-auth');
    if (error) throw this.createError('Connection test failed', error);
    if (data?.error) throw this.createError(data.error, data.details);
    return { success: true, message: 'Connection successful' };
  }

  async trackShipment(identifier: { orderNumber?: string; awbCode?: string }): Promise<BlitzTrackingResult> {
    const { data, error } = await supabase.functions.invoke('blitz-track', { body: identifier });
    if (error) throw this.createError('Tracking failed', error);
    if (data?.error) throw this.createError(data.error, data.details);
    return {
      success: true,
      current_status: data?.current_status ?? 'Unknown',
      etd: data?.etd ?? null,
      courier_name: data?.courier_name ?? '',
      awb_code: data?.awb_code ?? '',
      activities: data?.activities ?? [],
    };
  }

  async createOrder(params: BlitzCreateOrderParams): Promise<BlitzCreateOrderResult> {
    const { data, error } = await supabase.functions.invoke('blitz-create-order', {
      body: { orderId: params.orderId, automation: params.automation ?? true },
    });
    if (error) throw this.createError('Order creation failed', error);
    if (data?.error) throw this.createError(data.error, data.details);
    return {
      success: true,
      blitz_order_id: data?.blitz_order_id ?? '',
      awb_code: data?.awb_code ?? '',
      courier_name: data?.courier_name ?? '',
      status: data?.status ?? 'created',
    };
  }

  async cancelOrder(params: BlitzCancelOrderParams): Promise<BlitzCancelOrderResult> {
    const { data, error } = await supabase.functions.invoke('blitz-cancel', { body: params });
    if (error) throw this.createError('Cancellation failed', error);
    if (data?.error) throw this.createError(data.error, data.details);
    return { success: true, message: data?.message ?? 'Order cancelled' };
  }

  private createError(message: string, details?: unknown): BlitzError {
    return { error: message, details };
  }
}

export const blitzService = new BlitzService();
