// The fun sounds: presses, right answers, wins and the villagers' cheers. Everything here can be switched off by the player, and then only
// the voices and the bells are left, because the games need those.
// Three rules keep them out of the way of the memory games:
//   1. They never cover a voice. Before anything to listen to they fade away, and only then does the voice begin (see Sound.whole).
//   2. The check-up has none, so it stays the same for everybody. While bells are played back, presses make a sound without a note.
//   3. Nothing sounds like losing. A wrong answer gets a soft, low knock, and "I don’t remember" the same tap as any button.
// The music is worked out here, note by note. The cheers are in audio/fun.mp3 (tools/make-cheers.py).
(function (root) {
  // Five notes that always sound well together, going up from the C above middle C.
  const STEPS = [0, 2, 4, 7, 9], note = (n) => 523.25 * Math.pow(2, (STEPS[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
  // What each instrument is made of: parts of [pitch against the note, how loud, seconds until it is almost gone].
  const MADE = {
    marimba: [[1, 1, 0.3], [3.93, 0.3, 0.09], [9.2, 0.1, 0.03]],
    kalimba: [[1, 1, 0.42], [2, 0.12, 0.25], [5.4, 0.22, 0.1], [6.9, 0.08, 0.06]],
    harp: [[1, 1, 0.5], [2, 0.5, 0.34], [3, 0.28, 0.24], [4, 0.14, 0.16], [5, 0.08, 0.1]],
    glass: [[1, 1, 0.55], [2.76, 0.3, 0.3], [5.4, 0.1, 0.14]],
    pluck: [[1, 1, 0.34], [2, 0.34, 0.2], [3.01, 0.16, 0.12]],
    wood: [[1, 1, 0.07], [2.57, 0.5, 0.045], [4.2, 0.2, 0.03]],
  };
  // The sound that belongs to each place. Anywhere else it is the pluck.
  const PLACE = { green: 'marimba', market: 'kalimba', inn: 'harp', dock: 'drop', bell: 'block', lookout: 'glass', walk: 'marimba', ten: 'harp' };

  // One sound, as numbers from -1 to 1. `rate` is how many of them make a second.
  function draw(rate, seconds, fn) { const x = new Float32Array(Math.ceil(rate * seconds)); fn(x); const n = Math.min(x.length, Math.round(rate * 0.012)); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; }
  function strike(x, rate, at, f, made, loud) {
    const from = Math.round(at * rate);
    for (const [k, a, d] of MADE[made]) {
      if (f * k > rate * 0.45) continue; const w = (2 * Math.PI * f * k) / rate, fall = Math.exp(-5.2 / (d * rate)), rise = Math.max(1, rate * 0.0025); let g = a * loud;
      for (let i = from, n = 0; i < x.length && g > 1e-5; i++, n++) { x[i] += Math.sin(w * n) * g * Math.min(1, n / rise); g *= fall; }
    }
  }
  // A drop of water: a short note that slides up.
  function drop(x, rate, at, f, loud) { let turn = 0; const from = Math.round(at * rate), len = Math.round(rate * 0.12); for (let n = 0; n < len && from + n < x.length; n++) { const t = n / len; turn += (2 * Math.PI * f * (0.62 + 0.95 * t * t)) / rate; x[from + n] += Math.sin(turn) * loud * Math.min(1, n / (rate * 0.003)) * Math.pow(1 - t, 1.6); } }
  // A swish, such as a card that is turned.
  function swish(x, rate, at, len, loud) { let a = 0, b = 0, seed = 7; const h = 48000 / rate; const from = Math.round(at * rate), N = Math.round(rate * len); for (let n = 0; n < N && from + n < x.length; n++) { seed = (seed * 16807) % 2147483647; const r = seed / 1073741823.5 - 1, t = n / N, k = (0.08 + 0.14 * t) * h; a += k * (r - a); b += 0.04 * h * (a - b); x[from + n] += (a - b) * loud * Math.pow(Math.sin(Math.PI * t), 1.5); } }

  // `n` is how far up the ladder: presses climb it while a game goes on, and right answers climb it while they follow each other.
  const MAKE = {
    // Presses
    tap: (r, n) => draw(r, 0.09, (x) => strike(x, r, 0, [430, 455, 405][n % 3], 'wood', 0.34)),
    go: (r, n, where) => draw(r, 0.45, (x) => {
      const m = PLACE[where] || 'pluck', a = note(n % 5), b = note((n % 5) + 2);
      if (m === 'drop') { drop(x, r, 0, a, 0.3); drop(x, r, 0.09, b, 0.32); } else if (m === 'block') { strike(x, r, 0, 520, 'wood', 0.36); strike(x, r, 0.08, 690, 'wood', 0.36); } else { strike(x, r, 0, a, m, 0.2); strike(x, r, 0.075, b, m, 0.24); }
    }),
    back: (r) => draw(r, 0.2, (x) => { strike(x, r, 0, 440, 'marimba', 0.2); strike(x, r, 0.07, 330, 'marimba', 0.2); }),
    flip: (r) => draw(r, 0.1, (x) => { swish(x, r, 0, 0.09, 0.9); strike(x, r, 0.055, 640, 'wood', 0.1); }),
    pop: (r, n) => draw(r, 0.18, (x) => { drop(x, r, 0, [620, 700, 560][n % 3], 0.34); strike(x, r, 0.045, [930, 1050, 840][n % 3], 'marimba', 0.1); }),
    // Answers. The third right one in a row brings a sparkle, and more follow.
    good: (r, n) => draw(r, 0.75, (x) => { const k = Math.min(n, 5); strike(x, r, 0, note(k - 1), 'marimba', 0.2); strike(x, r, 0.1, note(k + 1), 'kalimba', 0.22); for (let i = 0; i < Math.min(4, Math.max(0, n - 1)); i++) strike(x, r, 0.2 + i * 0.06, note(k + 2 + i), 'glass', 0.07); }),
    soft: (r) => draw(r, 0.3, (x) => { strike(x, r, 0, 262, 'marimba', 0.2); strike(x, r, 0.1, 220, 'marimba', 0.15); }),
    // The end of a visit, coins paid, a new building, a new level, and the way onto the island.
    win: (r) => draw(r, 1.1, (x) => { [0, 2, 3, 5].forEach((k, i) => strike(x, r, i * 0.085, note(k), 'kalimba', 0.17)); [0, 2, 3].forEach((k) => strike(x, r, 0.34, note(k) / 2, 'harp', 0.09)); [7, 8, 10].forEach((k, i) => strike(x, r, 0.36 + i * 0.07, note(k) / 2, 'glass', 0.07)); }),
    lamp: (r, n) => draw(r, 0.6, (x) => { strike(x, r, 0, note(n) * 0.84, 'glass', 0.12); strike(x, r, 0, note(n) * 0.42, 'harp', 0.06); }),
    calm: (r) => draw(r, 0.9, (x) => { strike(x, r, 0, note(0) / 2, 'harp', 0.15); strike(x, r, 0.16, note(2) / 2, 'harp', 0.15); strike(x, r, 0.32, note(3) / 2, 'harp', 0.15); }),
    coins: (r) => draw(r, 0.7, (x) => [6, 8, 7, 9, 8, 10].forEach((k, i) => strike(x, r, i * 0.07 + (i % 2) * 0.012, note(k) / 1.5, 'glass', 0.08))),
    build: (r) => draw(r, 1.3, (x) => { [0, 0.16, 0.32].forEach((t) => { strike(x, r, t, 300, 'wood', 0.4); strike(x, r, t, 820, 'wood', 0.1); }); [0, 2, 4, 5, 7].forEach((k, i) => strike(x, r, 0.5 + i * 0.07, note(k), 'kalimba', 0.14)); }),
    level: (r) => draw(r, 1.7, (x) => { [[0, 0], [0.14, 0], [0.28, 2], [0.42, 3]].forEach(([t, k]) => strike(x, r, t, note(k), 'kalimba', 0.2)); [0, 2, 3, 5].forEach((k) => strike(x, r, 0.62, note(k), 'harp', 0.1)); [0, 3].forEach((k) => strike(x, r, 0.62, note(k) / 2, 'harp', 0.12)); [7, 8, 10, 9].forEach((k, i) => strike(x, r, 0.72 + i * 0.09, note(k) / 1.5, 'glass', 0.06)); }),
    open: (r) => draw(r, 1.4, (x) => [-5, -3, -2, 0, 2, 3, 5].forEach((k, i) => strike(x, r, i * 0.075, note(k), 'harp', 0.11))),
  };
  // Where each cheer starts in the recording, by number, and which ones fit.
  const SLOT = 2, LONG = 1.8, CHEERS = { yay: 0, yee: 1, yeah: 2, yay2: 3, yeah2: 4, hooray: 5 }, SMALL = ['yay', 'yee', 'yeah', 'yay2', 'yeah2'];

  // What a button sounds like, from what it is. Nothing at all for the microphone, and for buttons whose game makes the sound itself.
  function kind(b) {
    const d = b.dataset, has = (s) => !!b.closest(s);
    if (d.mic !== undefined || d.v === 'mic' || has('.bells') || has('#lamps') || has('#check')) return '';
    if (b.classList.contains('card')) return 'flip';
    if (d.leave !== undefined || ['back', 'skip', 'no'].includes(d.v)) return 'back';
    return b.classList.contains('go') || b.classList.contains('nextup') || d.go !== undefined ? 'go' : 'tap';
  }

  const Fun = { MAKE, CHEERS, SMALL, SLOT, LONG, PLACE, kind, note };
  root.Fun = Fun;
  if (typeof module !== 'undefined' && module.exports) module.exports = Fun;
})(typeof window !== 'undefined' ? window : globalThis);
