import { isBadName } from './nameFilter.js';

// Das Fenster „Wer spielt?“: Einloggen mit Name + Passwort oder ein neues Konto anlegen.
// Ein echtes HTML-Formular über dem Spielbild (Tastatur auf dem iPad, Passwort-Manager des Browsers).
//
//   const result = await showLoginForm(account, { offlineAllowed });  // 'online' oder 'offline' (ohne Konto spielen)
//
// Aussehen: .login in style.css

const MESSAGES = {
  name_taken: 'Diesen Namen gibt es schon. Such dir einen anderen aus – oder log dich ein.',
  wrong_login: 'Name oder Passwort stimmt nicht.',
  name_length: 'Der Name braucht 2 bis 20 Zeichen.',
  name_bad: 'Diesen Namen kann man nicht nehmen. Such dir bitte einen anderen aus.',
  password_length: 'Das Passwort braucht mindestens 4 Zeichen.',
  mismatch: 'Die beiden Passwörter sind nicht gleich.',
  offline: 'Keine Verbindung zum Server. Ist das Internet an?',
};

export function showLoginForm(account, { message = '' } = {}) {
  const form = document.createElement('form');
  form.className = 'login';
  form.autocomplete = 'on';
  form.innerHTML = `
    <h2>Wer spielt?</h2>
    <p class="login-text"></p>
    <label>Name <input name="name" autocomplete="username" maxlength="20" autocapitalize="words" spellcheck="false" required></label>
    <label>Passwort <input name="password" type="password" autocomplete="current-password" maxlength="72" required></label>
    <label class="login-repeat" hidden>Passwort wiederholen <input name="repeat" type="password" autocomplete="new-password" maxlength="72"></label>
    <p class="login-error" role="alert"></p>
    <button type="submit" class="login-main"></button>
    <button type="button" class="login-switch"></button>
    <button type="button" class="login-offline" hidden>Ohne Konto spielen (nur auf diesem Gerät, ohne Zeiten)</button>
  `;
  const $ = (selector) => form.querySelector(selector);
  const fields = { name: $('[name=name]'), password: $('[name=password]'), repeat: $('[name=repeat]') };
  let register = false;
  let busy = false;

  const showMode = () => {
    $('.login-text').textContent = register
      ? 'Denk dir einen Namen und ein Passwort aus. Gut merken – damit spielst du auf jedem Gerät weiter.'
      : 'Mit deinem Namen und Passwort geht es dort weiter, wo du aufgehört hast – auf jedem Gerät.';
    $('.login-main').textContent = register ? 'Konto anlegen' : 'Einloggen';
    $('.login-switch').textContent = register ? 'Ich habe schon ein Konto' : 'Neu hier? Konto anlegen';
    $('.login-repeat').hidden = !register;
    fields.repeat.required = register;
    fields.password.autocomplete = register ? 'new-password' : 'current-password';
    showError('');
  };
  const showError = (code) => {
    $('.login-error').textContent = MESSAGES[code] ?? (code ? 'Das hat nicht geklappt. Bitte noch einmal versuchen.' : '');
    if (code === 'offline') $('.login-offline').hidden = false;
  };

  showMode();
  if (message) showError(message);
  document.querySelector('.stage').append(form);
  setTimeout(() => fields.name.focus(), 50);

  return new Promise((resolve) => {
    const done = (result) => {
      form.remove();
      resolve(result);
    };
    $('.login-switch').addEventListener('click', () => {
      register = !register;
      showMode();
    });
    $('.login-offline').addEventListener('click', () => done('offline'));
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (busy) return;
      const name = fields.name.value.trim();
      const password = fields.password.value;
      if (name.length < 2) return showError('name_length');
      if (password.length < 4) return showError('password_length');
      if (register && password !== fields.repeat.value) return showError('mismatch');
      if (register && isBadName(name)) return showError('name_bad');
      busy = true;
      form.classList.add('busy');
      showError('');
      try {
        if (register) await account.register(name, password);
        else await account.login(name, password);
        done('online');
      } catch (error) {
        showError(error.code);
      } finally {
        busy = false;
        form.classList.remove('busy');
      }
    });
  });
}
