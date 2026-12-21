// Der 3D-Ausgang nach dem Entgleisen (Wagen 24): ein eigener Wagen, durch den man nur geht und schaut, bis zur Tür.
// Die Seite liegt in `ausgang/index.html` (Quelle: midnight-express/ausgang/) und läuft in einem iframe über dem Spiel.
// Sie meldet per postMessage { ausgang: 'bereit' | 'fertig' | 'fehler' } und versteht { ausgang: 'start' | 'abbruch' }.
// Wichtigste Regel: Geht irgendetwas schief (kein WebAssembly, Seite fehlt, zu langsam, Absturz), läuft das Spiel mit dem
// bisherigen Ende weiter – der Ausgang ist ein Geschenk obendrauf, niemals eine Hürde.

const BASE = './ausgang/index.html';
const WAIT_MS = 12000; // so lange wartet das Spiel auf die Seite, bevor es ohne sie weitermacht
const MAX_PLAY_MS = 300000; // Wächter: so lange darf der Gang höchstens dauern (er selbst braucht eine halbe Minute)
const SHOW_DELAY_MS = 160; // nach „start“ erst abwarten, bis die Seite ihr erstes weißes Bild gemalt hat

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Legt die Seite unsichtbar an, damit sie lädt und backt, während der Spieler noch rätselt.
 * @returns Handle: { state: 'laden'|'bereit'|'fehler', dispose(fadeSeconds?) }
 */
export function preloadAusgang(doc = globalThis.document, base = BASE) {
  const win = doc?.defaultView;
  const handle = {
    state: 'laden',
    grund: '',
    doc,
    win,
    wrap: null,
    frame: null,
    listener: null,
    watchers: new Set(), // Funktionen, die bei jeder neuen Meldung aufgerufen werden
    disposed: false,
    dispose(fade = 0) {
      if (this.disposed) return;
      this.disposed = true;
      if (this.listener) win?.removeEventListener?.('message', this.listener);
      this.listener = null;
      const wrap = this.wrap;
      this.wrap = null;
      this.frame = null;
      if (!wrap) return;
      if (fade > 0) {
        wrap.style.transition = `opacity ${fade}s ease`;
        wrap.style.pointerEvents = 'none';
        wrap.style.opacity = '0';
        setTimeout(() => wrap.remove(), fade * 1000 + 100);
      } else wrap.remove();
    },
  };
  if (!doc?.body || typeof win?.WebAssembly !== 'object') {
    handle.state = 'fehler';
    handle.grund = 'kein WebAssembly';
    return handle;
  }
  try {
    const wrap = doc.createElement('div');
    wrap.setAttribute('aria-hidden', 'true');
    // unsichtbar, aber nicht „display:none“ – sonst würde der Browser die Seite gar nicht erst zeichnen und backen lassen
    wrap.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:2147483000;background:#fff;opacity:0;pointer-events:none;';
    const frame = doc.createElement('iframe');
    frame.setAttribute('title', 'Ausgang');
    frame.setAttribute('tabindex', '-1');
    frame.setAttribute('allow', '');
    frame.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;border:0;background:#000;opacity:0;';
    frame.setAttribute('src', base);
    wrap.appendChild(frame);
    doc.body.appendChild(wrap);
    handle.wrap = wrap;
    handle.frame = frame;
    handle.listener = (ev) => {
      const msg = ev?.data;
      if (!ev || ev.source !== frame.contentWindow || !msg || typeof msg !== 'object' || typeof msg.ausgang !== 'string') return;
      if (msg.ausgang === 'bereit' && handle.state === 'laden') handle.state = 'bereit';
      if (msg.ausgang === 'fehler') {
        handle.state = 'fehler';
        handle.grund = String(msg.grund ?? '');
      }
      for (const watch of [...handle.watchers]) watch(msg.ausgang, msg);
    };
    win.addEventListener('message', handle.listener);
    // Eine Seite, die es nicht gibt (z. B. beim Ausprobieren aus dem Projektordner), meldet sich nie: früh erkennen statt 12 s warten.
    frame.addEventListener?.('load', () => {
      try {
        const inner = frame.contentDocument;
        if (inner && !inner.getElementById('c')) {
          handle.state = 'fehler';
          handle.grund = 'Seite fehlt';
          for (const watch of [...handle.watchers]) watch('fehler', { grund: 'Seite fehlt' });
        }
      } catch (_) {
        /* anderer Ursprung: nichts zu prüfen */
      }
    });
  } catch (error) {
    handle.dispose();
    handle.state = 'fehler';
    handle.grund = String(error?.message ?? error);
  }
  return handle;
}

/**
 * Spielt den Ausgang. Gibt zurück: 'fertig' (die Seite hat zu Weiß geblendet, die Abdeckung bleibt stehen –
 * `handle.dispose(sekunden)` blendet sie dann aus), 'fehler', 'zeit' (Seite wurde nicht rechtzeitig bereit),
 * 'uebersprungen' (skipSignal). Bei allem außer 'fertig' ist die Seite schon wieder entfernt.
 */
export async function playAusgang(handle, { timeoutMs = WAIT_MS, skipSignal, maxPlayMs = MAX_PLAY_MS, showDelayMs = SHOW_DELAY_MS } = {}) {
  if (!handle || handle.disposed || handle.state === 'fehler' || !handle.frame) {
    handle?.dispose?.();
    return 'fehler';
  }
  let settle;
  const outcome = new Promise((resolve) => (settle = resolve));
  let result = null;
  const finish = (value) => {
    if (result) return;
    result = value;
    settle(value);
  };
  const timers = {};
  const watch = (type) => {
    if (type === 'fehler') finish('fehler');
    else if (type === 'fertig') finish('fertig');
  };
  handle.watchers.add(watch);
  const onAbort = () => finish('uebersprungen');
  if (skipSignal?.aborted) onAbort();
  else skipSignal?.addEventListener?.('abort', onAbort, { once: true });

  // Sofort weiß abdecken (kein Aufblitzen des Abteils), dann auf die Seite warten
  const { wrap, frame } = handle;
  if (!result) {
    wrap.style.pointerEvents = 'auto';
    wrap.style.opacity = '1';
  }
  let started = false;
  const start = async () => {
    if (started || result) return;
    started = true;
    clearTimeout(timers.wait);
    frame.contentWindow?.postMessage?.({ ausgang: 'start' }, '*');
    await sleep(showDelayMs);
    if (result) return;
    frame.style.opacity = '1';
    frame.setAttribute('tabindex', '0');
    try { frame.focus?.(); frame.contentWindow?.focus?.(); } catch (_) { /* egal */ }
    timers.play = setTimeout(() => finish('zeit'), maxPlayMs);
  };
  const ready = (type) => { if (type === 'bereit') start(); };
  handle.watchers.add(ready);
  if (handle.state === 'bereit') start();
  else timers.wait = setTimeout(() => { if (!started) finish('zeit'); }, timeoutMs);

  const value = await outcome;
  clearTimeout(timers.wait);
  clearTimeout(timers.play);
  handle.watchers.delete(watch);
  handle.watchers.delete(ready);
  skipSignal?.removeEventListener?.('abort', onAbort);
  if (value !== 'fertig') {
    if (started && value !== 'fehler') frame.contentWindow?.postMessage?.({ ausgang: 'abbruch' }, '*');
    handle.dispose();
  }
  return value;
}
