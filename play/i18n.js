// Puts the game in the chosen language. The English text is its own key; lang.he.js holds the Hebrew.
const Lang = (() => {
  const KEY = 'lantern-isle-lang', root = document.documentElement;
  const SAYS = {
    en: { order: ['order', 'orders'], lantern: ['lantern', 'lanterns'], bell: ['bell', 'bells'], building: ['building', 'buildings'], note: ['new note', 'new notes'], point: ['point', 'points'], coin: ['coin', 'coins'], day: ['day', 'days'], question: ['question', 'questions'], word: ['word', 'words'] },
    he: { order: ['הזמנה אחת', 'שתי הזמנות', 'הזמנות'], lantern: ['פנס אחד', 'שני פנסים', 'פנסים'], bell: ['פעמון אחד', 'שני פעמונים', 'פעמונים'], building: ['בניין אחד', 'שני בניינים', 'בניינים'], note: ['פתק חדש אחד', 'שני פתקים חדשים', 'פתקים חדשים'], point: ['נקודה אחת', 'שתי נקודות', 'נקודות'], coin: ['מטבע אחד', 'שני מטבעות', 'מטבעות'], day: ['יום אחד', 'יומיים', 'ימים'], question: ['שאלה אחת', 'שתי שאלות', 'שאלות'], word: ['מילה אחת', 'שתי מילים', 'מילים'] },
  };
  const WOMEN = new Set(Content.VILLAGERS.filter((v) => v.v === 'f').map((v) => ContentHe.NAMES[v.id]));
  const X = {
    code: 'en', chosen: false, missing: new Set(),
    get he() { return X.code === 'he'; },
    // `chosen` marks a choice made just now, which then beats the language a player used last time.
    set(code, chosen) {
      X.code = code === 'he' ? 'he' : 'en'; if (chosen) X.chosen = true;
      root.lang = X.code; root.dir = X.he ? 'rtl' : 'ltr';
      try { localStorage.setItem(KEY, X.code); } catch (e) { /* asked again next time */ }
    },
    start() {
      // The intro page opens the game with ?lang=he or ?lang=en.
      const link = new URLSearchParams(location.search).get('lang'); if (link === 'he' || link === 'en') { X.set(link, true); return; }
      let c = null; try { c = localStorage.getItem(KEY); } catch (e) { /* first visit */ } X.set(c || (/^(he|iw)/.test(navigator.language || '') ? 'he' : 'en'));
    },
    count(n, what) { const w = SAYS[X.code][what]; return X.he ? (n === 1 ? w[0] : n === 2 ? w[1] : `${n} ${w[2]}`) : `${n} ${n === 1 ? w[0] : w[1]}`; },
    woman: (name) => WOMEN.has(name),
    name: (id) => (X.he && ContentHe.NAMES[id]) || id,
    good: (g) => (X.he ? ContentHe.GOODS[g] : g),
    place: (p) => (X.he ? ContentHe.PLACES[p] : 'The ' + p),
    order: (o) => (X.he ? `${ContentHe.GOODS[o.good]}, ${ContentHe.TO[o.place]}` : `${o.good[0].toUpperCase() + o.good.slice(1)}, to the ${o.place}`),
    get tales() { return X.he ? ContentHe.TALES : Content.TALES; },
    get facts() { return X.he ? ContentHe.FACTS : Content.FACTS; },
    get clues() { return X.he ? ContentHe.CLUES : Content.CLUES; },
    get living() { return X.he ? ContentHe.LIVING : Content.LIVING; },
    get notLiving() { return X.he ? ContentHe.NOT_LIVING : Content.NOT_LIVING; },
    get checkNames() { return X.he ? ContentHe.CHECK_NAMES : Content.CHECK_NAMES; },
    get voice() { return X.he ? VOICE_HE : VOICE; },
    sound: (n) => 'audio/' + (X.he ? 'he/' : '') + n + '.mp3',
    date(key, short) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(X.he ? 'he-IL' : 'en-US', { month: short ? 'short' : 'long', day: 'numeric' }); },
    // "Monday, December 28", the name of a day of the week (0 is Sunday), and "Monday, Wednesday, and Friday".
    full(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(X.he ? 'he-IL' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric' }); },
    // "9:00 AM" from "09:00"
    clock(time) { const [h, m] = time.split(':').map(Number); return new Date(2023, 0, 1, h, m).toLocaleTimeString(X.he ? 'he-IL' : 'en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '\u00a0'); },
    dow: (d) => new Date(2023, 0, 1 + d).toLocaleDateString(X.he ? 'he-IL' : 'en-US', { weekday: 'long' }),
    list: (l) => new Intl.ListFormat(X.he ? 'he' : 'en-US', { type: 'conjunction' }).format(l),
    month(key) { const [y, m] = key.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(X.he ? 'he-IL' : 'en-US', { month: 'short' }); },
    number: (n) => Math.round(n).toLocaleString('en-US'),
  };
  return X;
})();
// L('Tune {0} of 3', 2): the text in the current language, with the values filled in.
function L(text, ...a) {
  let t = text;
  if (Lang.he) { t = HE_TEXT[text]; if (t === undefined) { Lang.missing.add(text); t = text; } }
  return typeof t === 'function' ? t(...a) : t.replace(/\{(\d)\}/g, (_, i) => a[i]);
}
// Player names and anything else typed by a person goes through this before it joins the page.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
