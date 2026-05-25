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
    const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

    const { data: roleData } = await supabaseAdmin.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').maybeSingle();
    if (!roleData) {
      return new Response(JSON.stringify({ error: 'Forbidden: admin role required' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const body = await req.json().catch(() => ({}));
    const { orderId, blitzOrderId } = body;

    if (!orderId && !blitzOrderId) {
      return new Response(
        JSON.stringify({ error: 'Either orderId or blitzOrderId is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let orderIdToCancel = blitzOrderId;

    if (orderId && !blitzOrderId) {
      const { data: order } = await supabaseAdmin
        .from('orders')
        .select('shiprocket_order_id')
        .eq('id', orderId)
        .single();

      if (!order?.shiprocket_order_id) {
        return new Response(
          JSON.stringify({ error: 'No BlitzShipz order found for this order' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      orderIdToCancel = order.shiprocket_order_id;
    }

    const { response, data } = await blitzFetch(`${BLITZ_API_BASE}/orders/open/cancel/${orderIdToCancel}`, {
      method: 'POST',
    });

    if (!response.ok) {
      console.error('BlitzShipz order cancellation failed:', JSON.stringify(data, null, 2));
      return new Response(
        JSON.stringify({ error: 'Cancellation failed', details: data }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (orderId) {
      await supabaseAdmin
        .from('orders')
        .update({ status: 'cancelled' })
        .eq('id', orderId);
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Order cancelled successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('BlitzShipz order cancellation error:', error);

    const msg = error.message || '';
    const lower = msg.toLowerCase();
    if (lower.includes('certificate') || lower.includes('tls') || lower.includes('invalid peer')) {
      return new Response(
        JSON.stringify({ error: 'BlitzShipz server has an expired SSL certificate. Please contact BlitzShipz support to renew it.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Cancellation failed', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
