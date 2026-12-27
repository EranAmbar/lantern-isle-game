// The small test of every session: ten words at the start, a guess, and the same words asked for at the end.
// It is measured only against the player's own first sessions. The words change every time (see tenWords in core.js).
const Ten = (() => {
  const { C, st, draw, tap, ask, top, btn, panel, save, sleep, Sound } = Game;
  const today = () => C.dayKey(new Date()), LOOK = 3500;
  const said = (id, lang) => (lang === 'he' ? ContentHe : Content).WORDS[Math.floor(id / 100)][id % 100];

  async function learn() {
    Game.where = 'ten'; const { words, all } = C.tenWords(Content.WORDS.map((g) => g.map((_, i) => i)), st.tenOld);
    await ask(top(L('Ten words')) + `${Film.art('ten', 'hero')}<p>${L('You will see ten words, one at a time. When today’s plan is done, the game asks which words they were.')}</p><p class="tell">${L('Say each word aloud, and join it to the one before in one picture, such as a horse on a bicycle.')}</p>` + btn('ok', L('Show me the words'), 'go'));
    for (const [i, id] of words.entries()) { draw(top(L('Word {0} of {1}', i + 1, words.length)) + `<p class="name word">${said(id, Lang.code)}</p>`); await sleep(LOOK); }
    const guess = +(await ask(top(L('Your guess')) + `<h3>${L('How many of the ten words will you still know at the end?')}</h3><div class="guess" dir="ltr">${Array.from({ length: 11 }, (_, n) => btn(n, n)).join('')}</div><p class="small">${L('It is only a guess. Later you can see how close it was.')}</p>`));
    st.ten = { day: today(), lang: Lang.code, words, all, guess, at: Date.now() }; st.tenOld = st.tenOld.concat(words).slice(-120); save();
    return Plan.onward(await ask(top(L('Good. They are with you now.'), false) + `<p>${L('Go on with your plan. You may repeat the words to yourself on the way, but please do not write them down.')}</p>` + Plan.ways()));
  }

  // Asks for the words. Ends when the player has seen the result; whoever called it decides what comes then.
  async function recall() {
    const t = st.ten; if (!t) return; Game.where = 'ten'; const list = t.all.map((id) => [id, said(id, t.lang)]).sort((a, b) => a[1].localeCompare(b[1], t.lang)), got = new Set(); Game.expect = null; Game.ten = t.words;
    draw(top(L('Which ten words did you see?')) + `<p>${L('Tap the ones you remember. If you are not sure about a word, leave it out: a word that was not there takes one away.')}</p><div class="words">${list.map(([id, w]) => btn(id, w, '', 'aria-pressed="false"')).join('')}</div><div class="row stick">${btn('done', L('That is all'), 'go')}<b id="w-n" role="status">${L('{0} chosen', 0)}</b></div>`, 'wide');
    for (let v; (v = (await tap()).v) !== 'done';) {
      const id = +v; if (got.has(id)) got.delete(id); else if (got.size < t.words.length) got.add(id);
      panel.querySelectorAll('.words button').forEach((b) => { const on = got.has(+b.dataset.v); b.setAttribute('aria-pressed', on); b.disabled = !on && got.size === t.words.length; }); Game.$('w-n').textContent = L('{0} chosen', got.size);
    }
    const { hits, wrong, kept } = C.tenScore(t.words, [...got]), coins = Math.ceil(kept / 2), was = C.tens(st, t.lang), before = was.list.map((x) => x.kept);
    st.tens.push([today(), t.lang, t.guess, hits, wrong, Math.round((Date.now() - t.at) / 60000)]); st.ten = null; st.coins += coins; st.earned += coins; save();
    const now = C.tens(st, t.lang), best = before.length && kept > Math.max(...before), lost = t.words.filter((id) => !got.has(id)); Sound.win(best || kept >= t.guess ? 1 : kept / t.words.length, best);
    const word = kept > t.guess ? L('You expected {0}. Your memory did better than you thought.', t.guess) : kept === t.guess ? L('Exactly what you expected. You know your memory well.') : L('You expected {0}. A list can be harder than it looks, and every try is practice.', t.guess);
    Chart.clear();
    draw(top(L('You kept {0}', Lang.count(kept, 'word')), false) + `${best ? `<p class="yes">${L('Your best so far.')}</p>` : ''}<p class="warm">${word}</p>${wrong ? `<p>${L('You found {0}. You also chose {1} that you had not seen, so this counts as {2}.', hits, Lang.count(wrong, 'word'), kept)}</p>` : ''}${lost.length ? `<p>${L('These slipped away: {0}.', Lang.list(lost.map((id) => said(id, t.lang))))}</p>` : ''}${chart(now)}<ul class="gains"><li><span>${L('Coins earned')}</span><b>${Game.ICON.coin}${coins}</b></li></ul>` + btn('ok', L('Go on'), 'go'), 'wide');
    Chart.mount(); await tap();
  }
  // One dot for each session, and the player's own start as the dashed line.
  const chart = (t) => (t.list.length < 2 ? '' : `<div class="charts">${Chart.html({ title: L('Words kept to the end, each session'), note: t.start === null ? '' : L('The dashed line is your start: {0}', Math.round(t.start * 10) / 10), points: t.list.slice(-30).map((x) => ({ label: Lang.date(x.day, true), y: x.kept })), base: t.start, max: 10, show: (y, short) => (short ? String(y) : Lang.count(Math.round(y * 10) / 10, 'word')) })}</div>`);
  // A word list from an earlier day is let go.
  const pending = () => { if (st.ten && st.ten.day !== today()) { st.ten = null; save(); } return !!st.ten; };
  return { learn, recall, chart, pending };
})();
