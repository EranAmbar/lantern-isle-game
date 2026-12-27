// The first visit: the player's age, and a look around the island with an arrow that points at each thing it talks about.
const Start = (() => {
  const { C, st, $, draw, tap, top, btn, panel, save } = Game;

  // ---------- "How old are you?" ----------
  async function age() {
    const had = C.ageNow(st, C.dayKey(new Date()));
    for (let note = '', text = st.years ? String(had) : ''; ;) {
      draw(top(L('How old are you?'), false) + `<label for="a-age">${L('Your age')}<input type="text" id="a-age" inputmode="numeric" maxlength="3" autocomplete="off" dir="ltr"></label>${note ? `<p class="no" role="status">${note}</p>` : ''}<p>${L('With your age, the game can show you where your results are among people as old as you.')}</p><p class="small">${L('Your age stays in your own game. It is not shown on the family board, and it is not sent to Claude.')}</p><div class="row">${btn('ok', L('Continue'), 'go')}${btn('skip', L('I would rather not say'))}</div>`);
      const box = $('a-age'); box.value = text; if (!matchMedia('(pointer: coarse)').matches) box.focus(); box.onkeydown = (e) => { if (e.key === 'Enter') panel.querySelector('[data-v="ok"]').click(); };
      const { v } = await tap(); if (v === 'skip') { st.years = 0; st.age = ''; st.asked = 1; save(); return; }
      text = box.value.trim(); const n = /^\d{1,3}$/.test(text) ? +text : 0;
      if (n < 18 || n > 115) { note = L(text ? 'Please check the number.' : 'Type your age, or choose “I would rather not say”.'); continue; }
      st.years = n; st.yearsOn = C.dayKey(new Date()); st.asked = 1; save(); return;
    }
  }

  // ---------- The look around ----------
  const box = document.createElement('div'); box.id = 'tour'; box.hidden = true; box.tabIndex = -1; document.body.append(box);
  // What each step points at, what it says, and how it says it.
  const STEPS = () => [
    [null, L('Welcome to your island'), L('Each house is a short memory game. What you remember earns coins, and coins rebuild the town.'), 'square'],
    ['#places > [data-go=green], #tags [data-go=green]', L('These are the games'), L('Tap a name to go there. The first one, the Village Green, is about faces and names.'), 'green'],
    ['.lead .nextup', L('Not sure what to do?'), L('Press this large button. It always takes you to the next step.')],
    ['.lead .mine', L('My plan'), L('Here you choose your goals. You see what to do each day, and why.'), 'goals'],
    ['#b-suns', L('Three suns, three visits'), L('Each visit uses up one sun. There is no clock, so take all the time you need.')],
    ['#b-prog', L('Progress'), L('Here you see how you are doing: what is strong, what to work on, and your age group.'), 'results'],
  ];
  async function tour() {
    const list = STEPS(), was = Game.where; Game.where = 'tour'; box.hidden = false; let step = 0, live = true; const under = ['hud', 'places', 'tags'].map($); under.forEach((x) => { x.inert = true; });
    // Follows its target, because the names on the island move with it.
    const put = () => {
      if (!live) return; const el = list[step][0] && document.querySelector(list[step][0]), hole = box.querySelector('.hole'), card = box.querySelector('.card2'), arrow = box.querySelector('.point'); if (!card) return;
      hole.classList.toggle('none', !el);
      if (!el) { hole.style.cssText = 'left:50%;top:0;width:0;height:0'; arrow.style.display = 'none'; card.style.top = Math.max(12, (innerHeight - card.offsetHeight) / 2) + 'px'; card.style.left = Math.max(12, (innerWidth - card.offsetWidth) / 2) + 'px'; return requestAnimationFrame(put); }
      const r = el.getBoundingClientRect(), pad = 7, W = card.offsetWidth, H = card.offsetHeight, A = 82, below = r.bottom + pad + A + H + 8 < innerHeight, above = r.top - pad - A - H - 8 > 0, x = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
      hole.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + 2 * pad}px;height:${r.height + 2 * pad}px`; arrow.style.display = '';
      const left = r.left > innerWidth - r.right; let cx = x, cy;
      if (below || above) cy = below ? r.bottom + pad + A : r.top - pad - A - H;
      // Less room, on a small screen: the words go above or below. On a phone held sideways, beside it.
      else if (innerWidth < 620) cy = r.top > innerHeight - r.bottom ? 8 : innerHeight - H - 8;
      else { cx = left ? Math.max(8, r.left - pad - A - W) : Math.min(innerWidth - W - 8, r.right + pad + A); cy = Math.max(8, Math.min(innerHeight - H - 8, r.top + r.height / 2 - H / 2)); }
      card.style.left = cx + 'px'; card.style.top = cy + 'px';
      // The arrow stands on the first side of the place that is free: between it and the words if it fits there.
      const mid = r.left + r.width / 2 - 37, high = r.top + r.height / 2 - 37, free = ([, l, t]) => l > 0 && t > 0 && l + 74 < innerWidth && t + 74 < innerHeight && (l + 74 < cx || l > cx + W || t + 74 < cy || t > cy + H);
      const under = ['up', mid, r.bottom + pad + 4], over = ['', mid, r.top - pad - 78], before = ['side', r.left - pad - 78, high], after = ['side back', r.right + pad + 4, high];
      const spot = (below ? [under] : above ? [over] : innerWidth < 620 ? [over, under, before, after] : left ? [before, under, over, after] : [after, under, over, before]).find(free);
      if (spot) { arrow.className = 'point ' + spot[0]; arrow.style.left = spot[1] + 'px'; arrow.style.top = spot[2] + 'px'; } else arrow.style.display = 'none';
      requestAnimationFrame(put);
    };
    try {
      for (; step < list.length;) {
        const [, title, text, art] = list[step], last = step === list.length - 1;
        box.innerHTML = `<span class="hole"></span>${Plan.ARROW}<div class="card2" role="dialog" aria-label="${esc(title)}"><div class="with">${art ? Film.art(art) : ''}<h2>${title}</h2></div><p>${text}</p><div class="row">${btn('next', L(last ? 'Start' : 'Next'), 'go')}${step ? btn('back', L('Back')) : ''}${last ? '' : btn('skip', L('Skip'), 'link')}</div><span class="beads" role="img" aria-label="${L('Step {0} of {1}', step + 1, list.length)}">${list.map((_, i) => Levels.lamp(i <= step ? 'on' : '')).join('')}</span></div>`;
        Film.move(box); if (!step) put(); box.focus({ preventScroll: true });
        const { v } = await tap(box); if (v === 'skip') break; step += v === 'back' ? -1 : 1;
      }
    } finally { live = false; under.forEach((x) => { x.inert = false; }); box.hidden = true; box.innerHTML = ''; Game.where = was; }
    st.toured = 1; save();
  }
  return { age, tour };
})();
