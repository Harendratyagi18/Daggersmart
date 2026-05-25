// Shared CORS utilities for edge functions

// Get allowed origins from environment or use defaults
export function getAllowedOrigins(): string[] {
  const originsEnv = Deno.env.get('ALLOWED_ORIGINS');
  if (originsEnv) {
    return originsEnv.split(',').map(o => o.trim()).filter(Boolean);
  }
  return [];
}

export function getCorsHeaders(req: Request): Record<string, string> {
  const allowedOrigins = getAllowedOrigins();
  const origin = req.headers.get('origin') || '';
  const isAllowed = allowedOrigins.length === 0 || allowedOrigins.includes(origin);

  return {
    'Access-Control-Allow-Origin': isAllowed ? (origin || '*') : '',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  };
}

// Generic error messages for third-party service failures
export const GENERIC_ERRORS = {
  SHIPPING_SERVICE: 'Shipping service temporarily unavailable',
  PAYMENT_SERVICE: 'Payment service error. Please try again.',
  ORDER_PROCESSING: 'Order processing failed. Please try again.',
  SERVICE_UNAVAILABLE: 'Service temporarily unavailable',
} as const;
