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
  // The two sessions that make the start of a measure, and the ones after them. The first session is a warm-up.
  // Until version 2026-12-26 b the check-up showed drawn faces. Realistic ones (`photos`) are another test, so someone who has done
  // both gets a new start for this one measure, and only faces of the kind shown last are compared.
  const sameFaces = (sessions) => { const l = sessions[sessions.length - 1]; return l ? sessions.filter((s) => !!s.photos === !!l.photos) : []; };
  function parts(sessions, k) {
    const all = sessions.slice(1), own = k === 'faces' ? sameFaces(all) : all, fresh = own.length < all.length;
    return { start: fresh && own.length < 2 ? [] : own.slice(0, 2), later: fresh && own.length < 2 ? own : own.slice(2), fresh, begins: fresh && own.length < 3 };
  }
  function baseline(sessions) {
    if (sessions.length < 3) return null;
    const out = { dev: sessions[2].dev };
    Object.keys(MEASURES).forEach((k) => {
      const v = parts(sessions, k).start.map((s) => s[k]).filter(ok);
      out[k] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    });
    return out;
  }
  function verdicts(sessions) {
    const base = baseline(sessions), out = {};
    if (!base) return null;
    Object.keys(MEASURES).forEach((k) => {
      const { later, begins } = parts(sessions, k), m = MEASURES[k], b = base[k], last = begins ? sessions[sessions.length - 1] : later[later.length - 1], prev = later[later.length - 2];
      const now = last && ok(last[k]) ? last[k] : null;
      const r = { base: b, now, verdict: 'none' };
      out[k] = r; if (begins && now !== null) { r.verdict = 'start'; return; }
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

  // ---------- Who to meet in a check-up ----------
  // Four women and four men, always with the same mix of ages, so that every check-up is as hard as the last one. People who have not been
  // there for the longest time come first, and people who look less alike. `seen` are the pictures of earlier check-ups, oldest first.
  const AGES8 = { w: 'ymmo', m: 'ymoo' };
  function strangers(list, seen, r) {
    const people = shuffle(list, r).map((x) => { const id = x.slice(0, 3); return { id, kind: x[3], ages: x.slice(5), last: Math.floor(seen.map((s) => s.slice(0, 3)).lastIndexOf(id) / 8) }; });
    const orders = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => orders(l.filter((_, j) => j !== i)).map((o) => [x, ...o])));
    const four = (sex) => {
      const pool = people.filter((p) => p.id[0] === sex), out = [];
      while (out.length < 4) { const first = Math.min(...pool.map((p) => p.last)), next = pool.filter((p) => p.last === first), p = next.find((x) => !out.some((o) => o.kind === x.kind)) || next[0]; out.push(p); pool.splice(pool.indexOf(p), 1); }
      const cost = (o) => o.reduce((a, age, i) => a + (out[i].ages.includes(age) ? (seen.lastIndexOf(out[i].id + age) + 1) : 1e6), 0);
      const best = shuffle(orders([...AGES8[sex]]), r).sort((a, b) => cost(a) - cost(b))[0]; return out.map((p, i) => p.id + best[i]);
    };
    return shuffle([...four('w'), ...four('m')], r);
  }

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
  // `lo` to `hi` is where about two in three people of that age are. The studies tested ages 18 to 82, so past 90 nothing changes.
  function usual(kind, age) { const n = NORM[kind], mid = n.mean + n.slope * (Math.max(18, Math.min(90, age)) - n.at); return { mid, lo: mid - n.sd, hi: mid + n.sd }; }
  // `below` is how many in ten hold fewer. The age is a number, or one of the groups that earlier versions asked for.
  function inAge(kind, value, age) {
    const u = usual(kind, AGES[age] || age), z = (value - u.mid) / NORM[kind].sd;
    return Object.assign(u, { side: z < -1 ? -1 : z > 1 ? 1 : 0, below: Math.max(1, Math.min(9, Math.round(share(z) * 10))) });
  }
  // The player's age today. It is kept as it was typed, with the day, so it grows by itself.
  const ageNow = (st, today) => (st.years ? st.years + Math.floor(Math.max(0, daysFrom(st.yearsOn || today, today)) / 365.25) : AGES[st.age] || null);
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
    if (st.shareCheck) ['en', 'he'].forEach((l) => { const s = mine(st.sessions, l), e = s[s.length - 1]; if (s.length > 1) check[l] = Object.assign({ heard: e.heard, seen: e.seen, hold: e.hold, faces: e.faces }, e.photos ? { photos: 1 } : {}); });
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
    out.tens = join(x.tens || [], y.tens || [], (e) => e[0] + e[1]).sort((p, q) => (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0));
    out.plans = join(x.plans || [], y.plans || [], (e) => e.on).sort((p, q) => (p.on < q.on ? -1 : p.on > q.on ? 1 : 0));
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

  // ---------- How each place is going, measured against one goal for everyone ----------
  // The goals are the game's own, not taken from studies: names and stories in percent, orders, lanterns and bells in how many, looks in steps of LOOKS.
  const GOALS = { green: 75, inn: 75, market: 4, dock: 5, bell: 5, lookout: 7 }, MOVE = { green: 12, inn: 12, market: 0.75, dock: 0.75, bell: 0.75, lookout: 1.5 };
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  // `now` is the average of the last four visits, `was` that of the four before them.
  function skill(log, kind) {
    const v = log.filter((e) => e[1] === kind).map((e) => e[3]), goal = GOALS[kind]; if (!v.length) return { kind, goal, n: 0, state: 'new', now: 0, part: 0, trend: 0 };
    const now = mean(v.slice(-4)), old = v.slice(-8, -4), was = old.length > 1 ? mean(old) : null, part = now / goal;
    return { kind, goal, n: v.length, now, was, part, state: v.length < 2 ? 'early' : part >= 1 ? 'strong' : part >= 0.7 ? 'near' : 'work', trend: was === null || Math.abs(now - was) < MOVE[kind] ? 0 : Math.sign(now - was) };
  }

  // ---------- The plan: which days, which places, and why. Worked out from the results up to yesterday, so today's list stays put ----------
  const dow = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };
  // The days this week on which the player did something.
  const active = (st, from, to) => new Set([...(st.log || []).map((e) => e[0]), ...(st.sessions || []).map((s) => s.date)].filter((d) => d >= from && d <= to));
  // st.plans holds every plan the player made; the last one counts. { on, to: first and last day, want: the places behind the chosen goals, days }
  const lastPlan = (st) => (st.plans || [])[(st.plans || []).length - 1] || null;
  const planOn = (st, today) => { const p = lastPlan(st); return p && p.on <= today && today <= p.to ? p : null; };
  // A plan counts its own weeks, from the day it began. Without one, a week starts on Sunday.
  const weekFrom = (st, today) => { const p = planOn(st, today); return p ? addDays(p.on, 7 * Math.floor(daysFrom(p.on, today) / 7)) : weekOf(today); };
  // How much each place is needed, and the reason that is shown to the player.
  function needs(st, lang, today) {
    const log = st.log.filter((e) => e[0] < today), s = mine(st.sessions, lang).filter((x) => x.date < today).pop(), out = {}, last = {}; log.forEach(([d, k]) => { last[k] = d; });
    KINDS.forEach((k) => {
      const x = skill(log, k), away = last[k] ? daysFrom(last[k], today) : null;
      out[k] = Object.assign(x, { last: last[k] || null, weight: { new: 3, early: 2.5, work: 3, near: 2, strong: 1 }[x.state], why: away > 7 && x.state !== 'work' ? ['away', away] : [x.state] });
    });
    // A weak spot in the last check-up calls for the place that practices it.
    const more = (k, ...why) => { out[k].weight++; if (['early', 'near', 'strong'].includes(out[k].why[0])) out[k].why = why; };
    if (s) {
      if (ok(s.faces) && s.faces <= 4) more('green', 'faces', s.faces);
      if (ok(s.hold) && s.hold < 10) more('market', 'hold', Math.max(2, Math.round(s.hold)));
      if (ok(s.heard) && ok(s.seen) && s.seen - s.heard >= 1) more('bell', 'ear');
      if (ok(s.heard) && ok(s.seen) && s.heard - s.seen >= 1) more('dock', 'eye');
    }
    // What the player chose comes first.
    const plan = planOn(st, today); if (plan) plan.want.forEach((k) => { if (out[k]) { out[k].weight += 2; out[k].chosen = true; } });
    return out;
  }
  // Two places for the ears and two for the eyes: one day should have some of each.
  const PAIR = { market: 'bell', bell: 'market', dock: 'lookout', lookout: 'dock' }, VISITS = 3;
  // The next `n` days, today first. `days` are the practice days, 0 for Sunday. `rest` marks a day without practice.
  function ahead(st, lang, today, days, n) {
    const need = needs(st, lang, today), open = KINDS.filter((k) => opened(st, k)), before = addDays(today, -1), start = weekFrom(st, today), last = {}, out = [];
    KINDS.forEach((k) => { if (need[k].last) last[k] = need[k].last; });
    const held = mine(st.sessions, lang).filter((s) => s.date < today).map((s) => ({ date: s.date })), did = [...new Set((st.innOn === today ? ['inn'] : []).concat(st.log.filter((e) => e[0] === today).map((e) => e[1])))].filter((k) => KINDS.includes(k));
    // Practice days of this week that went by without a visit: another day can stand in for them.
    const owed = Array.from({ length: Math.max(0, daysFrom(start, today)) }, (_, i) => addDays(start, i)).filter((d) => days.includes(dow(d))).length - active(st, start, before).size;
    const fresh = !st.log.some((e) => e[0] < today) && !st.sessions.some((s) => s.date < today);
    for (let i = 0; i < n; i++) {
      const day = addDays(today, i), rest = !days.includes(dow(day)) && !(i === 0 && (fresh || owed > 0)), due = schedule(held, day), light = due.open && !(i === 0 && st.putoff === today), picks = i ? [] : did.slice(), size = Math.max(picks.length, light ? 1 : VISITS);
      const worth = (k) => need[k].weight * (last[k] ? Math.min(14, daysFrom(last[k], day)) : 14) * (picks.includes(PAIR[k]) ? 0.6 : 1);
      // Nobody can ask for anything before the villagers have been met.
      if (!i && !need.green.last && !picks.includes('green')) picks.push('green');
      while (picks.length < Math.min(size, open.length)) picks.push(open.filter((k) => !picks.includes(k)).sort((a, b) => worth(b) - worth(a) || open.indexOf(a) - open.indexOf(b))[0]);
      // The story comes early, so that it has to last until the evening. Then whatever is needed most, while the mind is fresh.
      const rank = (k) => (did.includes(k) && !i ? 100 - did.indexOf(k) : k === 'green' && !need.green.last && !i ? 50 : k === 'inn' ? 40 : need[k].weight), kinds = picks.sort((a, b) => rank(b) - rank(a));
      out.push({ day, rest, light, n: due.n, first: due.n === 1, kinds });
      if (!rest || (!i && did.length)) { kinds.forEach((k) => { last[k] = day; }); if (light) held.push({ date: day }); }
    }
    return { days: out, need, did };
  }
  // This week so far: days with practice, out of the days planned.
  const weekDone = (st, today, days) => ({ done: active(st, weekFrom(st, today), today).size, of: days.length });
  // The check-ups to come if the player keeps to these days: [{ day, n }], where 1 to 3 are the baseline.
  function checks(st, lang, from, days, until) {
    const held = mine(st.sessions, lang).map((s) => ({ date: s.date })), out = [];
    for (let d = from; d <= until; d = addDays(d, 1)) { if (d !== from && !days.includes(dow(d))) continue; const x = schedule(held, d); if (x.open) { held.push({ date: d }); out.push({ day: d, n: x.n }); } }
    return out;
  }
  // A plan runs for about 1, 2 or 3 months and ends on the day of a check-up, so the end shows what has changed.
  const planEnd = (st, lang, on, months, days) => checks(st, lang, on, days, addDays(on, 28 * months + 70)).find((x) => x.n > 3 && x.day >= addDays(on, 28 * months - 3)).day;
  // The whole plan as a timeline: each week with its days and check-ups, and each goal from where it began to where it should get.
  const LIMIT = { green: 100, inn: 100, market: 7, dock: 9, bell: 9, lookout: 12 };
  function course(st, lang, today, p) {
    const n = Math.floor(daysFrom(p.on, p.to) / 7) + 1, past = mine(st.sessions, lang).filter((s) => s.date >= p.on && s.date <= p.to).map((s) => s.date), next = today <= p.to ? checks(st, lang, today, p.days, p.to).map((x) => x.day) : [];
    const weeks = Array.from({ length: n }, (_, i) => {
      const from = addDays(p.on, 7 * i), end = addDays(from, 6), to = end > p.to ? p.to : end, inside = (d) => d >= from && d <= to; let of = 0; for (let d = from; d <= to; d = addDays(d, 1)) of += p.days.includes(dow(d));
      return { from, to, of: Math.max(1, of), done: active(st, from, to).size, light: past.some(inside) || next.some(inside), lit: past.some(inside), now: inside(today), over: to < today };
    });
    const goals = p.want.map((kind) => {
      const all = st.log.filter((e) => e[1] === kind), old = all.filter((e) => e[0] < p.on).map((e) => e[3]).slice(-4), own = all.filter((e) => e[0] >= p.on && e[0] <= p.to).map((e) => e[3]), from = old.length ? mean(old) : own.length ? mean(own.slice(0, 2)) : null;
      const now = own.length ? mean(own.slice(-4)) : from, target = from === null || from < GOALS[kind] ? GOALS[kind] : Math.min(LIMIT[kind], from + MOVE[kind]);
      return { kind, from, now, target, visits: own.length, part: now === null ? 0 : now >= target ? 1 : Math.max(0, (now - from) / (target - from)), reached: own.length > 1 && now >= target };
    });
    return { weeks, goals, week: weeks.findIndex((w) => w.now), done: weeks.reduce((a, w) => a + Math.min(w.done, w.of), 0), of: weeks.reduce((a, w) => a + w.of, 0) };
  }
  // The start test and the end test of a plan. The start is the average of the two check-ups before it, or of the baseline if the plan began with it.
  // The end is the first check-up in the plan's last week or after it. A change counts only if it is larger than the ups and downs of a test.
  function tests(st, lang, p) {
    const list = mine(st.sessions, lang), old = list.filter((s, i) => s.date < p.on || (i > 2 && s.date === p.on)), first = old.length > 2 ? old.slice(1).slice(-2) : list.slice(1, 3), end = list.slice(3).find((s) => s.date > p.on && s.date >= addDays(p.to, -6)) || null, ready = list.length > 2, kind = end || first[first.length - 1];
    const rows = Object.keys(MEASURES).map((k) => {
      const v = first.filter((s) => (k !== 'ans' || !end || s.dev === end.dev) && (k !== 'faces' || !!s.photos === !!kind.photos)).map((s) => s[k]).filter(ok), from = ready && v.length ? mean(v) : null, now = end && ok(end[k]) ? end[k] : null, d = from !== null && now !== null ? (now - from) * MEASURES[k].better : null;
      return { k, from, now, side: d === null ? null : Math.abs(d) + 1e-9 < MEASURES[k].step(from) ? 0 : Math.sign(d) };
    });
    return { ready, end, rows };
  }

  // ---------- Ten words: shown when a session starts and asked for when it ends ----------
  // A word is a number: its group times 100, plus its place in the group. Ten to remember, two from each of five groups, hide among
  // twenty others from the same groups. `old` are the words of earlier sessions, oldest first: groups and words used lately wait their turn.
  function tenWords(sizes, old, r) {
    const when = (id) => old.lastIndexOf(id), lately = (c) => Math.max(-1, ...sizes[c].map((i) => when(c * 100 + i)));
    const groups = shuffle(sizes.map((_, c) => c), r).sort((a, b) => lately(a) - lately(b)).slice(0, 5), words = [], all = [];
    const two = groups.map((c) => shuffle(sizes[c], r).map((i) => c * 100 + i).sort((a, b) => when(a) - when(b)));
    two.forEach((l) => all.push(...l.slice(0, 6))); [0, 1].forEach((n) => shuffle(two, r).forEach((l) => words.push(l[n]))); return { words, all };
  }
  // What counts: the words found, less any that were never on the list, so that guessing gains nothing.
  const tenScore = (words, picked) => { const hits = picked.filter((x) => words.includes(x)).length, wrong = picked.length - hits; return { hits, wrong, kept: Math.max(0, hits - wrong) }; };
  // Every session so far in this language, and the player's own start: the average of the first three.
  function tens(st, lang) {
    const list = (st.tens || []).filter((e) => e[1] === lang).map(([day, , guess, hits, wrong]) => ({ day, guess, hits, wrong, kept: Math.max(0, hits - wrong) })), k = list.map((x) => x.kept);
    return { list, start: k.length > 2 ? mean(k.slice(0, 3)) : null, now: k.length > 5 ? mean(k.slice(-3)) : null };
  }

  // The strongest place and the one with the most to gain, once there are two or more to compare.
  function ends(st) {
    const l = KINDS.filter((k) => opened(st, k)).map((k) => skill(st.log, k)).filter((x) => x.n > 1).sort((a, b) => b.part - a.part);
    return l.length > 1 ? { best: l[0], least: l[l.length - 1] } : null;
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
  // The times to offer after a day of practice: the half hour the player came at today, and a morning or an evening one that is not close to it.
  function moments(clock) {
    const [h, m] = clock.split(':').map(Number), same = two(h) + ':' + (m < 30 ? '00' : '30'), at = h * 60 + (m < 30 ? 0 : 30);
    return [['same', same]].concat([['morning', '09:00', 540], ['evening', '18:00', 1080]].filter((x) => Math.abs(x[2] - at) >= 120).map((x) => x.slice(0, 2)));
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
    schedule, baseline, verdicts, sameFaces, strangers, MEASURES, greet, cardGame, orders, pay, UNSURE, addCoins, level, STRING, lanterns, levelOf, glowFrom, shine, pack, unpack,
    heardName, heardOrder, heardUnsure, heardFacts, mine, TOP, RECORD, EACH, weekOf, pointsFor, dayPoints, weekPoints, addResult, card, champions, KINDS, ranking, merge, shorten, GAPS, plant, due, recall, stays, months, gives, AGES, NORM, usual, inAge, ageNow, GOALS, skill, needs, ahead, weekDone, ends, lastPlan, planOn, planEnd, checks, course, tests, tenWords, tenScore, tens, lately, LOOKS, quick, opened, upgrade, rescue, daily, tips, telling, firstDay, moments, calendar, googleLink };
  root.Core = Core;
  if (typeof module !== 'undefined' && module.exports) module.exports = Core;
})(typeof window !== 'undefined' ? window : globalThis);
