// Shared ShipRocket utilities - simple auth with 23-hour token cache

export const SHIPROCKET_API_BASE = 'https://apiv2.shiprocket.in/v1/external';

let cachedToken: { token: string; expiresAt: number } | null = null;

export function invalidateToken(): void {
  cachedToken = null;
}

async function loginWithCredentials(): Promise<string> {
  const email = Deno.env.get('SHIPROCKET_EMAIL');
  const password = Deno.env.get('SHIPROCKET_PASSWORD');
  if (!email || !password) {
    throw new Error('SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD are required but not configured.');
  }

  console.log('Logging in to ShipRocket with email/password...');
  const res = await fetch(`${SHIPROCKET_API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.token) {
    console.error('ShipRocket login failed:', res.status, JSON.stringify(data));
    throw new Error(`ShipRocket login failed (${res.status}). Check SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD.`);
  }

  const token = String(data.token).replace(/^Bearer\s+/i, '').trim();
  // Cache for 23 hours (ShipRocket tokens last ~24h)
  cachedToken = { token, expiresAt: Date.now() + 23 * 60 * 60 * 1000 };
  console.log('ShipRocket login successful, token cached for 23 hours');
  return token;
}

export async function getShiprocketAuthToken(): Promise<string> {
  // 1. Return cached token if still valid
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  // 2. Try static env token as fallback (no JWT parsing)
  const envToken = Deno.env.get('SHIPROCKET_API_TOKEN');
  if (envToken) {
    const token = envToken.replace(/^Bearer\s+/i, '').trim();
    if (token.length >= 20) {
      cachedToken = { token, expiresAt: Date.now() + 30 * 60 * 1000 };
      return token;
    }
  }

  // 3. Login with email/password
  return await loginWithCredentials();
}

/**
 * Wrapper around fetch for ShipRocket API calls.
 * Automatically adds auth header and retries once on 401 with a fresh token.
 */
export async function shiprocketFetch(
  url: string,
  options: RequestInit = {}
): Promise<{ response: Response; data: any }> {
  const token = await getShiprocketAuthToken();

  const makeRequest = async (t: string) => {
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${t}`,
      ...(options.headers as Record<string, string> || {}),
    };
    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }
    return fetch(url, { ...options, headers });
  };

  let response = await makeRequest(token);
  let data = await response.json().catch(() => ({}));

  // Retry once on 401/403 with a fresh login token
  if ([401, 403].includes(response.status)) {
    console.log(`ShipRocket ${response.status}, retrying with fresh login...`);
    invalidateToken();
    try {
      const freshToken = await loginWithCredentials();
      response = await makeRequest(freshToken);
      data = await response.json().catch(() => ({}));
    } catch (e) {
      console.error('Fresh login retry failed:', e);
    }
  }

  return { response, data };
}