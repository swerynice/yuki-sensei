import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

async function rpc(name, args = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.message || `Serverfehler (${res.status})`);
  if (body && body.error) {
    if (body.error === 'session') {
      localStorage.removeItem('yuki_token');
      throw Object.assign(new Error('Bitte neu einloggen'), { session: true });
    }
    throw new Error(body.error);
  }
  return body;
}

const token = () => localStorage.getItem('yuki_token');

export const api = {
  hasToken: () => !!token(),
  async register(username, pin, name) {
    const r = await rpc('yuki_register', { p_username: username, p_pin: pin, p_name: name });
    localStorage.setItem('yuki_token', r.token);
    return r.profile;
  },
  async login(username, pin) {
    const r = await rpc('yuki_login', { p_username: username, p_pin: pin });
    localStorage.setItem('yuki_token', r.token);
    return r.profile;
  },
  me: () => rpc('yuki_me', { p_token: token() }),
  save: (data) => rpc('yuki_save', { p_token: token(), p_data: data }),
  settings: (name, key) => rpc('yuki_settings', { p_token: token(), p_display_name: name, p_gemini_key: key }),
  addRecap: (title, html) => rpc('yuki_add_recap', { p_token: token(), p_title: title, p_html: html }),
  recaps: () => rpc('yuki_recaps', { p_token: token() }),
  recap: (id) => rpc('yuki_recap', { p_token: token(), p_id: id }),
  leaderboard: () => rpc('yuki_leaderboard'),
  shareKey: (enable) => rpc('yuki_share_key', { p_token: token(), p_enable: enable }),
  async liveToken() {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/live-token`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: token() }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.name) throw new Error(body.error === 'session' ? 'Bitte neu einloggen' : body.error || 'Token-Fehler');
    return body.name;
  },
  async logout() {
    try { await rpc('yuki_logout', { p_token: token() }); } catch {}
    localStorage.removeItem('yuki_token');
  },
};
