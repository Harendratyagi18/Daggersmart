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
    const { awbCode, shipmentId } = await req.json();

    if (!awbCode && !shipmentId) {
      return new Response(
        JSON.stringify({ error: 'AWB code or Shipment ID is required' }),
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

    // Verify user owns the order
    let orderQuery = supabase
      .from('orders')
      .select('id, user_id, awb_code, shiprocket_shipment_id')
      .eq('user_id', userId);

    if (awbCode) {
      orderQuery = orderQuery.eq('awb_code', awbCode);
    } else if (shipmentId) {
      orderQuery = orderQuery.eq('shiprocket_shipment_id', shipmentId);
    }

    const { data: order, error: orderError } = await orderQuery.maybeSingle();

    if (orderError) {
      return new Response(
        JSON.stringify({ error: 'Unable to verify order ownership' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!order) {
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const trackingUrl = awbCode
      ? `${SHIPROCKET_API_BASE}/courier/track/awb/${awbCode}`
      : `${SHIPROCKET_API_BASE}/courier/track/shipment/${shipmentId}`;

    const { response: trackResponse, data: trackData } = await shiprocketFetch(trackingUrl, { method: 'GET' });

    if (!trackResponse.ok) {
      console.error('ShipRocket tracking failed:', JSON.stringify(trackData, null, 2));
      return new Response(
        JSON.stringify({ error: 'Unable to retrieve tracking information. Please try again.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const tracking = trackData.tracking_data || trackData;
    const activities = tracking.shipment_track_activities || [];
    const currentStatus = tracking.shipment_status || tracking.current_status || 'Unknown';
    const etd = tracking.etd || tracking.edd || null;

    return new Response(
      JSON.stringify({
        success: true,
        current_status: currentStatus,
        etd,
        courier_name: tracking.courier_name,
        awb_code: awbCode || tracking.awb_code,
        activities: activities.map((activity: any) => ({
          date: activity.date,
          activity: activity.activity,
          location: activity.location,
        })),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('ShipRocket tracking error:', error);
    return new Response(
      JSON.stringify({ error: 'Tracking service temporarily unavailable' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
