import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { invalidateToken, getShiprocketAuthToken } from "../_shared/shiprocket.ts";

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Force fresh login to validate credentials
    invalidateToken();
    const token = await getShiprocketAuthToken();

    if (!token) {
      return new Response(
        JSON.stringify({ error: 'ShipRocket authentication failed. Check SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, message: 'ShipRocket credentials are valid' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('ShipRocket auth test error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Authentication test failed' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});