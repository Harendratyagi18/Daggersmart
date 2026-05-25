import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { shiprocketFetch, SHIPROCKET_API_BASE } from "../_shared/shiprocket.ts";

const requestSchema = z.object({
  orderId: z.string().uuid(),
  pickupLocation: z.string().max(100).optional().default('Primary'),
});

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const rawBody = await req.json();
    const parseResult = requestSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return new Response(
        JSON.stringify({ error: 'Invalid request data', details: parseResult.error.errors }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { orderId, pickupLocation } = parseResult.data;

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

    // Fetch order details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch product details for weight/dimensions
    const productIds = order.order_items.map((item: any) => item.product_id);
    const { data: products } = await supabase
      .from('products')
      .select('id, weight, length, width, height')
      .in('id', productIds);

    const productMap = new Map(products?.map(p => [p.id, p]) || []);

    let totalWeight = 0;
    let maxLength = 0, maxWidth = 0, maxHeight = 0;

    order.order_items.forEach((item: any) => {
      const product = productMap.get(item.product_id);
      if (product) {
        totalWeight += (product.weight || 500) * item.quantity;
        maxLength = Math.max(maxLength, product.length || 20);
        maxWidth = Math.max(maxWidth, product.width || 15);
        maxHeight = Math.max(maxHeight, product.height || 10);
      }
    });

    const shippingAddress = order.shipping_address as any;
    if (!shippingAddress?.full_name || !shippingAddress?.phone || !shippingAddress?.address_line1) {
      return new Response(
        JSON.stringify({ error: 'Invalid shipping address in order' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const orderItems = order.order_items.map((item: any) => ({
      name: String(item.product_name).substring(0, 200),
      sku: `SKU-${item.product_id}`,
      units: Math.min(item.quantity, 999),
      selling_price: Math.max(0, item.price),
      discount: 0,
      tax: 0,
      hsn: '',
    }));

    const shipmentData = {
      order_id: order.order_number,
      order_date: new Date(order.created_at).toISOString().split('T')[0],
      pickup_location: pickupLocation,
      channel_id: '',
      comment: '',
      billing_customer_name: String(shippingAddress.full_name).split(' ')[0].substring(0, 50),
      billing_last_name: String(shippingAddress.full_name).split(' ').slice(1).join(' ').substring(0, 50) || '',
      billing_address: String(shippingAddress.address_line1).substring(0, 500),
      billing_address_2: String(shippingAddress.address_line2 || '').substring(0, 500),
      billing_city: String(shippingAddress.city).substring(0, 100),
      billing_pincode: String(shippingAddress.postal_code).replace(/\D/g, '').substring(0, 10),
      billing_state: String(shippingAddress.state).substring(0, 100),
      billing_country: String(shippingAddress.country || 'India').substring(0, 100),
      billing_email: '',
      billing_phone: String(shippingAddress.phone).replace(/\D/g, '').slice(-10),
      shipping_is_billing: true,
      order_items: orderItems,
      payment_method: order.payment_status === 'paid' ? 'Prepaid' : 'COD',
      shipping_charges: 0,
      giftwrap_charges: 0,
      transaction_charges: 0,
      total_discount: 0,
      sub_total: Math.max(0, order.total_amount),
      length: Math.max(maxLength, 10),
      breadth: Math.max(maxWidth, 10),
      height: Math.max(maxHeight, 5),
      weight: Math.max(totalWeight / 1000, 0.5),
    };

    console.log('Creating ShipRocket order:', JSON.stringify(shipmentData, null, 2));

    const { response: createResponse, data: createData } = await shiprocketFetch(
      `${SHIPROCKET_API_BASE}/orders/create/adhoc`,
      { method: 'POST', body: JSON.stringify(shipmentData) }
    );

    if (!createResponse.ok) {
      console.error('ShipRocket create order failed:', JSON.stringify(createData, null, 2));
      return new Response(
        JSON.stringify({ error: 'Failed to create shipment: ' + (createData?.message || 'Unknown error') }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('ShipRocket order created:', createData);

    const { error: updateError } = await supabase
      .from('orders')
      .update({
        shiprocket_order_id: createData.order_id?.toString(),
        shiprocket_shipment_id: createData.shipment_id?.toString(),
        awb_code: createData.awb_code || null,
        courier_company_id: createData.courier_company_id || null,
        courier_name: createData.courier_name || null,
        tracking_number: createData.awb_code || null,
        status: 'processing',
      })
      .eq('id', orderId);

    if (updateError) {
      console.error('Failed to update order with ShipRocket details:', updateError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        shiprocket_order_id: createData.order_id,
        shipment_id: createData.shipment_id,
        awb_code: createData.awb_code,
        courier_name: createData.courier_name,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('ShipRocket create order error:', error);
    return new Response(
      JSON.stringify({ error: 'Shipping service temporarily unavailable' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
