// My plan: what to do today and why, the chosen goals with their timeline, the days to come, and tips.
// It is the one place that always says what is next. The island, the result pages and the evening all ask it.
const Plan = (() => {
  const { C, st, $, draw, tap, ask, top, btn, panel, save } = Game;
  const today = () => C.dayKey(new Date()), spot = (k) => Game.SPOTS.find((s) => s[0] === k), place = (k) => L(spot(k)[1]), kind = (k) => L(spot(k)[2]);
  const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
  // Without a plan: three days a week, and not on Shabbat in Hebrew.
  const days = () => { const p = C.lastPlan(st); return p ? p.days : Lang.he ? [0, 2, 4] : [1, 3, 5]; };
  const CHECK = Film.sign('tick');
  // The arrow that points at whatever comes next. It swings a little, like a sign on a rope.
  const ARROW = '<u class="point" aria-hidden="true"></u>', SIDE_ARROW = '<u class="point side" aria-hidden="true"></u>';
  // The picture of a step. The words come back in the same book, and a building shows itself.
  const scene = (id, cls) => Film.art({ again: 'ten' }[id] || id, cls);
  const GOAL = { green: 'Remember people’s names', inn: 'Remember stories and conversations', market: 'Remember what I am asked to do', dock: 'Remember where things are', bell: 'Remember what I hear', lookout: 'Notice things quickly' };
  // An average, in the words of its place: 4.3 lanterns, 75%, 0.25 sec.
  const amount = (k, v) => (v === null ? '–' : k === 'green' || k === 'inn' ? Math.round(v) + '%' : k === 'lookout' ? (v < 0.5 ? L('None yet') : Family.PLACE.lookout[1](Math.round(v))) : Family.PLACE[k][1](Math.round(v * 10) / 10));

  // ---------- Why this one, said with the player's own numbers ----------
  function reason(k, n) {
    const lately = L('Lately: {0}. The goal: {1}.', amount(k, n.now), amount(k, n.goal)), [w, x] = n.why, more = {
      new: () => L('You have not tried this yet.'), early: () => L('One more visit shows how you are doing here.'), work: () => L('This is where you can gain the most.') + ' ' + lately,
      near: () => L('You are close to the goal.') + ' ' + lately, strong: () => L('You are strong here. This keeps it that way.'), away: () => L('Your last visit was {0} ago.', Lang.count(x, 'day')),
      faces: () => L('In your last check-up, {0} of 8 new faces stayed with you.', x), hold: () => L('In your last check-up, a list stayed for about {0} seconds when you were busy.', x),
      ear: () => L('In your last check-up, you held less by ear than by eye.'), eye: () => L('In your last check-up, you held less by eye than by ear.'),
    }[w]();
    return n.chosen ? L('You chose this as a goal.') + ' ' + more : more;
  }

  // ---------- Today's steps ----------
  const testName = (n, p) => (n <= 3 ? L('Your start test, part {0} of 3.', n) : p && C.addDays(p.to, -6) <= today() ? L('Your end test.') : L('It compares you with your own start.'));
  const state = () => {
    Ten.pending(); const t = today(), last = C.lastPlan(st), test = last && !last.seen ? C.tests(st, Lang.code, last) : null, ended = !!last && !last.seen && (t > last.to || !!test.end);
    return { t, plan: C.planOn(st, t), last, ended, test, ahead: C.ahead(st, Lang.code, t, days(), 14) };
  };
  // Each step: { id, title, text, why, done, extra: may be left out, wait: cannot be done yet }
  function steps(s = state()) {
    const { t, ahead: a } = s, d = a.days[0], out = [], add = (id, title, text, more) => out.push(Object.assign({ id, title, text }, more)), one = (k) => add(k, place(k), kind(k), { why: reason(k, a.need[k]), done: a.did.includes(k), shut: !a.did.includes(k) && !!Game.why(k) && k !== 'green' && st.met.length > 3 });
    const tested = C.mine(st.sessions, Lang.code).some((x) => x.date === t), light = () => add('light', L('Memory check-up'), testName(d.n, s.plan) + ' ' + L('About 15 quiet minutes.'), { done: tested, extra: !tested && !d.light }), open = Game.plan().open && st.putoff === t;
    const goals = () => { if (!s.plan && !s.ended) add('goals', L(s.last ? 'Set your next plan' : 'Choose your goals'), L('What you want to get better at, on which days, and for how long.'), { extra: !!st.goalsOff && C.addDays(st.goalsOff, 7) > t }); };
    // The very first day: meet the villagers, choose goals, and then the first part of the start test.
    if (d.first) { d.kinds.forEach(one); goals(); if (d.light || open || tested) light(); }
    else {
      const walked = st.kept.some((e) => e[0] === t), due = walked ? 0 : Walk.due(), ten = (st.tens || []).some((e) => e[0] === t), held = !!st.ten && st.ten.day === t, words = !d.light || held || ten;
      if (s.ended && (s.test.end || !d.light)) add('results', L('See what you achieved'), L('Your plan has come to its end.'));
      goals(); if (walked || due) add('walk', L('A short walk'), L('Names and stories from earlier days.'), { done: walked, extra: !walked && st.walk === t });
      if (words) add('ten', L('Ten words'), L('Look at them now. At the end you say which ones they were.'), { done: held || ten });
      if (d.light || tested) light(); d.kinds.forEach(one);
      if (words) add('again', L('The ten words again'), L('How many are still there?'), { done: ten, wait: !held && !ten });
      if (open && !d.light && !tested) light();
    }
    // Something new to open, if there are coins for it. A place behind a chosen goal comes first.
    const shop = Game.SHOP.filter(([k, , c]) => ['bell', 'lookout'].includes(k) && !st.built.includes(k) && c <= st.coins).sort((x, y) => (s.plan ? s.plan.want.includes(y[0]) - s.plan.want.includes(x[0]) : 0))[0];
    if (shop && st.met.length > 3) add('build', L('Build the {0}', L(shop[1])), L('You have enough coins. {0}', L(shop[3])), { extra: true, art: shop[0] });
    return out;
  }
  const open = (x) => !x.done && !x.extra && !x.wait && !x.shut;
  // The ten words come back only when everything else is done.
  function next(s) { const l = steps(s).filter(open); return l.find((x) => x.id !== 'again') || l[0] || null; }
  const resting = (s) => { const d = (s || state()).ahead; return d.days[0].rest && !d.did.length && !(st.ten && st.ten.day === today()); };
  function go(id) {
    if (id === 'walk') return Game.run(Walk.start); if (id === 'ten') return Game.run(Ten.learn); if (id === 'again') return Game.run(async () => { await Ten.recall(); return Game.hub(); });
    if (id === 'goals') return Game.run(async () => { await wizard(); return show(); }); if (id === 'results') return Game.run(async () => { await results(); return show(); }); if (id === 'build') return Game.run(Game.shop);
    return Game.visit(id);
  }
  // Whether the player practiced today and nothing on today's list is left
  const finished = () => { const s = state(); return !next(s) && !resting(s) && (s.ahead.did.length > 0 || st.sessions.some((x) => x.date === s.t)); };
  // The end of any page: straight on to the next step, or back to the island.
  function ways() {
    const n = st.turns > 0 ? next() : null; if (n) return `<div class="stackup">${btn('on', `${L('Next: {0}', n.title)}<span>${n.why || n.text}</span>`, 'go')}${btn('ok', L('Back to the island'))}</div>`;
    return (st.turns > 0 ? `<p class="yes">${L('Today’s plan is done. Well done.')}</p>` : '') + btn('ok', L(st.turns > 0 ? 'Back to the island' : 'Evening is here'), 'go');
  }
  const onward = (v) => { const n = v === 'on' && next(); return n ? go(n.id) : Game.hub(); };
  // For the island: an arrow and one large button that says what comes next, on every kind of day. Below it, how far along today is.
  function lead() {
    const s = state(), n = next(s), rest = resting(s), all = steps(s).filter((x) => !x.extra), far = all.filter((x) => x.done).length, soon = coming(s, 1)[0];
    const mine = (note, dots, cls) => btn('', `<b>${L('My plan')}</b>${note ? `<small>${note}</small>` : ''}${dots ? `<span class="track" aria-hidden="true">${all.map((x) => `<i class="${x.done ? 'on' : n && x.id === n.id ? 'now' : ''}"></i>`).join('')}</span>` : ''}`, 'mine ' + (cls || ''), 'data-plan');
    if (!n) return { id: '', html: `<div class="lead"><button class="nextup done" data-plan><i>${CHECK}</i><span><b>${L('Today’s plan is done')}</b><small>${soon ? L('Next practice day: {0}.', Lang.full(soon.day)) : ''} ${L('You can still play.')}</small></span></button>${mine('', true)}${Remind.tile()}</div>` };
    const spot = Game.SPOTS.some((x) => x[0] === n.id);
    return { id: n.id, html: `<div class="lead">${ARROW}<button class="nextup go" data-next="${n.id}" ${spot ? `data-go="${n.id}"` : ''}>${scene(n.art || n.id)}<span><b>${L('Next: {0}', n.title)}</b><small>${n.text}</small></span></button>${mine(rest ? `${L('A rest day.')} <span class="more">${L('You can still play.')}</span>` : L('Step {0} of {1} today', far + 1, all.length), !rest, rest ? 'rest' : '')}${Remind.tile()}</div>` };
  }

  // ---------- The days to come ----------
  const listed = (d) => (d.light ? [L('Memory check-up')] : []).concat(d.kinds.map(kind)).join(', ');
  const coming = (s, n) => s.ahead.days.slice(1).filter((d) => !d.rest).slice(0, n);
  const nextDay = (s = state()) => { const d = coming(s, 1)[0]; return d ? L('Your next practice day is {0}: {1}.', `<b>${Lang.full(d.day)}</b>`, listed(d)) : ''; };

  // ---------- The goals and the timeline ----------
  function aims(c) {
    return `<div class="aims">${c.goals.map((g) => `<div class="aim">${scene(g.kind)}<p><b>${L(GOAL[g.kind])}</b><span class="mark ${g.reached ? 'met' : ''}">${g.reached ? CHECK : ''}${L(g.reached ? 'Goal reached' : !g.visits ? 'Not started yet' : g.part > 0.02 ? 'On the way' : 'Just started')}</span></p><div class="way" role="img" aria-label="${Math.round(g.part * 100)}%"><i style="width:${(g.visits ? Math.max(3, g.part * 100) : 0).toFixed(1)}%"></i></div><p class="ends"><span>${g.from === null ? L('Your start shows after your first visits') : L('Start: {0}', amount(g.kind, g.from))}</span>${g.from !== null && g.visits ? `<b>${L('Now: {0}', amount(g.kind, g.now))}</b>` : ''}<span>${L('Goal: {0}', amount(g.kind, g.target))}</span></p></div>`).join('')}</div>`;
  }
  function weeks(c, p) {
    return `<ol class="weeks">${c.weeks.map((w, i) => { const last = i === c.weeks.length - 1, test = !w.light ? '' : L(last ? 'End test' : c.first && i < 3 ? 'Start test' : 'Check-up');
      return `<li class="${w.now ? 'now' : w.over ? 'over' : ''}">${w.now ? ARROW : ''}<b>${L('Week {0}', i + 1)}</b><span class="beads" role="img" aria-label="${L('{0} of {1} days', Math.min(w.done, w.of), w.of)}">${Array.from({ length: w.of }, (_, k) => Levels.lamp(k < w.done ? 'on' : '', `style="--i:${k}"`)).join('')}</span><small>${test ? `<em class="${w.lit ? 'lit' : ''}">${w.lit ? CHECK : ''}${test}</em>` : Lang.date(w.from, true)}</small></li>`; }).join('')}</ol>`;
  }
  function course(p) { const c = C.course(st, Lang.code, today(), p); c.first = C.mine(st.sessions, Lang.code).filter((s) => s.date < p.on).length < 3; return c; }
  function goalsView(s) {
    const p = s.plan || (s.ended ? s.last : null), why = btn('why-plan', L('Why this plan')), bell = btn('remind', L('Set a reminder'));
    if (!p) return `<h3>${L('Your goals')}</h3><div class="with">${scene('goals')}<p>${L('You have no plan yet. Choose what you want to get better at, and the game makes a plan of a few weeks, with a test at the start and one at the end.')}</p></div><div class="row">${btn('do-goals', L(s.last ? 'Set your next plan' : 'Choose your goals'))}${why}${bell}</div>`;
    const c = course(p); return `<h3>${L('Your goals')}</h3>${aims(c)}<h3>${L('Your timeline')}</h3><p>${L('From {0} to {1}.', Lang.date(p.on), `<b>${Lang.date(p.to)}</b>`)} ${L('You have practiced on {0} so far, out of {1} planned.', Lang.count(c.done, 'day'), c.of)}</p>${weeks(c, p)}<p class="small">${L('One lantern for each practice day you kept. A day you missed can be made up on any other day of that week.')}</p><div class="row">${s.plan ? btn('edit', L('Change my plan')) : ''}${bell}${why}</div>`;
  }

  // ---------- The page ----------
  function row(x, i, first) {
    const text = `<span><b>${x.title}</b><small>${x.text}</small>${x.why && !x.done ? `<small class="because">${x.why}</small>` : ''}</span>`;
    const pic = scene(x.art || x.id);
    if (x.done) return `<li class="step done"><i>${CHECK}</i>${scene(x.art || x.id, 'quiet')}<span><b>${x.title}</b><small>${L('Done')}</small></span></li>`;
    if (x.wait || x.shut) return `<li class="step wait"><i>${i + 1}</i>${scene(x.art || x.id, 'quiet')}<span><b>${x.title}</b><small>${x.wait ? L('Comes last') : L(Game.why(x.id))}</small></span></li>`;
    return `<li class="${first ? 'first' : ''}">${first ? SIDE_ARROW : ''}${btn('do-' + x.id, `<i>${x.extra ? '+' : i + 1}</i>${pic}${text}`, 'step ' + (first ? 'go' : ''))}</li>`;
  }
  function page() {
    const s = state(), all = steps(s), n = next(s), rest = resting(s), must = all.filter((x) => !x.extra), done = must.filter((x) => x.done).length, d = s.ahead.days[0], soon = coming(s, 3);
    let h = top(L('My plan')) + `<p class="when"><b>${Lang.full(s.t)}</b> ${!n ? '' : rest ? '' : done ? L('{0} of {1} done.', done, must.length) : L(d.light ? 'About 25 minutes, most of it for the check-up.' : 'About 15 minutes.')}</p>`;
    if (!n) h += `<p class="yes">${L('Today’s plan is done. Well done.')}</p><p>${nextDay(s)}</p>`; else if (rest) h += `<p>${L('Today is a rest day.')} ${nextDay(s)} ${L('If you feel like playing today, this fits best:')}</p>`;
    h += `<ol class="steps">${all.map((x, i) => row(x, i, n && x.id === n.id)).join('')}</ol><div class="row">${btn('island', L('See the island'), n ? '' : 'go')}${btn('prog', L('My progress'))}</div>`;
    return h + '<hr>' + goalsView(s) + `<hr><h3>${L('Your next days')}</h3><ul class="gains soon">${soon.map((x) => `<li><span>${Lang.full(x.day)}</span><i>${(x.light ? ['light'] : []).concat(x.kinds).map((k) => scene(k, 'quiet')).join('')}</i><em>${listed(x)}</em></li>`).join('')}</ul><p class="small">${L('The plan follows your results. What needs more practice comes more often, and every place gets its turn.')}</p><hr><h3>${L('Tips for you')}</h3>` + tipsView();
  }
  async function show() {
    st.greet = today(); save();
    for (let at = 0; ;) {
      draw(page(), 'wide'); panel.scrollTop = at; at = 0;
      if (Tips.sample && st.advice && st.advice.lang === Lang.code) { $('t-text').hidden = false; $('t-text').textContent = st.advice.text; }
      let { v } = await tap(); while (v === 'claude') { consult(); ({ v } = await tap()); }
      if (v === 'island') return Game.hub(); if (v === 'prog') return Progress.show();
      if (v.startsWith('do-')) return go(v.slice(3));
      at = panel.scrollTop; if (v === 'edit') { await wizard(); at = 0; } if (v === 'remind') await Remind.show(); if (v === 'why-plan') await Why.show('plan');
    }
  }

  // ---------- Choosing: goals, days, and for how long ----------
  async function wizard(fresh) {
    const t = today(), now = fresh ? null : C.planOn(st, t), on = now ? now.on : t, w = { want: now ? now.want.slice() : [], days: days().slice() }, head = (n, title) => top(title, false) + `<p class="small">${L('Step {0} of {1}', n, 3)}</p>`;
    for (let page = 1; ;) {
      if (page === 1) {
        const v = await ask(head(1, L('What do you want to get better at?')) + `<p>${L('Choose one, two or three.')}</p><div class="stackup many">${Object.keys(GOAL).map((k) => { const on = w.want.includes(k); return btn('g-' + k, `<i>${on ? CHECK : ''}</i>${scene(k)}<span><b>${L(GOAL[k])}</b><small>${place(k)}: ${kind(k)}${C.opened(st, k) ? '' : '. ' + L('Opens once you build it.')}</small></span>`, 'pick', `aria-pressed="${on}" ${!on && w.want.length > 2 ? 'disabled' : ''}`); }).join('')}</div><div class="row">${btn('ok', L('Continue'), 'go', w.want.length ? '' : 'disabled')}${btn('auto', L('Choose for me'))}${btn('no', L('Not now'))}</div>`, 'wide');
        if (v === 'no') { st.goalsOff = t; save(); return false; }
        if (v === 'ok') page = 2; else if (v === 'auto') { const n = C.needs(st, Lang.code, C.addDays(t, 1)), l = C.KINDS.filter((k) => C.opened(st, k)); w.want = l.sort((a, b) => n[b].weight - n[b].chosen - (n[a].weight - n[a].chosen) || n[a].part - n[b].part).slice(0, 2); page = 1; } else { const k = v.slice(2); w.want = w.want.includes(k) ? w.want.filter((x) => x !== k) : w.want.concat(k); }
      } else if (page === 2) {
        const v = await ask(head(2, L('On which days?')) + `<p>${L('Three days a week is a good start.')}</p><div class="stackup many week">${[0, 1, 2, 3, 4, 5, 6].map((d) => btn('d-' + d, `<i>${w.days.includes(d) ? CHECK : ''}</i><b>${Lang.dow(d)}</b>`, 'pick', `aria-pressed="${w.days.includes(d)}"`)).join('')}</div><p class="small">${L('In 52 studies of people aged 60 and over, training up to three times a week helped a little, and training more often did not. If you enjoy more days, choose them.')}</p><div class="row">${btn('ok', L('Continue'), 'go', w.days.length ? '' : 'disabled')}${btn('back', L('Back'))}</div>`, 'wide');
        if (v === 'ok') page = 3; else if (v === 'back') page = 1; else { const d = +v.slice(2); w.days = (w.days.includes(d) ? w.days.filter((x) => x !== d) : w.days.concat(d)).sort(); }
      } else {
        const ends = [1, 2, 3].map((m) => [m, C.planEnd(st, Lang.code, on, m, w.days)]).filter(([, to]) => to >= t), count = (to) => C.checks(st, Lang.code, t, w.days, to).filter((x) => x.n > 3).length;
        if (!ends.length) ends.push([1, C.planEnd(st, Lang.code, t, 1, w.days)]);
        const v = await ask(head(3, L('For how long?')) + `<p>${L('Every plan ends with a memory test, so you can see what has changed since the start.')}</p><div class="stackup">${ends.map(([m, to], i) => btn('m-' + to, `${L(['About 1 month', 'About 2 months', 'About 3 months'][m - 1])}<span>${L('Until {0}.', Lang.date(to))} ${count(to) > 1 ? L('With a check-up every four weeks.') : L('A test at the start and one at the end.')}</span>`, i === Math.min(1, ends.length - 1) ? 'go' : '')).join('')}</div><div class="row">${btn('back', L('Back'))}</div>`, 'wide');
        if (v === 'back') { page = 2; continue; }
        const p = { on, to: v.slice(2), want: w.want, days: w.days }; if (now) Object.assign(now, p); else st.plans.push(p); save();
        const c = course(now || p); let u; do { u = await ask(top(L('Your plan is ready'), false) + `${scene('goals', 'hero')}<p>${L('{0} a week, until {1}.', Lang.count(w.days.length, 'day'), `<b>${Lang.date(p.to)}</b>`)} ${w.days.length < 7 ? L('Your days: {0}.', Lang.list(w.days.map((d) => Lang.dow(d)))) : ''}</p>${aims(c)}${weeks(c, now || p)}<div class="row">${btn('ok', L('Start my plan'), 'go')}${btn('remind', L('Set a reminder'))}</div>`, 'wide'); if (u === 'remind') await Remind.show(); } while (u !== 'ok');
        return true;
      }
    }
  }

  // ---------- The end of a plan: what was kept, reached and remembered, and the two tests side by side ----------
  const SIDE = ['Lower this time', 'Held steady', 'Higher than at the start'];
  // For the answer time, less is better.
  const PACE = ['Slower this time', 'Held steady', 'Faster than at the start'];
  // The two tests as a table. Without an end test it shows the start only.
  function testsView(t) { return Progress.table2(t.rows.filter((r) => r.from !== null), (r) => (r.side === null ? '' : L((r.k === 'ans' ? PACE : SIDE)[r.side + 1]))); }
  async function results() {
    const p = C.lastPlan(st), c = course(p), t = C.tests(st, Lang.code, p), w = C.tens(st, Lang.code), met = c.goals.filter((g) => g.reached).length, up = t.rows.filter((r) => r.side === 1).length, own = w.list.filter((x) => x.day >= p.on && x.day <= p.to).map((x) => x.kept), avg = (l) => Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 10) / 10;
    World.party(); Game.Sound.win(1, true);
    await ask(top(L('Look what you did'), false) + `${scene('results', 'hero')}<p class="warm">${L('You practiced on {0} between {1} and {2}.', Lang.count(c.done, 'day'), Lang.date(p.on), Lang.date(p.to))} ${met ? L('You reached {0} of your {1} goals.', met, c.goals.length) : L('Every one of those days counts.')}</p>
      <h3>${L('Your goals')}</h3>${aims(c)}${t.ready ? `<h3>${L(t.end ? 'Start test and end test' : 'Your start test')}</h3>${testsView(t)}<p class="small">${L(up ? 'One test can be a little high or low by chance. If the next check-up shows the same, you can trust it more.' : 'Holding steady is a good result too. One test can be a little high or low by chance, so look at several together.')}</p>` : ''}
      ${own.length > 5 ? `<h3>${L('Ten words')}</h3><p>${L('In your first three sessions you kept {0} words on average, and in your last three {1}.', avg(own.slice(0, 3)), avg(own.slice(-3)))}</p>` : ''}` + btn('ok', L('Set my next plan'), 'go'), 'wide');
    p.seen = today(); save(); return wizard(true);
  }

  // ---------- Tips ----------
  const TIP = {
    baseline: ['Find your starting point', 'Do the first check-up at the Lighthouse. Then the game can tell you what is strong and what to work on.'],
    groups: ['Break up what you hear', 'You hold more by eye than by ear. When you hear a list, say it to yourself in groups of two or three, like a phone number.'],
    shape: ['Turn what you see into words', 'You hold more by ear than by eye. When you watch the lanterns, say the path to yourself: left, up, far right.'],
    fade: ['Repeat before you move on', 'When you are busy, a list starts to slip after about {0} seconds. Say it once more, quietly, before you turn to something else.'],
    faces: ['One face, one clue', 'In your last check-up you matched {0} of 8 new faces. Pick one thing in each face, such as the smile or the hair, and tie the name to it.'],
    listen: ['Give your ears more practice', 'You remember more from reading. Choose Listen more often at the Village Green and the Inn.'],
    aloud: ['Read it aloud', 'You remember more from listening. When you read something important, read it aloud so that you hear it too.'],
    picture: ['See the story', 'While you take in a story, picture each scene: who is there, what they hold, what color it is, how many there are.'],
    orders: ['Join the two halves', 'At the Market, put the goods and the place in one picture, such as loaves of bread flying into the mill.'],
    variety: ['Visit another place', 'You have not done “{0}” this week. Each place works a different part of memory.'],
    often: ['Little and often', 'Three short days a week work better than one long one. Fifteen minutes is enough.'],
    names: ['Use a new name at once', 'When you meet someone, say their name back to them, and once more when you say goodbye.'],
    rest: ['Look after the basics', 'Sleep, quiet and good hearing all help memory. If voices are often hard to follow, have your hearing checked.'],
  };
  const Tips = { sample: null };
  // One tip for the end of the walk: [title, text].
  const tip = () => { const [k, v] = C.tips(st, Lang.code, today())[0]; return [L(TIP[k][0]), L(TIP[k][1], k === 'variety' ? kind(v) : v)]; };
  function tipsView() {
    const list = C.tips(st, Lang.code, today()), a = st.advice;
    return `<ol class="tips">${list.map(([k, v]) => `<li><b>${L(TIP[k][0])}</b><span>${L(TIP[k][1], k === 'variety' ? kind(v) : v)}</span></li>`).join('')}</ol><p class="small">${L('These tips are picked from your own results.')}</p>`
      + (Tips.sample ? `<hr><h3>${L('Ask Claude about my results')}</h3><p>${L('Claude reads your scores and writes advice for you. It gets the numbers only, not your name.')}</p><p class="said advice" id="t-text" hidden></p><p class="small" id="t-when">${a ? L('Written by Claude on {0}. It can be wrong, and it is not medical advice.', Lang.date(a.date)) : ''}</p><div class="row">${btn('claude', a ? L('Ask again') : L('Ask Claude'))}</div>` : '');
  }
  function question() {
    const day = today(), list = C.mine(st.sessions, Lang.code), b = C.baseline(list), v = list.length > 3 ? C.verdicts(list) : null, since = C.addDays(day, -28), p = C.planOn(st, day);
    const keep = (s) => ({ date: s.date, heard: s.heard, seen: s.seen, hold: s.hold, faces: s.faces, facesWere: s.photos ? 'realistic' : 'drawn', answerSeconds: s.ans });
    const facts = { today: day, checkups: list.slice(-6).map(keep), baseline: b && { heard: b.heard, seen: b.seen, hold: b.hold, faces: b.faces, answerSeconds: b.ans }, verdicts: v && Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.verdict])), practiceRightOfTotal: st.practice, staysAfterDays: Object.fromEntries(C.stays(st.kept, C.addDays(day, -90)).map((r, i) => [['1-2', '3-6', '7 or more'][i], [r.right, r.total]])), last28Days: Object.fromEntries(C.KINDS.map((k) => [k, C.daily(st.log, k).filter(([d]) => d >= since)])),
      plan: p && { from: p.on, to: p.to, goals: p.want.map((k) => GOAL[k]), daysAWeek: p.days.length }, tenWords: C.tens(st, Lang.code).list.slice(-12).map((x) => [x.day, x.kept, x.guess]) };
    return `You advise an adult aged 50 or over who plays a memory game. Write to the player in ${Lang.he ? 'Hebrew, addressing them with gender-neutral plural forms' : 'English'}.\n\nWhat the numbers mean:\n- checkups: a memory test. heard = how many spoken digits they can hold (about 2 to 9), seen = the same for places seen on a screen, hold = seconds a list survives while they do something else (0 to 20), faces = new faces matched to names (0 to 8; realistic and drawn faces are two different tests, so never compare one with the other), answerSeconds = time to start answering. The first check-up is a warm-up, the next two make the baseline. A verdict of up or down means two check-ups in a row agreed; same means no clear change.\n- practiceRightOfTotal: [right, total] for names and stories that were read, heard or spoken, for spoken orders, lantern paths (lamps, eyes only) and bell tunes (bells, ears only).\n- last28Days: best result of each day. green = percent of names right, inn = percent of story questions right, market = orders right, dock = longest lantern path, bell = longest tune, lookout = step of the shortest look they caught, 1 (one second) to 12 (0.08 seconds), higher is quicker.\n- staysAfterDays: names and story details recalled without a hint after a gap in real days, [right, total], last 90 days. This is the most telling number about everyday memory.\n- plan: the goals the player chose, if any. tenWords: for each session, [day, how many of ten words were still there at the end, how many the player expected].\n\nScores:\n${JSON.stringify(facts)}\n\nWrite at most 130 words in short, plain sentences: first one thing that is going well, with its number. Then two or three practical tips, each tied to one of these numbers. Then one small goal for this week. If there is too little data to say something, say so and suggest what to play. Do not diagnose, mention illness, compare with other people or age groups, or promise that memory will improve in daily life. Plain text only: no headings, no lists with symbols, no markdown.`;
  }
  async function consult() {
    const box = $('t-text'), b = document.querySelector('[data-v="claude"]'), when = $('t-when'); b.disabled = true; box.hidden = false; box.textContent = L('Claude is reading your results');
    let t = '', bad = '';
    try { t = (await Tips.sample(question(), { onText: (e) => { if (box.isConnected) box.textContent = e.text; } })).text.trim(); }
    catch (e) { const c = e && e.code; if (c === 'not_granted') { Tips.sample = null; bad = L('Claude is not allowed on this page, so the tips above are all there is.'); } else bad = c === 'rate_limited' ? L('Claude is busy or your limit is used up. Try again later.') : L('Claude did not answer. Try again in a moment.'); }
    if (t) { st.advice = { date: today(), text: t.slice(0, 3000), lang: Lang.code }; save(); }
    if (!box.isConnected) return;
    box.textContent = t || bad; b.disabled = !Tips.sample; b.textContent = L('Ask again'); if (t) when.textContent = L('Written by Claude on {0}. It can be wrong, and it is not medical advice.', Lang.date(st.advice.date));
  }

  return { show, steps, next, finished, go, ways, onward, lead, nextDay, resting, wizard, results, days, amount, tip, link, GOAL, ARROW, SIDE_ARROW, CHECK, scene,
    async init() { try { Tips.sample = window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { Tips.sample = null; } } };
})();
