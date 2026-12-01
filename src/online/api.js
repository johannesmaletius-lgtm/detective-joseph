// Verbindung zur Online-Datenbank (Supabase, Projekt von Johannes).
//
// Das Spiel ruft nur Funktionen auf (public.dj_*), die Tabellen selbst liegen in einem eigenen Schema
// „detective_joseph“, an das man von außen nicht herankommt. Der Schlüssel unten ist öffentlich
// (Supabase „publishable key“) – er darf im Code stehen.
//
//   await rpc('dj_login', { p_name: 'Anna', p_password: '…' })   → { token, name, save }
//
// Fehler: wirft ApiError mit code = 'name_taken', 'wrong_login', 'not_logged_in', … oder 'offline'.

const URL = 'https://pigismkfbvqqagltmxng.supabase.co/rest/v1/rpc/';
const KEY = 'sb_publishable_XYIAk_SoFkxBC_VYK-qqUg_2DqiFZAL';
const TIMEOUT = 12000;

export class ApiError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

// keepalive: Anfrage läuft weiter, auch wenn die Seite gerade geschlossen wird (Spielzeit nachtragen)
export async function rpc(name, args = {}, { keepalive = false } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  let response;
  try {
    response = await fetch(URL + name, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: controller.signal,
      keepalive,
    });
  } catch {
    throw new ApiError('offline');
  } finally {
    clearTimeout(timer);
  }
  const text = await response.text();
  const body = text ? safeJson(text) : null;
  if (!response.ok) throw new ApiError(body?.message ?? `http_${response.status}`);
  return body;
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
