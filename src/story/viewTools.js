// Werkzeuge für die Bedienung der großen Nahansichten (Tür 23 und 24)

export const clamp = (v) => Math.max(0, Math.min(1, v));
export const ease = (v) => v * v * (3 - 2 * v);

// Kleine Bewegungen: await tween(state, 0.4, (u) => { … u: 0 … 1 … }); braucht state.tweens und runTweens in update
export function tween(state, seconds, move) {
  return new Promise((resolve) => (state.tweens ??= []).push({ age: 0, seconds, move, resolve }));
}
export function runTweens(state, dt) {
  for (const t of state.tweens ?? []) {
    t.age += dt;
    t.move(ease(clamp(t.age / t.seconds)));
  }
  const over = (state.tweens ?? []).filter((t) => t.age >= t.seconds);
  if (over.length) state.tweens = state.tweens.filter((t) => t.age < t.seconds);
  for (const t of over) t.resolve();
}

export const FULL = { opaque: true, backdrop: 1, staysInDark: true, finishFirst: true };

// Ziehen über mehrere Stellen: solange gedrückt ist, zählt jede neue Stelle unter der Maus wie ein Klick
export function dragOver(state, view, touch) {
  if (!state.drag || view.running) return;
  const spot = view.spotAt(view.mouse);
  if (!spot || spot.id === state.lastSpot) return;
  state.lastSpot = spot.id;
  touch(spot, view);
}

// Etwas sagen, ohne dass Klicks inzwischen weiterspielen
export async function pause(view, work) {
  view.running = true;
  try {
    await work();
  } finally {
    view.running = false;
  }
}

// Nehmen und Ablegen: ziehen oder zweimal klicken. Was in der Hand ist, steht in state.hand (Ecke oben links: handAt).
//   ...carry(state, { things, others, put, click })
//   things()  Stellen (Rechtecke) zum Nehmen     others()  Knöpfe und andere Stellen → click(spot, view)
//   put(id, point, view)  abgelegt mit der Ecke oben links bei point; point = null: zurücklegen (Rechtsklick)
export function carry(state, { things, others = () => [], put, click = () => {}, take = () => {} }) {
  const drop = (point, view) => {
    const { id, dx, dy } = state.hand;
    state.hand = null;
    return put(id, point && { x: point.x - dx, y: point.y - dy }, view);
  };
  return {
    spots: () => (state.hand ? [] : [...others(), ...things()]),
    onClick: (spot, view) => {
      if (!things().some((thing) => thing.id === spot.id)) return click(spot, view);
      const { x, y } = view.mouse;
      state.hand = { id: spot.id, dx: x - spot.x, dy: y - spot.y, px: x, py: y };
      take(spot.id, spot);
    },
    onMiss: (point, view) => (state.hand ? drop(point, view) : undefined),
    // Wer nur klickt, behält es in der Hand; wer zieht, legt es beim Loslassen ab
    onRelease: (spot, view, point) => {
      if (state.hand && Math.hypot(point.x - state.hand.px, point.y - state.hand.py) > 14) return drop(point, view);
    },
    onRight: (spot, view) => {
      if (!state.hand) return false;
      drop(null, view);
      return true;
    },
  };
}
export const handAt = (state, mouse) => state.hand && { x: mouse.x - state.hand.dx, y: mouse.y - state.hand.dy };
