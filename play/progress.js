// The Progress page: the memory check-up against the baseline, practice graphs, and tips.
const Progress = (() => {
  const { C, st, $, draw, tap, ask, top, btn, panel, Voice } = Game;
  const num = (x, d) => (x === null || x === undefined ? '–' : (Math.round(x * 10 ** d) / 10 ** d).toFixed(d));
  const is = (x) => typeof x === 'number' && isFinite(x);
  const ROWS = [
    ['heard', 'Amount heard', (x) => L('{0} items', num(x, 1)), 9], ['seen', 'Amount seen', (x) => L('{0} items', num(x, 1)), 9],
    ['hold', 'Hold time', (x) => (x >= 20 ? L('20+ sec') : x < 2 ? L('under 2 sec') : L('{0} sec', num(x, 0))), 20], ['faces', 'New faces and names', (x) => L('{0} of 8', num(x, 1).replace('.0', '')), 8], ['ans', 'Answer time', (x) => L('{0} sec', num(x, 1)), 4],
  ];
  const WORD = { up: 'Improved', down: 'Lower', same: 'No clear change', device: 'Different device, not compared', none: 'Not measured' };
  const EXAMPLE = [[4.4, 4.1, 6, 3, 2.9], [5.1, 4.8, 9, 4, 2.5], [5.3, 5, 11, 4, 2.3], [6, 5.2, 12, 5, 2], [6.3, 5.1, 10, 4, 1.8]].map(([heard, seen, hold, faces, ans], i) => ({ date: ['2026-01-05', '2026-01-06', '2026-01-08', '2026-02-05', '2026-03-05'][i], dev: 'x', heard, seen, hold, faces, ans }));
  const mine = () => C.mine(st.sessions, Lang.code);
  let view = 'check';

  // The number large, its unit small beside it, so both columns fit on a phone.
  const big = (t) => { const m = /^([\d.+]+) (.+)$/.exec(t); return m ? `${m[1]} <small>${m[2]}</small>` : `<small>${t}</small>`; };
  function table(list) {
    const v = C.verdicts(list), b = C.baseline(list), f = (fn, x) => (is(x) ? big(fn(x)) : '–');
    return `<div class="res"><div class="hd2"><span></span><span>${L('Baseline')}</span><span>${L('Now')}</span><span>${L('Result')}</span></div>` + ROWS.map(([k, n, fn]) => { const r = list.length > 3 ? v[k] : null; return `<div><span>${L(n)}</span><b>${f(fn, b[k])}</b><b>${r ? f(fn, r.now) : '–'}</b><span class="${r ? r.verdict : ''}">${r ? L(WORD[r.verdict]) : L('After your first check-up')}</span></div>`; }).join('') + '</div>';
  }
  const fine = () => `<p class="small">${L('A result says Improved or Lower only when two check-ups in a row show it. Some improvement can come from getting used to the test. Tiredness, noise or a bad night can lower a score. This is a game, not a medical test. If your memory worries you, talk to your doctor.')}</p>`;
  function checkCharts(list) {
    const base = C.baseline(list); if (list.length < 2) return '';
    const all = ROWS.map(([k, n, show, max]) => {
      const points = list.map((s, i) => ({ label: Lang.date(s.date, true), y: s[k], hollow: i === 0 })).filter((p) => is(p.y)); if (points.length < 2) return '';
      return Chart.html({ title: L(n), note: k === 'ans' ? L('Lower is faster') : '', points, base: base && base[k], max, show });
    }).join('');
    return `<h3>${L('Over time')}</h3><p class="small">${base ? L('The dashed line is your baseline. The hollow dot is the warm-up, which does not count. Touch a graph to read any point.') : L('The hollow dot is the warm-up, which does not count. Touch a graph to read any point.')}</p><div class="charts">${all}</div>`;
  }
  // The family's latest check-ups, for everyone who agreed to compare.
  function others() {
    const lang = Lang.code, all = Family.everyone().filter((c) => c.check && c.check[lang]), me = Store.who.id;
    if (!st.shareCheck) return `<h3>${L('Compared with the family')}</h3><p>${L('To compare check-ups, turn it on in Settings. Both people need to turn it on.')}</p>`;
    if (all.length < 2 || !all.some((c) => c.id === me)) return `<h3>${L('Compared with the family')}</h3><p>${L('This appears once you and someone else at home have each done two check-up sessions in the same language and turned on comparing.')}</p>`;
    return `<h3>${L('Compared with the family')}</h3><p class="small">${L('Each person’s latest check-up. Age, hearing and sleep all make a difference, so your own graph above tells you more than this one.')}</p><div class="charts">` + ROWS.slice(0, 4).map(([k, n, show, max]) => { const rows = all.filter((c) => is(c.check[lang][k])).map((c) => ({ name: c.name, me: c.id === me, value: c.check[lang][k] })).sort((a, b) => b.value - a.value); return rows.length > 1 ? `<figure class="chart"><figcaption><b>${L(n)}</b></figcaption>${Chart.people(rows, max, show)}</figure>` : ''; }).join('') + '</div>';
  }
  // ---------- A rough place in the age group. Only the two amounts can be compared; see NORM in core.js ----------
  const AGE = { u50: 'Under 50', a50: '50 to 59', a60: '60 to 69', a70: '70 to 79', a80: '80 or over' };
  let asking = false;
  function range(k, title, value) {
    const r = C.inAge(k, value, st.age), at = (x) => (Math.max(0, Math.min(1, (x - 1) / 9)) * 100).toFixed(1), n = (x) => num(x, 1);
    return `<figure class="chart range"><figcaption><b>${L(title)}</b></figcaption><div class="scale" dir="ltr" role="img" aria-label="${L('You: {0}. Usual for your age: {1} to {2}.', n(value), n(r.lo), n(r.hi))}"><i style="left:${at(r.lo)}%;width:${(at(r.hi) - at(r.lo)).toFixed(1)}%"></i><u style="left:${at(value)}%"><span>${L('You: {0}', n(value))}</span></u>${[2, 4, 6, 8].map((x) => `<em style="left:${at(x)}%">${x}</em>`).join('')}</div><p><b>${L(r.side > 0 ? 'Above the usual range for your age' : r.side < 0 ? 'Below the usual range for your age' : 'Inside the usual range for your age')}</b><br>${L('The band shows where about 2 in 3 people of your age are: {0} to {1}.', n(r.lo), n(r.hi))} ${L('About {0} in 10 of them hold less than you.', r.below)}</p>${r.side < 0 ? `<p>${L('A tired day, noise or poor hearing can do this. If it stays low, or daily life is getting harder, show it to your doctor.')}</p>` : ''}</figure>`;
  }
  function agePlace(list) {
    const head = `<h3>${L('Your place in your age group')}</h3>`, on = AGE[st.age];
    if (!on || asking) return head + `<p>${L('Choose your age group to see roughly where your check-up results are among people of your age.')}</p><div class="tabs ages" role="group">${Object.keys(AGE).map((a) => btn('age-' + a, L(AGE[a]), '', `aria-pressed="${st.age === a}"`)).join('')}</div><p class="small">${L('Your age group stays in your own game. It is not shown on the family board, and it is not sent to Claude.')}</p>${on ? `<div class="row">${btn('age-', L('Do not compare by age'))}</div>` : ''}`;
    const v = { seen: C.lately(list, 'seen'), heard: Lang.he ? null : C.lately(list, 'heard') }, change = `<div class="row">${btn('age-ask', L('Change age group'))}</div>`;
    if (!is(v.seen) && !is(v.heard)) return head + `<p>${L('Your age group: {0}. Your place appears after your second check-up, because the first one is a warm-up.', L(AGE[st.age]))}</p>` + change;
    return head + `<p>${L('Your age group: {0}. This uses the average of your last two check-ups.', L(AGE[st.age]))}</p><div class="charts">${is(v.heard) ? range('heard', 'Amount heard', v.heard) : ''}${is(v.seen) ? range('seen', 'Amount seen', v.seen) : ''}</div>`
      + `<p class="small">${Lang.he ? L('The amount heard is not compared, because number words are longer in Hebrew and the published results are for English.') + ' ' : ''}${L('This is a rough guide. The published results come from similar tests, not the same one, and one check-up can be off by half an item. Hold time and new faces have no published results to compare with.')} ${L('These two numbers say little about memory illness. What stays with you after a week can tell more.')} ${L('Sources: {0} and {1}.', link('https://doi.org/10.1080/09658211.2015.1076849', L('places seen')), link('https://pmc.ncbi.nlm.nih.gov/articles/PMC2978794/', L('numbers heard')))}</p>` + change;
  }
  const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

  function checkView() {
    const p = Game.plan(), list = mine(), n = list.length, other = st.sessions.length - n; let s = '';
    if (n < 3) s += `<p>${n ? L('You have done {0} of 3 baseline sessions.', n) : L('You have no baseline yet.')} ${L('The first session is a warm-up. The next two, on different days, are averaged to make your starting point.')}</p>`;
    else s += table(list) + fine();
    if (other) s += `<p class="small">${L('Check-ups you did in the other language are kept apart. Number words are longer in Hebrew than in English, so the same memory gives a different number.')}</p>`;
    s += `<p>${p.open ? L('Your next session is ready at the Lighthouse.') : L('Your next session opens on {0}.', `<b>${Lang.date(p.next)}</b>`)}</p>`;
    s += '<div class="row">' + (p.open ? btn('light', L('Go to the Lighthouse'), 'go') : '') + (n < 4 ? btn('ex', L('See example results')) : '') + '</div>';
    return s + '<hr>' + Walk.view() + '<hr>' + agePlace(list) + '<hr>' + checkCharts(list) + others();
  }
  function practiceView() {
    const log = st.log, charts = C.KINDS.map((k) => {
      const days = C.daily(log, k).slice(-30); if (days.length < 2) return ''; const [name, show] = Family.PLACE[k], pc = k === 'green' || k === 'inn';
      return Chart.html({ title: L(name), note: L({ green: 'Names right at the end', inn: 'Answers right', market: 'Most orders right', dock: 'Longest path', bell: 'Longest tune', lookout: 'Higher is quicker' }[k]), points: days.map(([d, y]) => ({ label: Lang.date(d, true), y })), max: pc ? 100 : k === 'lookout' ? C.LOOKS.length : 5, steps: k === 'lookout', show: (y, short) => (short && !pc && k !== 'lookout' ? String(y) : show(y)) });
    }).join('');
    const line = (k, name) => { const [h, t] = st.practice[k] || [0, 0], pc = t ? Math.round((h / t) * 100) : 0; return `<div class="pair"><span>${L(name)}</span><div class="bar"><i style="width:${pc}%"></i></div><b>${t ? L('{0} of {1}', h, t) : L('Not played')}</b></div>`; };
    return Levels.list() + `<hr><h3>${L('Your best each day')}</h3>` + (charts ? `<p class="small">${L('One dot for each day you played. Touch a graph to read any point.')}</p><div class="charts">${charts}</div>` : `<p>${L('Your graphs appear here after you play the same activity on two different days.')}</p>`)
      + `<hr><h3>${L('Reading and listening')}</h3>` + line('nameRead', 'Names read') + line('nameHeard', 'Names heard') + line('taleRead', 'Stories read') + line('taleHeard', 'Stories heard') + (Voice.has || st.practice.nameSaid ? line('nameSaid', 'Names spoken') : '') + (Voice.has || st.practice.taleTold ? line('taleTold', 'Details retold') : '') + `<p>${compare()}</p>`
      + `<p class="small">${L('Practice scores rise as you learn the game, so they do not count toward your check-up results.')}</p>`;
  }
  function compare() {
    const sum = (a, b) => [a, b].reduce((o, k) => { const p = st.practice[k] || [0, 0]; return [o[0] + p[0], o[1] + p[1]]; }, [0, 0]);
    const r = sum('nameRead', 'taleRead'), h = sum('nameHeard', 'taleHeard');
    if (r[1] < 24 || h[1] < 24) return L('After about 24 questions of each kind, you will see here whether reading or listening is stronger for you.');
    const d = r[0] / r[1] - h[0] / h[1];
    return Math.abs(d) < 0.15 ? L('So far you remember about the same from reading and from listening.') : d > 0 ? L('So far you remember more from reading.') : L('So far you remember more from listening.');
  }

  // ---------- Tips ----------
  const TIP = {
    baseline: ['Find your starting point', 'Do the first check-up at the Lighthouse. Then the game can tell you what is strong and what to work on.'],
    groups: ['Break up what you hear', 'You hold more by eye than by ear. When you hear a list, say it to yourself in groups of two or three, like a phone number.'],
    shape: ['Turn what you see into words', 'You hold more by ear than by eye. When you watch the lanterns, say the path to yourself: left, up, far right.'],
    fade: ['Repeat before you move on', 'When you are busy, a list starts to slip after about {0} seconds. Say it once more, quietly, before you turn to something else.'],
    faces: ['One face, one clue', 'In your last check-up you matched {0} of 8 new faces. Pick one thing in each face, such as the glasses or the hair, and tie the name to it.'],
    listen: ['Give your ears more practice', 'You remember more from reading. Choose Listen more often at the Village Green and the Inn.'],
    aloud: ['Read it aloud', 'You remember more from listening. When you read something important, read it aloud so that you hear it too.'],
    picture: ['See the story', 'While you take in a story, picture each scene: who is there, what they hold, what color it is, how many there are.'],
    orders: ['Join the two halves', 'At the Market, put the goods and the place in one picture, such as loaves of bread flying into the mill.'],
    variety: ['Visit another place', 'You have not done “{0}” this week. Each place works a different part of memory.'],
    often: ['Little and often', 'Three short days a week work better than one long one. Fifteen minutes is enough.'],
    names: ['Use a new name at once', 'When you meet someone, say their name back to them, and once more when you say goodbye.'],
    rest: ['Look after the basics', 'Sleep, quiet and good hearing all help memory. If voices are often hard to follow, have your hearing checked.'],
  };
  // One tip for the end of the walk: [title, text].
  const tip = () => { const [k, v] = C.tips(st, Lang.code, C.dayKey(new Date()))[0]; return [L(TIP[k][0]), L(TIP[k][1], k === 'variety' ? L(Family.PLACE[v][0]) : v)]; };

  // ---------- Good to know: what helps memory, and when to see a doctor. Every claim has its source next to it ----------
  const NIA = 'https://www.nia.nih.gov/health/memory-loss-and-forgetfulness/memory-problems-forgetfulness-and-aging', PMC = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC';
  function knowView() {
    const src = (...l) => ' ' + l.map(([u, t]) => link(u, t)).join(', '), li = (b, t, s) => `<li><b>${b}</b><span>${t}${s || ''}</span></li>`, list = (l) => `<ul class="plain">${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    return `<h3>${L('What this game can and cannot do')}</h3><p>${L('It gives you practice, and it shows you over time how your own memory is doing. It cannot detect dementia or prevent it. No game has been proven to do that.')}${src([NIA, L('US National Institute on Aging')])}</p>
      <hr><h3>${L('Why each game helps')}</h3><p>${L('What each game practices, what studies found, and what they did not show.')}</p>${Why.list()}
      <hr><h3>${L('What helps you remember')}</h3><ul class="tips free">`
      + li(L('Recall it again after a break'), L('This is why the walk asks again after a day, 3 days, a week and longer. In a study of 50 people with mild memory impairment, practice like this helped them recall more words.'), src([PMC + '5461696/', L('Study')]))
      + li(L('Do it with someone'), L('In studies of people with mild memory impairment, computer training guided by a professional did more than training alone. A person next to you is not the same as a professional, but company, fewer distractions and a hint at the right moment are part of it.'), src([PMC + '10764827/', L('35 studies together')]))
      + li(L('Use more than one trick'), L('Picture it, tie a name to something in the face, and say it aloud. Training that taught several tricks together tended to help more.'), src([PMC + '3430800/', L('Studies together')]))
      + li(L('Practice quick looks'), L('In a 20-year study, people who trained quick looking and came back for refreshers were diagnosed with dementia less often. Researchers disagree about how sure this is. The Lookout uses the same idea, but it is not the same program.'), src([PMC + '12884427/', L('Study')], [PMC + '13284741/', L('Criticism')]))
      + `</ul><hr><h3>${L('What keeps the brain healthy')}</h3><p>${L('Fourteen things in health and daily life are linked to nearly half of all dementia cases. These are some that you can act on:')}${src(['https://www.eurekalert.org/news-releases/1052982', L('Lancet Commission, 2024')])}</p>`
      + list([L('Have your hearing and your eyes checked, and use hearing aids or glasses if you need them.'), L('Keep blood pressure, blood sugar and cholesterol under control.'), L('Move every day, and keep a healthy weight.'), L('See people often, and ask for help if you feel low.'), L('Do not smoke, and drink little or no alcohol.'), L('Protect your head: wear a helmet, and prevent falls.')])
      + `<hr><h3>${L('When to talk to a doctor')}</h3><p>${L('Forgetting a word or losing your glasses now and then is a normal part of getting older. Talk to a doctor if you, or people close to you, notice any of these:')}${src([NIA, L('US National Institute on Aging')])}</p>`
      + list([L('Asking the same questions again and again.'), L('Getting lost in places you know well.'), L('Trouble following recipes or directions.'), L('More and more confusion about time, people and places.'), L('Not taking care of yourself: eating badly, not washing, or acting unsafely.')])
      + `<p>${L('Some causes of memory trouble can be treated, so it is worth asking. You can take your graphs from this page with you.')}</p>`;
  }
  let sample = null, asked = '';
  function tipsView() {
    const list = C.tips(st, Lang.code, C.dayKey(new Date())), a = st.advice;
    return `<ol class="tips">${list.map(([k, v]) => `<li><b>${L(TIP[k][0])}</b><span>${L(TIP[k][1], k === 'variety' ? L(Family.PLACE[v][0]) : v)}</span></li>`).join('')}</ol><p class="small">${L('These tips are picked from your own results.')}</p>`
      + (sample ? `<hr><h3>${L('Ask Claude about my results')}</h3><p>${L('Claude reads your scores and writes advice for you. It gets the numbers only, not your name.')}</p><p class="said advice" id="t-text" hidden></p><p class="small" id="t-when">${a ? L('Written by Claude on {0}. It can be wrong, and it is not medical advice.', Lang.date(a.date)) : ''}</p><div class="row">${btn('claude', a ? L('Ask again') : L('Ask Claude'), 'go')}</div>` : '');
  }
  function question() {
    const day = C.dayKey(new Date()), list = mine(), b = C.baseline(list), v = list.length > 3 ? C.verdicts(list) : null, since = C.addDays(day, -28);
    const keep = (s) => ({ date: s.date, heard: s.heard, seen: s.seen, hold: s.hold, faces: s.faces, answerSeconds: s.ans });
    const facts = { today: day, checkups: list.slice(-6).map(keep), baseline: b && { heard: b.heard, seen: b.seen, hold: b.hold, faces: b.faces, answerSeconds: b.ans }, verdicts: v && Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.verdict])), practiceRightOfTotal: st.practice, staysAfterDays: Object.fromEntries(C.stays(st.kept, C.addDays(day, -90)).map((r, i) => [['1-2', '3-6', '7 or more'][i], [r.right, r.total]])), last28Days: Object.fromEntries(C.KINDS.map((k) => [k, C.daily(st.log, k).filter(([d]) => d >= since)])) };
    return `You advise an adult aged 50 or over who plays a memory game. Write to the player in ${Lang.he ? 'Hebrew, addressing them with gender-neutral plural forms' : 'English'}.\n\nWhat the numbers mean:\n- checkups: a memory test. heard = how many spoken digits they can hold (about 2 to 9), seen = the same for places seen on a screen, hold = seconds a list survives while they do something else (0 to 20), faces = new faces matched to names (0 to 8), answerSeconds = time to start answering. The first check-up is a warm-up, the next two make the baseline. A verdict of up or down means two check-ups in a row agreed; same means no clear change.\n- practiceRightOfTotal: [right, total] for names and stories that were read, heard or spoken, for spoken orders, lantern paths (lamps, eyes only) and bell tunes (bells, ears only).\n- last28Days: best result of each day. green = percent of names right, inn = percent of story questions right, market = orders right, dock = longest lantern path, bell = longest tune, lookout = step of the shortest look they caught, 1 (one second) to 12 (0.08 seconds), higher is quicker.\n- staysAfterDays: names and story details recalled without a hint after a gap in real days, [right, total], last 90 days. This is the most telling number about everyday memory.\n\nScores:\n${JSON.stringify(facts)}\n\nWrite at most 130 words in short, plain sentences: first one thing that is going well, with its number. Then two or three practical tips, each tied to one of these numbers. Then one small goal for this week. If there is too little data to say something, say so and suggest what to play. Do not diagnose, mention illness, compare with other people or age groups, or promise that memory will improve in daily life. Plain text only: no headings, no lists with symbols, no markdown.`;
  }
  async function consult() {
    const box = $('t-text'), b = document.querySelector('[data-v="claude"]'), when = $('t-when'); b.disabled = true; box.hidden = false; box.textContent = L('Claude is reading your results');
    let t = '', bad = '';
    try { t = (await sample(question(), { onText: (e) => { if (box.isConnected) box.textContent = e.text; } })).text.trim(); }
    catch (e) { const c = e && e.code; if (c === 'not_granted') { sample = null; bad = L('Claude is not allowed on this page, so the tips above are all there is.'); } else bad = c === 'rate_limited' ? L('Claude is busy or your limit is used up. Try again later.') : L('Claude did not answer. Try again in a moment.'); }
    if (t) { st.advice = { date: C.dayKey(new Date()), text: t.slice(0, 3000), lang: Lang.code }; Game.save(); }
    if (!box.isConnected) return;
    box.textContent = t || bad; b.disabled = !sample; b.textContent = L('Ask again'); if (t) when.textContent = L('Written by Claude on {0}. It can be wrong, and it is not medical advice.', Lang.date(st.advice.date));
  }

  async function show(to) {
    if (to) view = to; if (view !== 'example') Family.refresh();
    for (let keep = ''; ;) {
      Chart.clear();
      const tabs = `<div class="tabs" role="group">${[['check', 'Check-up'], ['practice', 'Practice'], ['tips', 'Tips'], ['know', 'Good to know']].map(([k, n]) => `<button data-v="to-${k}" aria-pressed="${view === k}">${L(n)}</button>`).join('')}</div>`;
      if (view === 'example') draw(top(L('Example results')) + `<p class="yes">${L('These numbers are made up, to show how the page will look.')}</p>` + table(EXAMPLE) + checkCharts(EXAMPLE) + fine() + `<div class="row">${btn('to-check', L('Back to my progress'), 'go')}</div>`, 'wide');
      else draw(top(L('Your progress')) + tabs + { check: checkView, practice: practiceView, tips: tipsView, know: knowView }[view](), 'wide');
      Chart.mount(); if (keep) { const h = [...panel.querySelectorAll('h3')].find((x) => x.textContent === L('Your place in your age group')); if (h) h.scrollIntoView({ block: 'start' }); keep = ''; }
      if (view === 'tips' && sample && st.advice && st.advice.lang === Lang.code) { $('t-text').hidden = false; $('t-text').textContent = st.advice.text; }
      let { v } = await tap(); while (v === 'claude') { consult(); ({ v } = await tap()); }
      if (v === 'light') { view = 'check'; return Checkup.start(); }
      if (v === 'walk') return Walk.start();
      if (v.startsWith('why-')) { await Why.show(v.slice(4)); continue; }
      if (v.startsWith('age-')) { asking = v === 'age-ask'; if (!asking) { st.age = v.slice(4); Game.save(); } keep = '.ages'; continue; }
      if (v === 'ex') view = 'example'; if (v.startsWith('to-')) view = v.slice(3);
    }
  }
  return { show, tip, async init() { try { sample = window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { sample = null; } } };
})();
