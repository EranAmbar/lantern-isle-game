// Who is playing, and how the family is doing together: signing in, points, places and the weekly goal.
const Family = (() => {
  const { C, st, $, panel, tap, draw, ask, top, btn, ICON } = Game;
  const today = () => C.dayKey(new Date()), week = () => C.weekOf(today());
  const face = (name) => `<i class="who" aria-hidden="true">${esc([...name][0] || '?')}</i>`;
  const NTH = ['1st', '2nd', '3rd'], nth = (n) => (Lang.he ? ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'שמיני', 'תשיעי', 'עשירי'][n - 1] || String(n) : NTH[n - 1] || n + 'th');
  let cards = [];

  // ---------- Signing in ----------
  const WRONG = {
    name_taken: 'That name is taken. Try adding a last name.', bad_name: 'Type a name first.', wrong_pin: 'That PIN is not right. Try again.', wait: 'Too many tries. Wait a minute, then try again.',
    offline: 'The players did not load. Check the connection and try again.', full: 'There is no room for more players.', no_player: 'That player is not here any more.', blocked: 'This browser is not letting the game save.',
  };
  const trouble = (e) => { if (!WRONG[e.code]) { if (e.constructor === Error || !e.code) console.error(e); } return L(WRONG[e.code] || WRONG.offline); };
  // Four digits on large keys. Gives back the digits, or null to go back.
  async function pin(title, text, note) {
    let got = '';
    draw(top(title, false) + `<p>${text}</p><p class="no" id="p-no" role="status" ${note ? '' : 'hidden'}>${note || ''}</p><p class="dots" id="p-dots" dir="ltr"></p><div class="keys" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => btn('k' + n, n)).join('')}${btn('undo', L('Undo'), 'word')}${btn('k0', 0)}${btn('back', L('Back'), 'word')}</div>`);
    const key = (e) => { const v = /^[0-9]$/.test(e.key) ? 'k' + e.key : e.key === 'Backspace' ? 'undo' : null, b = v && panel.querySelector(`[data-v="${v}"]`); if (b) { e.preventDefault(); b.click(); } };
    addEventListener('keydown', key);
    try {
      for (;;) {
        $('p-dots').innerHTML = [0, 1, 2, 3].map((i) => `<i class="${i < got.length ? 'on' : ''}"></i>`).join(''); $('p-dots').setAttribute('aria-label', L('{0} of 4', got.length));
        if (got.length === 4) return got;
        const { v } = await tap(); if (v === 'back') return null; if (v === 'undo') got = got.slice(0, -1); else got += v[1];
      }
    } finally { removeEventListener('keydown', key); }
  }
  async function newPin() {
    for (let note = ''; ;) {
      const a = await pin(L('Choose a PIN'), L('Four digits that are easy for you to remember.'), note); if (a === null) return null;
      const b = await pin(L('Once more'), L('Type the same four digits again.')); if (b === a) return a; if (b === null) return null; note = L('The two PINs were different. Start again.');
    }
  }
  const ticks = () => `<label class="tick" for="f-share"><input type="checkbox" id="f-share" ${st.share ? 'checked' : ''}><span>${L('Show my points on the family board')}</span></label><label class="tick" for="f-check"><input type="checkbox" id="f-check" ${st.shareCheck ? 'checked' : ''}><span>${L('Also compare my memory check-up with the family')}</span></label><p class="small">${L('You can change both at any time in Settings.')}</p>`;
  const readTicks = () => { st.share = $('f-share').checked; st.shareCheck = $('f-check').checked; };

  // A new player. Gives back true once they are in.
  async function create(first) {
    let name = '', note = ''; Game.refill({ lang: Lang.code });
    for (;;) {
      draw(top(L('New player'), false) + `<label for="f-name">${L('Your name')}<input type="text" id="f-name" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false"></label>${note ? `<p class="no" role="status">${note}</p>` : ''}<h3>${L('Colors')}</h3>${Game.looks()}${ticks()}<div class="row">${btn('ok', L('Continue'), 'go')}${first ? '' : btn('back', L('Back'))}</div>`);
      const box = $('f-name'); box.value = name; box.focus(); box.onkeydown = (e) => { if (e.key === 'Enter') panel.querySelector('[data-v="ok"]').click(); };
      const { v } = await tap(); if (v === 'back') return false;
      name = box.value.trim().replace(/\s+/g, ' '); readTicks(); if (v.startsWith('look-')) { st.look = v.slice(5); Game.look(st.look); note = ''; continue; }
      if (!name) { note = L(WRONG.bad_name); continue; }
      let code = null;
      while (Store.kind === 'home' && code === null && (await ask(top(L('Do you want a PIN?'), false) + `<p>${L('With a PIN, nobody else at home can open your game by mistake. You type it each time you start.')}</p><div class="stackup">${btn('no', L('No PIN'), 'go')}${btn('yes', L('Choose a PIN'))}</div>`)) === 'yes') code = await newPin();
      const old = Store.old; let mine = false;
      if (old) mine = (await ask(top(L('Is this your island?'), false) + `<p>${L('There is already a game on this device: day {0}, with {1} built.', old.day, Lang.count(old.built.length, 'building'))}</p><div class="stackup">${btn('yes', L('Yes, keep it for me'), 'go')}${btn('no', L('No, start a new one'))}</div>`)) === 'yes';
      const share = { share: st.share, shareCheck: st.shareCheck, lang: Lang.code, look: st.look };
      Game.refill(Object.assign(mine ? old : {}, share)); if (mine && !st.born) st.born = 0;
      try { await Store.create(name, st, code); if (mine) Store.oldTaken(); return true; } catch (e) { note = trouble(e); }
    }
  }
  // Opens a player. Gives back true once they are in.
  async function open(p, note) {
    for (let code = ''; ;) {
      if (p.pin) { code = await pin(L('Hello, {0}', esc(p.name)), L('Type your PIN.'), note); if (code === null) return false; }
      try { Game.refill(await Store.open(p.id, code)); if (Lang.chosen || !st.lang) st.lang = Lang.code; else await Game.speak(st.lang); return true; }
      catch (e) { note = trouble(e); if (!p.pin || e.code !== 'wrong_pin') { await ask(top(L('That did not work'), false) + `<p>${note}</p>` + btn('ok', L('Back'), 'go')); return false; } }
    }
  }
  // The list of players. Ends when someone is in.
  async function signIn(note) {
    for (;;) {
      let all; draw(top(L('Who is playing?'), false) + `<p>${L('Opening the list of players')}</p>`);
      try { all = (await Store.list()).sort((a, b) => a.name.localeCompare(b.name, Lang.code)); } catch (e) {
        const v = await ask(top(L('Who is playing?'), false) + `<p class="no">${trouble(e)}</p><div class="row">${btn('again', L('Try again'), 'go')}${btn('off', L('Use this device only'))}</div>`); if (v === 'off') Store.offline(); continue;
      }
      if (!all.length) { if (await create(true)) return; continue; }
      const v = await ask(top(L('Who is playing?'), false) + (note ? `<p>${note}</p>` : '') + `<div class="stackup players">${all.map((p, i) => btn(i, face(p.name) + `<b>${esc(p.name)}</b>`)).join('')}${btn('new', L('New player'), 'new')}</div>`); note = '';
      if (v === 'new' ? await create() : await open(all[+v])) return;
    }
  }

  // ---------- Points and places ----------
  // This player's own row is always worked out here, so it is right even before the shared copy is.
  const me = () => Object.assign(C.card(st, today()), { id: Store.who.id, name: Store.who.name });
  const everyone = () => { const m = me(); return cards.filter((c) => c.id !== m.id).concat(m); };
  async function refresh() { if (Store.who) try { cards = await Store.board(); } catch (e) { /* the last list still shows */ } }
  function standing() {
    const r = C.ranking(everyone(), week()), i = r.rows.findIndex((x) => x.id === Store.who.id), x = r.rows[i], up = r.rows.filter((y) => y.points > x.points).pop();
    if (r.rows.length < 2 || !st.share) return '';
    if (x.place === 1) return r.rows.filter((y) => y.place === 1).length > 1 ? L('You share 1st place this week.') : L('You are in 1st place this week.');
    return L('You are in {0} place this week, {1} behind {2}.', nth(x.place), Lang.count(up.points - x.points, 'point'), esc(up.name));
  }
  // Adds a finished activity and gives back the lines for the result page.
  function score(kind, value, amount) {
    const before = C.ranking(everyone(), week()), r = C.addResult(st, today(), kind, value, amount), after = C.ranking(everyone(), week());
    if (st.share) { Store.save(st); Store.push().then(refresh); }
    const goal = st.share && before.rows.length > 1 && before.total < before.goal && after.total >= after.goal; if (goal) World.party();
    return { record: r.record, lines: [[r.record ? L('Points, with a personal record') : L('Points'), '+' + r.points]], note: goal ? L('The family has reached this week’s goal together!') : standing() };
  }

  const PLACE = { green: ['Faces and names', (v) => v + '%'], market: ['Spoken orders', (v) => Lang.count(v, 'order')], dock: ['Lantern paths', (v) => Lang.count(v, 'lantern')], bell: ['Bell tunes', (v) => Lang.count(v, 'bell')], inn: ['Stories and talks', (v) => v + '%'], lookout: ['Quick looks', (v) => (v ? L('{0} sec', C.LOOKS[v - 1] / 1000) : '–')] };
  async function board() {
    draw(top(L('Family board')) + `<p>${L('Adding up the points')}</p>`, 'wide'); await Game.live(refresh());
    for (;;) {
      const now = week(), all = everyone(), r = C.ranking(all, now), prev = C.ranking(all, C.addDays(now, -7)), best = C.champions(all, now), solo = all.length < 2, max = Math.max(1, ...r.rows.map((x) => x.points));
      const first = prev.rows.filter((x) => x.place === 1 && x.points).map((x) => esc(x.name)), weeks = Array.from({ length: 8 }, (_, i) => C.addDays(now, -7 * (7 - i))), mine = me().weeks, from = weeks.findIndex((w) => mine[w]);
      Chart.clear();
      let s = top(L('Family board')) + `<p>${L('This week, {0} to {1}', Lang.date(now), Lang.date(C.addDays(now, 6)))}</p>`;
      s += `<ol class="rank">${r.rows.map((x) => `<li class="${x.id === Store.who.id ? 'me' : ''}"><em aria-label="${esc(L('Place {0}', x.place))}">${x.points ? x.place : '–'}</em>${face(x.name)}<span>${esc(x.name)}${x.id === Store.who.id ? ` (${L('you')})` : ''}<small>${x.days ? L('Played {0}', Lang.count(x.days, 'day')) : L('Not played yet')}</small></span><div class="bar"><i style="width:${((x.points / max) * 100).toFixed(1)}%"></i></div><b>${Lang.number(x.points)}</b></li>`).join('')}</ol>`;
      if (!st.share) s += `<p class="small">${L('Only you can see your row. To join the board, turn it on in Settings.')}</p>`;
      if (solo) s += `<p>${L(Store.kind === 'home' ? 'You are the first one here. Add another player, or ask someone at home to join from their phone.' : 'You are the first one here. Add another player to compare your points.')}</p><div class="row">${btn('add', L('Add a player'), 'go')}</div>`;
      else {
        s += `<h3>${L('Together')}</h3><p>${r.total >= r.goal ? L('You reached this week’s goal: {0} of {1} points.', Lang.number(r.total), Lang.number(r.goal)) : L('{0} of {1} points toward this week’s goal.', Lang.number(r.total), Lang.number(r.goal))}</p><div class="bar big" role="img" aria-label="${Math.min(100, Math.round((r.total / r.goal) * 100))}%"><i style="width:${Math.min(100, (r.total / r.goal) * 100).toFixed(1)}%"></i></div>`;
        if (first.length) s += `<p>${L('Last week’s winner: {0}, with {1}.', first.join(', '), Lang.count(prev.rows[0].points, 'point'))}</p>`;
      }
      if (best.length) s += `<h3>${L('Best this week')}</h3><ul class="gains">${best.map((b) => `<li><span>${L(PLACE[b.kind][0])}<small>${b.names.map(esc).join(', ')}</small></span><b>${PLACE[b.kind][1](b.value)}</b></li>`).join('')}</ul>`;
      if (from >= 0 && from < 7) s += Chart.html({ title: L('Your points each week'), points: weeks.slice(from).map((w) => ({ label: Lang.date(w, true), y: (mine[w] || [0])[0] })), show: (y) => Lang.number(y), bars: true });
      s += `<details><summary>${L('How points work')}</summary><p>${L('Each activity gives up to 100 points for how much you remembered at your own level, so a beginner and an expert have the same chance. A personal record adds {0}. Your best {1} results each day count, and every week starts fresh on Sunday.', C.RECORD, C.TOP)}</p></details>`;
      draw(s, 'wide'); Chart.mount();
      if ((await tap()).v === 'add') return Game.change();
    }
  }
  return { signIn, open, newPin, ticks, readTicks, refresh, score, standing, board, everyone, PLACE, trouble };
})();
