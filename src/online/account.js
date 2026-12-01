import { rpc, ApiError } from './api.js';
import { LOCAL_KEY } from '../advent/save.js';

// Das Konto eines Spielers: Name + Passwort, der Spielstand liegt online (src/online/api.js).
//
// Nach dem Einloggen merkt sich der Browser nur einen Schlüssel (Token) – beim nächsten Start ist man
// gleich wieder drin. Auf einem anderen Gerät loggt man sich mit Name und Passwort ein und spielt dort weiter.
//
//   const account = new Account();
//   await account.resume();                 // true, wenn der Browser noch eingeloggt ist
//   await account.login('Anna', 'geheim');   // oder account.register(…)
//   new SaveGame(account.storage);           // Spielstand liest/schreibt über das Konto
//
// Klappt das Speichern gerade nicht (keine Verbindung), bleibt eine Kopie im Browser liegen
// und wird beim nächsten Speichern oder Start nachgeschickt.

const SESSION_KEY = 'detective-joseph:konto';
const mirrorKey = (name) => `detective-joseph:konto:${name.toLowerCase()}`;

export class Account {
  constructor() {
    this.token = null;
    this.name = null;
    this.save = null;   // Spielstand, wie er vom Server kam
    this.sending = null;
    this.queued = null; // Spielstand, der noch geschickt werden muss
    try {
      const stored = JSON.parse(localStorage.getItem(SESSION_KEY));
      if (stored?.token) ({ token: this.token, name: this.name } = stored);
    } catch {
      // nichts gespeichert
    }
  }

  get loggedIn() {
    return Boolean(this.token);
  }

  // Noch eingeloggt? Holt den Spielstand vom Server. Wirft ApiError('offline') ohne Verbindung.
  async resume() {
    if (!this.token) return false;
    try {
      const { name, save } = await rpc('dj_resume', { p_token: this.token });
      this.accept(this.token, name, save);
      return true;
    } catch (error) {
      if (error.code === 'not_logged_in') {
        this.forget();
        return false;
      }
      // Keine Verbindung: mit dem zuletzt bekannten Spielstand dieses Geräts weiterspielen (wird später nachgeschickt)
      const mirror = error.code === 'offline' && readJson(mirrorKey(this.name ?? ''));
      if (mirror?.data?.done) {
        this.save = mirror.data;
        return true;
      }
      throw error;
    }
  }

  async login(name, password) {
    const result = await rpc('dj_login', { p_name: name, p_password: password });
    this.accept(result.token, result.name, result.save);
  }

  // Neues Konto. Wer auf diesem Gerät schon ohne Konto gespielt hat, nimmt den Spielstand mit.
  async register(name, password) {
    const local = readLocal();
    const result = await rpc('dj_register', { p_name: name, p_password: password, p_save: local });
    if (local) localStorage.removeItem(LOCAL_KEY);
    this.accept(result.token, result.name, result.save);
  }

  async logout() {
    const token = this.token;
    this.forget();
    if (token) await rpc('dj_logout', { p_token: token }).catch(() => {});
  }

  accept(token, name, save) {
    this.token = token;
    this.name = name;
    this.save = save && typeof save.done === 'object' ? save : { done: {} };
    // Noch nicht geschickter Spielstand von hier? Der gilt – außer, auf einem anderen Gerät ging es schon weiter.
    const mirror = readJson(mirrorKey(name));
    const count = (data) => Object.keys(data?.done ?? {}).length;
    if (mirror?.dirty && mirror.data?.done && count(mirror.data) >= count(this.save)) {
      this.save = mirror.data;
      this.push(mirror.data);
    } else {
      writeJson(mirrorKey(name), { dirty: false, data: this.save });
    }
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ token, name }));
    } catch {
      // Browser speichert nichts – dann muss man sich beim nächsten Mal neu einloggen
    }
  }

  forget() {
    this.token = null;
    this.name = null;
    this.save = null;
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // egal
    }
  }

  // Speicherort für SaveGame (src/advent/save.js)
  get storage() {
    return {
      load: () => this.save,
      store: (data) => this.push(data),
    };
  }

  // Spielstand schicken – immer nur eine Anfrage gleichzeitig, die neueste gewinnt
  push(data) {
    if (!this.token) return;
    const copy = JSON.parse(JSON.stringify(data));
    writeJson(mirrorKey(this.name), { dirty: true, data: copy });
    this.queued = copy;
    if (!this.sending) this.sending = this.sendQueued();
  }

  async sendQueued() {
    while (this.queued && this.token) {
      const data = this.queued;
      this.queued = null;
      try {
        await rpc('dj_save', { p_token: this.token, p_save: data });
        if (!this.queued) writeJson(mirrorKey(this.name), { dirty: false, data });
      } catch (error) {
        if (error instanceof ApiError && error.code !== 'offline') console.warn('Spielstand nicht gespeichert:', error.code);
        break; // Kopie bleibt im Browser (dirty) und wird später nachgeschickt
      }
    }
    this.sending = null;
  }
}

function readLocal() {
  const data = readJson(LOCAL_KEY);
  return data?.done && Object.keys(data.done).length ? data : null;
}

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Browser speichert nichts
  }
}
