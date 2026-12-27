// The practice activities. Each one is an async function that ends in Game.finish().
// Game.expect holds the right answer for the current question, for the automatic play-through test.
const Play = (() => {
  const { C, ICON, Sound, Voice, sleep, tap, draw, ask, begin, top, btn, unsure, face, ear, rec, save, finish, gains, VILLAGER, panel, $ } = Game;
  const st = Game.st;
  const nm = Lang.name;
  const spread = (list) => C.shuffle(list);
  // Where a path or a tune broke, for the result page: `list` holds [how many were right, how long it was] for each one missed.
  const BROKE = {
    dock: [['The path broke near its beginning.', 'While you watch, say the places to yourself: top left, middle, right.'], ['You had the beginning. The end of the path slipped.', 'Split the path into parts of two or three lanterns, and say each part to yourself.']],
    bell: [['The tune broke near its beginning.', 'Hum along quietly while the bells ring, and hum it once more before you play.'], ['You had the beginning. The end of the tune slipped.', 'Split the tune into parts of two or three bells: deep, high, then low, low.']],
  };
  const broke = (k, list) => { if (!list.length) return null; const late = list.filter(([right, of]) => right >= of / 2).length * 2 >= list.length; return BROKE[k][late ? 1 : 0].map((t) => L(t)); };

  // Read it or hear it. The one used less often is suggested first.
  async function readOrHear(title, text, keys, read, hear) {
    const n = (k) => (st.practice[k] || [0, 0])[1], first = n(keys[1]) < n(keys[0]) ? 'heard' : 'read';
    const b = { read: btn('read', `${L('Read')}<span>${read}</span>`, first === 'read' ? 'go' : ''), heard: btn('heard', `${L('Listen')}<span>${hear}</span>`, first === 'heard' ? 'go' : '') };
    return begin(top(title) + `<p>${text}</p><div class="stackup">${first === 'read' ? b.read + b.heard : b.heard + b.read}</div><p class="small">${L('Try both on different days. The Progress page compares them.')}</p>`);
  }

  // ---------- Village Green: faces and names ----------
  async function green() {
    const first = !st.met.length, cap = st.built.includes('guest') ? 16 : 8;
    const mode = await readOrHear(L('Faces and names'), first ? L('Four villagers have come to say hello. Learn who is who, then find their pairs in the cards.') : L('Match each face with its name in the memory cards.'), ['nameRead', 'nameHeard'], L('Names are written on the cards.'), L('Names are spoken when you turn a card.'));
    const heard = mode === 'heard';
    const { news, again, ids } = C.greet(st, Content.VILLAGERS.map((v) => v.id), cap), fresh = news.concat(again);
    for (const id of fresh) {
      const show = (on) => draw(top(L(news.includes(id) ? 'Someone new' : 'A familiar name')) + face(id) + (heard ? ear(Sound.words ? nm(id) : L('Listen for the name')) : `<p class="name">${nm(id)}</p>`) + (news.includes(id) ? '' : `<p>${L('You already know this name. The picture is new.')}</p>`) + `<p>${L('Say the name aloud once, and look for something about the face that helps it stick.')}</p><div class="row">${heard ? btn('again', L('Hear it again'), '', on ? 'disabled' : '') : ''}${btn('next', L('I will remember'), 'go', on ? 'disabled' : '')}</div>`); show(heard);
      if (heard) { await Sound.say('i_' + id); if (Sound.off) show(false); else panel.querySelectorAll('[data-v]').forEach((b) => { b.disabled = false; }); }
      while ((await tap()).v === 'again') { await Sound.say('n_' + id); }
    }
    news.forEach((id) => { st.met.push(id); st.seen[id] = 0; }); st.faces.push(...fresh); save(); World.people(st.met.map((id) => VILLAGER[id]));
    ids.forEach((id) => { st.seen[id] = st.day; });

    const g = C.cardGame(ids), back = ICON.lantern; await Game.live(Film.ready(ids));
    draw(top(L('Find the pairs')) + `<p id="g-msg" role="status">${L('Turn over two cards. Match a face with its name.')}</p><div class="cards">${g.cards.map((c, i) => `<button class="card" data-v="${i}" aria-label="${L('Card {0}, face down', i + 1)}"><span class="back">${back}</span><span class="front"></span></button>`).join('')}</div>`, 'wide');
    const grid = panel.querySelector('.cards'), els = [...grid.children];
    const fit = () => { const flat = innerHeight <= 520, w = panel.clientWidth - 40, h = innerHeight - (flat ? 126 : innerWidth > 760 ? 250 : 230); let best = [0, 4]; for (let c = 2; c <= 8; c++) { const r = Math.ceil(els.length / c), s = Math.min((w - (c - 1) * 10) / c, (h - (r - 1) * 10) / r, 190); if ((flat || els.length % c === 0) && s > best[0]) best = [s, c]; } grid.style.gridTemplateColumns = `repeat(${best[1]}, ${Math.floor(best[0])}px)`; };
    fit(); addEventListener('resize', fit);
    Game.cards = g;
    const msg = (t) => { $('g-msg').textContent = t; };
    const flip = async (i) => {
      const c = g.cards[i], el = els[i]; el.disabled = true;
      el.querySelector('.front').innerHTML = c.kind === 'face' ? Film.photo(c.id) : heard && !Sound.words ? ICON.ear : nm(c.id);
      el.classList.add('up'); el.setAttribute('aria-label', `${L('Card {0}', i + 1)}, ${c.kind === 'face' ? L('a face') : heard ? L('a spoken name') : nm(c.id)}`);
      if (c.kind === 'name' && heard) { await Sound.say('n_' + c.id); if (Sound.words) el.querySelector('.front').innerHTML = nm(c.id); } else await sleep(260);
    };
    while (!g.done) {
      const a = +(await tap()).v; await flip(a);
      const b = +(await tap()).v; await flip(b);
      if (g.turn(a, b).match) { [a, b].forEach((i) => els[i].classList.add('gone')); Sound.good(); msg(heard ? L('That is a pair.') : L('That is a pair. This is {0}.', nm(g.cards[a].id))); await sleep(500); }
      else { msg(L(g.cards[a].kind === g.cards[b].kind ? 'You need one face and one name.' : 'Not a pair. Take a good look.')); await sleep(1900); [a, b].forEach((i) => { els[i].classList.remove('up'); els[i].disabled = false; els[i].setAttribute('aria-label', L('Card {0}, face down', i + 1)); }); await sleep(250); [a, b].forEach((i) => { if (!g.cards[i].gone) els[i].querySelector('.front').innerHTML = ''; }); }
    }
    removeEventListener('resize', fit); await sleep(700);

    // Saying a name from memory is harder than picking it from a list, so it pays more and is scored on its own.
    const quiz = fresh.concat(spread(ids.filter((id) => !fresh.includes(id)))).slice(0, 4), all = Content.VILLAGERS.map((x) => x.id);
    let hits = 0, picked = 0, pickHits = 0, spoken = 0, spokenHits = 0; const lost = [];
    for (const id of spread(quiz)) {
      Game.expect = id; const head = top(L('Who is waving goodbye?')) + face(id); let v = null, aloud = false;
      if (Voice.on && (await ask(head + `<div class="stackup">${Voice.mic(L('Say the name<span>3 coins if you remember it.</span>'))}${btn('pick', L('Pick from a list<span>2 coins if you get it right.</span>'))}</div>`)) === 'mic') {
        v = await Voice.answer(head, (t) => C.heardName(t, all, Lang.code), nm, L('Pick from a list')); aloud = v !== null;
      }
      if (v === null) { const opts = spread([id, ...spread(st.met.filter((x) => x !== id)).slice(0, 3)]); v = await ask(head + `<div class="picks">${opts.map((o) => btn(o, nm(o))).join('')}</div>${unsure()}`); }
      const ok = v === id, open = v === C.UNSURE; hits += ok; if (!ok) lost.push(id); if (aloud) { spoken++; spokenHits += ok; } else { picked++; pickHits += ok; }
      if (ok) Sound.good(); else if (!open) Sound.bad();
      await ask(top(ok ? L('Yes, that is {0}', nm(id)) : L('This is {0}', nm(id))) + face(id) + (ok ? '' : open ? `<p>${L('That is fine. Take another look at {0}.', nm(id))}</p>` : `<p class="no">${L('You said {0}. Take another look at {1}.', nm(v), nm(id))}</p>`) + btn('ok', L('Next'), 'go'));
    }
    if (picked && !(heard && Sound.words)) rec(heard ? 'nameHeard' : 'nameRead', pickHits, picked);
    if (spoken) rec('nameSaid', spokenHits, spoken);
    Walk.met(ids);
    st.lv.names = C.level(st.lv.names, g.slips <= 1 && hits === quiz.length ? 1 : g.slips > ids.length ? 0 : 0.7, 3, 8);
    await finish('green', ids.length * 2 + hits * 2 + spokenHits, [[L('Pairs found'), ids.length], [L('Cards you had seen but missed'), g.slips], [L('Names remembered at the end'), L('{0} of {1}', hits, quiz.length)]], '', [hits / quiz.length * 0.7 + Math.max(0, 1 - g.slips / ids.length) * 0.3, Math.round((hits / quiz.length) * 100)],
      lost.length ? [L(lost.length === 1 ? 'One name: {0}.' : 'These names: {0}.', Lang.list(lost.map(nm))), L('Find one thing in the face, such as the hair or the smile, and say it aloud together with the name.')] : g.slips > ids.length ? [L('Cards you had already seen were hard to find again.'), L('When you turn a card, say its place aloud: Orla, top left.')] : null);
  }

  // ---------- A small job that keeps the mind busy ----------
  async function busy(n, why) {
    const food = ['bread', 'honey', 'apples'];
    await ask(top(L('A quick job first')) + `<p>${why}</p><p>${L('Sort {0} parcels into food and not food.', n)}</p>` + btn('ok', L('Start sorting'), 'go'));
    let prev = '';
    for (let i = 0; i < n; i++) {
      const g = spread(C.GOODS.filter((x) => x !== prev))[0]; prev = g;
      for (Game.expect = food.includes(g) ? 'food' : 'not'; ;) {
        const v = await ask(top(L('Parcel {0} of {1}', i + 1, n)) + `<div class="face icon">${Film.good(g)}</div><p class="name thing">${Lang.good(g)}</p><div class="two">${btn('food', L('Food'))}${btn('not', L('Not food'))}</div>`);
        if (v === Game.expect) break; Sound.bad();
      }
    }
  }

  // ---------- Market: spoken orders ----------
  async function market() {
    const L0 = Math.min(st.lv.orders, st.met.length), sizes = [...new Set([L0 - 1, L0, L0 + 1].map((n) => Math.max(2, Math.min(st.met.length, 8, n))))];
    const names = sizes.length === 3 ? ['Safe', 'Steady', 'Bold'] : ['Safe', 'Bold'], pays = sizes.length === 3 ? [4, 5, 7] : [4, 6], extra = st.built.includes('workshop') ? 1 : 0;
    const k = +(await begin(top(L('How many orders will you take?')) + `<p>${L('Villagers will tell you what to send and where. You deliver from memory, so more orders pay better but are harder to hold. A delivery that is completely wrong costs 1 coin. Choosing “I don’t remember” costs nothing.')}</p><div class="stackup">${sizes.map((n, i) => btn(i, `${L(names[i])}: ${Lang.count(n, 'order')}<span>${L('{0} coins for each one you get right', pays[i] + extra)}</span>`, i === sizes.length - 2 ? 'go' : '')).join('')}</div>`));
    const n = sizes[k], full = pays[k] + extra, list = C.orders(n, st.met), noted = new Set();
    for (let i = 0; i < list.length; i++) {
      const o = list[i], clip = `o_${VILLAGER[o.who].v}_${o.good}_${o.place}`, words = Lang.order(o); let again = 1;
      const show = (busyNow) => draw(top(L('Order {0} of {1}', i + 1, n)) + face(o.who) + ear(noted.has(i) || Sound.words ? words : L('{0} is asking for something', nm(o.who))) + `<div class="row">${btn('again', L(again ? 'Hear it again' : 'Heard twice'), '', busyNow || !again ? 'disabled' : '')}${btn('note', noted.has(i) ? L('Written down') : L('Write a note ({0} left)', st.notes), '', busyNow || noted.has(i) || !st.notes ? 'disabled' : '')}${btn('next', L(i + 1 < n ? 'Next villager' : 'That is everyone'), 'go', busyNow ? 'disabled' : '')}</div>`);
      show(true); await sleep(500); await Sound.say(clip); show(false);
      for (let v; (v = (await tap()).v) !== 'next';) { if (v === 'again') { again--; show(true); await Sound.say(clip); } if (v === 'note') { noted.add(i); st.notes--; save(); } show(false); }
    }
    await busy(6, L('The carts are being loaded. Keep the orders in mind.'));
    let sum = 0, right = 0, marks = 0, badGood = 0, badPlace = 0; const turns = spread(list.map((_, i) => i));
    for (let q = 0; q < turns.length; q++) {
      const i = turns[q], o = list[i], note = noted.has(i) ? `<p class="note">${Lang.order(o)}</p>` : '';
      Game.expect = o.good; Game.order = o; let good = null, place = null;
      const head = top(L('Delivery {0} of {1}', q + 1, n)) + face(o.who) + note + `<h3>${L('What did {0} ask for, and where should it go?', nm(o.who))}</h3>`;
      if (Voice.on && (await ask(head + `<div class="stackup">${Voice.mic(L('Say the order'))}${btn('pick', L('Choose from a list'))}</div>`)) === 'mic') {
        const r = await Voice.answer(head, (t) => { const x = C.heardOrder(t, Lang.code); return x.good && x.place ? x : null; }, Lang.order, L('Choose from a list'));
        if (r) ({ good, place } = r);
      }
      if (!good) good = await ask(top(L('Delivery {0} of {1}', q + 1, n)) + face(o.who) + note + `<h3>${L('What did {0} ask for?', nm(o.who))}</h3><div class="picks">${C.GOODS.map((g) => btn(g, Film.photo(g) + Lang.good(g))).join('')}</div>${unsure()}`);
      Game.expect = o.place;
      if (!place) place = await ask(top(L('Delivery {0} of {1}', q + 1, n)) + face(o.who) + note + `<h3>${good === C.UNSURE ? L('Where should it go?') : L('Where should the {0} go?', Lang.good(good))}</h3><div class="picks">${C.PLACES.map((p) => btn(p, Lang.place(p))).join('')}</div>${unsure()}`);
      const got = C.pay(o, good, place, full), ok = got === full, open = good === C.UNSURE || place === C.UNSURE; sum += got; right += ok; badGood += good !== o.good; badPlace += place !== o.place; marks += ok ? 1 : got > 0 ? 0.5 : 0;
      if (ok) { Sound.good(); World.send(o.place); } else if (!open) Sound.bad();
      await ask(top(L(ok ? 'Delivered' : got > 0 ? 'Half right' : open ? 'That is fine' : 'Not quite')) + face(o.who) + `<p class="${ok ? 'yes' : open ? 'tell' : 'no'}">${L('{0} asked for: {1}.', nm(o.who), Lang.order(o))}</p>` + btn('ok', L(q + 1 < n ? 'Next delivery' : 'Finish'), 'go'));
    }
    rec('orders', right, n); Walk.met([...new Set(list.map((o) => o.who))]);
    const sc = right / n; if (n >= st.lv.orders || sc < 0.5) st.lv.orders = C.level(st.lv.orders, sc, 2, 7);
    await finish('market', Math.max(0, sum), [[L('Orders exactly right'), L('{0} of {1}', right, n)], [L('Notes used'), noted.size]], '', [marks / L0, right],
      right === n ? null : [L(badPlace > badGood ? 'You remembered what they wanted. The places slipped.' : badGood > badPlace ? 'You remembered the places. What they wanted slipped.' : 'Both the things and the places slipped a little.'), sc < 0.5 && n > sizes[0] ? L('Take one order fewer, and write a note for the hardest one.') : L('Put the thing and the place in one picture, such as bread flying into the mill.')]);
  }

  // ---------- Sky Dock: lantern paths. Animals pop up without a sound, so the path is remembered by eye ----------
  async function dock() {
    const box = $('lamps'), start = () => draw(top(L('Guide the airships in')) + `<p id="l-msg" role="status">${L('Small animals are hiding in the lanterns. They will pop up one at a time. When they stop, tap the same lanterns in the same order.')}</p><div class="row">${btn('ok', L('Show me the first path'), 'go')}${btn('demo', L('Show me how'), 'how')}</div>`, 'low'); start(); World.time(1);
    box.hidden = false; box.className = World.ok ? '' : 'plain';
    box.innerHTML = World.LAMPS.map((_, i) => `<button data-v="${i}" aria-label="${L('Lantern {0}', i + 1)}" disabled><span class="pet"></span></button>`).join('');
    const els = [...box.children], put = () => els.forEach((b, i) => { const p = World.lampAt(i); b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px'; }); put(); addEventListener('resize', put);
    const reel = (i) => els[i].querySelector('.reel'), light = (i, on, clip) => { els[i].classList.toggle('lit', on); World.lamp(i, on); if (on) Film.play(reel(i), clip || 'hi', clip ? 'loop' : 'once'); };
    const show = async (p) => { for (const i of p) { light(i, true); await sleep(1250); light(i, false); await sleep(280); } };
    // Every airship brings the animals out of different lanterns, so it is always the place that has to be remembered.
    const hide = () => spread(Content.ANIMALS).forEach((n, i) => { els[i].querySelector('.pet').innerHTML = Film.reel(n); Film.play(reel(i), 'hi', 'ready'); });
    while ((await tap()).v === 'demo') { box.hidden = true; await Demo.show('dock'); box.hidden = false; start(); }
    const say = (t, more) => { draw(`<p id="l-msg" role="status" style="font-size:21px"><b>${t}</b></p>${more || ''}`, 'low'); };
    const both = { contains: (b) => box.contains(b) || panel.contains(b) }; let ships = 0, sum = 0, best = 0, part = 0; const miss = [];
    try {
      for (let r = 0; r < 3; r++) {
        const p = C.path(st.lv.lamps, 9), extra = st.built.includes('lookout') ? 2 : 0; hide(); say(L('Airship {0} of 3. Watch who pops up.', r + 1)); await sleep(1100); await Ears.watch(() => show(p));
        say(L('Hold it in mind.')); await sleep(2000); say(L('Your turn. Tap {0} lanterns in the same order.', p.length), unsure()); els.forEach((b) => { b.disabled = false; });
        let ok = true, open = false, k = 0;
        for (const i of p) { Game.expect = String(i); const a = (await tap(both)).v, v = +a; if (a === C.UNSURE) { ok = false; open = true; break; } Sound.pop(); const right = v === i; light(v, true, right ? '' : 'oops'); if (!right) els[v].classList.add('oops'); setTimeout(() => { light(v, false); els[v].classList.remove('oops'); }, right ? 620 : 900); if (!right) { ok = false; break; } k++; await sleep(120); }
        els.forEach((b) => { b.disabled = true; }); part += ok ? 1 : (k / p.length) * 0.6; if (!ok) miss.push([k, p.length]);
        if (ok) { ships++; sum += p.length + 1 + extra; best = Math.max(best, p.length); Sound.good(); World.arrive(); say(L('Safely home.')); st.lv.lamps = C.level(st.lv.lamps, 1, 2, 9); await sleep(600); p.forEach((i) => { light(i, true, 'yay'); els[i].classList.add('yay'); }); await sleep(2000); p.forEach((i) => { light(i, false); els[i].classList.remove('yay'); }); await sleep(200); }
        else { if (!open) Sound.bad(); say(L(open ? 'That is fine. This was the path.' : 'That one drifted off course. This was the path.')); await sleep(1300); await show(p); st.lv.lamps = C.level(st.lv.lamps, 0, 2, 9); await sleep(700); }
        save();
      }
    } finally { removeEventListener('resize', put); box.hidden = true; World.time(1 - st.turns / Game.maxTurns()); }
    rec('lamps', ships, 3); World.go('dock');
    await finish('dock', sum + 2, [[L('Airships guided in'), L('{0} of {1}', ships, 3)], [L('Longest path'), best ? Lang.count(best, 'lantern') : L('None this time')]], '', [part / 3, best], broke('dock', miss));
  }

  // ---------- Bell Tower: tunes (ears only, nothing lights up) ----------
  const NAME = ['Deep', 'Low', 'Middle', 'High'];
  const art = (s) => `<u class="sign s-ring" style="width:${s}%" aria-hidden="true"></u>`;
  const bellRow = (one) => `<div class="bells" dir="ltr">${NAME.map((c, i) => one(i, art(100 - i * 14) + L(c))).join('')}</div>`;
  async function bell() {
    const bells = (off) => bellRow((i, t) => btn(i, t, '', off ? 'disabled' : ''));
    const start = () => draw(top(L('Remember the tune')) + `<p>${L('Tap the bells to hear them. When you know them, listen to a tune and play it back.')}</p>${bells()}<button class="link nosound" data-nosound="">${L('No sound?')}</button><div class="row">${btn('go', L('I know the bells'), 'go')}${btn('demo', L('Show me how'), 'how')}</div>`); start();
    const ring = (i) => { Sound.bell(i); const b = panel.querySelectorAll('.bells button')[i]; if (b) { b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 260); } };
    for (let v; (v = (await tap()).v) !== 'go';) { if (v === 'demo') { await Demo.show('bell'); start(); } else ring(+v); }
    let good = 0, sum = 0, best = 0, part = 0; const miss = [];
    for (let r = 0; r < 3; r++) {
      const t = []; while (t.length < st.lv.bells) { const x = Math.floor(Math.random() * 4); if (t.length < 2 || x !== t[t.length - 1] || x !== t[t.length - 2]) t.push(x); }
      const play = async () => { if (Sound.off) return light(); await Sound.tune(t, 800); if (Sound.off) await light(); }, light = async () => { for (const i of t) { ring(i); await sleep(800); } };
      draw(top(L('Tune {0} of 3', r + 1)) + ear(L(Sound.off ? 'Watch which bells light up' : 'Listen')) + bells(true)); await sleep(900); await play(); await sleep(900);
      draw(top(L('Tune {0} of 3', r + 1)) + `<p><b>${L('Your turn.')}</b>${L(' Play {0} bells in the same order.', t.length)}</p>${bells()}${unsure()}`);
      let ok = true, open = false, k = 0; for (const i of t) { Game.expect = String(i); const a = (await tap()).v, v = +a; if (a === C.UNSURE) { ok = false; open = true; break; } ring(v); if (v !== i) { ok = false; break; } k++; } part += ok ? 1 : (k / t.length) * 0.6; if (!ok) miss.push([k, t.length]); await sleep(900);
      if (ok) { good++; sum += t.length + 2; best = Math.max(best, t.length); }
      st.lv.bells = C.level(st.lv.bells, ok ? 1 : 0, 2, 9); save();
      if (!ok) { draw(top(L(open ? 'That is fine' : 'Not that one')) + `<p>${L('Here is how it went.')}</p>${bells(true)}`); for (const i of t) { ring(i); await sleep(800); } } else { Sound.good(); draw(top(L('That is the tune')) + bells(true)); }
      await sleep(1100);
    }
    rec('bells', good, 3);
    await finish('bell', sum + 2, [[L('Tunes played back'), L('{0} of {1}', good, 3)], [L('Longest tune'), best ? Lang.count(best, 'bell') : L('None this time')]], '', [part / 3, best], broke('bell', miss));
  }

  // ---------- Lookout: quick looks ----------
  // An animal in the middle and a lantern at the edge, both seen for a moment and then covered by cloud. The answers have no time limit.
  // The idea is that of the "speed" training in the ACTIVE study (see README). This is not the same program.
  const sky = (mid, one) => `<div class="look" dir="ltr">${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return one(i, `left:${(50 + 40 * Math.sin(a)).toFixed(1)}%;top:${(50 - 40 * Math.cos(a)).toFixed(1)}%`); }).join('')}<span class="mid">${mid}</span></div>`;
  // Adds a class for this many thousandths of a second, counted in whole pictures of the screen.
  const flash = (el, ms) => Game.live(new Promise((ok) => { requestAnimationFrame((t0) => { el.classList.add('on'); const next = (t) => { if (t - t0 >= ms / Game.speed - 4) { el.classList.remove('on'); ok(); } else requestAnimationFrame(next); }; requestAnimationFrame(next); }); }));
  async function lookout() {
    await begin(top(L('Quick looks')) + `<p>${L('An animal appears in the middle and a lantern at the edge, only for a moment. Then you say who it was and where the lantern was.')}</p><p>${L('When you get two in a row, the next look is shorter. There is no hurry with the answers.')}</p><p class="small">${L('If quick flashes bother your eyes, skip this place.')}</p>` + btn('ok', L('I am ready'), 'go'));
    const N = 10, g = C.quick(Math.max(1, st.lv.looks - 1)); let right = 0, msg = L('Keep your eyes on the middle.'), good = '', mid = 0, edge = 0;
    for (let r = 0; r < N; r++) {
      const three = spread(Content.ANIMALS).slice(0, 3), who = three[0], at = Math.floor(Math.random() * 8), title = top(L('Look {0} of {1}', r + 1, N));
      const board = (cls) => sky(Film.reel(who), (i, p) => `<span class="spot ${i === at ? 'hit' : ''}" style="${p}">${ICON.lantern}</span>`).replace('class="look"', `class="look ${cls || ''}"`);
      Game.expect = null; draw(title + `<p class="${good}" role="status">${msg}</p>${board()}<div class="row">${btn('show', L('Show me'), 'go', 'disabled')}</div>`);
      const el = panel.querySelector('.look'); await Game.live(Film.play(el.querySelector('.reel'), 'yay', 'still')); const b = panel.querySelector('[data-v=show]'); b.disabled = false; await tap(); b.disabled = true;
      await sleep(700); await flash(el, C.LOOKS[g.step - 1]); el.classList.add('cloud'); await sleep(600);
      Game.expect = who; const opts = spread(three), no = unsure(L('I did not see it'));
      draw(title + `<h3>${L('Who was in the middle?')}</h3><div class="picks pets">${opts.map((n) => btn(n, Film.reel(n), '', `aria-label="${L(ANIMAL[n])}"`)).join('')}</div>${no}`); panel.querySelectorAll('.reel').forEach((x) => Film.play(x, 'yay', 'still'));
      const a = (await tap()).v; Game.expect = 'p' + at;
      const p = await ask(title + `<h3>${L('Where was the lantern?')}</h3>${sky('', (i, s) => btn('p' + i, '', 'spot', `style="${s}" aria-label="${L('Place {0}', i + 1)}"`))}${no}`);
      const ok = a === who && p === 'p' + at; right += ok; mid += a !== who; edge += p !== 'p' + at; g.add(ok); if (ok) Sound.good();
      good = 'yes'; msg = L('Both right. Here comes the next one.');
      // After a miss the picture is shown again, for as long as the player wants.
      if (!ok) { draw(title + `<p class="tell">${a === who ? L('The animal was right. The lantern was here.') : L('This is what it was.')}</p>${board('on')}<div class="row">${btn('ok', L('Next'), 'go')}</div>`); Film.play(panel.querySelector('.reel'), 'yay', 'still'); msg = L('Keep your eyes on the middle.'); good = ''; await tap(); }
    }
    st.lv.looks = g.step; rec('looks', right, N);
    await finish('lookout', 3 + Math.round(right * 0.8), [[L('Looks you caught'), L('{0} of {1}', right, N)], [L('Shortest look you caught'), g.best ? Family.PLACE.lookout[1](g.best) : L('None this time')]], '', [right / N, g.best],
      right === N ? null : edge >= mid ? [L('The lantern at the edge slipped more often than the animal.'), L('Look straight at the middle and keep your eyes still. The edge comes to you by itself.')] : [L('The animal in the middle slipped more often than the lantern.'), L('Name the animal to yourself first. Then think of where the lantern was.')]);
  }
  const ANIMAL = { owl: 'Owl', frog: 'Frog', cat: 'Cat', rabbit: 'Rabbit', penguin: 'Penguin', monkey: 'Monkey', elephant: 'Elephant', duck: 'Duck', lion: 'Lion' };

  // ---------- Inn: stories and conversations, read or heard now and asked about in the evening ----------
  const talk = (t) => `<div class="talk">${t.say.map(([w, x]) => `<p><span class="mini">${Film.photo(w)}</span><span><b>${nm(w)}</b>${x}</span></p>`).join('')}</div>`;
  const text = (t) => (t.kind === 'story' ? `<p class="story">${t.say[0][1]}</p>` : talk(t));
  async function inn() {
    const t = Lang.tales.slice().sort((a, b) => (st.tales[a.id] || 0) - (st.tales[b.id] || 0))[0], story = t.kind === 'story';
    const mode = await readOrHear(L(story ? 'A story by the fire' : 'Two neighbors talking'), `${story ? L('The innkeeper has a story called “{0}”.', t.title) : L('You overhear a conversation called “{0}”.', t.title)} ${L('Take it in now. You will be asked about it this evening.')}`, ['taleRead', 'taleHeard'], L('Read it once, at your own pace.'), L('Close your eyes if you like. You can hear it twice.'));
    if (mode === 'read') await ask(top(t.title) + text(t) + btn('ok', L('I have read it'), 'go'), 'wide');
    else {
      let left = 1;
      const show = (on) => draw(top(t.title) + ear(L(on ? 'Listen' : Sound.off ? 'Read it on the screen' : 'That was the end')) + `${Sound.words ? text(t) : ''}<div class="row">${btn('again', L(left ? 'Hear it once more' : 'Heard twice'), '', on || !left ? 'disabled' : '')}${btn('ok', L('I will remember'), 'go', on ? 'disabled' : '')}</div>`);
      show(true); await sleep(600); await Sound.tale(t.id); show(false);
      while ((await tap()).v === 'again') { left--; show(true); await Sound.tale(t.id); show(false); }
    }
    st.tales[t.id] = (st.tales[t.id] || 0) + 1; st.innDay = st.day; st.innOn = C.dayKey(new Date()); st.pending.push({ id: t.id, mode: mode === 'heard' && Sound.words ? 'both' : mode }); save();
    await finish('inn', 3, [[L(story ? 'Story' : 'Conversation'), t.title]], L('Keep it in mind. The innkeeper will ask four questions this evening, and each right answer earns 3 coins.'));
  }

  // ---------- Evening ----------
  async function evening() {
    World.time(1); World.go(st.pending.length ? 'inn' : 'hub');
    while (st.pending.length) {
      const p = st.pending[0], t = Lang.tales.find((x) => x.id === p.id);
      if (st.lastPlace === 'inn') await busy(8, L('The innkeeper needs a hand before the questions.'));
      // Telling it back comes first, before the questions can give anything away.
      const facts = Lang.facts[t.id], tale = await Tell.back(t, facts); let told = 0;
      let hits = 0; const gone = [];
      for (let i = 0; i < t.q.length; i++) {
        const [q, right, ...wrong] = t.q[i]; Game.expect = right;
        const opts = spread([right, ...wrong]);
        const a = await ask(`<div class="top"><h2>${t.title}</h2></div><p class="small">${L('Question {0} of {1}', i + 1, t.q.length)}</p><h3>${q}</h3><div class="stackup">${opts.map((o, k) => btn(k, o)).join('')}${unsure()}</div>`);
        const open = a === C.UNSURE, ok = !open && opts[+a] === right; hits += ok; if (!ok) gone.push(right); if (ok) Sound.good(); else if (!open) Sound.bad();
        await ask(`<div class="top"><h2>${L(ok ? 'That is right' : open ? 'That is fine' : 'Not quite')}</h2></div><p>${q}</p><p class="${ok ? 'yes' : open ? 'tell' : 'no'}">${right}</p>` + btn('ok', L('Next'), 'go'));
      }
      Walk.told(t.id);
      if (p.mode !== 'both') rec(p.mode === 'heard' ? 'taleHeard' : 'taleRead', hits, t.q.length);
      if (tale) { told = await Tell.score(t, facts, tale); st.coins += told; st.earned += told; }
      st.coins += hits * 3; st.earned += hits * 3; st.pending.shift(); st.lastPlace = '';
      const got = Family.score('inn', hits / t.q.length, Math.round((hits / t.q.length) * 100)), g = Levels.add('inn', hits / t.q.length, Math.round((hits / t.q.length) * 100), got.record); save(); Sound.win(hits / t.q.length, got.record, g.fresh);
      await ask(top(t.title, false) + g.html + `<ul class="gains"><li><span>${L('Questions answered right')}</span><b>${L('{0} of {1}', hits, t.q.length)}</b></li><li><span>${L('Coins earned')}</span><b>${ICON.coin}${hits * 3 + told}</b></li>${gains(got.lines)}</ul>${got.note ? `<p class="yes">${got.note}</p>` : ''}${gone.length ? Game.slipped([gone.map((x) => `“${x}”`).join(', '), L('Right after a story, tell it to yourself once in your own words, from beginning to end.')]) : ''}` + btn('ok', L('Go on'), 'go')); await Levels.cheer(g);
    }
    if (Ten.pending()) await Ten.recall();
    const rest = Plan.next(), today = rest ? `<div class="slip"><p><b>${L('Still on today’s plan')}</b>${L('{0}. It waits for you in the new day on the island.', rest.title)}</p></div>` : `<p class="yes">${L('Today’s plan is done. Well done.')}</p><p>${Plan.nextDay()}</p>`;
    const morning = 1 + (st.built.includes('library') ? 1 : 0), left = 8 - st.built.length;
    const over = () => ask(`<h2>${L('The end of day {0}', st.day)}</h2><ul class="gains"><li><span>${L('Coins earned today')}</span><b>${ICON.coin}${st.earned}</b></li><li><span>${L('Coins saved')}</span><b>${ICON.coin}${st.coins}</b></li>${st.shone ? `<li><span>${L('Lanterns lit today')}</span><b>${st.shone}</b></li>` : ''}${gains([[L('Points today'), Lang.number(C.dayPoints(st.pts[C.dayKey(new Date())] || []))]])}</ul><p>${left ? L('Buildings still to go: {0}.', left) : L('The whole town is rebuilt.')} ${rest ? L('Your island is saved.') : L('This is a good place to stop for today. Your island is saved.')}</p>${today}${Family.standing() ? `<p class="yes">${Family.standing()}</p>` : ''}<div class="stackup">${btn('next', `${L('Start day {0}', st.day + 1)}<span>${st.built.includes('orchard') ? L('You get {0} and 8 coins from the orchard.', Lang.count(morning, 'note')) : L('You get {0}.', Lang.count(morning, 'note'))}</span>`, 'go')}${st.reminded ? '' : btn('remind', `${L('Remind me to play')}<span>${L('Your own calendar rings at a time you choose.')}</span>`)}</div>`);
    if (!rest) Sound.win(1); let v; while ((v = await over()) === 'remind') await Remind.show();
    if (v === 'next') { dawn(); Sound.fx('open', 0, 0.2); }
    Game.hub();
  }
  function dawn() {
    st.day++; st.earned = st.shone = 0; st.turns = Game.maxTurns(); st.notes = Math.min(6, st.notes + 1 + (st.built.includes('library') ? 1 : 0));
    if (st.built.includes('orchard')) st.coins += 8;
    const open = Game.SPOTS.map((s) => s[0]).filter((k) => k !== 'light' && C.opened(st, k));
    // What is still on today's plan pays double. After that, the places you have left longest, so every kind of memory gets its turn.
    const plan = Plan.steps().filter((x) => !x.done).map((x) => x.id);
    st.double = spread(open).sort((a, b) => plan.includes(b) - plan.includes(a) || (st.last[a] || 0) - (st.last[b] || 0)).slice(0, st.built.includes('square') ? 2 : 1);
    save();
  }
  return { green, market, dock, bell, lookout, inn, evening, sky, bells: (more) => bellRow((i, t) => `<button ${more(i)}>${t}</button>`) };
})();
