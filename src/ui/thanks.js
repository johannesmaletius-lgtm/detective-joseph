// Das persönliche Danke von Johannes, ganz am Ende von Wagen 24: nach Abspann und Endkarte, vor der Wagenübersicht.
// Echtes HTML über dem Spielbild (wie das Login-Fenster), damit der Knopf ein normaler Link ist.
//
//   await showThanks({ name: story.game.account.name });  // fertig, wenn der Spieler zurück zur Ringbahn will
//
// Der Name kommt aus dem Spielerkonto und steht nirgends im Code. Aussehen: .thanks in style.css

export const ARCADE_URL = './arcade/'; // Jo Arcade: alle Spiele und Apps (Ordner arcade/)

// ---- Hier steht der Text. Einfach ändern. ----
const TEXT = [
  '24 Tage, 24 Wagen, und du bist bis zum Ende mitgefahren. Das freut mich riesig.',
  'Ich hoffe, du hattest beim Rätseln so viel Spaß wie ich beim Bauen. Frohe Weihnachten!',
];
const SIGNATURE = 'Johannes';

const READY_MS = 900; // so lange reagiert noch nichts, damit ein Doppelklick auf die Endkarte nicht durchrutscht

export function thanksHeading(name) {
  const clean = String(name ?? '').trim();
  return clean ? `Danke, ${clean}.` : 'Danke.';
}

export function showThanks({ name } = {}) {
  const heading = thanksHeading(name);
  const page = document.createElement('section');
  page.className = 'thanks';
  page.setAttribute('aria-label', heading);
  page.tabIndex = -1;
  page.innerHTML = `
    <div class="thanks-light" aria-hidden="true"></div>
    <div class="thanks-letter">
      <h2></h2>
      <div class="thanks-text"></div>
      <p class="thanks-signature"></p>
      <div class="thanks-actions">
        <a class="thanks-main">Meine anderen Spiele und Apps</a>
        <button type="button" class="thanks-back">Zurück zur Ringbahn</button>
      </div>
    </div>
  `;
  const $ = (selector) => page.querySelector(selector);
  $('h2').textContent = heading;
  $('h2').style.setProperty('--letters', heading.length); // lange Namen: kleinere Schrift
  $('.thanks-text').append(...TEXT.map((line) => Object.assign(document.createElement('p'), { textContent: line })));
  $('.thanks-signature').textContent = SIGNATURE;
  $('.thanks-main').href = ARCADE_URL;
  document.querySelector('.stage').append(page);
  page.focus({ preventScroll: true });
  setTimeout(() => page.classList.add('ready'), READY_MS);

  return new Promise((resolve) => {
    $('.thanks-back').addEventListener('click', () => {
      page.remove();
      resolve();
    });
  });
}
