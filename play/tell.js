// Telling a story back aloud. The words become text in one of three ways, and the game counts the details in them:
//   Claude's dictation, on the private Claude link
//   the browser's own speech service, where the page is allowed to use the microphone
//   the microphone on the phone's keyboard, which works at any address, also at home. Typing works there too.
// The words are never saved. Only the share of details is.
const Tell = (() => {
  const { C, st, $, draw, ask, tap, btn, live, Sound, Voice } = Game;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, android = /Android/i.test(navigator.userAgent);
  let deaf = !SR || !window.isSecureContext; // turned on for good when the browser refuses
  const FAR = ['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported', 'network'];
  const touch = () => matchMedia('(pointer: coarse)').matches, ua = navigator.userAgent, apple = /iPhone|iPad|iPod|Macintosh/.test(ua);
  const typed = () => (touch() ? L('Tap the box. Then tap the microphone on your keyboard and tell it. You can also type.') + (apple ? ` ${L('If there is no microphone there, turn on Dictation in Settings, under General and then Keyboard.')}` : '')
    : apple ? L('Click the box. Then open the Edit menu at the top of the screen, choose Start Dictation, and tell it. You can also type.') : /Windows/.test(ua) ? L('Click the box, press the Windows key and H together, and tell it. You can also type.') : L('Click the box and tell it with your computer’s dictation. You can also type.'));
  const skip = () => btn('skip', L('Go to the questions'));

  // The browser's speech service. Android repeats itself when it listens without a break, so there each sentence is a new start.
  // Safari may refuse to start again without a tap, so a stop in the middle offers "Keep going" and loses nothing.
  // Gives back the words, null for "go to the questions", or undefined if the microphone cannot be used.
  async function listen(head) {
    let kept = '', now = '', on = false, quiet = 0, rec = null, timer = 0, stopped = () => {};
    const words = () => (kept + ' ' + now).replace(/\s+/g, ' ').trim(), say = (id, t) => { const e = $(id); if (e) e.textContent = t; };
    const page = () => draw(`${head}<div class="ear">${Game.ICON.mic}<span id="v-state" role="status">${L(on ? 'Listening' : 'The microphone stopped.')}</span></div><p class="said" id="v-said"></p><div class="row">${on ? '' : btn('more', L('Keep going'), 'go')}${btn('done', L('I am done'), on ? 'go' : '')}${btn('box', L('Use the keyboard'))}${skip()}</div>`);
    const end = () => { on = false; clearTimeout(timer); stopped({ v: 'stopped' }); };
    const start = () => {
      const r = rec = new SR(); r.lang = Lang.he ? 'he-IL' : 'en-US'; r.continuous = !android; r.interimResults = true;
      r.onresult = (e) => { if (r !== rec) return; quiet = 0; clearTimeout(timer); now = Array.from(e.results, (x) => x[0].transcript).join(' '); say('v-said', words()); say('v-state', L('Listening')); };
      r.onerror = (e) => { if (r !== rec || !FAR.includes(e.error)) return; if (!words()) deaf = deaf || e.error !== 'network'; end(); };
      // It ends by itself after a silence. As long as the player is not done, it goes on.
      r.onend = () => { if (r !== rec) return; kept = words(); now = ''; if (!on) return; if (++quiet > 1) say('v-state', L('I did not catch any words.')); if (quiet > 8) return end(); setTimeout(() => { if (on && r === rec) try { start(); } catch (x) { end(); } }, 150); };
      r.start();
    };
    Sound.stop(); Sound.mic(true);
    try {
      for (;;) {
        const halt = new Promise((ok) => { stopped = ok; }); on = true; quiet = 0;
        try { start(); } catch (x) { on = false; if (!words()) return undefined; }
        page(); say('v-said', words()); timer = setTimeout(() => { if (on && !words()) say('v-state', L('I did not catch any words.')); }, 12000);
        const pressed = tap(); let { v } = on ? await Promise.race([pressed, live(halt)]) : { v: 'stopped' };
        if (v === 'stopped') { if (!words()) return undefined; page(); say('v-said', words()); ({ v } = await tap()); }
        if (v === 'more') continue;
        if (v === 'skip') return null; if (v === 'box') return undefined;
        // The last words can arrive a moment after the button.
        if (on) { on = false; try { rec.stop(); } catch (x) { /* already over */ } await Game.sleep(700); } return words() || undefined;
      }
    } finally { on = false; clearTimeout(timer); const r = rec; rec = null; try { r.abort(); } catch (x) { /* already over */ } Sound.mic(false); }
  }
  // A box to fill with the keyboard's microphone, or by typing.
  async function box(head, note) {
    for (;;) {
      draw(`${head}${note ? `<p class="no">${note}</p>` : ''}<p>${typed()}</p>${Lang.he ? `<p class="small">${L('Check that your keyboard is set to English.')}</p>` : ''}<textarea id="t-box" class="tale" dir="auto" autocomplete="off" aria-label="${L('Your story')}"></textarea><div class="row">${btn('done', L('I am done'), 'go')}${skip()}</div>`);
      $('t-box').focus();
      if ((await tap()).v === 'skip') return null;
      const t = $('t-box').value.trim(); if (t) return t; note = L('There are no words in the box yet.');
    }
  }
  // Asks how, then listens. Gives back { told, words, how }, or null if the player skipped it. `told` has a yes or no for each detail.
  async function back(t, facts) {
    if (!Voice.on && !st.speak) return null;
    const head = `<h2>${t.title}</h2><p>${L(t.kind === 'story' ? 'Tell the story back in your own words.' : 'Tell what they said back in your own words.')} ${L('Any order is fine: names, places, numbers, colors, whatever you remember.')}</p>`;
    const speak = `${L('Tell it aloud')}<span>${L('This device writes down what you say, and the game counts the details. 1 coin for each.')}</span>`;
    const v = await ask(`${head}<div class="stackup">${Voice.on ? Voice.mic(speak) : btn('mic', speak, 'go')}${btn('self', `${L('Tell it and tick it yourself')}<span>${L('Nothing is written down. Tell it to yourself or to someone, then tick what you said. 1 coin for each detail.')}</span>`)}${btn('skip', L('Go straight to the questions'))}</div>${Voice.on ? '' : `<p class="small">${L(deaf ? 'Your phone or computer turns your voice into text. The game saves only your score, not your words.' : 'Your browser turns your voice into text, and may send the sound to its maker, such as Google or Apple, to do it. The game saves only your score, not your words.')}</p>`}`);
    if (v === 'skip') return null;
    if (v === 'self') return { told: facts.map(() => false), words: '', how: 'self' };
    let words, how = 'mic';
    if (Voice.on) words = await Voice.hear(head, false, L('Go to the questions'));
    else {
      if (!deaf) words = await listen(head);
      if (words === undefined) { how = 'box'; words = await box(head, !deaf || !SR || !window.isSecureContext ? '' : L('The microphone does not work on this page, but you can still dictate.')); }
    }
    if (words === null) return null;
    await ask(`<h2>${L('Thank you')}</h2><p>${L('Now four questions. After that you will see which details you told.')}</p>` + btn('ok', L('Go on'), 'go'));
    return { told: C.heardFacts(words, facts, Lang.code), words, how };
  }

  // ---------- The score: up to five lanterns, and the place among the player's own tellings ----------
  const RATE = ['Not this time. That is fine.', 'A first step', 'A fair start', 'A good telling', 'A rich telling', 'A master storyteller'];
  // Shows the details, and lets the player add one that was missed. Saves the score at the end and gives back how many there were.
  async function score(t, facts, r) {
    const told = r.told, before = st.tellings;
    const list = () => `<p>${L(r.how === 'self' ? 'Tap every detail you said.' : 'If you said something and it was missed, tap it to add it.')}</p><div class="facts">${facts.map(([f], i) => btn(i, f, told[i] ? 'got' : '', told[i] ? 'disabled' : '')).join('')}</div>` + btn('ok', L('Done'), 'go');
    for (;;) {
      const n = told.filter(Boolean).length, now = C.telling(before, n / facts.length);
      const blank = !n && r.how === 'self', v = await ask(blank ? `<h2>${L('Which details did you tell?')}</h2>` + list() : `<h2>${L('You told {0} of {1} details', n, facts.length)}</h2><div class="rate">${Levels.row(now.lamps, 0, 5)}<b>${L(RATE[now.lamps])}</b></div>${n && now.of > 1 ? `<p class="yes">${now.place === 1 ? L('Your best telling so far.') : L('Place {0} among your {1} tellings.', now.place, now.of)}</p>` : ''}${list()}${r.words ? `<h3>${L('What this device wrote down')}</h3><p class="wrote" id="t-wrote"></p><p class="small">${L('The game looks for the details in these words. It does not judge how you tell a story, and it does not notice a detail that is wrong.')}</p>` : ''}`, 'wide', () => { if ($('t-wrote')) $('t-wrote').textContent = r.words; });
      if (v !== 'ok') { told[+v] = true; continue; }
      st.tellings = before.concat([[C.dayKey(new Date()), t.id, Math.round((n / facts.length) * 100) / 100, r.how]]).slice(-400);
      if (r.how !== 'self') Game.rec('taleTold', n, facts.length); else Game.save();
      return n;
    }
  }
  return { back, score };
})();
