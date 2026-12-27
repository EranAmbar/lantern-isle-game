// The memory check-up. Plain screens, no 3D, no rewards, and the same steps every time.
const Checkup = (() => {
  const { C, Sound, sleep, tap, btn, unsure, check, save, $ } = Game;
  const TRIALS = 14, DELAYS = [2, 10, 20], PER_DELAY = 4;
  const SQUARES = [[8, 10], [40, 4], [74, 14], [22, 34], [56, 38], [78, 50], [6, 62], [38, 70], [68, 78]];
  const now = () => performance.now();
  let label = '';
  function show(html) {
    check.innerHTML = `<div class="bar2"><span class="small">${label}</span><button class="link" data-leave>${L('Stop<em> the check-up</em>')}</button></div><div class="mid">${html}</div>`;
    check.scrollTop = 0; check.focus({ preventScroll: true });
  }
  const ask = async (html) => { show(html); return (await tap(check)).v; };
  const page = (title, body, go) => ask(`<h2>${title}</h2>${body}<div class="row">${btn('ok', go, 'go')}</div>`);
  const pause = async (t, ms) => { show(`<p class="big">${t || '+'}</p>`); await sleep(ms); };

  // Number pad. Resolves with what was typed and how long the first press took.
  // "I don't remember" ends the answer too. Numbers typed before it still count.
  const ends = (v) => v === 'done' || v === C.UNSURE;
  async function pad(title, want, no) {
    show(`<h2>${title}</h2><p class="big typed" id="k-out" dir="ltr">&nbsp;</p><div class="keys" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => btn(n, n)).join('')}${btn('undo', L('Undo'), 'word')}<span></span>${btn('done', L('Done'), 'go word')}${unsure(no, 'word')}</div>`);
    Game.expect = want; const t0 = now(), got = []; let first = null;
    const key = (e) => { const v = /^[1-9]$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'undo' : e.key === 'Enter' ? 'done' : null; if (v) { e.preventDefault(); check.querySelector(`[data-v="${v}"]`).click(); } };
    addEventListener('keydown', key);
    try {
      for (let v; !ends(v = (await tap(check)).v);) {
        if (first === null) first = now() - t0;
        if (v === 'undo') got.pop(); else if (got.length < 12) got.push(+v);
        $('k-out').textContent = got.join(' ') || '\u00a0';
      }
    } finally { removeEventListener('keydown', key); }
    return { got, first };
  }
  async function squares(path) {
    const grid = (off) => `<div class="board">${SQUARES.map(([x, y], i) => `<button data-v="${i}" aria-label="${L('Square {0}', i + 1)}" style="left:${x}%;top:${y}%" ${off ? 'disabled' : ''}></button>`).join('')}</div>`;
    show(`<h2>${L('Watch the squares')}</h2>${grid(true)}<div class="row" style="visibility:hidden">${btn('x', L('Done'), '', 'disabled')}</div>`);
    const lit = (i, on) => { const b = check.querySelectorAll('.board button')[i]; if (b) b.classList.toggle('lit', on); };
    await sleep(900);
    for (const i of path) { lit(i, true); await sleep(700); lit(i, false); await sleep(300); }
    await sleep(300);
    show(`<h2>${L('Tap them in the same order')}</h2>${grid(false)}<div class="row">${btn('undo', L('Undo the last one'))}${btn('done', L('Done'), 'go')}${unsure()}</div>`);
    Game.expect = path; const t0 = now(), got = []; let first = null;
    for (let v; !ends(v = (await tap(check)).v);) {
      if (first === null) first = now() - t0;
      if (v === 'undo') got.pop(); else { got.push(+v); lit(+v, true); const k = +v; setTimeout(() => lit(k, false), 220); }
    }
    return { got, first };
  }
  // Yes-or-no words for a fixed time, so the list cannot simply be repeated over and over.
  async function distract(sec) {
    const words = C.shuffle([...Lang.living.map((w) => [w, 'y']), ...Lang.notLiving.map((w) => [w, 'n'])]), end = now() + (sec * 1000) / Game.speed;
    for (let i = 0; now() < end; i++) {
      const [w, a] = words[i % words.length]; Game.expect = a;
      show(`<p class="big">${w}</p><div class="two">${btn('y', L('Living thing'))}${btn('n', L('Not living'))}</div>`);
      await Promise.race([tap(check), sleep(Math.max(0, (end - now()) * Game.speed))]);
    }
  }
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  async function soundCheck() {
    // This page is the question whether the sound can be heard, so the bells do not ask it again.
    Ears.sure = true; if (Sound.off) await Game.live(Ears.help()); if (Sound.off) return false;
    for (let round = 0; round < 3; round++) {
      show(`<h2>${L('Set the sound')}</h2><p>${L('Sit somewhere quiet. Move the slider until the voice is easy to hear.')}</p><label for="k-vol">${L('Volume')}<input type="range" id="k-vol" min="0.2" max="1" step="0.02" value="${Game.st.vol}"></label><div class="row">${btn('play', L('Play a number'))}${btn('deaf', L('I hear nothing'))}${btn('ok', L('I can hear it well'), 'go')}</div>`);
      $('k-vol').oninput = (e) => { Sound.volume(+e.target.value); save(); };
      for (let v; (v = (await tap(check)).v) !== 'ok';) { Sound.stop(); if (v === 'deaf') await Game.live(Ears.help()); await Sound.say('d' + (1 + Math.floor(Math.random() * 9))); }
      let hits = 0; const four = C.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
      for (const d of four) { await pause(L('Listen'), 500); await Sound.say('d' + d); const r = await pad(L('Which number did you hear?'), [d], L('I did not hear it')); hits += same(r.got, [d]); }
      if (hits === 4) return true;
      const v = await ask(`<h2>${L('Some numbers were hard to hear')}</h2><p>${L('You got {0} of 4. If the voice is not clear, a listening test would measure your hearing and not your memory. Try a higher volume or headphones.', hits)}</p><div class="row">${btn('again', L('Try again'), 'go')}${btn('skip', L('Skip the listening parts'))}</div>`);
      if (v === 'skip') return false;
    }
    await page(L('We will skip the listening parts today'), '<p>' + L('You can still do the parts that use your eyes.') + '</p>', L('Continue'));
    return false;
  }

  // False if the list was cut off, by a call or by leaving the page.
  async function hearList(d) { await pause(L('Listen'), 700); const all = await Sound.digits(d, true); await sleep(350); return all; }
  // A list that was cut off, or that had to be kept in mind during a phone call, does not count. A new one takes its place.
  async function fair(one) {
    for (;;) { const n = Sound.cuts, r = await one(); if (r !== null && Sound.cuts === n) return r; await page(L('That one was cut off'), `<p>${L('You were away for a moment, or the sound stopped. It does not count. A new one comes next.')}</p>`, L('Continue')); }
  }
  async function amount(kind, part, first) {
    const heard = kind === 'heard';
    const once = (len) => fair(async () => {
      if (heard) { const d = C.digits(len); if (!(await hearList(d))) return null; const r = await pad(L('Type the numbers in order'), d); return { ok: same(r.got, d), first: r.first, want: d }; }
      const p = C.path(len, 9), r = await squares(p); return { ok: same(r.got, p), first: r.first, want: p };
    });
    label = L('Part {0}. Practice', part);
    await page(L(heard ? 'Numbers you hear' : 'Squares you see'), `<p>${L(heard ? 'You will hear a list of numbers. When it stops, type them in the same order. The lists get longer or shorter to find your limit, so everyone misses some.' : 'Squares will light up one at a time. When they stop, tap them in the same order. The paths get longer or shorter to find your limit, so everyone misses some.')}</p><p>${L('Here is a short one for practice.')}</p>`, L('Try one'));
    for (let i = 0; i < 3; i++) { const r = await once(2 + (i === 0 ? 1 : 0)); if (await page(r.ok ? L('That is right') : heard ? L('It was {0}', `<bdi dir="ltr">${r.want.join(' ')}</bdi>`) : L('Not quite the same order'), `<p>${L(r.ok ? 'Now the real ones. From here on, the screen will not say whether you were right.' : 'Have another try.')}</p>`, L(r.ok ? 'Start' : 'Try again')) && r.ok) break; }
    const s = C.staircase(3, TRIALS);
    while (!s.done) {
      label = L('Part {0}. List {1} of {2}', part, s.trials.length + 1, TRIALS); await pause('', 700);
      const len = s.len, r = await once(len); s.add(r.ok); if (r.ok && r.first !== null && len >= 3 && len <= 5) first.push(r.first / 1000);
    }
    return Math.round(C.meanSpan(s.trials) * 100) / 100;
  }

  async function hold(part, len) {
    label = L('Part {0}. Practice', part);
    await page(L('Holding on to a list'), '<p>' + L('You will hear a short list of numbers. Then some words appear. For each word, say whether it is a living thing. Keep going until the words stop, and then type the list.') + '</p><p>' + L('Here is one for practice.') + '</p>', L('Try one'));
    const once = (n, d) => fair(async () => { const x = C.digits(n); if (!(await hearList(x))) return null; await distract(d); const r = await pad(L('Now type the list'), x); return C.positionScore(x, r.got); });
    await once(3, 5); await page(L('That is how it works'), '<p>' + L('The wait will be short some times and long at others.') + '</p>', L('Start'));
    const plan = C.shuffle(DELAYS.flatMap((d) => Array(PER_DELAY).fill(d))), sum = {};
    for (let i = 0; i < plan.length; i++) { label = L('Part {0}. List {1} of {2}', part, i + 1, plan.length); await pause('', 700); sum[plan[i]] = (sum[plan[i]] || 0) + (await once(len, plan[i])); }
    DELAYS.forEach((d) => { sum[d] = Math.round((sum[d] / PER_DELAY) * 1000) / 1000; });
    return sum;
  }

  // Eight new people with realistic faces. The pictures are fetched while the other parts run, and shown only once all of them are there.
  function meet() {
    const st = Game.st, ids = C.strangers(Content.STRANGERS, st.checkFaces || [], Math.random); st.checkFaces = (st.checkFaces || []).concat(ids).slice(-400);
    const who = ids.map((id) => { const img = new Image(); img.alt = ''; img.className = 'photo'; img.draggable = false; return { id, img }; }), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const load = async (w, k) => { for (let i = 0; i < 4; i++) { w.img.src = `people/new/${w.id}.webp${k + i ? `?again=${k}${i}` : ''}`; try { await w.img.decode(); return true; } catch (e) { await wait(500 * (i + 1)); } } return false; };
    let k = 0; const g = { who, get() { const n = k++; g.ready = Promise.all(who.map((w) => load(w, n))).then((l) => l.every(Boolean)); return g.ready; } }; g.get(); return g;
  }
  const FACE = '<div class="face" id="k-face"></div>', put = (w) => $('k-face').append(w.img);

  async function faces(part, group) {
    const n = 8, before = Game.st.checkNames || []; let used = before;
    for (;;) {
      const cuts = Sound.cuts, who = group.who;
      // Names not used last time come first.
      const names = C.shuffle(Lang.checkNames).sort((a, b) => used.includes(a) - used.includes(b)).slice(0, n);
      who.forEach((w, i) => { w.name = names[i]; });
      label = L('Part {0}. Faces and names', part); show(`<p class="big">+</p>`);
      while (!(await group.ready)) {
        if ((await ask(`<h2>${L('The pictures did not load')}</h2><p>${L('This part needs an internet connection. Check it, and try again.')}</p><div class="row">${btn('ok', L('Try again'), 'go')}${btn('skip', L('Leave out this part'))}</div>`)) === 'skip') return null;
        show(`<p class="big">+</p>`); group.get();
      }
      await page(L('New faces and names'), `<p>${L('You will meet {0} people, a few seconds each. Learn their names. After a short pause you will see each face again and pick the name.', n)}</p>`, L('Meet them'));
      for (const w of who) { show(`${FACE}<p class="big">${w.name}</p>`); put(w); const t = now(); await sleep(400); if ((await Sound.say('n_' + w.name, true)) === false && !Sound.off) break; await sleep(Math.max(0, 5000 - (now() - t))); }
      let hits = 0;
      if (Sound.cuts === cuts) {
        await page(L('Now a few words'), '<p>' + L('For each word, say whether it is a living thing.') + '</p>', L('Start')); await distract(20);
        const list = [...names].sort((a, b) => a.localeCompare(b, Lang.code));
        for (const w of C.shuffle(who)) { Game.expect = w.name; const v = ask(`<h2>${L('Who is this?')}</h2>${FACE}<div class="picks">${list.map((x) => btn(x, x)).join('')}</div>${unsure()}`); put(w); hits += (await v) === w.name; if (Sound.cuts !== cuts) break; }
      }
      if (Sound.cuts === cuts) { Game.st.checkNames = names; return hits; }
      used = names.concat(used); group = meet(); await page(L('This part was cut off'), `<p>${L('You were away for a moment, or the sound stopped. This part starts again, with new people.')}</p>`, L('Continue'));
    }
  }

  const device = () => [navigator.platform || '', Math.min(screen.width, screen.height) + 'x' + Math.max(screen.width, screen.height), navigator.maxTouchPoints > 0 ? 'touch' : 'mouse'].join(' ');
  async function start() {
    const p = Game.plan(); Game.where = 'light'; World.go('light');
    if (!p.open) {
      const v = await Game.ask(Game.top(L('The Lighthouse')) + `<p>${L('Your next session opens on {0}.', `<b>${Lang.date(p.next)}</b>`)} ${L(p.kind === 'baseline' ? 'Baseline sessions need to be on different days, so one good or bad day does not decide your starting point.' : 'Check-ups are four weeks apart, so you do not simply get used to the test.')}</p><div class="row">${btn('remind', L('Remind me that day'), 'go')}${btn('prog', L('See my progress'))}${btn('why', L('Why this helps'))}</div>`);
      if (v === 'prog') return Progress.show('check');
      await (v === 'why' ? Why.show('light') : Remind.show()); return start();
    }
    await Demo.first('light');
    const v = await Game.begin(Game.top(L('The Lighthouse')) + `<p>${p.kind === 'baseline' ? (p.n === 1 ? L('This is session 1 of 3, a warm-up so you know what to expect. It does not count.') : L('This is baseline session {0} of 3. It sets your starting point.', p.n)) : L('This check-up compares you with your own baseline.')}</p><p>${L('It takes about 15 minutes and cannot be paused. Pick a time when you are rested and the room is quiet. Do not write anything down.')} ${L('If you do not remember something, choose “I don’t remember”. Please do not guess.')} ${matchMedia('(pointer: coarse)').matches ? L('Hold your phone or tablet upright, and use the same device every time.') : ''}</p>${Game.st.sessions.length > C.mine(Game.st.sessions, Lang.code).length ? `<p class="small">${L('Check-ups you did in the other language are kept apart. Number words are longer in Hebrew than in English, so the same memory gives a different number.')}</p>` : ''}<div class="row">${btn('go', L('Start now'), 'go')}${btn('no', L('Not now'))}</div>`);
    if (v !== 'go') { Game.st.putoff = C.dayKey(new Date()); save(); return Plan.show(); }
    Game.panel.hidden = true; check.hidden = false; World.sleep(true); label = L('Sound check');
    const ear = await soundCheck(), first = [], s = { date: C.dayKey(new Date()), dev: device(), lang: Lang.code, photos: 1 }, group = meet();
    const of = ear ? 4 : 2; let part = 0; const next = () => L('{0} of {1}', ++part, of);
    s.heard = ear ? await amount('heard', next(), first) : null;
    if (ear) { label = ''; await page(L('Part {0} is done', 1), `<p>${L('Rest your eyes for a moment. Go on when you are ready.')}</p>`, L('Continue')); }
    s.seen = await amount('seen', next(), first);
    label = ''; await page(L('Part {0} is done', part), `<p>${L('Take a breath. Go on when you are ready.')}</p>`, L('Continue'));
    s.hold = null;
    if (ear) {
      // The list length is fixed at the first session, so later sessions stay comparable.
      const lens = Game.st.holdLens, was = lens[Lang.code] || (Lang.he ? 0 : Game.st.holdLen);
      lens[Lang.code] = was || Math.max(3, Math.min(6, Math.floor(s.heard) - 1));
      s.by = await hold(next(), lens[Lang.code]); s.hold = C.holdTime(s.by);
      label = ''; await page(L('Part {0} is done', 3), `<p>${L('One short part left.')}</p>`, L('Continue'));
    }
    s.faces = await faces(next(), group);
    s.ans = first.length >= 4 ? Math.round(C.median(first) * 100) / 100 : null;
    Game.st.sessions.push(s); save(); label = '';
    const n = C.mine(Game.st.sessions, Lang.code).length, nx = Lang.date(Game.plan().next);
    // On the website the results live in this browser only, so this is the moment to keep a copy.
    const keep = Store.kind === 'device'; let told = '';
    for (let v; (v = await ask(`<h2>${n < 3 ? L('Session {0} of 3 is saved', n) : L(n === 3 ? 'Your baseline is ready' : 'Your check-up is saved')}</h2><p>${L(n === 1 ? 'That was the warm-up. The next two sessions make your baseline.' : n === 2 ? 'One more session to go.' : n === 3 ? 'From now on, each check-up is compared with this starting point.' : 'See how it compares with your baseline.')} ${L('Your next session opens on {0}.', `<b>${nx}</b>`)}</p>${keep ? `<p>${L('Your results are saved in this browser only, and some browsers clear a page you have not opened for a week or more. Copy a backup code and send it to yourself.')}</p><p role="status"><b>${told}</b></p>` : ''}<div class="row">${btn('ok', L(n < 3 ? 'Back to my plan' : 'See my progress'), 'go')}${keep ? btn('copy', L('Copy a backup code')) : ''}${btn('remind', L('Remind me that day'))}</div>`)) !== 'ok';) if (v === 'remind') { check.hidden = true; await Remind.show(); Game.panel.hidden = true; check.hidden = false; } else told = (await Game.copyCode()) ? L('Copied. Paste it somewhere safe, such as an email to yourself.') : L('This browser did not allow copying. You can find the code in Settings.');
    check.hidden = true; World.sleep(false);
    return n < 3 ? Plan.show() : Progress.show('check', true);
  }
  return { start };
})();
