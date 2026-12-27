// The Progress page: an overview with the player's strengths and age group, the memory check-up against the baseline, and practice graphs.
const Progress = (() => {
  const { C, st, $, draw, tap, ask, top, btn, panel, Voice } = Game;
  const num = (x, d) => (x === null || x === undefined ? '–' : (Math.round(x * 10 ** d) / 10 ** d).toFixed(d));
  const is = (x) => typeof x === 'number' && isFinite(x);
  const ROWS = [
    ['heard', 'Amount heard', (x) => L('{0} items', num(x, 1)), 9], ['seen', 'Amount seen', (x) => L('{0} items', num(x, 1)), 9],
    ['hold', 'Hold time', (x) => (x >= 20 ? L('20+ sec') : x < 2 ? L('under 2 sec') : L('{0} sec', num(x, 0))), 20], ['faces', 'New faces and names', (x) => L('{0} of 8', num(x, 1).replace('.0', '')), 8], ['ans', 'Answer time', (x) => L('{0} sec', num(x, 1)), 4],
  ];
  const WORD = { up: 'Improved', down: 'Lower', same: 'No clear change', device: 'Different device, not compared', start: 'New start', none: 'Not measured' };
  const EXAMPLE = [[4.4, 4.1, 6, 3, 2.9], [5.1, 4.8, 9, 4, 2.5], [5.3, 5, 11, 4, 2.3], [6, 5.2, 12, 5, 2], [6.3, 5.1, 10, 4, 1.8]].map(([heard, seen, hold, faces, ans], i) => ({ date: ['2026-01-05', '2026-01-06', '2026-01-08', '2026-02-05', '2026-03-05'][i], dev: 'x', heard, seen, hold, faces, ans }));
  const mine = () => C.mine(st.sessions, Lang.code);
  let view = 'over';

  // The number large, its unit small beside it, so both columns fit on a phone.
  const big = (t) => { const m = /^([\d.+]+) (.+)$/.exec(t); return m ? `${m[1]} <small>${m[2]}</small>` : `<small>${t}</small>`; };
  function table(list) {
    const v = C.verdicts(list), b = C.baseline(list), f = (fn, x) => (is(x) ? big(fn(x)) : '–');
    return `<div class="res"><div class="hd2"><span></span><span>${L('Baseline')}</span><span>${L('Now')}</span><span>${L('Result')}</span></div>` + ROWS.map(([k, n, fn]) => { const r = list.length > 3 || v[k].verdict === 'start' ? v[k] : null; return `<div><span>${L(n)}</span><b>${f(fn, b[k])}</b><b>${r ? f(fn, r.now) : '–'}</b><span class="${r ? r.verdict : ''}">${r ? L(WORD[r.verdict]) : L('After your first check-up')}</span></div>`; }).join('') + '</div>' + (C.sameFaces(list.slice(1)).length < list.length - 1 ? `<p class="small">${L('The check-up now shows realistic faces instead of drawings. That is a different test, so “New faces and names” has a new start. Your older results are kept, but not compared with it.')}</p>` : '');
  }
  // The start test and the end test of a plan, side by side.
  const table2 = (rows, word) => `<div class="res"><div class="hd2"><span></span><span>${L('Start test')}</span><span>${L('End test')}</span><span></span></div>${ROWS.filter(([k]) => rows.some((r) => r.k === k)).map(([k, n, fn]) => { const r = rows.find((x) => x.k === k); return `<div><span>${L(n)}</span><b>${big(fn(r.from))}</b><b>${is(r.now) ? big(fn(r.now)) : '–'}</b><span class="${r.side > 0 ? 'up' : ''}">${word(r)}</span></div>`; }).join('')}</div>`;
  const fine = () => `<p class="small">${L('A result says Improved or Lower only when two check-ups in a row show it. Some improvement can come from getting used to the test. Tiredness, noise or a bad night can lower a score. This is a game, not a medical test. If your memory worries you, talk to your doctor.')}</p>`;
  function checkCharts(list) {
    const base = C.baseline(list), age = Game.plan().open ? null : C.ageNow(st, C.dayKey(new Date())); if (list.length < 2) return '';
    const all = ROWS.map(([k, n, show, max]) => {
      const own = k === 'faces' ? C.sameFaces(list) : list, points = list.map((s, i) => ({ s, label: Lang.date(s.date, true), y: s[k], hollow: i === 0 })).filter((p) => is(p.y) && own.includes(p.s)); if (points.length < 2) return '';
      return Chart.html({ title: L(n), note: k === 'ans' ? L('Lower is faster') : '', points, base: base && base[k], max, show, band: age && (k === 'seen' || (k === 'heard' && !Lang.he)) ? [C.usual(k, age).lo, C.usual(k, age).hi, L('Most people of your age')] : null });
    }).join('');
    return `<h3>${L('Over time')}</h3><p class="small">${base ? L('The dashed line is your baseline. The hollow dot is the warm-up, which does not count. Touch a graph to read any point.') : L('The hollow dot is the warm-up, which does not count. Touch a graph to read any point.')}</p><div class="charts">${all}</div>`;
  }
  // The family's latest check-ups, for everyone who agreed to compare.
  function others() {
    const lang = Lang.code, all = Family.everyone().filter((c) => c.check && c.check[lang]), me = Store.who.id;
    if (!st.shareCheck) return `<h3>${L('Compared with the family')}</h3><p>${L('To compare check-ups, turn it on in Settings. Both people need to turn it on.')}</p>`;
    if (all.length < 2 || !all.some((c) => c.id === me)) return `<h3>${L('Compared with the family')}</h3><p>${L('This appears once you and someone else at home have each done two check-up sessions in the same language and turned on comparing.')}</p>`;
    return `<h3>${L('Compared with the family')}</h3><p class="small">${L('Each person’s latest check-up. Age, hearing and sleep all make a difference, so your own graph above tells you more than this one.')}</p><div class="charts">` + ROWS.slice(0, 4).map(([k, n, show, max]) => { const my = all.find((c) => c.id === me), rows = all.filter((c) => is(c.check[lang][k]) && (k !== 'faces' || !!c.check[lang].photos === !!my.check[lang].photos)).map((c) => ({ name: c.name, me: c.id === me, value: c.check[lang][k] })).sort((a, b) => b.value - a.value); return rows.length > 1 ? `<figure class="chart"><figcaption><b>${L(n)}</b></figcaption>${Chart.people(rows, max, show)}</figure>` : ''; }).join('') + '</div>';
  }
  // ---------- The overview: where you are strong, and where you can gain the most ----------
  const STATE = { strong: 'Strong', near: 'Nearly at the goal', work: 'Room to grow', early: 'Just started', new: 'Not tried yet' };
  // One row for each place, strongest first. All the goals stand on one line, so the bars can be read against it.
  const REACH = 0.75;
  function skills() {
    const rows = C.KINDS.filter((k) => C.opened(st, k)).map((k) => C.skill(st.log, k)).sort((a, b) => b.part - a.part);
    return `<div class="skills" style="--goal:${REACH * 100}%"><p class="cap" aria-hidden="true"><span class="rail"><em>${L('Goal')}</em></span></p>${rows.map((x) => `<div class="${x.state}">${Film.art(x.kind)}<p><b>${L(Game.SPOTS.find((s) => s[0] === x.kind)[2])}</b><span class="mark ${x.state === 'strong' ? 'met' : ''}">${x.state === 'strong' ? Plan.CHECK : ''}${L(STATE[x.state])}${x.trend ? ', ' + L(x.trend > 0 ? 'and going up' : 'a little lower lately') : ''}</span></p><div class="rail"><i style="width:${x.n ? Math.max(2, Math.min(100, x.part * REACH * 100)).toFixed(1) : 0}%"></i></div><small>${x.n ? L('Lately: {0}. The goal: {1}.', Plan.amount(x.kind, x.now), Plan.amount(x.kind, x.goal)) : L('The goal: {0}.', Plan.amount(x.kind, x.goal))}</small></div>`).join('')}</div>`;
  }
  function overView() {
    const e = C.ends(st), any = st.log.length > 0, week = C.weekDone(st, C.dayKey(new Date()), Plan.days()), t = C.tens(st, Lang.code), sub = (x) => `<b>${L(Game.SPOTS.find((s) => s[0] === x.kind)[2])}</b>`, plan = btn('plan', L('My plan'), 'go');
    return `<p class="warm">${e ? L('You are strongest here: {0}. You can gain the most here: {1}.', sub(e.best), sub(e.least)) : L(any ? 'Play one more place, and you will see here where you are strong and where you can gain the most.' : 'Play your first game, and your graphs begin to fill in.')}</p>
      <p>${L('Practice days this week: {0} of {1}.', `<b>${week.done}</b>`, week.of)}</p><h3>${L('How you are doing in each game')}</h3><p class="small">${L('The average of your last four visits. The line marks the goal, and it is the same for everyone.')}</p>${skills()}<div class="row">${plan}</div>
      <hr><h3>${L('Next to your age group')}</h3>${agePlace(mine())}`
      + `<hr><h3>${L('Ten words')}</h3>${t.list.length > 1 ? Ten.chart(t) : `<p>${L(t.list.length ? 'You kept {0} of ten words. After your next session a graph appears here.' : 'On most practice days you see ten words at the start, and choose them from a list at the end. Your results appear here.', t.list.length ? t.list[0].kept : 0)}</p>`}<p class="small">${L('Compare this only with your own start. The words are new each time.')}</p>`;
  }
  // ---------- A rough place in the age group. Only the two amounts can be compared; see NORM in core.js ----------
  function against(k, title, age, start, now) {
    const r = now === null ? null : C.inAge(k, now, age), u = C.usual(k, age), n = (x) => num(x, 1);
    return Chart.html({ title: L(title), note: L('Items held at once'), ages: true, usual: (a) => C.usual(k, a), age, start, now, show: n }).replace('</figure>', `<p>${r ? `<b>${L(r.side > 0 ? 'Above the usual range for your age' : r.side < 0 ? 'Below the usual range for your age' : 'Inside the usual range for your age')}</b><br>` : ''}${L('Most people of your age hold {0} to {1}.', n(u.lo), n(u.hi))}${r ? ' ' + L('You hold {0}, more than about {1} in 10 of them.', n(now), r.below) : ''}</p>${r && r.side < 0 ? `<p>${L('A tired day, noise or poor hearing can do this. If it stays low, or daily life is getting harder, show it to your doctor.')}</p>` : ''}</figure>`);
  }
  function agePlace(list) {
    const age = C.ageNow(st, C.dayKey(new Date())); if (!age) return `<p>${L('Tell the game your age, and it shows where your check-up results are among people as old as you.')}</p><div class="row">${btn('age', L('Type my age'))}</div>`;
    const b = list.length > 2 ? C.baseline(list) : {}, get = (k) => { const v = C.lately(list, k); return is(v) ? v : null; }, from = (k) => (list.length > 3 && is(b[k]) ? b[k] : null), n = list.length, p = Game.plan();
    const body = `<div class="charts">${Lang.he ? '' : against('heard', 'Numbers you hear', age, from('heard'), get('heard'))}${against('seen', 'Places you see', age, from('seen'), get('seen'))}</div>
      <p class="small">${L('The shaded band is where about 2 in 3 people are at each age, and the line inside it is the middle.')} ${Lang.he ? L('The amount heard is not compared, because number words are longer in Hebrew and the published results are for English.') + ' ' : ''}${L('This is a rough guide. The published results come from similar tests, not the same one, and one check-up can be off by half an item. Hold time and new faces have no published results to compare with.')} ${L('These two numbers say little about memory illness. What stays with you after a week can tell more.')} ${L('Sources: {0} and {1}.', link('https://doi.org/10.1080/09658211.2015.1076849', L('places seen')), link('https://pmc.ncbi.nlm.nih.gov/articles/PMC2978794/', L('numbers heard')))}</p>`;
    const head = `<p>${n < 2 ? L('You are {0}. Your own dot appears after your second check-up, because the first one is a warm-up.', age) : L('You are {0}. Your dot is the average of your last two check-ups.', age)}</p>`, foot = `<div class="row">${n < 2 && p.open ? btn('light', L('Go to the check-up')) : ''}${btn('age', L('Change my age'))}</div>`;
    // Thinking about age just before a memory test can lower the result, so on such a day the comparison waits behind a button.
    return n > 1 && p.open ? `<p>${L('Your next check-up is open. It is best to do it first, and to look at this afterwards.')}</p><details class="fold"><summary>${L('Show it now')}</summary>${head}${body}</details>${foot}` : head + body + foot;
  }
  const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

  function checkView() {
    const p = Game.plan(), list = mine(), n = list.length, other = st.sessions.length - n; let s = '';
    if (n < 3) s += `<p>${n ? L('You have done {0} of 3 baseline sessions.', n) : L('You have no baseline yet.')} ${L('The first session is a warm-up. The next two, on different days, are averaged to make your starting point.')}</p>`;
    else s += table(list) + fine();
    if (other) s += `<p class="small">${L('Check-ups you did in the other language are kept apart. Number words are longer in Hebrew than in English, so the same memory gives a different number.')}</p>`;
    s += `<p>${p.open ? L('Your next session is ready at the Lighthouse.') : L('Your next session opens on {0}.', `<b>${Lang.date(p.next)}</b>`)}</p>`;
    s += '<div class="row">' + (p.open ? btn('light', L('Go to the Lighthouse'), 'go') : '') + (n < 4 ? btn('ex', L('See example results')) : '') + '</div>';
    return s + '<hr>' + Walk.view() + '<hr>' + checkCharts(list) + others();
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

  // ---------- Good to know: what helps memory, and when to see a doctor. Every claim has its source next to it ----------
  const NIA = 'https://www.nia.nih.gov/health/memory-loss-and-forgetfulness/memory-problems-forgetfulness-and-aging', PMC = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC';
  function knowView() {
    const src = (...l) => ' ' + l.map(([u, t]) => link(u, t)).join(', '), li = (b, t, s) => `<li><b>${b}</b><span>${t}${s || ''}</span></li>`, list = (l) => `<ul class="plain">${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    return `<h3>${L('What this game can and cannot do')}</h3><p>${L('It gives you practice, and it shows you over time how your own memory is doing. It cannot detect dementia or prevent it. No game has been proven to do that.')}${src([NIA, L('US National Institute on Aging')])}</p>
      <hr><h3>${L('Why each game helps')}</h3><p>${L('What each game practices, what studies found, and what they did not show.')}</p>${Why.list()}${Store.kind === 'claude' ? '' : `<p><a class="paper" href="studies/lantern-isle-studies-${Lang.code}.pdf" target="_blank" rel="noopener">${L('All the studies on paper (PDF)')}</a></p>`}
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
  // Right after a check-up (after), the way back to the plan stands at the top as the one large button.
  async function show(to, after) {
    if (to) view = to; if (view !== 'example') Family.refresh();
    const back = (look) => `<div class="row">${btn('plan', L('Back to my plan'), look)}</div>`;
    for (;;) {
      Chart.clear();
      const tabs = `<div class="tabs" role="group">${[['over', 'Overview'], ['check', 'Check-up'], ['practice', 'Practice'], ['know', 'Good to know']].map(([k, n]) => `<button data-v="to-${k}" aria-pressed="${view === k}">${L(n)}</button>`).join('')}</div>`;
      if (view === 'example') draw(top(L('Example results')) + `<p class="yes">${L('These numbers are made up, to show how the page will look.')}</p>` + table(EXAMPLE) + checkCharts(EXAMPLE) + fine() + `<div class="row">${btn('to-check', L('Back to my progress'), 'go')}</div>`, 'wide');
      else draw(top(L('Your progress')) + tabs + (after ? back('go') : '') + { over: overView, check: checkView, practice: practiceView, know: knowView }[view]() + (after || view === 'over' ? '' : back()), 'wide');
      Chart.mount(); const { v } = await tap();
      if (v === 'light') { view = 'check'; return Checkup.start(); }
      if (v === 'walk') return Walk.start();
      if (v.startsWith('why-')) { await Why.show(v.slice(4)); continue; }
      if (v === 'age') { await Start.age(); continue; } if (v === 'plan') return Plan.show();
      if (v === 'ex') view = 'example'; if (v.startsWith('to-')) view = v.slice(3);
    }
  }
  return { show, table2 };
})();
