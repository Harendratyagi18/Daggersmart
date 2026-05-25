import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";
import { blitzFetch, BLITZ_API_BASE } from "../_shared/blitz.ts";

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate and authorize admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check admin role
    const { data: roleData } = await supabase.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').maybeSingle();
    if (!roleData) {
      return new Response(JSON.stringify({ error: 'Forbidden: admin role required' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const body = await req.json().catch(() => ({}));
    const { orderId, warehouseId } = body;

    if (!orderId) {
      return new Response(
        JSON.stringify({ error: 'orderId is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch shipping settings from DB
    const { data: dbSettings } = await supabase
      .from('shipping_settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    // Fetch warehouse: use provided warehouseId, or the default warehouse
    let warehouse: any = null;
    if (warehouseId) {
      const { data } = await supabase.from('warehouses').select('*').eq('id', warehouseId).single();
      warehouse = data;
    }
    if (!warehouse) {
      const { data } = await supabase.from('warehouses').select('*').eq('is_default', true).limit(1).maybeSingle();
      warehouse = data;
    }

    const cfg = {
      sellerName: warehouse?.contact_person || dbSettings?.seller_name || Deno.env.get('BLITZ_SELLER_NAME') || 'PetStore',
      sellerAddress: warehouse?.address || dbSettings?.seller_address || Deno.env.get('SELLER_ADDRESS') || 'Primary Warehouse',
      warehouseName: Deno.env.get('BLITZ_WAREHOUSE_NAME') || warehouse?.name || dbSettings?.warehouse_name || 'Primary',
      defaultEmail: dbSettings?.default_email || 'noreply@petstore.com',
      defaultLandmark: dbSettings?.default_landmark || 'Near Main Road',
      defaultAltMobile: dbSettings?.default_alternative_mobile || '',
      l: Number(dbSettings?.default_length) || 20,
      b: Number(dbSettings?.default_breadth) || 15,
      h: Number(dbSettings?.default_height) || 10,
      w: Number(dbSettings?.default_weight) || 0.5,
      fragile: dbSettings?.fragile_default ?? false,
    };

    // Fetch order details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return new Response(
        JSON.stringify({ error: 'Order not found', details: orderError }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const shippingAddress = order.shipping_address as any;

    const { data: { users } } = await supabase.auth.admin.listUsers();
    const orderUser = users?.find((u: any) => u.id === order.user_id);
    const userEmail = orderUser?.email || '';

    const totalWeight = order.order_items.reduce((sum: number, item: any) => {
      return sum + (item.weight || cfg.w) * item.quantity;
    }, 0);

    const volumetricWeight = (cfg.l * cfg.b * cfg.h) / 5000;

    const blitzPayload = {
      warehouseName: cfg.warehouseName,
      sellerName: cfg.sellerName,
      sellerAddress: cfg.sellerAddress,
      dropName: shippingAddress.full_name || '',
      dropAddress: [shippingAddress.address_line1, shippingAddress.address_line2].filter(Boolean).join(', '),
      dropCity: shippingAddress.city || '',
      dropState: shippingAddress.state || '',
      dropEmail: userEmail || shippingAddress.email || cfg.defaultEmail,
      dropMobile: shippingAddress.phone || '',
      dropAlternative_mobile: cfg.defaultAltMobile || shippingAddress.phone || '',
      dropPincode: parseInt(shippingAddress.postal_code, 10) || 0,
      dropLandmark: shippingAddress.landmark || shippingAddress.address_line2 || cfg.defaultLandmark,
      referenceNumber: order.order_number,
      totalTaxes: order.tax_amount || 0,
      totalAmount: order.total_amount,
      fragile: cfg.fragile,
      paymentMode: order.payment_method === 'cod' ? 'COD' : 'Prepaid',
      items: order.order_items.map((item: any) => ({
        sku: `SKU-${item.product_id}`,
        name: item.product_name,
        itemName: item.product_name,
        quantity: item.quantity,
        unitPrice: item.price,
        taxAmount: 0,
        length: cfg.l,
        breadth: cfg.b,
        height: cfg.h,
        weight: item.weight || cfg.w,
      })),
      l: cfg.l,
      b: cfg.b,
      h: cfg.h,
      volumentricWeight: volumetricWeight,
      actualWeight: Math.max(totalWeight, 0.5),
      discountAmount: order.discount_amount || 0,
      shippingCost: order.shipping_amount || 0,
    };

    // Retry with exponential backoff on timeout/network errors
    let response: Response | null = null;
    let data: any = null;
    const maxRetries = 3;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const result = await blitzFetch(`${BLITZ_API_BASE}/orders`, {
          method: 'POST',
          body: JSON.stringify(blitzPayload),
        });
        response = result.response;
        data = result.data;
        break; // Success, exit retry loop
      } catch (fetchErr: any) {
        const isTimeout = fetchErr.message?.includes('timed out') || fetchErr.message?.includes('Connection') || fetchErr.message?.includes('ETIMEDOUT');
        if (isTimeout && attempt < maxRetries - 1) {
          const delay = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
          console.log(`BlitzShipz timeout, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`);
          await new Promise(r => setTimeout(r, delay));
          continue;
        }
        throw fetchErr; // Non-timeout error or last attempt, propagate
      }
    }

    if (!response) {
      return new Response(
        JSON.stringify({ error: 'Service temporarily unavailable', details: 'All retry attempts failed' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!response.ok) {
      console.error('BlitzShipz order creation failed:', JSON.stringify(data, null, 2));
      return new Response(
        JSON.stringify({ error: 'Order creation failed', details: data }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const orderData = data?.data || data;
    const blitzOrderId = orderData?.orderId || orderData?.order_id || orderData?.id || '';
    const awbCode = orderData?.awb_code || orderData?.awb || orderData?.trackingNumber || '';
    const courierName = orderData?.courier_name || orderData?.courier || '';

    // Update order in database with Blitz details
    await supabase
      .from('orders')
      .update({
        shiprocket_order_id: String(blitzOrderId),
        awb_code: awbCode,
        courier_name: courierName,
        status: 'shipped',
      })
      .eq('id', orderId);

    return new Response(
      JSON.stringify({
        success: true,
        blitz_order_id: String(blitzOrderId),
        awb_code: awbCode,
        courier_name: courierName,
        status: 'created',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('BlitzShipz order creation error:', error);
    const msg = error.message || '';
    const isCertError = msg.includes('invalid peer certificate') || msg.includes('certificate') || msg.includes('tls');
    return new Response(
      JSON.stringify({
        error: isCertError
          ? 'BlitzShipz server has an expired SSL certificate. Please contact BlitzShipz support to renew it.'
          : 'Order creation failed',
        details: msg,
      }),
      { status: isCertError ? 502 : 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});