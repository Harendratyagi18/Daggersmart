import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { shiprocketFetch, SHIPROCKET_API_BASE } from "../_shared/shiprocket.ts";

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();

    const pickupPincode = body.pickupPincode || body.pickup_postcode;
    const deliveryPincode = body.deliveryPincode || body.delivery_postcode;
    const weight = body.weight || 0.5;
    const cod = body.cod === true || body.cod === 1 || body.cod === '1';

    if (!pickupPincode || !deliveryPincode) {
      return new Response(
        JSON.stringify({ error: 'Pickup and delivery pincodes are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const pincodeRegex = /^\d{6}$/;
    if (!pincodeRegex.test(String(pickupPincode)) || !pincodeRegex.test(String(deliveryPincode))) {
      return new Response(
        JSON.stringify({ error: 'Pincodes must be 6 digits' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const params = new URLSearchParams({
      pickup_postcode: pickupPincode.toString(),
      delivery_postcode: deliveryPincode.toString(),
      weight: (weight || 0.5).toString(),
      cod: cod ? '1' : '0',
    });

    const { response: serviceResponse, data: serviceData } = await shiprocketFetch(
      `${SHIPROCKET_API_BASE}/courier/serviceability/?${params}`,
      { method: 'GET' }
    );

    if (!serviceResponse.ok) {
      console.error('ShipRocket serviceability check failed:', JSON.stringify(serviceData, null, 2));
      return new Response(
        JSON.stringify({ error: 'Unable to check delivery availability. Please try again.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const couriers = serviceData.data?.available_courier_companies || [];
    const isServiceable = couriers.length > 0;

    let fastestCourier = null;
    let cheapestCourier = null;

    if (couriers.length > 0) {
      fastestCourier = couriers.reduce((prev: any, curr: any) =>
        (curr.estimated_delivery_days || 999) < (prev.estimated_delivery_days || 999) ? curr : prev
      );
      cheapestCourier = couriers.reduce((prev: any, curr: any) =>
        (curr.rate || 999) < (prev.rate || 999) ? curr : prev
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        is_serviceable: isServiceable,
        courier_count: couriers.length,
        fastest_option: fastestCourier ? {
          name: fastestCourier.courier_name,
          estimated_days: fastestCourier.estimated_delivery_days,
          rate: fastestCourier.rate,
        } : null,
        cheapest_option: cheapestCourier ? {
          name: cheapestCourier.courier_name,
          rate: cheapestCourier.rate,
          estimated_days: cheapestCourier.estimated_delivery_days,
        } : null,
        all_options: couriers.map((c: any) => ({
          id: c.courier_company_id,
          name: c.courier_name,
          rate: c.rate,
          estimated_days: c.estimated_delivery_days,
          cod: c.cod,
        })),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('ShipRocket serviceability error:', error);
    return new Response(
      JSON.stringify({ error: 'Shipping service temporarily unavailable' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
