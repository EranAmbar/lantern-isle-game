// Shared parts: the player's game, sound, panels, the island map, building and settings.
const Game = (() => {
  const C = Core, $ = (id) => document.getElementById(id);
  const panel = $('panel'), check = $('check');
  const VILLAGER = Object.fromEntries(Content.VILLAGERS.map((v) => [v.id, v]));

  // ---------- Saved progress ----------
  const fresh = () => ({ v: 1, coins: 15, notes: 2, day: 1, turns: 3, built: [], met: [], seen: {}, lv: { names: 4, orders: 3, lamps: 3, bells: 3 },
    last: {}, double: ['green'], earned: 0, pending: [], tales: {}, innDay: 0, lastPlace: '', practice: {}, sessions: [], holdLen: 0, vol: 0.8, captions: false, speak: true, welcomed: false,
    lang: '', share: true, shareCheck: false, pts: {}, log: [], top: {}, holdLens: {}, advice: null, born: Date.now(), at: 0 });
  // One object for the life of the page: every file holds on to it, so it is refilled and never replaced.
  const st = fresh();
  const refill = (o) => { Object.keys(st).forEach((k) => delete st[k]); Object.assign(st, fresh(), o); };
  const save = () => Store.save(st);
  function rec(key, hits, total) { const p = (st.practice[key] = st.practice[key] || [0, 0]); p[0] += hits; p[1] += total; save(); }

  // ---------- Activities can be left at any moment: leaving makes every wait inside them stop ----------
  class Quit extends Error {}
  let job = null;
  const G = { speed: 1, expect: null };
  function run(fn) {
    if (job) job.kill();
    const j = {}; j.quit = new Promise((_, no) => { j.kill = () => { Sound.stop(); Voice.cancel(); no(new Quit()); }; }); j.quit.catch(() => {});
    job = j;
    return fn().catch((e) => { if (!(e instanceof Quit)) { console.error(e); throw e; } });
  }
  const live = (p) => Promise.race([p, job.quit]);
  const sleep = (ms) => live(new Promise((r) => setTimeout(r, ms / G.speed)));
  let want = null;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    Sound.wake();
    if (b.dataset.leave !== undefined) { check.hidden = true; World.sleep(false); return hub(); }
    // The microphone has to start inside the click itself.
    if (b.dataset.mic !== undefined) Voice.start(b.dataset.mic === 'more');
    if (b.dataset.v !== undefined && want && want.root.contains(b)) { const w = want; want = null; w.ok({ v: b.dataset.v, el: b }); }
  });
  const tap = (root) => live(new Promise((ok) => { want = { root: root || panel, ok }; }));
  // Points the 3D view at the free part of the screen: beside the panel, or above it on a phone.
  function aim() {
    const flat = innerHeight <= 520 && innerWidth > 560, slim = innerWidth <= 760 && !flat, W = innerWidth, H = innerHeight;
    if (Game.where === 'title') return World.shift(slim ? 0 : -W * 0.2, slim ? H * 0.17 : 0);
    if (flat) return World.shift(panel.hidden ? W * 0.26 : panel.className === 'low' ? 0 : W * (panel.className ? 0.37 : 0.29));
    if (!panel.hidden) return slim ? World.shift(0, panel.className ? 0 : Math.min(H * 0.27, panel.offsetHeight / 2)) : World.shift(panel.className ? 0 : Math.min(560, W * 0.46) / 2);
    const list = $('places').firstElementChild; World.shift(0, slim && list ? H / 2 - ($('hud').getBoundingClientRect().bottom + list.getBoundingClientRect().top) / 2 : 0);
  }
  function draw(html, cls) {
    panel.className = cls || ''; panel.innerHTML = html; panel.hidden = false; panel.scrollTop = 0;
    $('hud').hidden = $('places').hidden = true; $('tags').hidden = true;
    aim();
    panel.focus({ preventScroll: true });
  }
  const ask = async (html, cls) => { draw(html, cls); return (await tap()).v; };
  const top = (title, leave) => `<div class="top"><h2>${title}</h2>${leave === false ? '' : `<button class="link" data-leave>${L('Leave')}</button>`}</div>`;
  const btn = (v, label, cls, more) => `<button data-v="${v}" class="${cls || ''}" ${more || ''}>${label}</button>`;
  const face = (id) => `<div class="face">${Faces.portrait(VILLAGER[id])}</div>`;

  // ---------- Pictures ----------
  const ICON = {
    coin: '<svg viewBox="0 0 48 48" fill="none" stroke="#ff8a33" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="10"/></svg>',
    note: '<svg viewBox="0 0 48 48" fill="none" stroke="#f7f5f3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5h18l9 9v29H11zM29 5v9h9M18 23h13M18 31h13"/></svg>',
    sun: '<svg viewBox="0 0 48 48" fill="none" stroke="#ff8a33" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="9" fill="#ff8a33"/><path d="M24 4v5M24 39v5M4 24h5M39 24h5M10 10l3.5 3.5M34.5 34.5L38 38M38 10l-3.5 3.5M13.5 34.5L10 38"/></svg>',
    ear: '<svg class="icon" viewBox="0 0 48 48" fill="none" stroke="#3fe0f5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M7 19h8l11-9v28l-11-9H7zM33 18q5 6 0 12M38 12q11 12 0 24"/></svg>',
    mic: '<svg class="icon" viewBox="0 0 48 48" fill="none" stroke="#f7f5f3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="17" y="4" width="14" height="25" rx="7" fill="#ff7a1a" stroke="#ff7a1a"/><path d="M10 22q0 14 14 14t14-14M24 36v8M16 44h16"/></svg>',
    lantern: '<svg viewBox="0 0 48 48" fill="none" stroke="#3fe0f5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 4v6M16 10h16M14 16h20q7 9 0 20H14q-7-11 0-20zM16 42h16"/><circle cx="24" cy="26" r="4.5" fill="#3fe0f5"/></svg>',
    rope: '<svg viewBox="0 0 48 48" fill="none" stroke="#f7f5f3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="22" cy="16" rx="15" ry="7"/><path d="M7 16v8q15 14 30 0v-8M7 24v8q15 14 30 0v-8M37 32q7 4 5 11"/><ellipse cx="22" cy="16" rx="5" ry="2"/></svg>',
    bread: '<svg viewBox="0 0 48 48" fill="none" stroke="#f7f5f3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 38V24C1 17 7 9 16 9h16c9 0 15 8 7 15v14zM19 17l3 6M28 17l3 6"/></svg>',
    honey: '<svg viewBox="0 0 48 48" fill="none" stroke="#f7f5f3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6h20v7H14zM12 13h24q5 14 0 29H12q-5-15 0-29z"/><path d="M24 20l7 4v8l-7 4-7-4v-8z" fill="#ff8a3355"/></svg>',
    apples: '<svg viewBox="0 0 48 48" fill="none" stroke="#f7f5f3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 16c-6-5-17-2-17 10 0 11 9 19 17 15 8 4 17-4 17-15 0-12-11-15-17-10zM24 16q0-7 6-11"/></svg>',
    cloth: '<svg viewBox="0 0 48 48" fill="none" stroke="#f7f5f3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M34 10H12q-6 0-6 6v22h24V16q0-6 6-6t6 6-6 6h-6M12 22h12M12 30h12"/></svg>',
    lamps: '<svg viewBox="0 0 48 48" fill="none" stroke="#f7f5f3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M17 6h14M20 6v6M28 6v6M15 12h18l4 22H11zM15 42h18M24 34v8"/><path d="M24 18q5 6 0 11-5-5 0-11z" fill="#ff8a3388"/></svg>',
  };

  // ---------- Sound ----------
  const Sound = (() => {
    let ctx, out, on = [], words = {}, tales = {};
    const S = {
      ready: false,
      async init() {
        if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) { /* older iPhones follow the silent switch */ }
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (!out) { out = ctx.createGain(); out.connect(ctx.destination); S.volume(st.vol); }
        S.wake();
        await S.need(); S.ready = true;
      },
      // The recordings of the chosen language. Each is loaded once.
      async need() { const c = Lang.code; if (!words[c]) words[c] = await S.file('words'); },
      async file(n) { const r = await fetch(Lang.sound(n)); if (!r.ok) throw new Error('sound ' + n); const b = await r.arrayBuffer(); return new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)); },
      wake() { if (ctx && ctx.state !== 'running') ctx.resume(); },
      volume(v) { st.vol = v; if (out) out.gain.value = v * v * 1.7; },
      stop() { on.forEach((n) => { try { n.stop(); } catch (e) { /* already over */ } }); on = []; },
      play(buf, at, from, len) { const s = ctx.createBufferSource(); s.buffer = buf; s.connect(out); s.start(at, from, len); on.push(s); s.onended = () => { on = on.filter((x) => x !== s); }; },
      async say(id) { const m = Lang.voice[id], all = words[Lang.code]; if (!S.ready || !m || !all) return sleep(600); document.body.classList.toggle('speaking', id[0] === 'o' || id[0] === 'i'); S.play(all, ctx.currentTime + 0.05, Math.max(0, m[0] - 0.05), m[1] + 0.12); try { await sleep(m[1] * 1000 + 180); } finally { document.body.classList.remove('speaking'); } },
      // One number a second, timed by the sound card.
      async digits(list) { const t = ctx.currentTime + 0.15; list.forEach((d, i) => { const m = Lang.voice['d' + d]; S.play(words[Lang.code], t + i, m[0] - 0.04, m[1] + 0.1); }); await sleep(list.length * 1000 + 50); },
      async tale(id) { const k = Lang.code + id, b = (tales[k] = tales[k] || (await live(S.file(id)))); S.play(b, ctx.currentTime + 0.05, 0); await sleep(b.duration * 1000); },
      tone(f, len, loud, at) {
        if (!ctx) return; const t = ctx.currentTime + (at || 0.02);
        [[1, 1], [2, 0.35], [3, 0.16], [4.2, 0.07]].forEach(([k, a]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * a, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + len / Math.sqrt(k)); o.connect(g); g.connect(out); o.start(t); o.stop(t + len); on.push(o); });
      },
      bell(i) { S.tone([175, 233, 311, 415][i], 1.1, 0.5); },
      good() { S.tone(392, 0.5, 0.16); S.tone(523, 0.7, 0.16, 0.12); },
      bad() { S.tone(196, 0.5, 0.16); },
    };
    return S;
  })();

  // ---------- Speaking an answer ----------
  // Uses the page's dictation service: it gives this page words, never sound. Only scores are saved.
  const Voice = (() => {
    const deaf = {}; // languages the service turned down
    let d = null, off = false, text = '', part = '', state = 'idle', err = null, wake = () => {};
    const said = () => (text + ' ' + part).replace(/\s+/g, ' ').trim();
    const WHY = { not_granted: 'The microphone is not allowed for this page.', dismissed: 'The microphone question was closed.', unavailable: 'Speaking is not available here.', rate_limited: 'The microphone is busy. Try again in a moment.' };
    const mic = (label, more, cls) => `<button data-v="mic" data-mic="${more ? 'more' : ''}" class="${cls === undefined ? 'go' : cls}">${label}</button>`;
    const V = {
      mic, get has() { return !!d && !off && !deaf[Lang.code]; }, get on() { return V.has && st.speak; },
      async init() {
        try { d = window.claude && window.claude.use ? await window.claude.use('dictation') : null; } catch (e) { d = null; }
        if (!d) return;
        d.onPartial((e) => { part = e.text; wake(); });
        d.onFinal((e) => { text += e.text; part = ''; wake('final'); });
        d.onState((e) => { state = e.state; if (e.state === 'idle' && WHY[e.reason]) err = e.reason; wake('state'); });
      },
      start(more) {
        if (!d) return; Sound.stop(); if (!more) text = ''; part = ''; err = null; state = 'starting';
        d.start({ language: Lang.code }).catch((e) => { err = (e && e.code) || 'upstream_error'; if (err === 'not_granted') off = true; if (err === 'unavailable') deaf[Lang.code] = true; state = 'idle'; wake('state'); });
      },
      async stop() { try { await Promise.race([d.stop(), new Promise((r) => setTimeout(r, 4000))]); } catch (e) { /* keep what we have */ } return said(); },
      cancel() { wake = () => {}; if (d && state !== 'idle') d.stop().catch(() => {}); },
      // Runs after a microphone button was pressed. Gives back the words, or null if the player would rather tap.
      async hear(head, short, alt) {
        for (;;) {
          draw(`${head}<div class="ear">${ICON.mic}<span id="v-state">${L('Listening')}</span></div><p class="said" id="v-said"></p><div class="row">${btn('done', L('I am done'), 'go')}${btn('alt', alt)}</div>`);
          const event = new Promise((ok) => {
            wake = (k) => {
              const a = $('v-said'), b = $('v-state'); if (a) a.textContent = said(); if (b) b.textContent = L(state === 'starting' ? 'Getting the microphone ready' : 'Listening');
              if (k === 'final' && short && text.trim()) ok({ v: 'done' }); if (k === 'state' && state === 'idle') ok({ v: 'idle' });
            };
          });
          wake('state');
          const { v } = await Promise.race([tap(), live(event)]); wake = () => {};
          if (v === 'alt') { V.cancel(); return null; }
          const t = v === 'done' ? await live(V.stop()) : said();
          if (t && (v === 'done' || short)) return t;
          draw(`${head}<p class="no">${L(WHY[err] || (t ? 'The microphone stopped.' : 'I did not catch any words.'))}</p><p class="said" id="v-said"></p><div class="row">${V.has ? mic(L(t ? 'Keep going' : 'Try again'), !!t) : ''}${t ? btn('done', L('I am done')) : ''}${btn('alt', alt)}</div>`);
          $('v-said').textContent = t; const next = (await tap()).v;
          if (next === 'alt') return null; if (next === 'done') return t;
        }
      },
      // Listens, says back what was understood, and lets the player correct it, so a mishearing is never marked wrong.
      async answer(head, read, sayIt, alt) {
        for (let t; (t = await V.hear(head, true, alt)) !== null;) {
          const got = read(t);
          draw(`${head}<p>${L(got ? 'I heard:' : 'I heard this, but could not find an answer in it:')}</p><p class="said" id="v-said"></p><div class="row">${got ? btn('yes', L('Yes, that is my answer'), 'go') : ''}${mic(L('Say it again'), false, got ? '' : 'go')}${btn('alt', alt)}</div>`);
          $('v-said').textContent = got ? sayIt(got) : t; const v = (await tap()).v;
          if (v === 'yes') return got; if (v === 'alt') return null;
        }
        return null;
      },
    };
    return V;
  })();

  // ---------- The island map ----------
  const SPOTS = [
    ['green', 'Village Green', 'Faces and names'], ['market', 'Market', 'Spoken orders'], ['inn', 'Inn', 'Stories and talks'],
    ['dock', 'Sky Dock', 'Lantern paths'], ['bell', 'Bell Tower', 'Bell tunes'], ['light', 'Lighthouse', 'Memory check-up'],
  ];
  const plan = () => C.schedule(C.mine(st.sessions, Lang.code), C.dayKey(new Date()));
  function why(k) {
    if (k === 'light') return '';
    if (k !== 'green' && st.met.length < 4) return 'Meet the villagers first';
    if (k === 'inn' && st.innDay === st.day) return 'Open again tomorrow';
    return '';
  }
  function hub(msg) {
    run(async () => {
      if (st.turns <= 0) return Play.evening();
      Game.where = 'hub'; panel.hidden = true; panel.innerHTML = ''; $('lamps').hidden = true; check.hidden = true;
      World.sleep(false); World.go('hub'); World.time(1 - st.turns / maxTurns());
      const all = maxTurns();
      $('hud').hidden = false;
      $('hud').innerHTML = `<span>${L('Day {0}', st.day)}</span><span title="${L('Coins')}" aria-label="${Lang.count(st.coins, 'coin')}" role="img">${ICON.coin}${st.coins}</span><span title="${L('Notes you can write')}" aria-label="${L('Notes you can write')}: ${st.notes}" role="img">${ICON.note}${st.notes}</span><span role="img" aria-label="${L('{0} of {1} turns of daylight left', st.turns, all)}">${Array.from({ length: all }, (_, i) => `<i class="${i < st.turns ? '' : 'off'}">${ICON.sun}</i>`).join('')}</span><div><button id="b-build">${L('Build')}</button><button id="b-fam">${L('Family')}</button><button id="b-prog">${L('Progress')}</button><button id="b-set">${L('Settings')}</button></div>`;
      $('b-build').onclick = () => run(shop); $('b-fam').onclick = () => run(Family.board); $('b-prog').onclick = () => run(() => Progress.show()); $('b-set').onclick = () => run(settings);
      const open = SPOTS.filter(([k]) => k !== 'bell' || st.built.includes('bell'));
      const one = ([k, n, sub]) => { const no = why(k), p = plan(); return `<button data-go="${k}" class="${!no && st.double.includes(k) ? 'double' : ''}" ${no ? 'disabled' : ''}>${L(n)}<small>${L(no || sub)}</small>${!no && st.double.includes(k) ? '<span class="badge">' + L('Pays double') + '</span>' : k === 'light' && p.open ? `<span class="badge">${p.kind === 'baseline' ? L('Baseline {0} of 3', p.n) : L('Check-up ready')}</span>` : ''}</button>`; };
      const slim = innerWidth <= 760 || innerHeight <= 520 || !World.ok;
      const say = msg || (st.met.length < 4 ? L('Start at the Village Green to meet the villagers.') : st.turns === 1 ? L('The sun is low. One turn left today.') : slim ? L('Where to next, {0}?', esc(Store.who.name)) : L('{0} turns of daylight left. Where to next, {1}?', st.turns, esc(Store.who.name)));
      $('tags').hidden = slim; $('tags').innerHTML = slim ? '' : open.map(one).join('');
      $('places').hidden = false; $('places').innerHTML = `<p><span>${say}</span></p>` + (slim ? open.map(one).join('') : '');
      for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => visit(b.dataset.go);
      World.mark(Object.fromEntries(open.filter(([k]) => !why(k)).map(([k]) => [k, st.double.includes(k) ? 2 : 1])));
      aim(); place();
    });
  }
  function chips() {
    const box = $('chips'); box.hidden = Game.where !== 'title' || !World.ok || innerWidth < 900; if (box.hidden) return;
    const side = { eyes: -112, ears: -8, mouth: 42 }, edge = World.partAt('ears'); if (!edge) return;
    for (const c of box.children) { const p = World.partAt(c.dataset.p); if (!p) continue; c.style.transform = `translate(${Math.min(innerWidth - c.offsetWidth - 16, edge[0] + 44).toFixed(1)}px,${(p[1] + side[c.dataset.p]).toFixed(1)}px)`; c.classList.toggle('on', World.part === c.dataset.p); }
  }
  function place() {
    if (Game.where === 'title' || !$('chips').hidden) chips();
    if ($('tags').hidden) return;
    const seen = [];
    for (const b of $('tags').children) {
      const p = World.tag(b.dataset.go); if (!p) continue;
      const w = b.offsetWidth, h = b.offsetHeight;
      let x = Math.max(8, Math.min(innerWidth - w - 8, p[0] - w / 2)), y = Math.max(80, Math.min(innerHeight - h - 80, p[1] - h));
      for (const s of seen) if (x < s.x + s.w + 6 && s.x < x + w + 6 && y < s.y + s.h + 6 && s.y < y + h + 6) y = s.y + s.h + 8;
      seen.push({ x, y, w, h }); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  }
  function visit(k) {
    if (k === 'light') return run(Checkup.start);
    Game.where = k; World.go(k); run(Play[k]);
  }

  // Pays for a finished activity and uses up one turn. `points` is [how much was right from 0 to 1, what the graph shows].
  async function finish(k, base, lines, note, points) {
    const x2 = st.double.includes(k), got = x2 ? base * 2 : base;
    st.coins = C.addCoins(st.coins, got); st.earned += got; st.turns--; st.last[k] = st.day; st.lastPlace = k;
    if (x2) st.double = st.double.filter((d) => d !== k);
    const p = points ? Family.score(k, ...points) : { lines: [], note: '' };
    save(); Sound.good();
    await ask(top(L('Well done'), false) + `<ul class="gains">${lines.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('')}${x2 ? `<li><span>${L('Pays double today')}</span><b dir="ltr">x 2</b></li>` : ''}<li><span>${L('Coins earned')}</span><b>${got}</b></li>${gains(p.lines)}</ul>${note ? `<p>${note}</p>` : ''}${p.note ? `<p class="yes">${p.note}</p>` : ''}` + btn('ok', L(st.turns ? 'Back to the island' : 'Evening is here'), 'go'));
    hub();
  }
  const gains = (list) => list.map(([a, b]) => `<li class="pts"><span>${a}</span><b dir="ltr">${b}</b></li>`).join('');

  // ---------- Building ----------
  const SHOP = [
    ['bell', 'Bell Tower', 30, 'Opens a new place: remember tunes by ear.'],
    ['library', 'Library', 40, 'One extra note to write each morning.'],
    ['lookout', 'Lookout', 50, '2 extra coins for every ship you guide in.'],
    ['workshop', 'Workshop', 50, '1 extra coin for every correct delivery.'],
    ['orchard', 'Orchard', 60, '8 coins every morning.'],
    ['guest', 'Guest House', 70, 'Eight more villagers can move in.'],
    ['clock', 'Clock Tower', 90, 'A fourth turn of daylight every day.'],
    ['square', 'Festival Square', 110, 'Two places pay double each day instead of one.'],
  ];
  const maxTurns = () => (st.built.includes('clock') ? 4 : 3);
  async function shop() {
    const v = await ask(top(L('What will you build?')) + `<p>${L('You have <b>{0} coins</b>. {1} of 8 built.', st.coins, st.built.length)}</p><div class="shop">` + SHOP.map(([k, n, c, d]) => { const has = st.built.includes(k); return `<button data-v="${k}" ${has || c > st.coins ? 'disabled' : ''}><strong>${L(n)}</strong><strong>${has ? L('Built') : Lang.count(c, 'coin')}</strong><span>${L(d)}</span></button>`; }).join('') + '</div>', 'wide');
    const it = SHOP.find((s) => s[0] === v);
    st.coins -= it[2]; st.built.push(v); if (v === 'clock') st.turns++;
    save(); World.go(v); draw(top(L('{0} is ready', L(it[1])), false) + `<p>${L(it[3])}</p>` + btn('ok', L('Back to the island'), 'go')); await sleep(500);
    World.build(st.built, v); Sound.good();
    if (st.built.length === 8) { World.party(); panel.querySelector('p').textContent = L('That was the last one. The whole town is rebuilt, and everyone is out celebrating. You can keep playing for as long as you like.'); }
    await tap(); hub();
  }

  // ---------- Settings ----------
  const WHERE = { home: 'Your progress is saved on the computer at home that runs the game, with a copy on this device. Any phone at home can open it.', claude: 'Your progress is saved in your Claude account, with a copy on this device. Open the same link on another device to go on from there.', device: 'Your progress is saved only in this browser, on this device. Clearing the browser erases it. To move to another phone or computer, copy a code here and restore it there.' };
  const langs = (id) => `<div class="tabs" role="group" aria-label="Language / שפה" id="${id}"><button data-v="lang-en" lang="en" dir="ltr" aria-pressed="${!Lang.he}">English</button><button data-v="lang-he" lang="he" dir="rtl" aria-pressed="${Lang.he}">עברית</button></div>`;
  // Changes the language everywhere, and brings in its recordings if the sound is already on.
  async function speak(code, chosen) { Lang.set(code, chosen); if (Store.who) { st.lang = Lang.code; save(); } if (Sound.ready) try { await Sound.need(); } catch (e) { /* words then appear without sound */ } }
  async function settings(note) {
    const bad = Store.trouble || !Store.stored;
    draw(top(L('Settings')) + `<p>${L('You are playing as {0}.', `<b>${esc(Store.who.name)}</b>`)}</p><div class="row">${btn('switch', L('Switch player'))}${Store.kind === 'home' ? btn('pin', L('Set or remove a PIN')) : ''}</div>
      <h3>${L('Language')}</h3>${langs('s-lang')}
      <h3>${L('Sound')}</h3><label for="s-vol">${L('Volume')}<input type="range" id="s-vol" min="0.2" max="1" step="0.02" value="${st.vol}"></label><div>${btn('test', L('Play a voice'))}</div>
      <label class="tick" for="s-cap"><input type="checkbox" id="s-cap" ${st.captions ? 'checked' : ''}><span>${L('Show spoken words on screen')}</span></label><p class="small">${L('Use this if voices are hard to hear. Stories and names you heard with words on screen are not counted as heard.')}</p>
      ${Voice.has ? `<label class="tick" for="s-speak"><input type="checkbox" id="s-speak" ${st.speak ? 'checked' : ''}><span>${L('Let me answer by speaking')}</span></label><p class="small">${L('Claude’s dictation service turns your voice into text. The game saves only your score, not your words. The Lighthouse check-up always uses taps, so a misheard word cannot lower your result.')}</p>` : `<p class="small">${L('The microphone is not available here, but you can still tell each story aloud in the evening and tick what you said.')}</p>`}
      <h3>${L('Family')}</h3>${Family.ticks()}
      <h3>${L('Backup')}</h3><p>${L(WHERE[Store.kind])}</p>${bad ? `<p class="no">${L(!Store.stored ? 'This browser is not letting the game save. Copy a backup code before you close the page.' : 'The last save did not get through. It is kept on this device and will be sent again.')}</p>` : ''}<div class="row">${btn('copy', L('Copy a backup code'))}</div>
      <label for="s-code">${L('Restore from a code')}<textarea id="s-code" spellcheck="false" dir="ltr"></textarea></label><div class="row">${btn('restore', L('Restore'))}${btn('wipe', L('Start over'))}${btn('remove', L('Remove this player'))}</div><p id="s-msg" role="status">${note || ''}</p><p class="small">${L('The English voices were made with Kokoro (Apache 2.0). The Hebrew voices were made with BlueTTS, from the LibriTTS-R recordings (CC BY 4.0).')}</p>`, 'wide');
    $('s-vol').oninput = (e) => { Sound.volume(+e.target.value); save(); };
    $('s-cap').onchange = (e) => { st.captions = e.target.checked; save(); };
    if ($('s-speak')) $('s-speak').onchange = (e) => { st.speak = e.target.checked; save(); };
    $('f-share').onchange = $('f-check').onchange = () => { Family.readTicks(); save(); };
    const msg = (t) => { $('s-msg').textContent = t; $('s-msg').scrollIntoView({ block: 'nearest' }); };
    // Things that erase need a second press on the same button.
    let sure = ''; const twice = (v, el, label, text) => { if (sure === v) return true; sure = v; el.textContent = label; msg(text); return false; };
    for (;;) {
      const { v, el } = await tap();
      if (v.startsWith('lang-')) { await live(speak(v.slice(5), true)); return settings(); }
      if (v === 'switch') return change();
      if (v === 'pin') { const code = (await ask(top(L('PIN')) + `<div class="stackup">${btn('yes', L('Choose a PIN'), 'go')}${btn('no', L('Play without a PIN'))}</div>`)) === 'yes' ? await Family.newPin() : ''; if (code === null) return settings(); try { await Store.pin(code); return settings(L(code ? 'Your PIN is set.' : 'There is no PIN now.')); } catch (e) { return settings(Family.trouble(e)); } }
      if (v === 'test') await Sound.say('i_Orla');
      if (v === 'copy') { const code = C.pack(st); try { await navigator.clipboard.writeText(code); msg(L('Copied. Paste it somewhere safe, such as an email to yourself.')); } catch (e) { $('s-code').value = code; $('s-code').select(); msg(L('Copy the code from the box above.')); } }
      if (v === 'restore') { const o = C.unpack($('s-code').value); if (!o) msg(L('That code does not work. Check that you pasted all of it.')); else { refill(Object.assign(o, { born: Date.now(), lang: Lang.code })); save(); setup(); return hub(L('Welcome back. Your progress is restored.')); } }
      if (v === 'wipe' && twice(v, el, L('Yes, erase everything'), L('This erases your island, your points and all check-up results.'))) { refill({ welcomed: true, lang: Lang.code, share: st.share, shareCheck: st.shareCheck }); save(); setup(); return hub(); }
      if (v === 'remove' && twice(v, el, L('Yes, remove {0}', Store.who.name), L('This removes the player from the list, with the island, points and check-up results.'))) { try { await Store.remove(); return enter(); } catch (e) { msg(Family.trouble(e)); } }
    }
  }

  // ---------- Starting up ----------
  function setup() { World.build(st.built); World.people(st.met.map((id) => VILLAGER[id])); Sound.volume(st.vol); }
  async function welcome() {
    draw(top(L('First, set the sound'), false) + `<div class="ear">${ICON.ear}<span>${L('Listen to {0}', Lang.name('Orla'))}</span></div><label for="w-vol">${L('Volume')}<input type="range" id="w-vol" min="0.2" max="1" step="0.02" value="${st.vol}"></label>${matchMedia('(pointer: coarse)').matches ? `<p class="small">${L('Hear nothing? Turn off silent mode on your phone and turn its volume up.')}</p>` : ''}<div class="row">${btn('play', L('Play again'))}${btn('ok', L('I can hear every word'), 'go')}</div>`);
    $('w-vol').oninput = (e) => { Sound.volume(+e.target.value); save(); };
    Sound.say('i_Orla').catch(() => {});
    while ((await tap()).v === 'play') { Sound.stop(); Sound.say('i_Orla').catch(() => {}); }
    const v = await ask(top(L('How it works'), false) + `<p>${L('Each day has three turns of daylight. Visit a place, remember what you see or hear, and earn coins to rebuild the town.')}</p><p>${L('You also earn points for how much you remember. The family board adds them up every week.')}</p><p>${L('The Lighthouse is different. It measures your memory so you can see later whether anything changed. The first visit takes about 15 quiet minutes.')}</p><div class="stackup">${btn('play', `${L('Explore the island')}<span>${L('You can visit the Lighthouse later today.')}</span>`, 'go')}${btn('check', `${L('Start with the memory check-up')}<span>${L('Best if you have 15 minutes now.')}</span>`)}</div>`);
    st.welcomed = true; save();
    return v === 'check' ? Checkup.start() : hub();
  }
  // From choosing a player to being on the island. `known` skips the list.
  async function enter(known) {
    Game.where = 'intro'; $('hud').hidden = $('places').hidden = $('tags').hidden = true;
    if (!(known && (await Family.open(known)))) await Family.signIn();
    save(); setup(); Family.refresh(); try { await Sound.need(); } catch (e) { /* the words then appear without sound */ }
    return st.welcomed ? hub() : welcome();
  }
  const change = () => run(async () => { await Store.leave(); return enter(); });
  function title() {
    const last = Store.last;
    draw(`<p class="eyebrow">${L('Memory training')}</p><h1>${Lang.he ? 'אי <span>הפנסים</span>' : 'Lantern <span>Isle</span>'}</h1><p>${L('Rebuild a floating town by remembering its faces, voices, stories and lights.')}</p><button class="go" id="begin">${last ? L('Continue as {0}', esc(last.name)) : L('Begin')}</button>${last ? `<button id="other">${L('Another player')}</button>` : ''}${langs('t-lang')}<p class="small" id="t-msg">${L('Best with sound on. Headphones help.')}</p>`, 'title');
    document.title = Lang.he ? 'אי הפנסים, משחק זיכרון' : 'Lantern Isle memory game';
    $('chips').querySelectorAll('span').forEach((c) => { const [a, b] = { eyes: ['See', 'Faces and lights'], ears: ['Hear', 'Voices and bells'], mouth: ['Say', 'Names and stories'] }[c.dataset.p]; c.innerHTML = `<b>${L(a)}</b>${L(b)}`; });
    $('t-lang').onclick = (e) => { const b = e.target.closest('button'); if (b) { Lang.set(b.dataset.v.slice(5), true); title(); } };
    const go = (b, known) => async () => {
      const label = b.textContent; panel.querySelectorAll('button').forEach((x) => { x.disabled = true; }); b.textContent = L('Loading the voices');
      try { await Sound.init(); } catch (e) { panel.querySelectorAll('button').forEach((x) => { x.disabled = false; }); b.textContent = label; $('t-msg').textContent = L('The sounds did not load. Check your connection.'); return; }
      b.textContent = L('Opening the list of players'); await ready; World.go('hub'); run(() => enter(known));
    };
    $('begin').onclick = go($('begin'), last); if (last) $('other').onclick = go($('other'), null);
  }
  let ready = null;
  function boot() {
    Lang.start(); ready = Store.init(); Store.onmerge = (o) => refill(o); Voice.init(); Progress.init();
    World.init($('c')); World.onframe = place; setup(); World.go('title'); title();
    addEventListener('resize', () => { if (Game.where === 'hub' && panel.hidden && check.hidden) hub(); else aim(); });
  }
  return Object.assign(G, { st, C, aim, VILLAGER, ICON, Sound, Voice, save, refill, rec, run, live, sleep, tap, draw, ask, top, btn, face, gains, hub, finish, maxTurns, SPOTS, why, plan, speak, change, boot, panel, check, $, where: 'title' });
})();
