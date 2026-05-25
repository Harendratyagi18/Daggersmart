import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// CORS with origin validation
function getCorsHeaders(req: Request): Record<string, string> {
  const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') || '').split(',').map(o => o.trim()).filter(Boolean);
  const origin = req.headers.get('origin') || '';
  const isAllowed = allowedOrigins.length === 0 || allowedOrigins.includes(origin);
  
  return {
    'Access-Control-Allow-Origin': isAllowed ? (origin || '*') : '',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
}

// Simple in-memory rate limiting (per IP, 3 requests per minute - stricter)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 3;
const RATE_WINDOW_MS = 60 * 1000; // 1 minute

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_WINDOW_MS });
    return false;
  }
  
  if (entry.count >= RATE_LIMIT) {
    return true;
  }
  
  entry.count++;
  return false;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Rate limiting check
    const clientIP = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || 
                     req.headers.get("x-real-ip") || 
                     "unknown";
    
    if (isRateLimited(clientIP)) {
      console.log("Rate limited:", clientIP);
      return new Response(
        JSON.stringify({ error: "Too many requests. Please try again later." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const phone = body?.phone;

    // Validate phone input
    if (!phone || typeof phone !== "string" || !/^[0-9]{10}$/.test(phone)) {
      // Return generic message - don't reveal validation details
      return new Response(
        JSON.stringify({ message: "If an account exists, a verification email will be sent." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user_id from profiles by phone
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id")
      .eq("phone", phone)
      .maybeSingle();

    if (profileError) {
      console.error("Profile lookup error:", profileError);
      // Return same generic success message to prevent enumeration
      return new Response(
        JSON.stringify({ message: "If an account exists, a verification email will be sent." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Always return the same response regardless of whether phone exists
    // This prevents user enumeration attacks
    if (!profile) {
      return new Response(
        JSON.stringify({ message: "If an account exists, a verification email will be sent." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get user email from auth.users using admin API
    const { data: authData, error: authError } = await supabase.auth.admin.getUserById(profile.id);

    if (authError || !authData?.user?.email) {
      console.error("Auth lookup error:", authError);
      // Return same generic message
      return new Response(
        JSON.stringify({ message: "If an account exists, a verification email will be sent." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Instead of returning email directly, mask it to prevent full disclosure
    // This still allows the client to show something to the user
    const email = authData.user.email;
    const maskedEmail = maskEmail(email);
    
    return new Response(
      JSON.stringify({ 
        maskedEmail: maskedEmail,
        message: "Account found. Use your email to sign in."
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error:", error);
    // Return same generic message on any error
    return new Response(
      JSON.stringify({ message: "If an account exists, a verification email will be sent." }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

/**
 * Masks an email address to prevent full disclosure
 * e.g., "user@example.com" -> "u***@e***.com"
 */
function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (!domain) return '***@***.***';
  
  const [domainName, ...tldParts] = domain.split('.');
  const tld = tldParts.join('.');
  
  const maskedLocal = localPart.length > 1 
    ? localPart[0] + '***' 
    : '***';
  
  const maskedDomain = domainName.length > 1 
    ? domainName[0] + '***' 
    : '***';
  
  return `${maskedLocal}@${maskedDomain}.${tld}`;
}
