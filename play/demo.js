// "How to play": a short demonstration of each activity. A hand shows what to press on a small copy of the real screen.
// Each step plays once and then waits, so there is time to read. Nothing here is scored or saved, except that it was seen.
const Demo = (() => {
  const { ICON, Sound, st, sleep, tap, draw, ask, top, btn, face, save, panel, VILLAGER } = Game;
  const STOP = {}; // ends a demonstration that was left before it was over
  const HAND = '<svg viewBox="0 0 48 60"><path d="M18 7a6 6 0 0 1 12 0v21l11 3q6 2 5 9l-3 13q-1 5-6 5H21q-5 0-8-4L3 40q-2-5 2-7 4-1 7 2l6 6z" fill="#fff" stroke="#15161a" stroke-width="3" stroke-linejoin="round"/><path d="M30 30v8M36 32v7M24 29v8" stroke="#9aa0ad" stroke-width="2.5" stroke-linecap="round"/></svg>';
  const nm = (id) => Lang.name(id);
  const pick = (id, text) => `<button data-d="${id}">${text}</button>`;
  const picks = (list) => `<div class="picks">${list.map(([id, text]) => pick(id, text)).join('')}</div>`;
  const no = () => `<button data-d="no" class="unsure">${L('I don’t remember')}</button>`;
  const card = (id, front) => `<span class="card" data-d="${id}"><span class="back">${ICON.lantern}</span><span class="front">${front}</span></span>`;
  const LAN = [[14, 34], [38, 66], [50, 24], [74, 62], [88, 26]];
  const lanterns = () => `<div class="lans">${LAN.map(([x, y], i) => `<span class="lan" data-d="${i}" style="left:${x}%;top:${y}%"><span class="pet">${Film.reel(['frog', 'lion', 'cat', 'duck', 'monkey'][i])}</span></span>`).join('')}</div>`;
  const SPOT = [[10, 12], [44, 6], [76, 16], [24, 44], [62, 46], [12, 74], [46, 78], [78, 72]];

  // Each step: what to read, what to show, and what the hand does.
  const STEPS = {
    green: () => [
      { say: L('First you meet a neighbor. Say the name aloud. It helps you remember.'), html: face('Dora') + `<p class="name">${nm('Dora')}</p>` },
      { say: L('Next, find the pairs. Turn over two cards at a time: a face and its name.'), html: `<div class="cards">${card('a', Film.photo('Dora'))}${card('b', nm('Hugo'))}${card('c', Film.photo('Hugo'))}${card('d', nm('Dora'))}</div>`,
        async go(d) {
          await d.press('a', 'up'); await d.press('b', 'up'); await d.wait(1300); d.off('a', 'up'); d.off('b', 'up'); await d.wait(700);
          await d.press('a', 'up'); await d.press('d', 'up'); await d.wait(400); d.on('a', 'gone'); d.on('d', 'gone'); Sound.good();
        } },
      { say: L('At the end, choose the right name. If you do not remember it, say so. There is no need to guess.'), html: face('Dora') + picks([['x', nm('Orla')], ['y', nm('Dora')], ['z', nm('Pearl')]]) + no(),
        async go(d) { await d.press('y', 'got'); await d.wait(1500); d.off('y', 'got'); await d.press('no', 'got'); } },
    ],
    market: () => [
      { say: L('Each villager asks for one thing and says where to send it. Listen well.'), html: face('Bram') + `<div class="ear">${ICON.ear}<span>${Lang.order({ good: 'bread', place: 'mill' })}</span></div>`,
        async go(d) { await d.wait(500); await d.hear(() => Sound.say('o_m_bread_mill')); } },
      { say: L('Then a quick job: sort parcels into food and not food.'), html: `<div class="face icon">${Film.good('honey')}</div><p class="name thing">${Lang.good('honey')}</p><div class="two">${pick('food', L('Food'))}${pick('not', L('Not food'))}</div>`,
        async go(d) {
          await d.press('food', 'got'); await d.wait(900); d.off('food', 'got');
          d.box.querySelector('.icon').innerHTML = Film.good('rope'); Film.start(d.box); d.box.querySelector('.thing').textContent = Lang.good('rope'); await d.wait(900); await d.press('not', 'got');
        } },
      { say: L('Now deliver from memory. Choose the thing, and then the place.'), html: picks(['rope', 'bread', 'lamps'].map((g) => [g, Film.photo(g) + Lang.good(g)])) + picks(['inn', 'mill', 'farm'].map((p) => [p, Lang.place(p)])) + no(),
        async go(d) { await d.press('bread', 'got'); await d.wait(500); await d.press('mill', 'got'); Sound.good(); } },
    ],
    dock: () => [
      { say: L('Animals pop up from the lanterns, one at a time. Watch where each one is.'), html: lanterns(),
        async go(d) { await d.wait(500); for (const i of [1, 2, 4]) { d.on(i, 'lit'); d.play(i, 'hi', 'once'); await d.wait(1250); d.off(i, 'lit'); await d.wait(300); } } },
      { say: L('When they stop, tap the same lanterns in the same order.'), html: lanterns(),
        async go(d) { for (const i of [1, 2, 4]) { await d.press(i, 'lit', () => { Sound.pop(); d.play(i, 'hi', 'once'); }); await d.wait(250); d.off(i, 'lit'); } await d.wait(200); [1, 2, 4].forEach((i) => { d.on(i, 'lit'); d.play(i, 'yay', 'loop'); }); Sound.good(); } },
    ],
    bell: () => [
      { say: L('Listen to a short tune. Nothing lights up, so use your ears.'), html: `<div class="ear">${ICON.ear}<span>${L('Listen')}</span></div>` + Play.bells((i) => `data-d="${i}"`),
        async go(d) { await d.wait(600); for (const i of [0, 3, 2]) { Sound.bell(i); await d.wait(850); } } },
      { say: L('Then tap the bells in the same order.'), html: Play.bells((i) => `data-d="${i}"`),
        async go(d) { for (const i of [0, 3, 2]) { await d.press(i, 'lit', () => Sound.bell(i)); await d.wait(250); d.off(i, 'lit'); } Sound.good(); } },
    ],
    inn: () => [
      { say: L('Read or hear a short story. Notice the names, places and colors.'), html: `<p class="story">${L('<b>Nell</b> carried a <b>red kite</b> up the hill to the <b>old mill</b>.')}</p>`,
        async go(d) { for (const b of d.box.querySelectorAll('b')) { await d.wait(900); b.classList.add('mark'); } } },
      { say: L('In the evening, the innkeeper asks four questions about it.'), html: `<h3>${L('What color was the kite?')}</h3>` + picks([['b', L('Blue')], ['r', L('Red')], ['g', L('Green')]]) + no(),
        async go(d) { await d.wait(700); await d.press('r', 'got'); Sound.good(); } },
    ],
    lookout: () => [
      { say: L('An animal appears in the middle, and a lantern lights up at the edge. Both are gone in a moment.'), html: Play.sky(Film.reel('duck'), (i, at) => `<span class="spot ${i === 3 ? 'hit' : ''}" style="${at}">${ICON.lantern}</span>`),
        async go(d) { const b = d.box.querySelector('.look'); await Film.play(b.querySelector('.reel'), 'yay', 'still'); await d.wait(900); b.classList.add('on'); await d.wait(700); b.classList.remove('on'); b.classList.add('cloud'); await d.wait(600); b.classList.remove('cloud'); } },
      { say: L('Then choose who it was, and tap where the lantern was. You can take as long as you want.'), html: `<div class="picks">${['owl', 'duck', 'cat'].map((n) => pick(n, Film.reel(n))).join('')}</div>` + Play.sky('', (i, at) => `<button class="spot" data-d="${i}" style="${at}"></button>`),
        async go(d) { ['owl', 'duck', 'cat'].forEach((n) => d.play(n, 'yay', 'still')); await d.wait(600); await d.press('duck', 'got'); await d.wait(400); await d.press(3, 'got'); Sound.good(); } },
    ],
    light: () => [
      { say: L('You hear some numbers. When they stop, type them in the same order.'), html: `<p class="typed" dir="ltr">&nbsp;</p><div class="keys" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => pick(n, n)).join('')}</div>`,
        async go(d) { await d.wait(500); await d.hear(() => Sound.digits([3, 8, 5])); await d.wait(500); let t = ''; for (const n of [3, 8, 5]) { await d.press(n, 'got', () => { t += n + ' '; d.box.querySelector('.typed').textContent = t; }); await d.wait(150); d.off(n, 'got'); } } },
      { say: L('Squares light up one at a time. Tap them in the same order.'), html: `<div class="board">${SPOT.map(([x, y], i) => `<button data-d="${i}" style="left:${x}%;top:${y}%"></button>`).join('')}</div>`,
        async go(d) { await d.wait(500); for (const i of [3, 1, 4]) { d.on(i, 'lit'); await d.wait(700); d.off(i, 'lit'); await d.wait(300); } await d.wait(400); for (const i of [3, 1, 4]) { await d.press(i, 'lit'); d.off(i, 'lit'); } } },
      { say: L('You meet new people, and later choose their names. If you do not remember, say so. Please do not guess.'), html: `<div class="face">${Film.photo('Emil')}</div>` + picks([['x', nm('Otis')], ['y', nm('Emil')], ['z', nm('Arlo')]]) + no(),
        async go(d) { await d.wait(500); await d.press('no', 'got'); } },
    ],
  };

  // Runs one step. Every action checks first whether the player has moved on.
  function perform(step) {
    const box = panel.querySelector('.demo'), hand = box.querySelector('.hand'), el = (id) => box.querySelector(`[data-d="${id}"]`);
    let over = false; const check = () => { if (over || !box.isConnected) throw STOP; };
    const d = {
      box, play(id, clip, how) { Film.play(el(id).querySelector('.reel'), clip, how); }, on(id, c) { check(); el(id).classList.add(c); }, off(id, c) { check(); el(id).classList.remove(c); },
      async wait(ms) { check(); await sleep(ms); check(); }, async hear(fn) { check(); await fn(); check(); },
      async press(id, c, also) {
        check(); const a = el(id).getBoundingClientRect(), b = box.getBoundingClientRect(); hand.classList.add('seen');
        hand.style.transform = `translate(${a.left - b.left - box.clientLeft + a.width / 2 - 21}px, ${a.top - b.top - box.clientTop + a.height * 0.62}px)`;
        await d.wait(850); hand.classList.add('down'); if (c) d.on(id, c); if (also) also(); await d.wait(260); hand.classList.remove('down'); await d.wait(420);
      },
    };
    // Leaving the page rejects every wait; that and STOP are the normal ways for this to end early.
    if (step.go) step.go(d).then(() => d.wait(700)).then(() => hand.classList.remove('seen')).catch((e) => { if (e !== STOP && box.isConnected && !over && e.constructor.name !== 'Quit') throw e; });
    return () => { over = true; Sound.stop(); };
  }
  async function show(kind) {
    const steps = STEPS[kind](), title = L(Game.SPOTS.find((s) => s[0] === kind)[1]);
    for (let i = 0; i < steps.length;) {
      const s = steps[i], last = i === steps.length - 1;
      draw(top(title) + `<p class="small">${L('How to play, step {0} of {1}', i + 1, steps.length)}</p><p class="tellme" role="status">${s.say}</p><div class="demo k-${kind}" inert aria-hidden="true">${s.html}<span class="hand">${HAND}</span></div><div class="row">${btn('next', last ? L('I am ready') : L('Next'), 'go')}${s.go ? btn('again', L('Show again')) : ''}${last ? '' : btn('skip', L('Skip the demo'))}</div>`);
      const stop = perform(s); let v; try { v = (await tap()).v; } finally { stop(); }
      if (v === 'skip') break; if (v === 'next') i++;
    }
    (st.demos = st.demos || {})[kind] = 1; save();
  }
  // The list of all demos, from Settings.
  async function list() {
    for (;;) {
      const open = Game.SPOTS.filter(([k]) => Game.C.opened(st, k));
      const v = await ask(top(L('How to play')) + `<p>${L('Choose a place to see a short demo.')}</p><div class="stackup scenes">${btn('tour', `${Film.art('mill')}<span><b>${L('A look around the island')}</b><small>${L('What each button is for')}</small></span>`)}${open.map(([k, n, sub]) => btn(k, `${Film.art(k)}<span><b>${L(n)}</b><small>${L(sub)}</small></span>`)).join('')}</div>`);
      if (v === 'tour') { st.toured = 0; save(); return Game.hub(); }
      await show(v);
    }
  }
  return { show, list, first: async (kind) => { if (!(st.demos || {})[kind]) await show(kind); } };
})();
