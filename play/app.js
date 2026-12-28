// Shared parts: the player's game, sound, panels, the island map, building and settings.
const Game = (() => {
  const C = Core, $ = (id) => document.getElementById(id);
  const panel = $('panel'), check = $('check');
  const VILLAGER = Object.fromEntries(Content.VILLAGERS.map((v) => [v.id, v]));

  // ---------- Saved progress ----------
  const fresh = () => ({ v: 1, coins: 15, notes: 2, day: 1, turns: 3, built: [], met: [], faces: [], seen: {}, lv: { names: 4, orders: 3, lamps: 3, bells: 3, looks: 2 },
    last: {}, double: ['green'], earned: 0, pending: [], tales: {}, innDay: 0, lastPlace: '', practice: {}, sessions: [], holdLen: 0, vol: 0.8, captions: false, speak: true, welcomed: false,
    lang: '', share: true, shareCheck: false, pts: {}, log: [], top: {}, holdLens: {}, advice: null, demos: {}, look: '', shone: 0, keep: {}, kept: [], walk: '', remind: '', reminded: '', tellings: [], age: '',
    years: 0, yearsOn: '', asked: 0, toured: 0, greet: '', goalsOff: '', putoff: '', innOn: '', plans: [], ten: null, tenOld: [], tens: [], fun: true, cheered: 0, born: Date.now(), at: 0 });
  // One object for the life of the page: every file holds on to it, so it is refilled and never replaced.
  const st = fresh();
  const refill = (o) => { Object.keys(st).forEach((k) => delete st[k]); Object.assign(st, C.upgrade(o || {}, fresh())); };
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
    const b = e.target.closest('button'); if (b && b.closest('#ears')) return; // it does its own repairs
    Sound.wake(); if (!b || b.disabled) return;
    if (b.dataset.fun !== undefined) return Sound.fun(!st.fun);
    if (b.dataset.nosound !== undefined) return Ears.help(b.dataset.nosound === 'again');
    if (b.dataset.leave !== undefined) { Sound.press(b); check.hidden = true; World.sleep(false); return hub(); }
    // Only a press that does something makes a sound. Nobody is waiting for one while a voice speaks, for example.
    const heard = b.dataset.v === undefined || (want && want.root.contains(b)); if (heard) Sound.press(b);
    // The microphone has to start inside the click itself.
    if (b.dataset.mic !== undefined) Voice.start(b.dataset.mic === 'more');
    if (b.dataset.v !== undefined && want && want.root.contains(b)) { const w = want; want = null; w.ok({ v: b.dataset.v, el: b }); }
  });
  const tap = (root) => live(new Promise((ok) => { want = { root: root || panel, ok }; }));
  // Points the 3D view at the free part of the screen: beside the panel, or above it on a phone.
  function aim() {
    const flat = innerHeight <= 520 && innerWidth > 560, slim = innerWidth <= 760 && !flat, W = innerWidth, H = innerHeight; World.rest(!panel.hidden && panel.offsetWidth * panel.offsetHeight > W * H * 0.8);
    if (Game.where === 'title') return World.shift(slim ? 0 : -W * 0.2, !slim ? 0 : H * (World.partAt('ears') ? 0.17 : 0.27));
    if (flat) return World.shift(panel.hidden ? W * 0.26 : panel.className === 'low' ? 0 : W * (panel.className ? 0.37 : 0.29));
    if (!panel.hidden) return slim ? World.shift(0, panel.className ? 0 : Math.min(H * 0.27, panel.offsetHeight / 2)) : World.shift(panel.className ? 0 : Math.min(560, W * 0.46) / 2);
    const list = $('places').firstElementChild; World.shift(0, slim && list ? H / 2 - ($('hud').getBoundingClientRect().bottom + list.getBoundingClientRect().top) / 2 : 0);
  }
  let shown = '';
  function draw(html, cls) {
    panel.className = cls || ''; panel.innerHTML = html; panel.hidden = false; panel.scrollTop = 0; Film.start(panel);
    // A new page comes in with a small movement. The next question of the same page does not: it is simply there.
    const name = panel.querySelector('h1, h2'), key = Game.where + (name ? name.textContent.replace(/\d+/g, '') : ''); panel.toggleAttribute('data-new', key !== shown && G.speed === 1); shown = key;
    $('hud').hidden = $('places').hidden = true; $('tags').hidden = true;
    aim();
    panel.focus({ preventScroll: true });
  }
  const ask = async (html, cls, then) => { draw(html, cls); if (then) then(); return (await tap()).v; };
  const top = (title, leave) => `<div class="top"><h2>${title}</h2>${leave === false ? '' : `<button class="link" data-leave>${L('Leave')}</button>`}${tune()}</div>`;
  // Switches the fun sounds off and on. It is in the same corner of every page, except in the check-up, which has no such sounds.
  const tune = () => `<button class="link fun" data-fun aria-pressed="${st.fun}" aria-label="${L('Fun sounds')}" title="${L('Fun sounds')}">${Film.sign('tune')}</button>`;
  const btn = (v, label, cls, more) => `<button data-v="${v}" class="${cls || ''}" ${more || ''}>${label}</button>`;
  // Offered next to every memory question, so nobody has to guess.
  const unsure = (label, cls) => btn(C.UNSURE, label || L('I don’t remember'), 'unsure ' + (cls || ''));
  // The first screen of a place. "Show me how" plays its demo, "Why this helps" tells what studies found, and both come back here.
  const begin = async (html) => { for (;;) { const v = await ask(html + `<div class="row about">${btn('demo', L('Show me how'), 'how')}${btn('why', L('Why this helps'), 'how')}</div>`); if (v === 'demo') await Demo.show(Game.where); else if (v === 'why') await Why.show(Game.where); else return v; } };
  const face = (id) => Film.face(id);
  // "Listen", with a way out for somebody who hears nothing.
  const ear = (text) => `<div class="hear"><div class="ear">${ICON.ear}<span>${text}</span></div><button class="link nosound" data-nosound="again">${L('No sound?')}</button></div>`;

  // ---------- Pictures: small 3D signs, and drawings of the goods in case a film does not load ----------
  const ICON = {
    coin: Film.sign('coin'),
    note: Film.sign('note'),
    sun: Film.sign('sun'),
    ear: Film.sign('ear', 'icon'),
    mic: Film.sign('mic', 'icon'),
    lantern: Film.sign('lantern'),
  };

  // A line of text that comes up for a moment, for something that was switched.
  const line = document.createElement('p'); line.id = 'told'; line.setAttribute('role', 'status'); document.body.append(line); let gone = 0;
  const tell = (text) => {
    // Just below the note, so that both can be seen
    const b = [...document.querySelectorAll('[data-fun]')].map((x) => x.getBoundingClientRect()).find((r) => r.width && r.top >= 0 && r.bottom < innerHeight / 2); const r = b ? panel.getBoundingClientRect() : { left: 0, right: innerWidth }; line.style.top = (b ? b.bottom + 8 : 12) + 'px'; line.style.left = Math.max(12, r.left + 8) + 'px'; line.style.right = Math.max(12, innerWidth - r.right + 8) + 'px'; line.textContent = text; line.classList.add('on'); clearTimeout(gone); gone = setTimeout(() => line.classList.remove('on'), 4000);
  };

  // ---------- Sound ----------
  // The sound card itself, and getting it back after a call or another app, is in keeper.js. What the player sees of that is in ears.js.
  const Sound = (() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    let out, on = [], words = {}, tales = {}, hum = null, busy = 0, last = null, loose = false;
    let side = null, fun = [], made = {}, crowd = null, row = 0, climb = 0, turn = 0, cry = '', ears = false; // the fun sounds, see below
    // Tells the phone what the sound is for. "playback" is heard in silent mode too. With the microphone open it is another kind.
    const session = (mic) => { if (navigator.audioSession) try { navigator.audioSession.type = mic ? 'play-and-record' : 'playback'; } catch (e) { /* the phone decides */ } if (hum) { if (mic) hum.pause(); else hum.play().catch(() => {}); } };
    // iPhones from before that setting follow the silent switch, unless the page also plays an ordinary sound file. This one is silent.
    const humming = () => { if (hum || !ios) return; const n = 8000, b = (v, k) => String.fromCharCode(...Array.from({ length: k }, (_, i) => (v >> (8 * i)) & 255)); hum = new Audio('data:audio/wav;base64,' + btoa('RIFF' + b(36 + n, 4) + 'WAVEfmt ' + b(16, 4) + b(1, 2) + b(1, 2) + b(n, 4) + b(n, 4) + b(1, 2) + b(8, 2) + 'data' + b(n, 4) + '\x80'.repeat(n))); hum.loop = true; hum.setAttribute('playsinline', ''); hum.play().catch(() => {}); };
    const keep = Keeper({ make: () => new (window.AudioContext || window.webkitAudioContext)(), session, onnew(ctx) { on = []; fun = []; out = ctx.createGain(); out.connect(ctx.destination); side = ctx.createGain(); side.gain.value = 0.7; side.connect(out); S.volume(st.vol); }, onchange: (lost) => Ears.lost(lost) });
    const S = {
      ready: false, get off() { return keep.off; }, get cuts() { return keep.cuts; }, get lost() { return keep.lost; },
      // Whether spoken words are also written on the screen: the player's setting, or because the game goes on without sound.
      get words() { return st.captions || keep.off; },
      async init() {
        if (!navigator.audioSession) humming();
        if (keep.ctx) keep.touch(); else keep.fresh();
        await S.need(); S.ready = true;
      },
      // The recordings of the chosen language. Each is loaded once.
      async need() { const c = Lang.code; if (!words[c]) words[c] = await S.file('words'); },
      async file(n) { const r = await fetch(Lang.sound(n)); if (!r.ok) throw new Error('sound ' + n); const b = await r.arrayBuffer(); return new Promise((ok, no) => keep.ctx.decodeAudioData(b, ok, no)); },
      // Loads a recording. If that fails, the player can try again instead of waiting for a voice that never comes.
      async load(get) { for (;;) { try { return await live(get()); } catch (e) { if (e instanceof Quit) throw e; if (keep.off || G.speed !== 1) return null; await live(Ears.offline()); } } },
      wake() { keep.touch(); },
      // For the sound help: everything new, inside a touch.
      repair() { keep.quiet(false); humming(); session(true); session(false); keep.touch(true); },
      hush() { S.stop(); keep.quiet(true); },
      volume(v) { st.vol = v; if (out) out.gain.value = v * v * 1.7; },
      mic(open) { ears = open; if (open) S.fade(); keep.listen(open); },
      stop() { on.forEach((n) => { try { n.stop(); } catch (e) { /* already over */ } }); on = []; },
      play(buf, at, from, len) { const s = keep.ctx.createBufferSource(); s.buffer = buf; s.connect(out); s.start(at, from, len); on.push(s); s.onended = () => { on = on.filter((x) => x !== s); }; },
      // Plays something to its end. If a call or another app cuts it off, the player is told, and then hears it again from the start.
      // `once` gives back false instead: for the check-up, where nothing may be heard twice, and for the pages that set the sound.
      async whole(begin, ms, once) {
        const j = job, start = () => { if (job === j) begin(); }; if (loose) { S.stop(); loose = false; } if (!once) last = () => S.whole(begin, ms);
        if (G.speed !== 1) { begin(); await sleep(ms); return true; }
        busy++;
        try {
          if (!once) await live(Ears.first());
          const wait = S.fade(); if (wait) await sleep(wait);
          for (;;) { if (keep.off) { await sleep(300); return !once; } if (await live(keep.during(start, ms))) return true; S.stop(); if (once) return false; await live(keep.mend()); if (!keep.off) await live(Ears.again()); }
        } finally { busy--; }
      },
      // After the sound help: what was on this page once more, unless it is about to be repeated anyway.
      cut() { if (busy) keep.cuts++; }, replay() { if (busy || !last || keep.off) return; const p = last(); loose = true; p.catch(() => {}); },
      async say(id, once) {
        const m = Lang.voice[id]; if (!S.ready || !m) return sleep(600); if (!words[Lang.code]) await S.load(S.need); const all = words[Lang.code]; if (!all) return sleep(600);
        document.body.classList.toggle('speaking', id[0] === 'o' || id[0] === 'i');
        try { return await S.whole(() => S.play(all, keep.ctx.currentTime + 0.05, Math.max(0, m[0] - 0.05), m[1] + 0.12), m[1] * 1000 + 180, once); } finally { document.body.classList.remove('speaking'); }
      },
      // One number a second, timed by the sound card.
      digits(list, once) { return S.whole(() => { const t = keep.ctx.currentTime + 0.15; list.forEach((d, i) => { const m = Lang.voice['d' + d]; S.play(words[Lang.code], t + i, m[0] - 0.04, m[1] + 0.1); }); }, list.length * 1000 + 50, once); },
      async tale(id) { const k = Lang.code + id, b = (tales[k] = tales[k] || (await S.load(() => S.file(id)))); if (b) await S.whole(() => S.play(b, keep.ctx.currentTime + 0.05, 0), b.duration * 1000); },
      tune(list, gap) { return S.whole(() => list.forEach((i, n) => S.bell(i, 0.02 + (n * gap) / 1000)), list.length * gap); },
      tone(f, len, loud, at) {
        const ctx = keep.ctx; if (!ctx || keep.off) return; const t = ctx.currentTime + (at || 0.02);
        [[1, 1], [2, 0.35], [3, 0.16], [4.2, 0.07]].forEach(([k, a]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * a, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + len / Math.sqrt(k)); o.connect(g); g.connect(out); o.start(t); o.stop(t + len); on.push(o); });
      },
      bell(i, at) { S.tone([175, 233, 311, 415][i], 1.1, 0.5, at); },

      // ---------- The fun sounds (fun.js). The player can switch them off; the voices and the bells are not among them ----------
      // Silent before a player is chosen, because only then is it known what that player wants, and while the microphone listens.
      get fine() { const c = keep.ctx; return st.fun && Store.who && c && c.state === 'running' && !keep.off && !keep.lost && !ears && G.speed === 1; },
      fx(name, n = 0, at = 0) {
        if (!S.fine) return; const c = keep.ctx, key = [name, n, name === 'go' ? Fun.PLACE[Game.where] || '' : '', c.sampleRate].join();
        if (!made[key]) { const x = Fun.MAKE[name](c.sampleRate, n, Game.where); made[key] = c.createBuffer(1, x.length, c.sampleRate); made[key].copyToChannel(x, 0); }
        S.sing(made[key], at, 0, made[key].duration, 1);
      },
      sing(buf, at, from, len, loud) {
        const c = keep.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + 0.005 + at, one = { s, g, end: t + len }; s.buffer = buf; g.gain.value = loud; s.connect(g); g.connect(side); s.start(t, from, len);
        fun.push(one); s.onended = () => { fun = fun.filter((x) => x !== one); };
      },
      // Lets what is still sounding fade away. Gives back how many thousandths of a second that takes: 0 if it is quiet already.
      // `long`: only what goes on for a while, such as a cheer. For a press, which then has its own sound.
      fade(long) {
        const c = keep.ctx, now = c ? c.currentTime : 0, list = fun.filter((x) => x.end > now + (long ? 0.35 : 0)); if (!list.length) return 0;
        list.forEach((x) => { try { x.g.gain.setValueAtTime(x.g.gain.value, now + 0.06); x.g.gain.linearRampToValueAtTime(0, now + 0.15); x.s.stop(now + 0.16); } catch (e) { /* already over */ } }); fun = fun.filter((x) => !list.includes(x)); return 170;
      },
      press(b) { const k = Fun.kind(b); if (!k) return; S.fade(true); if (k === 'go') S.fx('go', climb++ % 5); else S.fx(k, k === 'tap' ? turn++ % 3 : 0); },
      // Right answers climb while they follow each other. "I don’t remember" does not break the row.
      good() { S.fx('good', Math.min(6, ++row)); },
      bad() { row = 0; S.fx('soft'); },
      pop() { S.fx('pop', turn++ % 3); },
      fresh() { row = climb = 0; },
      // The villagers call out. Never the same twice in a row.
      cheer(which, at) {
        if (!S.fine) return; if (!crowd) { S.crowd(); return; }
        const v = which || C.shuffle(Fun.SMALL.filter((x) => x !== cry))[0]; cry = v; S.sing(crowd, at || 0, Fun.CHEERS[v] * Fun.SLOT, Fun.LONG, v === 'hooray' ? 1 : 0.85);
      },
      async crowd() { if (crowd || !st.fun || !keep.ctx) return; try { const r = await fetch('audio/fun.mp3'); if (r.ok) crowd = await new Promise(async (ok, no) => keep.ctx.decodeAudioData(await r.arrayBuffer(), ok, no)); } catch (e) { /* the music alone, then */ } },
      // The end of something: a little music, the new lanterns one by one, and then the villagers cheer. After a hard one only the music, softly.
      win(score, best, lanterns = 0) {
        const glad = score === null || score >= 0.5; S.fx(glad ? 'win' : 'calm'); for (let i = 0; i < lanterns; i++) S.fx('lamp', i, 0.5 + i * 0.35);
        if (score !== null && glad) S.cheer(best ? 'hooray' : '', 0.5 + lanterns * 0.35);
      },
      fun(on) {
        if (!on) S.fade(); st.fun = on; save(); document.querySelectorAll('[data-fun]').forEach((b) => b.setAttribute('aria-pressed', on)); if ($('s-fun')) $('s-fun').checked = on;
        if (on && !busy) { S.fx('win'); if (crowd) S.cheer('', 0.4); else S.crowd().then(() => S.cheer('', 0.2)); }
        tell(L(on ? 'Fun sounds are on.' : 'Fun sounds are off. Voices and bells stay on.'));
      },
    };
    const leave = () => { S.fade(); keep.leave(); if (hum) hum.pause(); }, back = () => { if (document.hidden) return; keep.back(); };
    document.addEventListener('visibilitychange', () => (document.hidden ? leave() : back())); addEventListener('pagehide', leave); addEventListener('pageshow', back);
    // The control panel or a call banner may only take the focus. A quick look at the clock is enough then.
    addEventListener('focus', () => { if (keep.ctx && !keep.away) keep.mend(); });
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
        d.onState((e) => { state = e.state; if (state === 'idle') Sound.mic(false); if (e.state === 'idle' && WHY[e.reason]) err = e.reason; wake('state'); });
      },
      start(more) {
        if (!d) return; Sound.stop(); Sound.mic(true); if (!more) text = ''; part = ''; err = null; state = 'starting';
        d.start({ language: Lang.code }).catch((e) => { err = (e && e.code) || 'upstream_error'; if (err === 'not_granted') off = true; if (err === 'unavailable') deaf[Lang.code] = true; state = 'idle'; Sound.mic(false); wake('state'); });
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
          const got = read(t); if (!got && C.heardUnsure(t, Lang.code)) return null; // the list may still bring it back, and it has the button too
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
    ['dock', 'Sky Dock', 'Lantern paths'], ['bell', 'Bell Tower', 'Bell tunes'], ['lookout', 'Lookout', 'Quick looks'], ['light', 'Lighthouse', 'Memory check-up'],
  ];
  // When the next check-up opens. The player's own plan is in plan.js.
  const plan = () => C.schedule(C.mine(st.sessions, Lang.code), C.dayKey(new Date()));
  function why(k) {
    if (k === 'light') return '';
    if (k !== 'green' && st.met.length < 4) return 'Meet the villagers first';
    if (k === 'inn' && st.innDay === st.day) return 'Open again tomorrow';
    return '';
  }
  function hub(msg) {
    return run(async () => {
      if (Remind.due()) { await Remind.offer(); return hub(); }
      if (st.turns <= 0) return Play.evening();
      // Once a day, and after the first look around, the plan comes before the island.
      const today = C.dayKey(new Date()); if (st.toured && st.greet !== today) return Plan.show();
      Game.where = 'hub'; Sound.fresh(); panel.hidden = true; panel.innerHTML = ''; $('lamps').hidden = true; check.hidden = true;
      World.sleep(false); World.go('hub'); World.time(1 - st.turns / maxTurns());
      const all = maxTurns(), lead = Plan.lead();
      $('hud').hidden = false;
      $('hud').innerHTML = `<span>${L('Day {0}', st.day)}</span><span title="${L('Coins')}" aria-label="${Lang.count(st.coins, 'coin')}" role="img">${ICON.coin}${st.coins}</span><span title="${L('Notes you can write')}" aria-label="${L('Notes you can write')}: ${st.notes}" role="img">${ICON.note}${st.notes}</span><span id="b-suns" role="img" aria-label="${L('{0} of {1} turns of daylight left', st.turns, all)}">${Array.from({ length: all }, (_, i) => `<i class="${i < st.turns ? '' : 'off'}">${ICON.sun}</i>`).join('')}</span><div><button id="b-build">${L('Build')}</button><button id="b-fam">${L('Family')}</button><button id="b-prog">${L('Progress')}</button><button id="b-set">${L('Settings')}</button><button id="b-bell" data-bell>${L('Reminders')}</button></div>`;
      $('b-build').onclick = () => run(shop); $('b-fam').onclick = () => run(Family.board); $('b-prog').onclick = () => run(() => Progress.show()); $('b-set').onclick = () => run(settings);
      const open = SPOTS.filter(([k]) => C.opened(st, k)), slim = innerWidth <= 760 || innerHeight <= 520 || !World.ok;
      const one = ([k, n, sub]) => { const no = why(k), p = plan(), next = !slim && lead.id === k; return `<button data-go="${k}" class="${next ? 'next' : ''}" ${no ? 'disabled' : ''}>${L(n)}<small>${L(no || sub)}</small>${no || k === 'light' ? '' : Levels.small(k)}${next ? `<span class="badge">${L('Next')}</span>` : ''}${!no && st.double.includes(k) ? `<span class="badge">${ICON.coin}${L('Pays double')}</span>` : k === 'light' && p.open ? `<span class="badge">${p.kind === 'baseline' ? L('Baseline {0} of 3', p.n) : L('Check-up ready')}</span>` : ''}</button>`; };
      $('tags').hidden = slim; $('tags').innerHTML = slim ? '' : open.map(one).join('');
      $('places').hidden = false; $('places').innerHTML = (msg ? `<p><span>${msg}</span></p>` : '') + lead.html + (slim ? `<p class="else"><span>${L('Or choose something else')}</span></p>` + open.filter(([k]) => k !== lead.id || !st.toured).map(one).join('') : ''); Film.move($('places')); shown = '';
      // Little room, because many places are open: first the line above them goes, then the arrow gets smaller, then the words in the next
      // step go. Only if that is not enough can the list be moved, because its edge would cut off the arrow.
      if (slim) { const list = $('places'), room = () => innerHeight - $('hud').offsetHeight - list.offsetHeight; list.className = ''; [['tight', 62], ['low', 58], ['brief', 32], ['roll', 32]].forEach(([c, px]) => { if (room() < px) list.classList.add(c); }); } else $('places').className = '';
      for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => visit(b.dataset.go);
      document.querySelectorAll('[data-plan]').forEach((b) => { b.onclick = () => run(Plan.show); }); document.querySelectorAll('[data-bell]').forEach((b) => { b.onclick = () => run(async () => { await Remind.show(); return hub(); }); }); const nx = document.querySelector('[data-next]'); if (nx) nx.onclick = () => Plan.go(nx.dataset.next);
      World.mark(Object.fromEntries(open.filter(([k]) => !why(k)).map(([k]) => [k, k === lead.id ? 2 : 1])));
      aim(); place();
      if (!st.toured) { await Start.tour(); return hub(); }
    });
  }
  function chips() {
    const box = $('chips'); box.hidden = Game.where !== 'title' || !World.partAt('ears') || innerWidth < 900; if (box.hidden) return;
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
      // A name that covers another one moves down, until it is clear of them all.
      for (let i = 0; i < 9; i++) { const s = seen.find((s) => x < s.x + s.w + 6 && s.x < x + w + 6 && y < s.y + s.h + 6 && s.y < y + h + 6); if (!s) break; y = s.y + s.h + 8; }
      seen.push({ x, y, w, h }); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  }
  function visit(k) {
    if (k === 'light') return run(Checkup.start);
    Game.where = k; World.go(k); return run(async () => { await Demo.first(k); return Play[k](); });
  }

  // Pays for a finished activity and uses up one turn. `points` is [how much was right from 0 to 1, what the graph shows].
  // `slip` is what went wrong, if anything did, with one thing to try: [what, try]. The page ends with the way to the next step.
  async function finish(k, base, lines, note, points, slip) {
    const x2 = st.double.includes(k), got = x2 ? base * 2 : base;
    st.coins = C.addCoins(st.coins, got); st.earned += got; st.turns--; st.last[k] = st.day; st.lastPlace = k;
    if (x2) st.double = st.double.filter((d) => d !== k);
    const p = points ? Family.score(k, ...points) : { lines: [], note: '' }, g = points ? Levels.add(k, ...points, p.record) : null;
    save(); Sound.win(points ? points[0] : null, p.record, g ? g.fresh : 0); const hint = st.fun && !st.cheered; if (hint) { st.cheered = 1; save(); }
    const v = await ask(top(L('Well done'), false) + (g ? g.html : '') + `<ul class="gains">${lines.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('')}${x2 ? `<li><span>${L('Pays double today')}</span><b dir="ltr">x 2</b></li>` : ''}<li><span>${L('Coins earned')}</span><b>${ICON.coin}${got}</b></li>${gains(p.lines)}</ul>${note ? `<p>${note}</p>` : ''}${p.note ? `<p class="yes">${p.note}</p>` : ''}${slipped(slip)}${hint ? `<p class="small tuned">${Film.sign('tune')}<span>${L('The buttons and the villagers now make fun sounds. Press the music note at the top of a page to switch them off or on.')}</span></p>` : ''}` + Plan.ways());
    await Levels.cheer(g); return Plan.onward(v);
  }
  const slipped = (s) => (s ? `<div class="slip"><p><b>${L('What slipped away')}</b>${s[0]}</p><p><b>${L('Try this next time')}</b>${s[1]}</p></div>` : '');
  const gains = (list) => list.map(([a, b]) => `<li class="pts"><span>${a}</span><b dir="ltr">${b}</b></li>`).join('');

  // ---------- Building ----------
  const SHOP = [
    ['bell', 'Bell Tower', 30, 'Opens a new place: remember tunes by ear.'],
    ['library', 'Library', 40, 'One extra note to write each morning.'],
    ['lookout', 'Lookout', 50, 'Opens a new place: quick looks. Also 2 extra coins for every ship you guide in.'],
    ['workshop', 'Workshop', 50, '1 extra coin for every correct delivery.'],
    ['orchard', 'Orchard', 60, '8 coins every morning.'],
    ['guest', 'Guest House', 70, 'Eight more villagers can move in.'],
    ['clock', 'Clock Tower', 90, 'A fourth turn of daylight every day.'],
    ['square', 'Festival Square', 110, 'Two places pay double each day instead of one.'],
  ];
  const maxTurns = () => (st.built.includes('clock') ? 4 : 3);
  async function shop() {
    const v = await ask(top(L('What will you build?')) + `<p>${L('You have <b>{0} coins</b>. {1} of 8 built.', st.coins, st.built.length)}</p><div class="shop">` + SHOP.map(([k, n, c, d]) => { const has = st.built.includes(k); return `<button data-v="${k}" ${has || c > st.coins ? 'disabled' : ''}>${Film.art(k, has || c <= st.coins ? '' : 'quiet')}<strong>${L(n)}</strong><strong>${has ? L('Built') : Lang.count(c, 'coin')}</strong><span>${L(d)}</span></button>`; }).join('') + '</div>', 'wide');
    const it = SHOP.find((s) => s[0] === v);
    Sound.fx('coins', 0, 0.12); st.coins -= it[2]; st.built.push(v); if (v === 'clock') st.turns++;
    save(); World.go(v); draw(top(L('{0} is ready', L(it[1])), false) + `<p>${L(it[3])}</p>` + btn('ok', L('Back to the island'), 'go')); await sleep(500);
    World.build(st.built, v); Sound.fx('build'); Sound.cheer(st.built.length === 8 ? 'hooray' : '', 0.95);
    if (st.built.length === 8) { World.party(); panel.querySelector('p').textContent = L('That was the last one. The whole town is rebuilt, and everyone is out celebrating. You can keep playing for as long as you like.'); }
    await tap(); hub();
  }

  // ---------- Settings ----------
  const WHERE = { home: 'Your progress is saved on the computer at home that runs the game, with a copy on this device. Any phone at home can open it.', claude: 'Your progress is saved in your Claude account, with a copy on this device. Open the same link on another device to go on from there.', device: 'Your progress is saved only in this browser, on this device. Clearing the browser erases it, and some browsers clear it by themselves when you have not played for a week or more. So copy a backup code after each check-up. The code also moves your game to another phone or computer.' };
  const langs = (id) => `<div class="tabs" role="group" aria-label="Language / שפה" id="${id}"><button data-v="lang-en" lang="en" dir="ltr" aria-pressed="${!Lang.he}">English</button><button data-v="lang-he" lang="he" dir="rtl" aria-pressed="${Lang.he}">עברית</button></div>`;
  // Changes the language everywhere, and brings in its recordings if the sound is already on.
  async function speak(code, chosen) { Lang.set(code, chosen); if (Store.who) { st.lang = Lang.code; save(); } if (Sound.ready) try { await Sound.need(); } catch (e) { /* words then appear without sound */ } }
  const copyCode = () => navigator.clipboard.writeText(C.pack(st)).then(() => true, () => false);
  async function settings(note) {
    const bad = Store.trouble || !Store.stored;
    draw(top(L('Settings')) + `<p>${L('You are playing as {0}.', `<b>${esc(Store.who.name)}</b>`)}</p><div class="row">${btn('switch', L('Switch player'))}${Store.kind === 'home' ? btn('pin', L('Set or remove a PIN')) : ''}${btn('how', L('How to play'))}</div>
      <h3>${L('Your age')}</h3><p>${L(C.ageNow(st, C.dayKey(new Date())) ? 'The game uses your age to compare your results with people as old as you.' : 'If you tell the game your age, it can compare your results with people as old as you.')}</p><div class="row">${btn('age', L(C.ageNow(st, C.dayKey(new Date())) ? 'Change my age' : 'Type my age'))}</div>
      <h3>${L('Language')}</h3>${langs('s-lang')}
      <h3>${L('Colors')}</h3>${looks()}<p class="small">${L('The check-up looks the same in both, so results can be compared.')}</p>
      <h3>${L('Reminders')}</h3><p>${L('Your calendar can remind you to play, and tell you when the next check-up opens.')}</p><div class="row">${btn('remind', L('Set a reminder'))}</div>
      <h3>${L('Sound')}</h3><label for="s-vol">${L('Volume')}<input type="range" id="s-vol" min="0.2" max="1" step="0.02" value="${st.vol}"></label><div class="row">${btn('test', L('Play a voice'))}${btn('deaf', L('I hear nothing'))}</div>
      <label class="tick" for="s-fun"><input type="checkbox" id="s-fun" ${st.fun ? 'checked' : ''}><span>${L('Fun sounds when I press a button or do well')}</span></label><p class="small">${L('Voices and bells stay on without them, because the games need those. The check-up never has fun sounds, so it is the same for everybody.')}</p>
      <label class="tick" for="s-cap"><input type="checkbox" id="s-cap" ${st.captions ? 'checked' : ''}><span>${L('Show spoken words on screen')}</span></label><p class="small">${L('Use this if voices are hard to hear. Stories and names you heard with words on screen are not counted as heard.')}</p>
      ${Voice.has ? `<label class="tick" for="s-speak"><input type="checkbox" id="s-speak" ${st.speak ? 'checked' : ''}><span>${L('Let me answer by speaking')}</span></label><p class="small">${L('Claude’s dictation service turns your voice into text. The game saves only your score, not your words. The Lighthouse check-up always uses taps, so a misheard word cannot lower your result.')}</p>` : `<p class="small">${L('In the evening you can tell a story aloud. This device writes down what you say, and the game counts the details. Everywhere else you answer by tapping.')}</p>`}
      <h3>${L('Family')}</h3>${Family.ticks()}
      <h3>${L('Backup')}</h3><p>${L(WHERE[Store.kind])}</p>${bad ? `<p class="no">${L(!Store.stored ? 'This browser is not letting the game save. Copy a backup code before you close the page.' : 'The last save did not get through. It is kept on this device and will be sent again.')}</p>` : ''}<div class="row">${btn('copy', L('Copy a backup code'))}</div>
      <label for="s-code">${L('Restore from a code')}<textarea id="s-code" spellcheck="false" dir="ltr"></textarea></label><div class="row">${btn('restore', L('Restore'))}${btn('wipe', L('Start over'))}${btn('remove', L('Remove this player'))}</div><p id="s-msg" role="status">${note || ''}</p><p class="small">${L('The English voices were made with Kokoro (Apache 2.0). The Hebrew voices were made with BlueTTS, from the LibriTTS-R recordings (CC BY 4.0).')}</p><p class="small">${L('The faces were made by a computer. None of them is a real person. They come from {0} by Pot and Carstensen (2025), {1}. The background was changed.', '<a href="https://osf.io/vfn5c" target="_blank" rel="noopener">GIRAF</a>', '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>')}</p>`, 'wide');
    $('s-vol').oninput = (e) => { Sound.volume(+e.target.value); save(); };
    $('s-fun').onchange = (e) => Sound.fun(e.target.checked);
    $('s-cap').onchange = (e) => { st.captions = e.target.checked; save(); };
    if ($('s-speak')) $('s-speak').onchange = (e) => { st.speak = e.target.checked; save(); };
    $('f-share').onchange = $('f-check').onchange = () => { Family.readTicks(); save(); };
    const msg = (t) => { $('s-msg').textContent = t; $('s-msg').scrollIntoView({ block: 'nearest' }); };
    // Things that erase need a second press on the same button.
    let sure = ''; const twice = (v, el, label, text) => { if (sure === v) return true; sure = v; el.textContent = label; msg(text); return false; };
    for (;;) {
      const { v, el } = await tap();
      if (v.startsWith('lang-')) { await live(speak(v.slice(5), true)); return settings(); }
      if (v.startsWith('look-')) { st.look = v.slice(5); look(st.look); save(); return settings(); }
      if (v === 'switch') return change();
      if (v === 'how') return Demo.list(); if (v === 'age') { await Start.age(); return settings(); }
      if (v === 'remind') { await Remind.show(); return settings(); }
      if (v === 'pin') { const code = (await ask(top(L('PIN')) + `<div class="stackup">${btn('yes', L('Choose a PIN'), 'go')}${btn('no', L('Play without a PIN'))}</div>`)) === 'yes' ? await Family.newPin() : ''; if (code === null) return settings(); try { await Store.pin(code); return settings(L(code ? 'Your PIN is set.' : 'There is no PIN now.')); } catch (e) { return settings(Family.trouble(e)); } }
      if (v === 'test') { if (Sound.off) await live(Ears.help()); Sound.stop(); Sound.say('i_Orla', true).catch(() => {}); } if (v === 'deaf') await live(Ears.help());
      if (v === 'copy') { if (await copyCode()) msg(L('Copied. Paste it somewhere safe, such as an email to yourself.')); else { $('s-code').value = C.pack(st); $('s-code').select(); msg(L('Copy the code from the box above.')); } }
      if (v === 'restore') { const o = C.unpack($('s-code').value); if (!o) msg(L('That code does not work. Check that you pasted all of it.')); else { refill(Object.assign(o, { born: Date.now(), lang: Lang.code })); save(); setup(); return hub(L('Welcome back. Your progress is restored.')); } }
      if (v === 'wipe' && twice(v, el, L('Yes, erase everything'), L('This erases your island, your points and all check-up results.'))) { refill({ welcomed: true, lang: Lang.code, look: st.look, age: st.age, years: st.years, yearsOn: st.yearsOn, asked: st.asked, toured: st.toured, remind: st.remind, reminded: st.reminded, share: st.share, shareCheck: st.shareCheck }); Store.forget(); save(); setup(); return hub(); }
      if (v === 'remove' && twice(v, el, L('Yes, remove {0}', Store.who.name), L('This removes the player from the list, with the island, points and check-up results.'))) { try { await Store.remove(); return enter(); } catch (e) { msg(Family.trouble(e)); } }
    }
  }

  // ---------- Starting up ----------
  // The colors: dark or bright. Each player has their own, and the title page shows the last one used here.
  const LOOK = 'lantern-isle-look';
  function look(v) { document.documentElement.classList.toggle('bright', v === 'bright'); World.look(v); try { localStorage.setItem(LOOK, v); } catch (e) { /* asked again next time */ } }
  const looks = () => `<div class="tabs" role="group" aria-label="${L('Colors')}">${btn('look-', L('Dark'), '', `aria-pressed="${st.look !== 'bright'}"`)}${btn('look-bright', L('Bright'), '', `aria-pressed="${st.look === 'bright'}"`)}</div>`;
  function setup() { if (Store.who) look(st.look); World.build(st.built); World.people(st.met.map((id) => VILLAGER[id])); Sound.volume(st.vol); }
  async function welcome() {
    draw(top(L('First, set the sound'), false) + `<div class="ear">${ICON.ear}<span>${L('Listen to {0}', Lang.name('Orla'))}</span></div><label for="w-vol">${L('Volume')}<input type="range" id="w-vol" min="0.2" max="1" step="0.02" value="${st.vol}"></label><div class="row">${btn('play', L('Play again'))}${btn('deaf', L('I hear nothing'))}${btn('ok', L('I can hear every word'), 'go')}</div>`);
    $('w-vol').oninput = (e) => { Sound.volume(+e.target.value); save(); };
    const hello = () => { Sound.stop(); Sound.say('i_Orla', true).catch(() => {}); }; Ears.sure = true; hello();
    for (let v; (v = (await tap()).v) !== 'ok';) { if (v === 'deaf') { Sound.stop(); await live(Ears.help()); } hello(); }
    st.welcomed = true; save();
  }
  // From choosing a player to being on the island. `known` skips the list.
  async function enter(known) {
    Game.where = 'intro'; $('hud').hidden = $('places').hidden = $('tags').hidden = true;
    if (!(known && (await Family.open(known)))) await Family.signIn();
    save(); setup(); Family.refresh(); Sound.fx('open'); Sound.crowd(); try { await Sound.need(); } catch (e) { /* the words then appear without sound */ }
    if (!st.welcomed) await welcome(); if (!st.asked) await Start.age();
    return hub();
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
    Lang.start(); ready = Store.init(); Store.onmerge = (o) => refill(o); Voice.init(); Plan.init(); Walk.init();
    World.init($('c')); World.onframe = place; setup(); let c = ''; try { c = localStorage.getItem(LOOK) || ''; } catch (e) { /* first visit */ } look(c); World.go('title'); title();
    addEventListener('resize', () => { if (Game.where === 'hub' && panel.hidden && check.hidden) hub(); else aim(); });
  }
  return Object.assign(G, { st, C, aim, VILLAGER, ICON, Sound, Voice, save, refill, copyCode, look, looks, rec, run, live, sleep, tap, draw, ask, begin, top, btn, unsure, face, ear, gains, slipped, hub, visit, shop, finish, maxTurns, SPOTS, SHOP, why, plan, speak, change, boot, panel, check, $, where: 'title' });
})();
