import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";
import { shiprocketFetch, SHIPROCKET_API_BASE } from "../_shared/shiprocket.ts";

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { orderId, returnRequestId, pickupLocation } = await req.json();

    if (!orderId) {
      return new Response(
        JSON.stringify({ error: 'Order ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userId = user.id;

    // Fetch order - verify ownership
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .eq('user_id', userId)
      .single();

    if (orderError || !order) {
      return new Response(
        JSON.stringify({ error: 'Order not found or not authorized' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch return request details if provided
    let returnItems = order.order_items;
    if (returnRequestId) {
      const { data: returnRequest } = await supabase
        .from('return_requests')
        .select('*, order_items(*)')
        .eq('id', returnRequestId)
        .eq('user_id', userId)
        .single();

      if (returnRequest) {
        returnItems = [returnRequest.order_items];
      }
    }

    // Fetch product details for weight/dimensions
    const productIds = returnItems.map((item: any) => item.product_id);
    const { data: products } = await supabase
      .from('products')
      .select('id, weight, length, width, height')
      .in('id', productIds);

    const productMap = new Map(products?.map(p => [p.id, p]) || []);

    let totalWeight = 0;
    let maxLength = 0, maxWidth = 0, maxHeight = 0;

    returnItems.forEach((item: any) => {
      const product = productMap.get(item.product_id);
      if (product) {
        totalWeight += (product.weight || 500) * item.quantity;
        maxLength = Math.max(maxLength, product.length || 20);
        maxWidth = Math.max(maxWidth, product.width || 15);
        maxHeight = Math.max(maxHeight, product.height || 10);
      }
    });

    const orderItems = returnItems.map((item: any) => ({
      name: item.product_name,
      sku: `SKU-${item.product_id}`,
      units: item.quantity,
      selling_price: item.price,
      discount: 0,
      tax: 0,
      qc_enable: true,
    }));

    const returnData = {
      order_id: `RET-${order.order_number}`,
      order_date: new Date().toISOString().split('T')[0],
      pickup_customer_name: (order.shipping_address as any).full_name,
      pickup_address: (order.shipping_address as any).address_line1,
      pickup_address_2: (order.shipping_address as any).address_line2 || '',
      pickup_city: (order.shipping_address as any).city,
      pickup_state: (order.shipping_address as any).state,
      pickup_country: (order.shipping_address as any).country || 'India',
      pickup_pincode: (order.shipping_address as any).postal_code,
      pickup_email: '',
      pickup_phone: String((order.shipping_address as any).phone).replace(/\D/g, '').slice(-10),
      order_items: orderItems,
      payment_method: 'Prepaid',
      total_discount: 0,
      sub_total: returnItems.reduce((sum: number, item: any) => sum + (item.price * item.quantity), 0),
      length: Math.max(maxLength, 10),
      breadth: Math.max(maxWidth, 10),
      height: Math.max(maxHeight, 5),
      weight: Math.max(totalWeight / 1000, 0.5),
    };

    console.log('Creating ShipRocket return order:', JSON.stringify(returnData, null, 2));

    const { response: createResponse, data: createResult } = await shiprocketFetch(
      `${SHIPROCKET_API_BASE}/orders/create/return`,
      { method: 'POST', body: JSON.stringify(returnData) }
    );

    if (!createResponse.ok) {
      console.error('ShipRocket return order failed:', JSON.stringify(createResult, null, 2));
      return new Response(
        JSON.stringify({ error: 'Unable to create return order. Please contact support.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update return request status if provided
    if (returnRequestId) {
      await supabase
        .from('return_requests')
        .update({ status: 'pickup_scheduled' })
        .eq('id', returnRequestId)
        .eq('user_id', userId);
    }

    return new Response(
      JSON.stringify({
        success: true,
        return_order_id: createResult.order_id,
        shipment_id: createResult.shipment_id,
        awb_code: createResult.awb_code,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('ShipRocket return order error:', error);
    return new Response(
      JSON.stringify({ error: 'Return service temporarily unavailable' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
