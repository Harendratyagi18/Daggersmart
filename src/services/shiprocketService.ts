import { supabase } from '@/integrations/supabase/client';
import type {
  ServiceabilityParams,
  ServiceabilityResult,
  TrackingResult,
  CreateOrderParams,
  CreateOrderResult,
  CancelOrderParams,
  CancelOrderResult,
  ReturnOrderParams,
  ReturnOrderResult,
  ConnectionTestResult,
  ShiprocketError,
} from '@/types/shiprocket';

class ShiprocketService {
  /**
   * Test ShipRocket API connection
   */
  async testConnection(): Promise<ConnectionTestResult> {
    const { data, error } = await supabase.functions.invoke('shiprocket-auth');

    if (error) {
      throw this.createError('Connection test failed', error);
    }

    if (data?.error) {
      throw this.createError(data.error, data.details);
    }

    return {
      success: true,
      message: 'Connection successful',
      token: data?.token,
    };
  }

  /**
   * Check delivery serviceability for a pincode
   */
  async checkServiceability(params: ServiceabilityParams): Promise<ServiceabilityResult> {
    const { data, error } = await supabase.functions.invoke('shiprocket-serviceability', {
      body: {
        pickupPincode: params.pickupPincode,
        deliveryPincode: params.deliveryPincode,
        weight: params.weight ?? 0.5,
        cod: params.cod ?? false,
      },
    });

    if (error) {
      throw this.createError('Serviceability check failed', error);
    }

    if (data?.error) {
      throw this.createError(data.error, data.details);
    }

    return {
      success: data?.success ?? false,
      is_serviceable: data?.is_serviceable ?? false,
      courier_count: data?.courier_count ?? 0,
      all_options: data?.all_options ?? [],
      fastest_option: data?.fastest_option,
      cheapest_option: data?.cheapest_option,
    };
  }

  /**
   * Track a shipment by AWB code or shipment ID
   */
  async trackShipment(identifier: { awbCode?: string; shipmentId?: string }): Promise<TrackingResult> {
    const { data, error } = await supabase.functions.invoke('shiprocket-track', {
      body: identifier,
    });

    if (error) {
      throw this.createError('Tracking failed', error);
    }

    if (data?.error) {
      throw this.createError(data.error, data.details);
    }

    return {
      success: true,
      current_status: data?.current_status ?? 'Unknown',
      etd: data?.etd ?? null,
      courier_name: data?.courier_name ?? '',
      awb_code: data?.awb_code ?? '',
      activities: data?.activities ?? [],
    };
  }

  /**
   * Create a shipping order
   */
  async createOrder(params: CreateOrderParams): Promise<CreateOrderResult> {
    const { data, error } = await supabase.functions.invoke('shiprocket-create-order', {
      body: {
        orderId: params.orderId,
        pickupLocation: params.pickupLocation,
      },
    });

    if (error) {
      throw this.createError('Order creation failed', error);
    }

    if (data?.error) {
      throw this.createError(data.error, data.details);
    }

    return {
      success: true,
      shiprocket_order_id: data?.shiprocket_order_id ?? '',
      shipment_id: data?.shipment_id ?? '',
      awb_code: data?.awb_code ?? '',
      courier_name: data?.courier_name ?? '',
      status: data?.status ?? 'created',
    };
  }

  /**
   * Cancel a shipping order
   */
  async cancelOrder(params: CancelOrderParams): Promise<CancelOrderResult> {
    const { data, error } = await supabase.functions.invoke('shiprocket-cancel', {
      body: params,
    });

    if (error) {
      throw this.createError('Order cancellation failed', error);
    }

    if (data?.error) {
      throw this.createError(data.error, data.details);
    }

    return {
      success: true,
      message: data?.message ?? 'Order cancelled successfully',
    };
  }

  /**
   * Create a return order
   */
  async createReturn(params: ReturnOrderParams): Promise<ReturnOrderResult> {
    const { data, error } = await supabase.functions.invoke('shiprocket-return', {
      body: params,
    });

    if (error) {
      throw this.createError('Return creation failed', error);
    }

    if (data?.error) {
      throw this.createError(data.error, data.details);
    }

    return {
      success: true,
      return_id: data?.return_id ?? '',
      awb_code: data?.awb_code,
    };
  }

  /**
   * Create a typed error object
   */
  private createError(message: string, details?: unknown): ShiprocketError {
    return {
      error: message,
      details,
    };
  }
}

export const shiprocketService = new ShiprocketService();
