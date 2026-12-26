// Rules and scoring for Lantern Isle. No page or 3D code here, so it can be tested on its own.
(function (root) {
  const GOODS = ['rope', 'bread', 'honey', 'apples', 'cloth', 'lamps'];
  const PLACES = ['inn', 'mill', 'school', 'docks', 'farm'];

  // Small seeded random generator (mulberry32).
  function rng(a) {
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, r) {
    r = r || Math.random;
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function digits(len, r) {
    r = r || Math.random;
    const d = [];
    while (d.length < len) {
      const x = 1 + Math.floor(r() * 9), n = d.length;
      if (n && x === d[n - 1]) continue;
      if (n > 1) {
        const a = d[n - 1] - d[n - 2], b = x - d[n - 1];
        if (a === b && Math.abs(a) === 1) continue;
      }
      d.push(x);
    }
    return d;
  }
  const path = (len, spots, r) =>
    shuffle(Array.from({ length: spots }, (_, i) => i), r).slice(0, Math.min(len, spots));

  // One longer after a hit, one shorter after two misses in a row.
  function staircase(start, trials, min, max) {
    min = min || 2; max = max || 9;
    const s = {
      len: start, trials: [], misses: 0, done: false,
      add(ok) {
        s.trials.push({ len: s.len, ok });
        if (ok) { s.len = Math.min(max, s.len + 1); s.misses = 0; }
        else if (++s.misses === 2) { s.len = Math.max(min, s.len - 1); s.misses = 0; }
        s.done = s.trials.length >= trials;
      },
    };
    return s;
  }
  // Everything shorter than the shortest list tried counts as known, then add the hit rate at each length.
  function meanSpan(trials) {
    const by = {};
    trials.forEach((t) => { (by[t.len] = by[t.len] || []).push(t.ok ? 1 : 0); });
    const lens = Object.keys(by).map(Number);
    return lens.reduce((sum, l) => sum + by[l].reduce((a, b) => a + b, 0) / by[l].length, Math.min(...lens) - 1);
  }

  const positionScore = (want, got) => want.filter((x, i) => got[i] === x).length / want.length;

  // Seconds until recall drops below 75%, estimated between the tested delays of 2, 10 and 20.
  function holdTime(byDelay) {
    const ds = Object.keys(byDelay).map(Number).sort((a, b) => a - b), cut = 0.75;
    if (byDelay[ds[0]] < cut) return 0;
    for (let i = 1; i < ds.length; i++) {
      const a = byDelay[ds[i - 1]], b = byDelay[ds[i]];
      if (b < cut) return Math.round(ds[i - 1] + ((a - cut) / (a - b)) * (ds[i] - ds[i - 1]));
    }
    return ds[ds.length - 1];
  }

  const median = (a) => {
    if (!a.length) return null;
    const s = a.slice().sort((x, y) => x - y), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };

  const two = (n) => String(n).padStart(2, '0');
  const dayKey = (d) => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  function addDays(key, n) {
    const [y, m, d] = key.split('-').map(Number);
    return dayKey(new Date(y, m - 1, d + n));
  }
  function schedule(sessions, today) {
    const n = sessions.length;
    if (!n) return { kind: 'baseline', n: 1, open: true, next: today };
    const next = addDays(sessions[n - 1].date, n < 3 ? 1 : 28);
    return { kind: n < 3 ? 'baseline' : 'checkup', n: n + 1, open: today >= next, next };
  }

  // Smallest change that counts, in each measure's own unit. Chosen by simulating players whose memory
  // had not changed: with these steps, two check-ups in a row rarely pass by luck alone.
  const MEASURES = {
    heard: { step: () => 0.75, better: 1 },
    seen: { step: () => 0.75, better: 1 },
    hold: { step: () => 8, better: 1 },
    faces: { step: () => 3, better: 1 },
    ans: { step: (b) => Math.max(0.3, b * 0.2), better: -1 },
  };
  const ok = (x) => typeof x === 'number' && isFinite(x);
  function baseline(sessions) {
    if (sessions.length < 3) return null;
    const out = { dev: sessions[2].dev };
    Object.keys(MEASURES).forEach((k) => {
      const v = [sessions[1][k], sessions[2][k]].filter(ok);
      out[k] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    });
    return out;
  }
  function verdicts(sessions) {
    const base = baseline(sessions), later = sessions.slice(3), out = {};
    if (!base) return null;
    Object.keys(MEASURES).forEach((k) => {
      const m = MEASURES[k], b = base[k], last = later[later.length - 1], prev = later[later.length - 2];
      const now = last && ok(last[k]) ? last[k] : null;
      const r = { base: b, now, verdict: 'none' };
      out[k] = r;
      if (!ok(b) || now === null) return;
      if (k === 'ans' && (last.dev !== base.dev || sessions[1].dev !== base.dev)) { r.verdict = 'device'; return; }
      const side = (s) => {
        if (!s || !ok(s[k]) || (k === 'ans' && s.dev !== base.dev)) return 0;
        const d = (s[k] - b) * m.better;
        return Math.abs(d) + 1e-9 < m.step(b) ? 0 : Math.sign(d);
      };
      const a = side(last), c = side(prev);
      r.verdict = a && a === c ? (a > 0 ? 'up' : 'down') : 'same';
    });
    return out;
  }

  // Who takes part in a round of faces and names. `news` are met for the first time.
  // `again` are known by name, but the player has not seen their present portrait yet: at most four a visit, and then nobody new.
  function greet(st, all, cap, r) {
    const first = !st.met.length, again = st.met.filter((id) => !st.faces.includes(id)).slice(0, 4);
    const news = again.length ? [] : all.filter((id) => !st.met.includes(id)).slice(0, first ? 4 : Math.max(0, Math.min(cap - st.met.length, st.lv.names > 4 ? 2 : 1)));
    // Names that are least known come first. Well-known ones rest, so that a longer gap can pass before the walk asks for them.
    const step = (id) => ((st.keep || {})['p:' + id] || [0])[0];
    const old = shuffle(st.met.filter((id) => st.faces.includes(id)), r).sort((a, b) => step(a) - step(b) || (st.seen[a] || 0) - (st.seen[b] || 0));
    return { news, again, ids: news.concat(again, old).slice(0, Math.min(8, Math.max(st.lv.names, news.length, again.length))) };
  }

  // Face-and-name memory cards. A slip is a miss when the partner had already been turned over.
  function cardGame(ids, r) {
    const cards = shuffle(ids.flatMap((id) => [{ id, kind: 'face' }, { id, kind: 'name' }]), r)
      .map((c) => Object.assign(c, { seen: false, gone: false }));
    const g = {
      cards, slips: 0, turns: 0, done: false,
      turn(i, j) {
        const a = cards[i], b = cards[j];
        const partner = cards.find((c) => c.id === a.id && c.kind !== a.kind);
        const known = partner.seen;
        const match = a.id === b.id && a.kind !== b.kind;
        g.turns++;
        a.seen = b.seen = true;
        if (match) { a.gone = b.gone = true; g.done = cards.every((c) => c.gone); }
        else if (known) g.slips++;
        return { match };
      },
    };
    return g;
  }

  function orders(n, who, r) {
    const pairs = shuffle(GOODS.flatMap((good) => PLACES.map((place) => ({ good, place }))), r);
    const people = shuffle(who, r), out = [];
    for (const p of pairs) {
      if (out.length === n || out.length === people.length) break;
      // Spread the goods and places out before repeating any.
      if (out.length < GOODS.length && out.some((o) => o.good === p.good)) continue;
      if (out.length < PLACES.length && out.some((o) => o.place === p.place)) continue;
      out.push({ who: people[out.length], good: p.good, place: p.place });
    }
    for (const p of pairs) {
      if (out.length >= Math.min(n, people.length)) break;
      if (!out.some((o) => o.good === p.good && o.place === p.place))
        out.push({ who: people[out.length], good: p.good, place: p.place });
    }
    return out;
  }
  // The answer "I don't remember". It earns nothing and costs nothing, so there is no reason to guess.
  const UNSURE = 'idk';
  function pay(order, good, place, full) {
    const hits = (order.good === good) + (order.place === place);
    return hits === 2 ? full : hits === 1 ? Math.floor(full / 2) : good === UNSURE || place === UNSURE ? 0 : -1;
  }
  const addCoins = (have, more) => Math.max(0, have + more);
  function level(now, score, min, max) {
    const next = score >= 0.99 ? now + 1 : score < 0.5 ? now - 1 : now;
    return Math.max(min, Math.min(max, next));
  }

  // ---------- Spoken answers ----------
  const plain = (t) => String(t).toLowerCase().replace(/\u05be/g, ' ').replace(/[\u0591-\u05c7]/g, '').replace(/[\u2019'"\u05f3\u05f4]/g, '').replace(/[^a-z0-9\u05d0-\u05ea]+/g, ' ').trim();
  // Hebrew writes "and", "the", "to" and similar small words joined to the next word.
  const JOINED = '(?:^| )[\u05d5\u05e9\u05d4\u05d1\u05dc\u05de\u05db]{0,3}';
  const inHebrew = (text, pattern, end) => new RegExp(JOINED + '(?:' + pattern + ')' + (end ? '(?= |$)' : '')).test(text + ' ');
  // Common ways speech-to-text spells the villagers' names.
  const SOUNDS = { Orla: 'orla|orlah|ola|orlaugh', Bram: 'bram|brahm|bram s|braham|graham', Tilda: 'tilda|tilde|hilda', Otis: 'otis|otus|oatis', Maeve: 'maeve|mave|maive|may', Hugo: 'hugo|you go', Pearl: 'pearl|perl|purl', Silas: 'silas|silus|cylis|sylas', Ivy: 'ivy|ivey|iv|i v', Rufus: 'rufus|roofus', Nell: 'nell|nel|now|nail|knell', Arlo: 'arlo|carlo|harlow|are low', Greta: 'greta|gretta|gretel', Emil: 'emil|emile|email|a meal|amil', Dora: 'dora|doora|door a', Magnus: 'magnus|magnis|magness' };
  const has = (text, pattern) => new RegExp('\\b(' + pattern + ')', 'i').test(text);
  const whole = (text, pattern) => new RegExp('\\b(' + pattern + ')\\b', 'i').test(text);
  const SOUNDS_HE = { Orla: 'אורלה|אורלא', Bram: 'בראם|ברם|אברם', Tilda: 'טילדה|טילדא|הילדה', Otis: 'אוטיס|אותיס', Maeve: 'מייב|מיב|מייוו|מייבי', Hugo: 'הוגו|יוגו', Pearl: 'פרל|פירל|פנינה', Silas: 'סיילס|סילאס|סיילאס|סיילוס', Ivy: 'אייבי|איבי|אייווי', Rufus: 'רופוס|רופאס|רופוז', Nell: 'נל|נעל|נאל', Arlo: 'ארלו|קרלו|הרלו', Greta: 'גרטה|גרתה|גרטא', Emil: 'אמיל|עמיל|אמילי', Dora: 'דורה|דורא|דורית', Magnus: 'מגנוס|מגנוז|מאגנוס' };
  // An exact name wins over a sound-alike. The last name said counts, so people can correct themselves.
  function heardName(text, names, lang) {
    const t = ' ' + plain(text) + ' ', last = (n, p) => { let at = -1, m; const re = new RegExp(' (?:' + p + ')(?= )', 'g'); while ((m = re.exec(t))) at = m.index; return [n, at]; };
    const best = (list) => list.filter((x) => x[1] >= 0).sort((a, b) => b[1] - a[1])[0], he = lang === 'he';
    const exact = (n) => (he ? (SOUNDS_HE[n] || n).split('|')[0] : n.toLowerCase());
    const hit = best(names.map((n) => last(n, exact(n)))) || best(names.map((n) => last(n, (he ? SOUNDS_HE : SOUNDS)[n] || n.toLowerCase())));
    return hit ? hit[0] : null;
  }
  const GOOD_WORDS = { rope: 'rope|ropes|robe', bread: 'bread|breads|bred', honey: 'honey|hunny', apples: 'apples|apple', cloth: 'cloth|cloths|clothes|cloths', lamps: 'lamps|lamp|lambs' };
  const PLACE_WORDS = { mill: 'mill|mills|meal|mil', school: 'school|schools', docks: 'docks|dock|ducks', farm: 'farm|farms|form', inn: 'inn|in|end' };
  const GOOD_WORDS_HE = { rope: 'חבלים|חבל|חבלי', bread: 'לחם|לחמים', honey: 'דבש', apples: 'תפוחים|תפוח|תפוחי', cloth: 'בדים|בד', lamps: 'מנורות|מנורה' };
  const PLACE_WORDS_HE = { mill: 'טחנה|טחנת', school: 'בית ספר|בית הספר|ספר', docks: 'רציף|רציפים', farm: 'חווה|חוה', inn: 'פונדק' };
  function heardOrder(text, lang) {
    const t = plain(text), he = lang === 'he', find = (w) => Object.keys(w).find((k) => (he ? inHebrew(t, w[k], true) : whole(t, w[k]))) || null;
    return { good: find(he ? GOOD_WORDS_HE : GOOD_WORDS), place: find(he ? PLACE_WORDS_HE : PLACE_WORDS) };
  }
  const heardUnsure = (text, lang) => (lang === 'he' ? /(^| )(לא (זוכר|זוכרת|זכור|יודע|יודעת|בטוח|בטוחה)|שכחתי|אין לי מושג)( |$)/ : /\b((dont|do not|cant|cannot) (really )?(remember|recall|know)|no idea|forgot|not sure)\b/).test(plain(text));
  const heardFacts = (text, facts, lang) => { const t = plain(text); return facts.map(([, p]) => !!t && (lang === 'he' ? inHebrew(t, p) : has(t, p))); };

  // ---------- Check-ups are kept apart by language: Hebrew number words are longer, so the same memory holds fewer ----------
  const mine = (sessions, lang) => sessions.filter((s) => (s.lang || 'en') === lang);

  // ---------- What stays: names and stories come back after longer and longer gaps ----------
  // This is spaced retrieval, the practice with the best support in people with and without memory trouble (see README).
  // st.keep holds [step, the day it was last seen] for each thing: 'p:Orla' is a person, 't:s1:2' a question about a story.
  // st.kept holds each answer: [day, days since it was last seen, 1 right | 0.5 with a hint | 0 not, thing, 1 if a helper asked].
  const GAPS = [1, 3, 7, 14, 30, 60];
  const daysFrom = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  // Used for something new, and each time it is seen again in play: its gap then starts from today.
  function plant(st, key, today) { const k = st.keep[key]; if (k) k[1] = today; else st.keep[key] = [0, today]; }
  // What to ask today: people and stories in turn, the most overdue first, and one question per story.
  function due(st, today, max) {
    const late = Object.entries(st.keep).map(([key, [step, day]]) => ({ key, late: daysFrom(day, today) / GAPS[step] })).filter((x) => x.late >= 1).sort((a, b) => b.late - a.late || (a.key < b.key ? -1 : 1)).map((x) => x.key);
    const tales = new Set(), people = late.filter((k) => k[0] === 'p'), rest = late.filter((k) => { if (k[0] === 'p') return false; const t = k.split(':')[1]; if (tales.has(t)) return false; tales.add(t); return true; }), out = [];
    while (out.length < max && (people.length || rest.length)) { if (people.length) out.push(people.shift()); if (rest.length && out.length < max) out.push(rest.shift()); }
    return out;
  }
  function recall(st, key, how, today, helped) {
    const k = st.keep[key], gap = daysFrom(k[1], today); st.kept.push(helped ? [today, gap, how, key, 1] : [today, gap, how, key]); st.kept = st.kept.slice(-2000);
    // Something remembered after a long break moves on to a gap longer than that break.
    if (how === 1) k[0] = Math.min(GAPS.length - 1, Math.max(k[0], GAPS.filter((g) => g <= gap).length - 1) + 1); else if (!how) k[0] = Math.max(0, k[0] - 1);
    k[1] = today; return gap;
  }
  // How much was still there after a day or two, after some days, and after a week or more.
  const SPANS = [[1, 2], [3, 6], [7, Infinity]];
  const stays = (kept, since, helped) => SPANS.map(([a, b]) => { const l = kept.filter((e) => e[0] >= since && !!e[4] === !!helped && e[1] >= a && e[1] <= b), n = (h) => l.filter((e) => e[2] === h).length; return { right: n(1), hint: n(0.5), total: l.length }; });
  // Percent right after a week or more, for each month with at least four such answers.
  function months(kept) {
    const by = {}; kept.filter((e) => e[1] >= 7 && !e[4]).forEach((e) => { const m = e[0].slice(0, 7), p = (by[m] = by[m] || [0, 0]); p[0] += e[2] === 1; p[1]++; });
    return Object.keys(by).sort().filter((m) => by[m][1] >= 4).map((m) => [m, Math.round((by[m][0] / by[m][1]) * 100)]);
  }

  // Whether a hint gives the answer away: it holds a word of the answer that the question and the reminder do not hold.
  const SMALL = ['the', 'his', 'her', 'and', 'for', 'past', 'with', 'from', 'של', 'את', 'עם', 'אל'];
  function gives(hint, right, known) {
    const words = (t) => t.toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean), said = words(hint), had = words(known);
    return words(right).some((w) => !SMALL.includes(w) && (w.length > 1 || /\d/.test(w)) && !had.includes(w) && said.some((x) => x === w || x.slice(1) === w));
  }

  // ---------- A rough place among people of the same age, from published results ----------
  // Only the two spans can be compared: other studies measured them the same way. For the rest there are no such results.
  // heard: Woods 2011 (763 adults, average 6.52) and Woods 2016 (189 adults, 6.87, falling 0.009 a year), weighted by size.
  // seen: halfway between Woods 2016 (5.27 at age 41, falling 0.023 a year; squares in new places each time, which is harder)
  // and the earlier studies in its Table 1 (5.93 at 41, falling 0.024 a year; squares in fixed places, as here). `sd` covers the distance between them.
  const AGES = { u50: 42, a50: 55, a60: 65, a70: 75, a80: 82 };
  const NORM = { heard: { mean: 6.59, at: 45.4, slope: -0.009, sd: 1.03 }, seen: { mean: 5.6, at: 41.1, slope: -0.0235, sd: 0.94 } };
  const share = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = Math.exp((-z * z) / 2) * 0.3989423 * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  // `lo` to `hi` is where about two in three people of that age are. `below` is how many in ten hold fewer.
  function inAge(kind, value, age) {
    const n = NORM[kind], mid = n.mean + n.slope * (AGES[age] - n.at), z = (value - mid) / n.sd;
    return { mid, lo: mid - n.sd, hi: mid + n.sd, side: z < -1 ? -1 : z > 1 ? 1 : 0, below: Math.max(1, Math.min(9, Math.round(share(z) * 10))) };
  }
  // The average of the last two check-ups, because one alone can be off by half an item. The warm-up never counts.
  function lately(list, k) { const v = list.slice(1).map((s) => s[k]).filter(ok).slice(-2); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }

  // ---------- Quick looks: how long the picture stays, in thousandths of a second ----------
  const LOOKS = [1000, 800, 640, 500, 400, 320, 250, 200, 160, 130, 100, 80];
  function quick(step) {
    const g = { step, best: 0, run: 0, add(right) { if (right) { g.best = Math.max(g.best, g.step); if (++g.run === 2) { g.run = 0; g.step = Math.min(LOOKS.length, g.step + 1); } } else { g.run = 0; g.step = Math.max(1, g.step - 1); } } };
    return g;
  }

  // ---------- Points: how well you did at your own level, so everyone in a family has a fair chance ----------
  const TOP = 4, RECORD = 20, EACH = 600;
  const weekOf = (key) => { const [y, m, d] = key.split('-').map(Number); return addDays(key, -new Date(y, m - 1, d).getDay()); };
  const pointsFor = (score, record) => Math.round(Math.max(0, Math.min(1, score)) * 100) + (record ? RECORD : 0);
  // Only the best few results of a day count, so playing all day does not decide the week.
  const dayPoints = (list) => list.slice().sort((a, b) => b - a).slice(0, TOP).reduce((a, b) => a + b, 0);
  function weekPoints(pts, week) {
    let sum = 0, days = 0;
    for (let i = 0; i < 7; i++) { const l = pts[addDays(week, i)]; if (l && l.length) { sum += dayPoints(l); days++; } }
    return { sum, days };
  }
  // Adds one finished activity. `score` runs from 0 to 1; `value` is what the graphs show, such as the longest path.
  // The latest 600 results are kept as they are. Of the days before that, the best result of each place stays,
  // so the graphs reach back for years while the save stays small.
  function shorten(log) {
    if (log.length <= 600) return log;
    const best = new Map(); log.slice(0, -600).forEach((e) => { const k = e[0] + e[1], o = best.get(k); if (!o || e[3] > o[3] || (e[3] === o[3] && e[2] > o[2])) best.set(k, e); });
    return [...best.values(), ...log.slice(-600)];
  }
  function addResult(st, today, kind, score, value) {
    const had = st.top[kind], record = had !== undefined && value > had, points = pointsFor(score, record);
    st.top[kind] = had === undefined ? value : Math.max(had, value);
    st.log.push([today, kind, Math.round(Math.max(0, Math.min(1, score)) * 100), value]); st.log = shorten(st.log);
    (st.pts[today] = st.pts[today] || []).push(points);
    const old = addDays(today, -120); Object.keys(st.pts).forEach((d) => { if (d < old) delete st.pts[d]; });
    return { points, record };
  }
  // ---------- Levels: each visit lights one to three lanterns, five lanterns make a level, and a level is never lost ----------
  const STRING = 5, lanterns = (score) => 1 + (score >= 0.5) + (score >= 0.85);
  const levelOf = (n) => ({ level: 1 + Math.floor((n || 0) / STRING), lit: (n || 0) % STRING });
  // Games saved before there were levels start with the lanterns of their earlier visits.
  function glowFrom(log) { const g = {}; (log || []).forEach(([, k, s]) => { g[k] = (g[k] || 0) + lanterns(s / 100); }); return g; }
  function shine(st, kind, score) {
    const from = st.glow[kind] || 0, more = lanterns(score); st.glow[kind] = from + more;
    return { from, more, before: levelOf(from), after: levelOf(from + more) };
  }
  // What the rest of the family may see of a player. Check-up results only join if the player said so.
  const KINDS = ['green', 'market', 'dock', 'bell', 'inn', 'lookout'];
  // Two places open once they are built.
  const opened = (st, kind) => !['bell', 'lookout'].includes(kind) || (st.built || []).includes(kind);
  function card(st, today) {
    const weeks = {}, best = {}, check = {}, now = weekOf(today);
    for (let i = 0; i < 8; i++) { const w = addDays(now, -7 * i), p = weekPoints(st.pts || {}, w); if (p.days) weeks[w] = [p.sum, p.days]; }
    [now, addDays(now, -7)].forEach((w) => { const end = addDays(w, 7), b = {}; (st.log || []).forEach(([d, k, , v]) => { if (d >= w && d < end) b[k] = Math.max(b[k] || 0, v); }); if (Object.keys(b).length) best[w] = b; });
    if (st.shareCheck) ['en', 'he'].forEach((l) => { const s = mine(st.sessions, l), e = s[s.length - 1]; if (s.length > 1) check[l] = { heard: e.heard, seen: e.seen, hold: e.hold, faces: e.faces }; });
    return { weeks, best, check };
  }
  // Who did best in each place this week. A tie names everyone in it.
  const champions = (cards, week) => KINDS.map((kind) => {
    const all = cards.map((c) => [c.name, ((c.best || {})[week] || {})[kind] || 0]), value = Math.max(0, ...all.map((x) => x[1]));
    return { kind, value, names: value ? all.filter((x) => x[1] === value).map((x) => x[0]) : [] };
  }).filter((x) => x.value);
  // People with the same points share a place.
  function ranking(cards, week) {
    const rows = cards.map((c) => ({ id: c.id, name: c.name, points: ((c.weeks || {})[week] || [0, 0])[0], days: ((c.weeks || {})[week] || [0, 0])[1] })).sort((a, b) => b.points - a.points || (a.name < b.name ? -1 : 1));
    rows.forEach((r, i) => { r.place = i && rows[i - 1].points === r.points ? rows[i - 1].place : i + 1; });
    return { rows, total: rows.reduce((a, r) => a + r.points, 0), goal: Math.max(1, rows.length) * EACH };
  }

  // Two copies of one player's game, from two devices: the newer one wins, but no check-up, result or point is ever dropped.
  function merge(a, b) {
    if (!a || !b) return a || b;
    // After "Start over" or a restored backup, the older game does not come back.
    if ((a.born || 0) !== (b.born || 0)) return (a.born || 0) > (b.born || 0) ? a : b;
    const [x, y] = (a.at || 0) >= (b.at || 0) ? [a, b] : [b, a], out = Object.assign({}, y, x);
    const join = (p, q, key) => { const seen = new Set(p.map(key)); return p.concat(q.filter((e) => !seen.has(key(e)))); };
    out.sessions = join(x.sessions || [], y.sessions || [], (s) => s.date + (s.lang || 'en')).sort((p, q) => (p.date < q.date ? -1 : p.date > q.date ? 1 : 0));
    out.log = join(x.log || [], y.log || [], (e) => JSON.stringify(e)).sort((p, q) => (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0)); out.log = shorten(out.log);
    out.pts = Object.assign({}, y.pts); Object.entries(x.pts || {}).forEach(([d, l]) => { if (!out.pts[d] || l.length >= out.pts[d].length) out.pts[d] = l; });
    out.top = Object.assign({}, y.top, x.top); Object.entries(y.top || {}).forEach(([k, v]) => { out.top[k] = Math.max(v, out.top[k]); });
    const g = x.glow || glowFrom(x.log), h = y.glow || glowFrom(y.log); out.glow = Object.assign({}, h, g); Object.keys(h).forEach((k) => { out.glow[k] = Math.max(h[k], out.glow[k]); });
    // Of each thing to remember, the copy that saw it last is right.
    out.keep = Object.assign({}, y.keep, x.keep); Object.entries(y.keep || {}).forEach(([k, v]) => { if (v[1] > out.keep[k][1]) out.keep[k] = v; });
    out.kept = join(x.kept || [], y.kept || [], (e) => JSON.stringify(e)).sort((p, q) => (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0));
    out.tellings = join(x.tellings || [], y.tellings || [], (e) => JSON.stringify(e)).sort((p, q) => (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0));
    out.met = [...new Set([...(x.met || []), ...(y.met || [])])]; out.faces = [...new Set([...(x.faces || []), ...(y.faces || [])])]; out.built = [...new Set([...(x.built || []), ...(y.built || [])])];
    return out;
  }
  // A game saved by any earlier version, made ready for this one. It only adds: nothing a player has done is taken out,
  // and parts this version does not know stay in, in case a newer one wrote them.
  function upgrade(old, fresh) {
    const o = Object.assign({}, fresh, old), kind = (x) => (Array.isArray(x) ? 'list' : x === null ? 'null' : typeof x);
    Object.keys(fresh).forEach((k) => { if (fresh[k] !== null && kind(o[k]) !== kind(fresh[k])) o[k] = fresh[k]; });
    o.lv = Object.assign({}, fresh.lv, o.lv); o.glow = o.glow || glowFrom(o.log); return o;
  }
  // The copy from before an update goes back in if the game has lost something since. After "Start over" it stays out.
  function rescue(now, before) {
    if (!before || !now || (now.born || 0) !== (before.born || 0)) return now;
    const n = (x) => (x || []).length, less = n(now.sessions) < n(before.sessions) || n(now.met) < n(before.met) || n(now.built) < n(before.built) || (!n(now.log) && n(before.log));
    return less ? merge(now, before) : now;
  }
  // The best result of each day, for the graphs.
  function daily(log, kind) {
    const by = {}; log.filter((e) => e[1] === kind).forEach(([d, , , n]) => { by[d] = Math.max(by[d] === undefined ? -1 : by[d], n); });
    return Object.keys(by).sort().map((d) => [d, by[d]]);
  }

  // ---------- Tips from a player's own results, most useful first ----------
  function tips(st, lang, today) {
    const out = [], list = mine(st.sessions, lang), s = list[list.length - 1], rate = (k) => { const p = (st.practice || {})[k] || [0, 0]; return p[1] >= 12 ? p[0] / p[1] : null; };
    const pair = (a, b) => { const p = [a, b].map((k) => (st.practice || {})[k] || [0, 0]); const h = p[0][0] + p[1][0], n = p[0][1] + p[1][1]; return n >= 24 ? h / n : null; };
    if (!s) out.push(['baseline']);
    if (s) {
      if (ok(s.heard) && ok(s.seen) && s.seen - s.heard >= 1) out.push(['groups']);
      if (ok(s.heard) && ok(s.seen) && s.heard - s.seen >= 1) out.push(['shape']);
      if (ok(s.hold) && s.hold < 12) out.push(['fade', Math.max(2, Math.round(s.hold))]);
      if (ok(s.faces) && s.faces <= 4) out.push(['faces', s.faces]);
    }
    const r = pair('nameRead', 'taleRead'), h = pair('nameHeard', 'taleHeard');
    if (r !== null && h !== null && r - h >= 0.15) out.push(['listen']);
    if (r !== null && h !== null && h - r >= 0.15) out.push(['aloud']);
    const tale = [rate('taleRead'), rate('taleHeard')].filter((x) => x !== null); if (tale.length && Math.min(...tale) < 0.65) out.push(['picture']);
    if (rate('orders') !== null && rate('orders') < 0.55) out.push(['orders']);
    const log = st.log || [], kinds = ['green', 'market', 'dock', 'inn', 'bell', 'lookout'].filter((k) => opened(st, k)), week = addDays(today, -7);
    const missing = kinds.filter((k) => !log.some((e) => e[1] === k && e[0] >= week)); if (log.length >= 6 && missing.length) out.push(['variety', missing[0]]);
    const days = new Set(log.filter((e) => e[0] >= week).map((e) => e[0])).size; if (log.length && days < 3) out.push(['often']);
    out.push(['names'], ['rest']);
    return out.slice(0, 3);
  }

  const PRE = 'ISLE1.';
  const pack = (o) => PRE + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  function unpack(s) {
    try {
      s = String(s).trim();
      if (!s.startsWith(PRE)) return null;
      const o = JSON.parse(decodeURIComponent(escape(atob(s.slice(PRE.length)))));
      return o && o.v === 1 && Array.isArray(o.sessions) ? o : null;
    } catch (e) { return null; }
  }

  // How rich a telling was, in lanterns from 0 to 5, and its place among the player's own earlier ones.
  const telling = (list, share) => ({ lamps: share <= 0 ? 0 : 1 + [0.2, 0.45, 0.65, 0.85].filter((x) => share >= x).length, place: 1 + list.filter((e) => e[2] > share + 0.005).length, of: list.length + 1 });

  // ---------- Reminders ----------
  // The first day a reminder rings: today if the time is still ahead, and on one of the chosen days (0 is Sunday).
  function firstDay(today, clock, time, on) {
    for (let i = time > clock ? 0 : 1; ; i++) {
      const day = addDays(today, i), [y, m, d] = day.split('-').map(Number); if (!on || on.includes(new Date(y, m - 1, d).getDay())) return day;
    }
  }
  const rule = (e) => (e.once ? '' : e.on ? 'RRULE:FREQ=WEEKLY;BYDAY=' + e.on.map((d) => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][d]).join(',') : 'RRULE:FREQ=DAILY');
  // Without a time zone, so it rings at that hour wherever the phone is.
  const span = (e) => {
    const [y, m, d] = e.day.split('-').map(Number), [h, n] = e.time.split(':').map(Number);
    return [0, 15].map((more) => { const t = new Date(y, m - 1, d, h, n + more); return dayKey(t).replace(/-/g, '') + 'T' + two(t.getHours()) + two(t.getMinutes()) + '00'; });
  };
  const body = (e) => [e.text, e.url].filter(Boolean).join('\n');
  // A calendar file (RFC 5545). Long lines are folded at 75 bytes, never inside a letter.
  function calendar(e) {
    const [from, to] = span(e), safe = (t) => t.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), size = (c) => new TextEncoder().encode(c).length;
    const fold = (line) => { let out = '', n = 0; for (const c of line) { if (n + size(c) > 74) { out += '\r\n '; n = 1; } out += c; n += size(c); } return out; };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lantern Isle//Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${e.uid}-${from}@lantern-isle`,
      'DTSTAMP:' + e.stamp.toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART:' + from, 'DTEND:' + to, rule(e), 'SUMMARY:' + safe(e.title), 'DESCRIPTION:' + safe(body(e)), e.url ? 'URL:' + e.url : '', 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + safe(e.title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).map(fold).join('\r\n') + '\r\n';
  }
  const googleLink = (e) => 'https://calendar.google.com/calendar/render?action=TEMPLATE' + Object.entries({ text: e.title, dates: span(e).join('/'), details: body(e), recur: rule(e) }).filter(([, v]) => v).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('');

  const Core = { GOODS, PLACES, rng, shuffle, digits, path, staircase, meanSpan, positionScore, holdTime, median, dayKey, addDays,
    schedule, baseline, verdicts, MEASURES, greet, cardGame, orders, pay, UNSURE, addCoins, level, STRING, lanterns, levelOf, glowFrom, shine, pack, unpack,
    heardName, heardOrder, heardUnsure, heardFacts, mine, TOP, RECORD, EACH, weekOf, pointsFor, dayPoints, weekPoints, addResult, card, champions, KINDS, ranking, merge, shorten, GAPS, plant, due, recall, stays, months, gives, AGES, NORM, inAge, lately, LOOKS, quick, opened, upgrade, rescue, daily, tips, telling, firstDay, calendar, googleLink };
  root.Core = Core;
  if (typeof module !== 'undefined' && module.exports) module.exports = Core;
})(typeof window !== 'undefined' ? window : globalThis);
