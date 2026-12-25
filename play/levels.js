// Levels for the practice places. Every visit lights one to three lanterns, five lanterns make a level, and nothing is ever taken away.
// The memory check-up has no levels and no praise, so its results stay fair.
const Levels = (() => {
  const { C, st, $, top, btn, ask, save, sleep, Sound, panel } = Game;
  const NAMES = ['Spark', 'Firefly', 'Candle', 'Torch', 'Beacon', 'Star', 'Comet', 'Moon', 'Sunrise'], GIFT = 5;
  const title = (kind) => L(Game.SPOTS.find((s) => s[0] === kind)[1]), name = (n) => L(NAMES[Math.min(n, NAMES.length) - 1]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const lamp = (cls, style) => `<svg class="${cls}" ${style || ''} viewBox="0 0 40 58" aria-hidden="true"><path class="cord" d="M20 0v10"/><path class="cap" d="M12 10h16v5H12zM13 46h14v4H13z"/><path class="glass" d="M10 15h20q9 15 0 31H10q-9-16 0-31z"/><path class="fire" d="M20 22q8 9 5 15-2 4-5 4t-5-4q-3-6 5-15z"/></svg>`;

  // The row of five lanterns. The last `fresh` of the lit ones light up one after the other.
  const row = (lit, fresh) => `<div class="string" role="img" aria-label="${L('{0} of {1} lanterns lit', lit, C.STRING)}">${Array.from({ length: C.STRING }, (_, i) => lamp(i < lit ? (i >= lit - fresh ? 'on new' : 'on') : '', `style="--i:${i - (lit - fresh)}"`)).join('')}</div>`;
  const toNext = (g) => L('{0} until level {1}', Lang.count(C.STRING - g.lit, 'lantern'), g.level + 1);

  // On the island: a small line under the name of each place.
  const small = (kind) => { const g = C.levelOf(st.glow[kind]); return `<span class="lv"><b>${L('Level {0}', g.level)}</b><i role="img" aria-label="${L('{0} of {1} lanterns lit', g.lit, C.STRING)}">${Array.from({ length: C.STRING }, (_, i) => `<u class="${i < g.lit ? 'on' : ''}"></u>`).join('')}</i></span>`; };

  // ---------- Warm words. They fit what really happened, and a hard day is never held against anyone ----------
  const WORDS = {
    all: ['Everything right. Wonderful.', 'Not one mistake. Enjoy that feeling.'],
    high: ['You remembered almost everything.', 'That was sharp. Very well done.', 'Excellent. You can be proud of that.'],
    good: ['Good work. You held on to more than half.', 'You are doing well. Keep going at your own pace.', 'That was good, steady work.'],
    hard: ['That was a hard one, and you stayed with it to the end.', 'Every visit is practice, whatever the result.', 'You came, you tried, and a lantern is lit.'],
  };
  let said = '';
  const one = (list) => { said = C.shuffle(list.filter((x) => x !== said))[0]; return L(said); };
  function words(kind, score, value, record, first) {
    const log = st.log, now = log.length - 1, last = log.slice(0, now).filter((e) => e[1] === kind).pop(), day = log[now][0], out = [];
    if (record) out.push(L('A new personal best: {0}.', Family.PLACE[kind][1](value)));
    else if (first) out.push(L('Your first visit here. Welcome.'));
    else if (last && score * 100 - last[2] >= 10) out.push(L('Better than your last visit here.'));
    out.push(one(WORDS[score >= 0.995 ? 'all' : score >= 0.85 ? 'high' : score >= 0.5 ? 'good' : 'hard']));
    // Once a day: how many days this week. Days that were missed are not mentioned.
    const week = C.weekOf(day), days = new Set(log.filter((e) => e[0] >= week).map((e) => e[0])).size;
    if (days > 1 && log.filter((e) => e[0] === day).length === 1) out.push(L('You have played on {0} this week.', Lang.count(days, 'day')));
    return out.join(' ');
  }

  // Adds a finished visit. Gives back what the result page shows, and `up` if a level was reached.
  function add(kind, score, value, record) {
    const g = C.shine(st, kind, score), up = g.after.level > g.before.level, text = words(kind, score, value, record, !g.from);
    if (up) st.coins += GIFT; st.shone = (st.shone || 0) + g.more;
    const shown = up ? { level: g.before.level, lit: C.STRING } : g.after, fresh = up ? C.STRING - g.before.lit : g.more;
    const html = `<p class="warm">${text}</p><div class="glow"><p><b>${L('{0}, level {1}', title(kind), shown.level)}</b><span>${L('You lit {0}.', Lang.count(g.more, 'lantern'))} ${up ? '' : toNext(g.after)}</span></p>${row(shown.lit, fresh)}</div>`;
    return { html, up: up ? g.after : null, kind, chime() { for (let i = 0; i < fresh; i++) Sound.tone(440 + 110 * i, 0.5, 0.1, 0.5 + i * 0.35); } };
  }

  // A new level: lanterns rise from behind the page into the sky, never over the words, and a neighbor is glad with you.
  function rise() {
    if (calm.matches) return; const box = panel.getBoundingClientRect(), from = box.width > innerWidth * 0.8 ? innerHeight - box.top - 30 : 0, sky = document.createElement('div'); sky.className = 'sky'; sky.setAttribute('aria-hidden', 'true'); sky.style.bottom = from + 'px'; sky.style.setProperty('--up', from - innerHeight - 120 + 'px');
    sky.innerHTML = Array.from({ length: 16 }, (_, i) => lamp('on', `style="left:${(i * 37 + 5) % 97}%;--s:${(0.5 + ((i * 7) % 5) / 6).toFixed(2)};--d:${((i * 0.43) % 2.6).toFixed(2)}s;--x:${((i * 53) % 90) - 45}px"`)).join('');
    panel.before(sky); setTimeout(() => sky.remove(), 9000);
  }
  async function cheer(r) {
    if (!r || !r.up) return; const who = st.met.length ? C.shuffle(st.met)[0] : 'Dora', n = r.up.level; World.party();
    [392, 494, 587, 784].forEach((f, i) => Sound.tone(f, 0.9, 0.16, 0.05 + i * 0.16));
    const page = ask(top(L('Level {0}: {1}', n, name(n)), false) + Film.face(who) + `<p class="warm">${L('{0} has reached a new level, thanks to you.', title(r.kind))}</p><p>${L('A gift for the town: {0}.', Lang.count(GIFT, 'coin'))} ${r.up.lit ? '' : L('The next five lanterns are waiting for you.')}</p>${row(r.up.lit, r.up.lit)}` + btn('ok', L('Wonderful'), 'go')); rise(); await page;
    document.querySelectorAll('.sky').forEach((x) => x.remove());
  }

  // For the Progress page: every place, its level, and the best result so far.
  function list() {
    const open = C.KINDS.filter((k) => k !== 'bell' || st.built.includes('bell'));
    return `<h3>${L('Your levels')}</h3><div class="levels">${open.map((k) => { const g = C.levelOf(st.glow[k]), best = st.top[k]; return `<div class="glow"><p><b>${title(k)}</b><span>${L('Level {0}: {1}', g.level, name(g.level))}${best ? `<br>${L('Personal best: {0}', Family.PLACE[k][1](best))}` : ''}</span></p>${row(g.lit, 0)}<p class="small">${toNext(g)}</p></div>`; }).join('')}</div><p class="small">${L('Each visit lights one to three lanterns: one for taking part, and more when you remember more. Five lanterns make a level. A level is never lost.')}</p>`;
  }
  return { add, cheer, small, list, row, rise, NAMES };
})();
