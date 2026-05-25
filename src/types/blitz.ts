// BlitzShipz Open API Types

export interface BlitzOrderItem {
  sku: string;
  name: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  taxAmount: number;
  length: number;
  breadth: number;
  height: number;
  weight: number;
}

export interface BlitzCreateOrderPayload {
  warehouseName: string;
  sellerName: string;
  sellerAddress: string;
  dropName: string;
  dropAddress: string;
  dropCity: string;
  dropState: string;
  dropEmail: string;
  dropMobile: string;
  dropAlternative_mobile: string;
  dropPincode: number;
  dropLandmark: string;
  referenceNumber: string;
  totalTaxes: number;
  totalAmount: number;
  fragile: boolean;
  paymentMode: 'Prepaid' | 'COD';
  items: BlitzOrderItem[];
  l: number;
  b: number;
  h: number;
  volumentricWeight: number;
  actualWeight: number;
  discountAmount: number;
  shippingCost: number;
}

export interface BlitzTrackingActivity {
  date: string;
  activity: string;
  location: string;
}

export interface BlitzTrackingResult {
  success: boolean;
  current_status: string;
  etd: string | null;
  courier_name: string;
  awb_code: string;
  activities: BlitzTrackingActivity[];
}

export interface BlitzCreateOrderParams {
  orderId: string;
  automation?: boolean;
}

export interface BlitzCreateOrderResult {
  success: boolean;
  blitz_order_id: string;
  awb_code: string;
  courier_name: string;
  status: string;
}

export interface BlitzCancelOrderParams {
  orderId?: string;
  blitzOrderId?: string;
}

export interface BlitzCancelOrderResult {
  success: boolean;
  message: string;
}

export interface BlitzConnectionTestResult {
  success: boolean;
  message: string;
}

export interface BlitzError {
  error: string;
  details?: unknown;
}
