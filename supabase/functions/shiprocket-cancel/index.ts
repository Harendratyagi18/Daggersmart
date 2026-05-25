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
    const { orderId, shiprocketOrderIds } = await req.json();

    if (!orderId && !shiprocketOrderIds) {
      return new Response(
        JSON.stringify({ error: 'Order ID or ShipRocket Order IDs are required' }),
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
    let orderIdsToCancel = shiprocketOrderIds;

    if (orderId && !shiprocketOrderIds) {
      const { data: order, error } = await supabase
        .from('orders')
        .select('shiprocket_order_id')
        .eq('id', orderId)
        .eq('user_id', userId)
        .single();

      if (error || !order?.shiprocket_order_id) {
        return new Response(
          JSON.stringify({ error: 'Order not found or not authorized' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      orderIdsToCancel = [parseInt(order.shiprocket_order_id)];
    } else if (shiprocketOrderIds) {
      const { data: orders, error } = await supabase
        .from('orders')
        .select('shiprocket_order_id')
        .eq('user_id', userId)
        .in('shiprocket_order_id', shiprocketOrderIds.map(String));

      if (error) {
        return new Response(
          JSON.stringify({ error: 'Unable to verify order ownership' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const authorizedIds = orders?.map(o => parseInt(o.shiprocket_order_id!)) || [];
      if (authorizedIds.length === 0) {
        return new Response(
          JSON.stringify({ error: 'No authorized orders found' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      orderIdsToCancel = authorizedIds;
    }

    const { response: cancelResponse, data: cancelData } = await shiprocketFetch(
      `${SHIPROCKET_API_BASE}/orders/cancel`,
      { method: 'POST', body: JSON.stringify({ ids: orderIdsToCancel }) }
    );

    if (!cancelResponse.ok) {
      console.error('ShipRocket cancel failed:', JSON.stringify(cancelData, null, 2));
      return new Response(
        JSON.stringify({ error: 'Unable to cancel order. Please contact support.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (orderId) {
      await supabase
        .from('orders')
        .update({ status: 'cancelled' })
        .eq('id', orderId)
        .eq('user_id', userId);
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Order cancelled successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('ShipRocket cancel error:', error);
    return new Response(
      JSON.stringify({ error: 'Cancellation service temporarily unavailable' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
