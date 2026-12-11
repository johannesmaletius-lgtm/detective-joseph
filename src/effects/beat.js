// Effekte im Takt der Wagen-Musik (Wagen 21, 22). Die Schläge kommen vorab aus librosa
// (python3 tools/takt-musik.py N → assets/music/wagen-NN-takt.json), die Stelle im Stück aus Music.position.
//
//   const beat = new Beat(22);
//   beat.update(dt, story.game.music, { onPuff: () => … });   // in jedem Bild
//   beat.glow                                                  // 0 … 1: springt bei jedem Schlag hoch, klingt ab
//
// Ohne Musik (stumm geschaltet, noch nicht gestartet) passiert nichts.

export class Beat {
  constructor(door) {
    this.file = `assets/music/wagen-${String(door).padStart(2, '0')}-takt.json`;
    this.data = null;
    this.loading = null;
    this.reset();
  }

  load() {
    this.loading ??= fetch(this.file)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { this.data = data; })
      .catch(() => {});
    return this.loading;
  }

  reset() {
    this.last = null;
    this.glow = 0;
  }

  update(dt, music, { onPuff } = {}) {
    this.glow = Math.max(0, this.glow - dt * 2.4);
    const now = music?.position;
    if (!this.data || now === null || now === undefined) return;
    const last = this.last;
    this.last = now;
    if (last === null) return;
    const passed = (t) => (now >= last ? t > last && t <= now : t > last || t <= now); // auch über das Schleifenende
    const i = this.data.beats.findIndex(passed);
    if (i >= 0) this.glow = Math.max(this.glow, 0.35 + 0.65 * (this.data.pulse[i] ?? 0.5));
    if (onPuff && this.data.puffs.some(passed)) onPuff();
  }
}
