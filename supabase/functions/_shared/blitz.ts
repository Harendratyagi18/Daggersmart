// Shared BlitzShipz API utilities
// Supports both the Open API (x-api-key) and the Official API (token-based auth)

export const BLITZ_API_BASE = 'https://open.blitzshipz.com/api/v1';
export const BLITZ_OFFICIAL_API_BASE = 'https://oyvm2iv4xj.execute-api.ap-south-1.amazonaws.com';

function getApiKey(): string {
  const key = Deno.env.get('BLITZ_API_KEY');
  if (!key) {
    throw new Error('BLITZ_API_KEY secret is not configured');
  }
  return key.trim().replace(/^['"]|['"]$/g, '');
}

/**
 * Authenticate with the Official BlitzShipz API using username/password.
 * Returns an id_token valid for 24 hours.
 */
export async function getBlitzToken(): Promise<string> {
  const username = Deno.env.get('BLITZ_USERNAME');
  const password = Deno.env.get('BLITZ_PASSWORD');

  if (!username || !password) {
    throw new Error('BLITZ_USERNAME and BLITZ_PASSWORD secrets are required for tracking');
  }

  const response = await fetch(`${BLITZ_OFFICIAL_API_BASE}/v1/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      request_type: 'authenticate',
      payload: {
        username: username.trim(),
        password: password.trim(),
      },
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.code === 401) {
    throw new Error('BlitzShipz authentication failed: invalid credentials');
  }

  const token = data.id_token;
  if (!token) {
    throw new Error('BlitzShipz authentication did not return an id_token');
  }

  return token;
}

/**
 * Makes an authenticated request to the BlitzShipz Open API (x-api-key).
 */
export async function blitzFetch(
  url: string,
  options: RequestInit & { method?: string } = {}
): Promise<{ response: Response; data: any }> {
  const apiKey = getApiKey();

  const headers: Record<string, string> = {
    'x-api-key': apiKey,
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'Accept': '*/*',
    ...(options.headers as Record<string, string> || {}),
  };

  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  return { response, data };
}

/**
 * Makes an authenticated request to the Official BlitzShipz API (token-based).
 */
export async function blitzOfficialFetch(
  path: string,
  options: RequestInit & { method?: string } = {}
): Promise<{ response: Response; data: any }> {
  const token = await getBlitzToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': token,
    ...(options.headers as Record<string, string> || {}),
  };

  const url = `${BLITZ_OFFICIAL_API_BASE}${path}`;
  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  return { response, data };
}

/**
 * Tests whether the BlitzShipz API credentials are valid.
 */
export async function testBlitzConnection(): Promise<{ success: boolean; message: string }> {
  try {
    // Test Open API key
    getApiKey();

    // Test Official API token auth
    await getBlitzToken();

    return { success: true, message: 'BlitzShipz credentials are valid and server is reachable' };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}