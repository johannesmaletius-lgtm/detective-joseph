import { rpc } from './api.js';

// Spielzeit je Wagen – gezählt wird nur die reine Spielzeit, bis der Wagen zum ersten Mal geschafft ist.
//
// Die Uhr läuft nur, solange ein Wagen offen ist, das Spiel zu sehen ist und jemand etwas tut
// (nach IDLE_LIMIT ohne Maus, Finger oder Taste hält sie an). Wagenübersicht, geschlossenes Fenster,
// anderer Tab: Uhr steht. Wer einen Wagen neu beginnt, spielt mit derselben Uhr weiter.
// Geschaffte Wagen, die man noch einmal spielt, zählen nicht mehr.
//
// Die Sekunden gehen alle FLUSH_EVERY an den Server (public.dj_add_time); was noch nicht angekommen ist,
// liegt im Browser und wird nachgeschickt. Beim Schaffen schreibt public.dj_finish die Zeit fest und
// liefert die Rangliste des Wagens zurück.

const FLUSH_EVERY = 20;    // Sekunden
const IDLE_LIMIT = 10 * 60; // Sekunden ohne Eingabe → Uhr hält an
const pendingKey = (name) => `detective-joseph:zeit:${name.toLowerCase()}`;

export class PlayTime {
  constructor(account) {
    this.account = account;
    this.door = null;
    this.counting = false;
    this.idle = 0;
    this.sinceFlush = 0;
    this.sinceStore = 0;
    this.flushing = false;
    this.state = { pending: {}, unfinished: [] }; // Sekunden je Tür, noch nicht festgeschriebene Türen
  }

  // Nach dem Einloggen: liegen gebliebene Sekunden dieses Spielers laden und nachschicken
  load() {
    this.state = { pending: {}, unfinished: [] };
    if (!this.account.loggedIn) return;
    try {
      const stored = JSON.parse(localStorage.getItem(pendingKey(this.account.name)));
      if (stored?.pending) this.state = { pending: stored.pending, unfinished: stored.unfinished ?? [] };
    } catch {
      // nichts
    }
    this.flush();
  }

  // Wagen beginnt. counts = false, wenn er schon geschafft ist (noch einmal spielen zählt nicht).
  start(door, counts) {
    this.door = door;
    this.counting = counts && this.account.loggedIn;
    this.idle = 0;
  }

  // Wagen verlassen, ohne ihn zu schaffen (z. B. „Zur Wagenübersicht“)
  stop() {
    this.counting = false;
    this.door = null;
    this.flush();
  }

  activity() {
    this.idle = 0;
  }

  // In jedem Bild, solange der Wagen gespielt wird
  tick(dt) {
    if (!this.counting) return;
    this.idle += dt;
    if (this.idle > IDLE_LIMIT) return;
    const pending = this.state.pending;
    pending[this.door] = (pending[this.door] ?? 0) + dt;
    if ((this.sinceStore += dt) > 5) this.store();
    if ((this.sinceFlush += dt) > FLUSH_EVERY) this.flush();
  }

  // Wagen geschafft: Zeit festschreiben (nur beim ersten Mal) und Rangliste holen. null ohne Verbindung.
  async finish(door) {
    const counted = this.counting && this.door === door;
    this.counting = false;
    this.door = null;
    if (!this.account.loggedIn) return null;
    if (!counted) return rpc('dj_ranking', { p_token: this.account.token, p_door: door }).catch(() => null);
    const seconds = this.take(door);
    try {
      return await rpc('dj_finish', { p_token: this.account.token, p_door: door, p_seconds: seconds });
    } catch {
      this.state.pending[door] = (this.state.pending[door] ?? 0) + seconds;
      if (!this.state.unfinished.includes(door)) this.state.unfinished.push(door);
      this.store();
      return null;
    }
  }

  // Ganze Sekunden einer Tür herausnehmen (der Rest bleibt für das nächste Mal)
  take(door) {
    const all = this.state.pending[door] ?? 0;
    const seconds = Math.floor(all);
    this.state.pending[door] = all - seconds;
    return seconds;
  }

  // Alles Liegengebliebene schicken. keepalive: die Seite wird gerade geschlossen.
  async flush({ keepalive = false } = {}) {
    this.sinceFlush = 0;
    if (!this.account.loggedIn || this.flushing) return;
    this.flushing = true;
    const token = this.account.token;
    try {
      for (const key of Object.keys(this.state.pending)) {
        const door = Number(key);
        const seconds = this.take(door);
        if (seconds < 1) continue;
        // höchstens 15 Minuten auf einmal (so prüft es auch der Server)
        for (let rest = seconds; rest > 0; rest -= 900) {
          try {
            await rpc('dj_add_time', { p_token: token, p_door: door, p_seconds: Math.min(rest, 900) }, { keepalive });
          } catch {
            this.state.pending[door] += rest;
            return;
          }
        }
      }
      for (const door of [...this.state.unfinished]) {
        await rpc('dj_finish', { p_token: token, p_door: door, p_seconds: this.take(door) });
        this.state.unfinished = this.state.unfinished.filter((d) => d !== door);
      }
    } catch {
      // später noch einmal
    } finally {
      this.flushing = false;
      this.store();
    }
  }

  store() {
    this.sinceStore = 0;
    if (!this.account.loggedIn) return;
    try {
      localStorage.setItem(pendingKey(this.account.name), JSON.stringify(this.state));
    } catch {
      // nichts
    }
  }
}

// 754 Sekunden → „12:34“, über eine Stunde → „1:02:03“
export function formatTime(seconds) {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const two = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(r)}` : `${m}:${two(r)}`;
}
