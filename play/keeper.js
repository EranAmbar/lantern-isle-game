// Keeps the sound alive on phones.
// A call, another app or the control panel can take the sound away from a page. On an iPhone the page may then get back a sound card that
// says "running" while its clock stands still (webkit.org bugs 263627, 276016 and 276687), and nothing is heard until the page is opened again.
// So the clock decides here, not what the sound card says about itself. The steps go from gentle to strong:
//   1. resume    2. suspend, then resume    3. a new sound card, which needs a touch
// The silent switch and the volume cannot be read by a page. Asking the player is the only way, and that is in ears.js.
(function (root) {
  function Keeper(env) {
    const nap = env.nap || ((ms) => new Promise((r) => setTimeout(r, ms))), now = env.now || (() => performance.now()), soon = (p) => Promise.race([Promise.resolve(p).catch(() => {}), nap(300)]);
    let ctx = null, job = null, mine = false, away = false, mic = false, off = false, mark = null;
    const K = {
      cuts: 0, // goes up each time something may have been missed: the sound was lost, or the page was left
      lost: false,
      get ctx() { return ctx; }, get off() { return off; }, get away() { return away; },
      // A new sound card. Has to run inside a touch, or a phone keeps it silent.
      fresh() {
        const old = ctx, c = ctx = env.make(); mark = null; if (old) { old.onstatechange = null; K.cuts++; try { soon(old.close()); } catch (e) { /* already closed */ } }
        c.onstatechange = () => { if (c === ctx && !mine && !mic && !away && !off && c.state !== 'running') { K.cuts++; K.mend(); } };
        env.onnew(c); env.session(false); soon(c.resume()); return c;
      },
      async ticking(ms) { const c = ctx, t = c.currentTime, end = now() + ms; while (now() < end) { await nap(30); if (c !== ctx) return false; if (c.state === 'running' && c.currentTime > t) return true; } return false; },
      // Resolves with true once the clock moves. While it does not, it keeps trying, because a phone call may end at any time.
      mend() {
        return job || (job = (async () => {
          const tell = (lost) => { if (K.lost !== lost) { K.lost = lost; env.onchange(lost); } };
          await null; // so that `job` is set before it can be cleared
          try {
            for (let i = 0; ; i++) {
              if (!ctx || mic || away || off) return !off;
              if (await K.ticking(i ? 400 : 250)) { tell(false); return true; }
              if (away || mic || off) continue;
              const c = ctx; mine = true; env.session(false); await soon(c.resume());
              if (c === ctx && !(await K.ticking(300)) && c === ctx) { await soon(c.suspend()); await nap(200); if (c === ctx && !away) await soon(c.resume()); }
              mine = false; if (away || mic || off) continue;
              if (await K.ticking(400)) { tell(false); return true; }
              if (c === ctx && !away && !mic && !off) tell(true); await nap(700);
            }
          } finally { job = null; mine = false; }
        })());
      },
      // Every touch is a chance to repair what only a touch can repair.
      touch(strong) {
        if (!ctx || mic || off) return; const t = now(), stuck = mark && t - mark[0] > 500 && ctx.currentTime === mark[1]; mark = [t, ctx.currentTime];
        if (strong || K.lost) { K.fresh(); K.mend(); } else if (ctx.state !== 'running') { soon(ctx.resume()); K.mend(); } else if (stuck) K.mend();
      },
      // Leaving the page puts the sound to sleep on purpose, so that the phone does not break it. Coming back wakes it.
      leave() { if (away) return; away = true; mark = null; K.cuts++; if (ctx && !off) soon(ctx.suspend()); },
      async back() { if (!away) return; away = false; mark = null; if (!ctx || off || mic) return; env.session(false); await soon(ctx.resume()); await K.mend(); },
      listen(open) { mic = open; mark = null; env.session(open); if (!open && ctx && !away) K.mend(); },
      // Goes on without any sound, because the player chose to.
      quiet(on) { off = on; if (on && K.lost) { K.lost = false; env.onchange(false); } },
      // Starts something that lasts this long, and waits until the sound card's own clock says that it was played. False if it was cut off.
      async during(begin, ms) {
        if (away || !(await K.mend())) { while (away) await nap(150); return false; }
        const c = ctx, n = K.cuts, from = c.currentTime; let last = from, seen = now(); begin();
        for (;;) {
          await nap(60); if (K.cuts !== n || c !== ctx) return false;
          const t = c.currentTime; if (t - from >= ms / 1000) return true;
          if (t > last) { last = t; seen = now(); } else if (now() - seen > 900) { K.cuts++; K.mend(); return false; }
        }
      },
    };
    return K;
  }
  root.Keeper = Keeper;
  if (typeof module !== 'undefined' && module.exports) module.exports = Keeper;
})(typeof window !== 'undefined' ? window : globalThis);
