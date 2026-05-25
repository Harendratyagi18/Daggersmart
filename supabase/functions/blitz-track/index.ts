import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { blitzOfficialFetch } from "../_shared/blitz.ts";

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { orderNumber, awbCode } = body;

    if (!orderNumber && !awbCode) {
      return new Response(
        JSON.stringify({ error: 'Either orderNumber or awbCode is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Official BlitzShipz API: POST /v1/tracking
    const trackPayload = awbCode
      ? { field: 'Shipment', value: awbCode }
      : { field: 'Order', value: orderNumber };

    const { response, data } = await blitzOfficialFetch('/v1/tracking', {
      method: 'POST',
      body: JSON.stringify(trackPayload),
    });

    if (!response.ok || !data.isSuccess) {
      console.error('BlitzShipz tracking failed:', JSON.stringify(data, null, 2));
      return new Response(
        JSON.stringify({ error: 'Tracking failed', details: data.message || data }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = data.result?.[0] || {};
    const trackingEntries = result.tracking || [];
    const activities = trackingEntries.map((a: any) => ({
      date: a.timestamp || '',
      activity: a.shipmentStatus || '',
      location: a.location || '',
    }));

    const latestStatus = trackingEntries[0]?.shipmentStatus || 'Unknown';

    return new Response(
      JSON.stringify({
        success: true,
        current_status: latestStatus,
        etd: result.estimatedDeliveryDate || null,
        courier_name: result.shippingPartner || '',
        awb_code: result.awb || awbCode || '',
        activities,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('BlitzShipz tracking error:', error);
    return new Response(
      JSON.stringify({ error: 'Tracking failed', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});