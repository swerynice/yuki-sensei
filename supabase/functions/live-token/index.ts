// Turns the group's shared Gemini key into a short-lived, single-use Live API token.
// The real key never reaches the browser. Auth = the app's own session token (username + PIN login).
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const iso = (ms: number) => new Date(Date.now() + ms).toISOString().replace(/\.\d+Z$/, 'Z');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  let token = '';
  try { token = (await req.json()).token; } catch { /* ignore */ }
  if (!/^[0-9a-f-]{36}$/i.test(token || '')) return json({ error: 'session' }, 401);

  const url = Deno.env.get('SUPABASE_URL')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const r = await fetch(`${url}/rest/v1/rpc/_yuki_key_for_session`, {
    method: 'POST',
    headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_token: token }),
  });
  const res = await r.json();
  if (!r.ok) return json({ error: res?.message || 'db error' }, 500);
  if (res.error) return json({ error: res.error }, res.error === 'session' ? 401 : 403);

  const g = await fetch('https://generativelanguage.googleapis.com/v1alpha/auth_tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': res.key },
    // one new session, must start within 5 min; the session itself (with reconnects) may run up to 60 min
    body: JSON.stringify({ uses: 1, newSessionExpireTime: iso(5 * 60_000), expireTime: iso(60 * 60_000) }),
  });
  const t = await g.json();
  if (!g.ok || !t.name) return json({ error: 'Gemini: ' + (t?.error?.message || g.status) }, 502);
  return json({ name: t.name });
});
