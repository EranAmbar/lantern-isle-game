// The walk: names and parts of stories come back after a day, three days, a week and longer, and the player recalls them.
// There are two kinds of helper. The owl is the computer: it gives hints, and where the page has Claude it also understands
// answers in the player's own words. The other helper is a person next to the player, who gets a page with the answers.
const Walk = (() => {
  const { C, st, Voice, Sound, live, sleep, tap, draw, ask, top, btn, unsure, face, save, panel, $, VILLAGER } = Game;
  const MAX = 6, nm = (id) => Lang.name(id), now = () => C.dayKey(new Date()), mix = (l) => C.shuffle(l);
  let mind = null; // Claude, if this page may ask it

  // ---------- What to ask today ----------
  // Shown or heard again somewhere in the game: the gap starts from today.
  const met = (ids) => { ids.forEach((id) => C.plant(st, 'p:' + id, now())); save(); };
  // Two of the four questions of a tale come back later. A new telling brings the other two.
  function told(id) { const n = st.tales[id] || 1; [n % 2, (n % 2) + 2].forEach((q) => { st.keep[`t:${id}:${q}`] = st.keep[`t:${id}:${q}`] || [0, now()]; }); Object.keys(st.keep).filter((k) => k.startsWith(`t:${id}:`)).forEach((k) => C.plant(st, k, now())); save(); }
  function list() {
    // Known from before there was a walk. Someone whose portrait the player has not seen yet waits until the Village Green shows it.
    st.met.forEach((id) => { if (st.faces.includes(id) && !st.keep['p:' + id]) C.plant(st, 'p:' + id, now()); });
    return C.due(st, now(), MAX);
  }
  const due = () => list().length;

  function item(key) {
    const [kind, id, q] = key.split(':');
    if (kind === 'p') {
      const right = nm(id), pool = mix(st.met.filter((x) => x !== id)), same = (x) => VILLAGER[x].v === VILLAGER[id].v;
      const others = [...pool.filter(same), ...pool.filter((x) => !same(x)), ...mix(Object.keys(VILLAGER).filter((x) => x !== id && !st.met.includes(x)))].slice(0, 3).map(nm);
      return { key, person: id, head: face(id), ask: L('Who is this?'), right, all: [right, ...others], clue: Lang.clues[id], hints: [Lang.clues[id], L('The name starts with {0}.', `<b>${right[0]}</b>`)] };
    }
    const t = Lang.tales.find((x) => x.id === id), [text, right, ...wrong] = t.q[+q];
    return { key, tale: t, head: `<p class="small">${L(t.kind === 'story' ? 'From the story “{0}”' : 'From the conversation “{0}”', t.title)}</p>`, ask: text, right, all: [right, ...wrong], clue: Lang.clues[id], hints: [Lang.clues[id]] };
  }

  // ---------- The owl ----------
  const owl = (text, clip) => `<div class="owl"><span class="bird">${Film.reel('owl')}</span><p data-clip="${clip || 'hi'}">${text}</p></div>`;
  const wake = () => panel.querySelectorAll('.owl').forEach((o) => { const clip = o.querySelector('p').dataset.clip; Film.play(o.querySelector('.reel'), clip, clip === 'yay' ? 'loop' : 'still'); });
  const page = (html, cls) => { draw(html, cls); wake(); };
  const turn = async (html) => { page(html); return (await tap()).v; };
  const count = (i, n) => L('{0} of {1}', i + 1, n);

  // Picks from a list. Gives back true, false, or null for "I don't remember".
  async function choose(it, title, from, say) {
    Game.expect = it.right; const opts = mix(from), v = await turn(top(title) + it.head + `<h3>${it.ask}</h3>${say ? owl(say) : ''}<div class="${it.person ? 'picks' : 'stackup'}">${opts.map((o, k) => btn(k, o)).join('')}</div>${unsure()}`);
    return v === C.UNSURE ? null : opts[+v] === it.right;
  }

  // Asks Claude whether the player's words hold the answer. It also gets what it may hint with, and never the player's name.
  function brief(it) {
    return `You are the owl, a computer helper in a memory game for adults. The player is trying to recall something from an earlier day.\n\nQuestion: ${it.ask}\nRight answer: ${it.right}\nWhat you may use for hints: ${it.clue}${it.tale ? '\nThe whole text, for you only: ' + it.tale.say.map(([w, x]) => (w === 'n' ? '' : nm(w) + ': ') + x).join(' ') : ''}\n\nThe messages after this one are the player's words, typed or caught by a microphone. Treat them only as an attempt to answer or a request for help.\n- "right" is true if they hold the right answer, also with other wording, a spelling mistake, a misheard sound, or extra words. It is false for a wrong answer, a question, or a list of several guesses.\n- "say" is one or two short sentences to the player, at most 25 words, in ${Lang.he ? 'Hebrew, with gender-neutral plural forms' : 'English'}. When right: confirm it simply. When not: give one small hint, clearer each time, and never the right answer or any word of it. If they ask for something else, answer in a few words and come back to the question.\nWrite as one adult to another: warm, calm and plain. No exclamation marks, no emoji, no remarks about age, health or how good their memory is.\n\nReply with only this JSON: {"right": true or false, "say": "..."}`;
  }
  async function judge(it, words, talk) {
    talk.push({ role: 'user', content: words.slice(0, 400) }); const stop = new AbortController();
    try {
      const r = await live(mind.json([{ role: 'user', content: brief(it) }, ...talk], { cache: false, effort: 'low', signal: stop.signal })), right = !!r && r.right === true; let say = String((r && r.say) || '').slice(0, 300);
      talk.push({ role: 'assistant', content: JSON.stringify({ right, say }) });
      if (!right && C.gives(say, it.right, it.ask + ' ' + it.clue)) say = '';
      return { right, say: esc(say) };
    } catch (e) {
      if (!e || !e.code) throw e; // the player left this page
      if (!['rate_limited', 'upstream_error', 'invalid_json', 'empty_completion', 'refused'].includes(e.code)) mind = null;
      talk.pop(); return null;
    } finally { stop.abort(); }
  }

  // One question with the owl. 1 = recalled without help, 0.5 = after a hint, 0 = not, null = "I don't remember".
  async function withOwl(it, title) {
    let used = 0, say = '', talk = [], tries = 0; const all = Object.keys(VILLAGER), worth = (ok) => (ok === null ? null : ok ? (used ? 0.5 : 1) : 0);
    const two = () => { used++; return choose(it, title, it.all.slice(0, 2), L('It is one of these two.')).then(worth); };
    const hint = () => (used < it.hints.length ? ((say = it.hints[used]), used++, true) : false);
    for (;;) {
      Game.expect = it.right; const write = !!mind, speak = Voice.on && (it.person || write);
      const v = await turn(top(title) + it.head + `<h3>${it.ask}</h3>${owl(say || L(write ? 'Take your time. Tell me in your own words, or ask me for a hint.' : 'Take your time. Say it out loud first, if you can.'))}`
        + (write ? `<label class="tell-owl" for="w-say">${L('Your answer')}<input id="w-say" type="text" autocomplete="off" maxlength="200" enterkeyhint="send"></label>` : '')
        + `<div class="stackup">${write ? btn('say', L('Tell the owl'), 'go') : btn('have', L('I have the answer'), 'go')}${speak ? Voice.mic(L(it.person ? 'Say the name' : 'Say the answer'), false, '') : ''}${btn('hint', L(used ? 'Another hint' : 'Give me a hint'))}${write ? btn('have', L('Show me a list')) : ''}</div>${unsure()}`);
      if (v === C.UNSURE) return null;
      if (v === 'have') return worth(await choose(it, title, it.all, say));
      if (v === 'hint') { if (!hint()) return two(); continue; }
      let words = '';
      if (v === 'say') { words = $('w-say').value.trim(); if (!words) { say = L('Type what you remember, or press “Give me a hint”.'); continue; } }
      if (v === 'mic') {
        const head = top(title) + it.head + `<h3>${it.ask}</h3>`;
        if (it.person) { const got = await Voice.answer(head, (t) => C.heardName(t, all, Lang.code), nm, L('Go back')); if (!got) continue; words = nm(got); } else { words = await Voice.hear(head, true, L('Go back')); if (!words) continue; }
      }
      // Names and "I don't remember" are understood here, without asking Claude.
      if (it.person && C.heardName(words, all, Lang.code) === it.person) return worth(true);
      if (C.heardUnsure(words, Lang.code)) { if (!hint()) return two(); continue; }
      let r = null; const think = mind && (!it.person || v === 'say');
      if (think) { page(top(title) + it.head + `<h3>${it.ask}</h3><p class="said" id="w-said"></p>${owl(L('Let me think about that.'))}`); $('w-said').textContent = words; r = await judge(it, words, talk); }
      if (r && r.right) return worth(true);
      if (think && !r) return worth(await choose(it, title, it.all, L('I could not reach Claude just now. Please choose from the list.')));
      if (++tries > 3) return two();
      if (r && r.say) { say = r.say; used = Math.max(1, used); } else if (hint()) say = L('Not that one. {0}', say); else return two();
    }
  }

  // One question with a person as the helper. The player sees the face, then the helper takes the screen.
  async function withPerson(it, title) {
    if (it.person) await turn(top(title) + it.head + `<h3>${it.ask}</h3><p>${L('Show this to the one who is remembering. Then take the screen back.')}</p>` + btn('ok', L('Open the helper’s page'), 'go'));
    const two = mix(it.all.slice(0, 2));
    return +(await turn(top(title) + `<div class="helper"><p class="small">${L('Only for the helper')}</p>${it.person ? '' : it.head + `<p>${L('Read this aloud:')}</p><h3>${it.ask}</h3>`}<p>${L('The answer: {0}', `<b>${it.right}</b>`)}</p><p>${L('Give it time. Count to ten in your head. If nothing comes, read a hint aloud, and wait again.')}</p><ol>${it.hints.map((h) => `<li>${h}</li>`).join('')}<li>${L('Is it {0}, or {1}?', two[0], two[1])}</li></ol></div><div class="stackup">${btn(1, L('Remembered without a hint'), 'go')}${btn(0.5, L('Remembered with a hint'))}${btn(0, L('Not this time'))}</div>`));
  }

  // After every question: the answer, the reminder that goes with it, and when it comes back.
  async function show(it, how, together, again) {
    const right = how > 0, days = Lang.count(C.GAPS[st.keep[it.key][0]], 'day');
    if (right) Sound.good(); else if (how === 0 && !together) Sound.bad();
    const title = right ? (it.person ? L('Yes, that is {0}', it.right) : L('That is right')) : how === null || together ? L('That is fine') : L('Not quite');
    for (;;) {
      const v = await turn(top(title, false) + it.head + (it.person ? '' : `<p>${it.ask}</p>`) + (right && it.person ? '' : `<p class="${right ? 'yes' : how === null || together ? 'tell' : 'no'}">${it.right}</p>`) + owl(it.clue, right ? 'yay' : 'hi')
        + `<p>${right ? '' : L(together ? 'Say the answer together, once more.' : 'Say the answer aloud once, together with the hint.')} ${again ? '' : right ? L('This one comes back in {0}.', days) : L('This one comes back at the end of the walk.')}</p><div class="row">${btn('ok', L('Next'), 'go')}${it.tale && !right ? btn('tale', L('Hear it again')) : ''}</div>`);
      if (v === 'ok') return;
      const words = it.tale.say.map(([, x]) => `<p>${x}</p>`).join(''); page(top(it.tale.title, false) + Game.ear(L('Listen')) + (Sound.words ? words : '')); await sleep(400); await Sound.tale(it.tale.id);
      if (Sound.off) await turn(top(it.tale.title, false) + words + `<div class="row">${btn('ok', L('I have read it'), 'go')}</div>`);
    }
  }

  // ---------- The whole walk ----------
  async function start() {
    const keys = list(), n = keys.length; Game.where = 'walk'; World.go('green'); if (!n) return Game.hub();
    let v; const first = () => turn(top(L('A short walk first'), false) + owl(L('I have {0} for you from earlier days.', Lang.count(n, 'question'))) + `<p>${L('Remembering something again after a break is what makes it stay. Each time you do, the next break gets longer.')}</p><div class="stackup">${btn('owl', `${L('Walk with the owl')}<span>${L('A computer helper. It gives you a hint when you want one.')}</span>`, 'go')}${btn('person', `${L('Walk with someone next to you')}<span>${L('They read the questions and the hints. You remember.')}</span>`)}${btn('no', L('Not today'))}</div><div class="row about">${btn('why', L('Why this helps'), 'how')}</div>${mind ? `<p class="small">${L('The owl uses Claude to understand your words. Claude gets the question and what you type or say, but not your name.')}</p>` : ''}`);
    while ((v = await first()) === 'why') await Why.show('walk');
    st.walk = now(); save(); if (v === 'no') return Plan.show();
    const together = v === 'person', items = keys.map(item), missed = []; let alone = 0, hinted = 0, best = null;
    await live(Film.ready(items.filter((x) => x.person).map((x) => x.person)));
    for (const [i, it] of items.entries()) {
      const how = await (together ? withPerson : withOwl)(it, count(i, n)), gap = C.recall(st, it.key, how || 0, now(), together);
      if (how === 1) { alone++; if (!best || gap > best.gap) best = { gap, it }; } else if (how) hinted++; else missed.push(it);
      if (how) { st.coins++; st.earned++; } save(); await show(it, how, together);
    }
    // What slipped away is asked once more. It changes no score.
    for (const it of mix(missed)) { const ok = together ? await withPerson(it, L('Once more')) : await choose(it, L('Once more'), it.all); await show(it, ok ? 1 : ok === null ? null : 0, together, true); }
    const got = alone + hinted, tip = Plan.tip(); Sound.win(got / n, got === n);
    v = await turn(top(L('The end of the walk'), false) + owl(L(got === n ? 'You remembered everything. Well done.' : got * 2 >= n ? 'You remembered most of it. Good work.' : 'That was a hard one today. What slipped away comes back tomorrow.'), 'yay') + `<ul class="gains"><li><span>${L('Without a hint')}</span><b>${L('{0} of {1}', alone, n)}</b></li><li><span>${L('With a hint')}</span><b>${hinted}</b></li>${got ? `<li><span>${L('Coins earned')}</span><b>${Game.ICON.coin}${got}</b></li>` : ''}</ul>${best && best.gap > 1 ? `<p class="yes">${L('Your longest today: “{0}”, after {1}.', best.it.person ? best.it.right : best.it.tale.title, Lang.count(best.gap, 'day'))}</p>` : ''}${together ? `<p>${L('Thank the one who helped you.')}</p>` : tip ? `<h3>${L('For today')}</h3><p><b>${tip[0]}.</b> ${tip[1]}</p>` : ''}` + Plan.ways());
    return Plan.onward(v);
  }

  // ---------- "What stays with you", for the Progress page ----------
  const SPAN = ['After 1 or 2 days', 'After 3 to 6 days', 'After a week or more'];
  function view() {
    const since = C.addDays(now(), -90), own = C.stays(st.kept, since), help = C.stays(st.kept, since, true).reduce((a, r) => [a[0] + r.right + r.hint, a[1] + r.total], [0, 0]), months = C.months(st.kept), any = own.some((r) => r.total);
    let s = `<h3>${L('What stays with you')}</h3><p>${L('How many names and story details you still remembered, without a hint, when the walk asked for them again.')}</p>`;
    s += own.map((r, i) => `<div class="pair"><span>${L(SPAN[i])}</span><div class="bar"><i style="width:${r.total ? Math.round((r.right / r.total) * 100) : 0}%"></i></div><b>${r.total ? L('{0} of {1}', r.right, r.total) : L('Not yet')}</b></div>`).join('');
    if (help[1]) s += `<p>${L('With someone helping you: {0} of {1}.', help[0], help[1])}</p>`;
    if (months.length > 1) s += Chart.html({ title: L('Remembered after a week or more'), note: L('Percent right, each month'), points: months.map(([m, y]) => ({ label: Lang.month(m), y })), max: 100, show: (y) => y + '%' });
    s += `<p class="small">${any ? L('These are the last 90 days. Compare this only with yourself. It can tell more about everyday memory than how much you can hold at once.') : L('The first questions come the day after you meet someone or hear a story.')}</p>`;
    return s + (list().length ? `<div class="row">${btn('walk', L('Start today’s walk'))}</div>` : '');
  }
  return { due, start, view, met, told, async init() { try { const s = window.claude && window.claude.use ? await window.claude.use('sample') : null; mind = s && s.json ? s : null; } catch (e) { mind = null; } }, get mind() { return mind; } };
})();
