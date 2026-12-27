// What the player sees when the sound is gone, and how to get it back. The repairs themselves are in keeper.js.
// A page cannot read the silent switch or the volume of a phone. So before the first thing to listen to, it rings and asks.
const Ears = (() => {
  const { btn, ICON, Sound, $ } = Game;
  const ua = navigator.userAgent, pad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), phone = /iPhone|iPod/.test(ua), android = /Android/i.test(ua), touch = () => matchMedia('(pointer: coarse)').matches;
  const box = document.createElement('section'); box.id = 'ears'; box.hidden = true; box.tabIndex = -1; box.setAttribute('role', 'alertdialog'); document.body.append(box);
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  let press = null, line = Promise.resolve(), under = [], from = null, bells = 0, lostOpen = false;

  // ---------- One page at a time, on top of everything ----------
  function show(html, name) {
    if (box.hidden) { from = document.activeElement; under = ['stage', 'hud', 'panel', 'places', 'check', 'tour'].map($).filter((x) => x && !x.inert); under.forEach((x) => { x.inert = true; }); }
    box.innerHTML = `<div class="card3 ${name || ''}">${html}</div>`; box.hidden = false; box.scrollTop = 0; box.setAttribute('aria-label', box.querySelector('h2').textContent); box.focus({ preventScroll: true });
  }
  function hide() { quiet(); box.hidden = true; box.innerHTML = ''; press = null; under.forEach((x) => { x.inert = false; }); under = []; if (from && from.isConnected) from.focus({ preventScroll: true }); }
  const page = (html, name) => { show(html, name); return new Promise((ok) => { press = ok; }); };
  // The repair has to happen inside the touch itself.
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled || !press) return; if (b.dataset.fix !== undefined) Sound.repair(); else Sound.wake(); const p = press; press = null; p(b.dataset.v); });
  // Whoever comes second waits until the first page is closed.
  const turn = (fn) => { const p = line.then(async () => { try { return await fn(); } finally { hide(); } }); line = p.catch(() => {}); return p; };
  const fix = (v, label, cls) => btn(v, label, cls, 'data-fix');

  // ---------- Bells to listen for ----------
  function quiet() { clearInterval(bells); bells = 0; }
  function ring() { quiet(); let n = 0; const once = () => { if (n++ > 24) return quiet(); if (!document.hidden && !Sound.lost) [1, 2, 3].forEach((b, i) => Sound.bell(b, 0.05 + i * 0.32)); }; once(); bells = setInterval(once, 2600); }

  // What to try, one thing at a time: a title, how, and a picture of where it is.
  const steps = () => (pad ? [
    ['Turn off silent mode', 'Swipe down from the corner of the screen where the battery is shown. If the bell is lit, tap it.'],
    ['Turn up the volume', 'Press the volume buttons at the edge of the iPad and watch the bar on the screen. It has to go up.'],
  ] : phone ? [
    ['Turn off silent mode', 'Look at the left side of the iPhone, above the volume buttons. Is there a small switch? Move it so that you see no orange. Is there a small button? Press and hold it.', 'silent'],
    ['Press the upper volume button', 'It is on the left side of the iPhone. Press it a few times while the bells ring.', 'louder'],
  ] : android ? [
    ['Press the upper volume button', 'Press it a few times while the bells ring. The bar that appears should be for media, with a music note.', 'louder', 'flip'],
    ['Turn off vibrate and Do Not Disturb', 'Swipe down from the top of the screen to find them.'],
  ] : [
    ['Turn up the volume', 'Use the volume keys, and check that the sound is not muted.'],
    ['Check this browser tab', 'Right-click the tab at the top of the window. If you can choose to unmute it, do that.'],
  ]).concat([['Check headphones and speakers', 'The sound may be going to headphones or a speaker connected by Bluetooth. Switch them off, or listen there.', 'buds']]);

  async function mend() {
    for (;;) {
      // The bells ring on while the player tries. Every "Still nothing" is a touch, and starts the sound afresh.
      const list = steps(); let heard = false;
      for (let i = 0; i < list.length && !heard; i++) {
        const [t, x, art, cls] = list[i], p = page(`<p class="small">${L('Step {0} of {1}', i + 1, list.length)}</p><div class="with">${art ? Film.art(art, 'way3 ' + (cls || '')) : ICON.ear}<h2>${L(t)}</h2></div><p>${L(x)}</p><div class="row">${btn('yes', L('Now I hear the bells'), 'go')}${fix('no', L('Still nothing'))}</div>`, 'help');
        Film.move(box); ring(); heard = (await p) === 'yes'; if (!heard) await nap(250);
      }
      quiet(); if (heard) { E.sure = true; return true; }
      const test = !$('check').hidden, claude = Store.kind === 'claude';
      const w = await page(`<h2>${L(claude ? 'Close the game and open it again' : 'Open the game again')}</h2><p>${L('This can bring the sound back. Everything you finished is saved.')}</p><div class="row">${claude ? '' : btn('load', L('Open it again'), 'go')}${test ? btn('stop', L('Stop the check-up')) : btn('off', L('Go on without sound'))}${btn('back', L('Back to the steps'))}</div>${test ? '' : `<p class="small">${L('Without sound, the words are shown on the screen. What you read is not counted as heard.')}</p>`}`);
      if (w === 'load') { Store.push(); location.reload(); await nap(8000); }
      if (w === 'off') { Sound.hush(); return false; }
      if (w === 'stop') { setTimeout(() => document.querySelector('#check [data-leave]').click(), 0); return false; }
    }
  }
  const E = {
    // Somebody said that they hear it, on this device and since the page was last left for a while.
    sure: false,
    // Before the first thing to listen to.
    first: () => (E.sure || Sound.off || !touch() ? Promise.resolve() : turn(async () => {
      if (E.sure || Sound.off) return; E.sure = true; const p = page(`<div class="with">${ICON.ear}<h2>${L('Can you hear the bells?')}</h2></div><p>${L('The next part is for your ears.')}</p><div class="row">${btn('yes', L('Yes, I hear them'), 'go')}${fix('no', L('No, I hear nothing'))}</div>`); ring();
      if ((await p) === 'no') await mend();
    })),
    // "No sound?" next to something to listen to. `again`: what was played there is played once more.
    help: (again) => { Sound.cut(); Sound.stop(); Sound.repair(); return turn(mend).then(() => { if (again) Sound.replay(); }); },
    // The phone took the sound away and it did not come back by itself.
    lost(on) {
      if (!on) { if (lostOpen && press) { const p = press; press = null; p('back'); } return; }
      E.sure = false; if (lostOpen) return; lostOpen = true;
      turn(async () => {
        if (!Sound.lost) return;
        const v = await page(`<div class="with">${ICON.ear}<h2>${L('The sound stopped')}</h2></div><p>${L('A phone call or another app can do that. Press the button to bring it back.')}</p>${Plan.ARROW}<div class="row">${fix('fix', L('Bring the sound back'), 'go')}</div>`, 'lost');
        lostOpen = false; if (v === 'back') return; for (let i = 0; i < 25 && Sound.lost; i++) await nap(100); if (Sound.lost) await mend(); else { Sound.bell(2); await nap(500); }
      }).finally(() => { lostOpen = false; });
    },
    // Something was cut off. It starts again when the player is ready, not while the phone is still at the ear.
    again: (seen) => turn(async () => {
      if (Sound.off) return;
      const v = await page(`<h2>${L(seen ? 'Let’s see that again' : 'Let’s hear that again')}</h2><p>${L(seen ? 'You were away for a moment. It starts again from the beginning.' : 'The sound was cut off, or you were away for a moment. It starts again from the beginning.')}</p>${Plan.ARROW}<div class="row">${btn('ok', L(seen ? 'Show it again' : 'Play it again'), 'go')}${seen ? '' : fix('no', L('I hear nothing'))}</div>`);
      if (v === 'no') await mend(); else E.sure = true;
    }),
    offline: () => turn(async () => {
      const v = await page(`<h2>${L('The voices did not load')}</h2><p>${L('Check that this device is connected to the internet or to your Wi-Fi, and try again.')}</p><div class="row">${btn('ok', L('Try again'), 'go')}${btn('off', L('Go on without sound'))}</div>`);
      if (v === 'off') Sound.hush();
    }),
    // For something to look at: shows it, and shows it again if the player was away in the middle.
    async watch(fn) { for (;;) { const n = Sound.cuts; await fn(); if (Sound.cuts === n || Game.speed !== 1) return; await Game.live(E.again(true)); } },
  };
  // After ten minutes away the phone may be on silent, so the question about the bells comes again.
  let left = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (left && Date.now() - left > 6e5) E.sure = false; });
  return E;
})();
