// ShipRocket API Types

export interface CourierOption {
  name: string;
  estimated_days: number;
  rate: number;
  cod: boolean;
}

export interface ServiceabilityParams {
  pickupPincode: string;
  deliveryPincode: string;
  weight?: number;
  cod?: boolean;
}

export interface ServiceabilityResult {
  success: boolean;
  is_serviceable: boolean;
  courier_count: number;
  all_options: CourierOption[];
  fastest_option?: CourierOption;
  cheapest_option?: CourierOption;
}

export interface TrackingActivity {
  date: string;
  activity: string;
  location: string;
}

export interface TrackingResult {
  success: boolean;
  current_status: string;
  etd: string | null;
  courier_name: string;
  awb_code: string;
  activities: TrackingActivity[];
}

export interface CreateOrderParams {
  orderId: string;
  pickupLocation?: string;
}

export interface CreateOrderResult {
  success: boolean;
  shiprocket_order_id: string;
  shipment_id: string;
  awb_code: string;
  courier_name: string;
  status: string;
}

export interface CancelOrderParams {
  orderId?: string;
  shiprocketOrderIds?: string[];
}

export interface CancelOrderResult {
  success: boolean;
  message: string;
}

export interface ReturnOrderParams {
  orderId: string;
  returnRequestId?: string;
  pickupLocation?: string;
}

export interface ReturnOrderResult {
  success: boolean;
  return_id: string;
  awb_code?: string;
}

export interface ConnectionTestResult {
  success: boolean;
  message: string;
  token?: string;
}

export interface ShiprocketError {
  error: string;
  details?: unknown;
}
