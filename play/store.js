// Players and their saved games. One of three places keeps them:
//   home    the computer that runs host.py, so everyone on the Wi-Fi has the same list of players
//   claude  the private storage of whoever is signed in, on the claude.ai link
//   device  this browser only
// Wherever that is, a copy also stays in this browser, so a lost connection loses nothing.
const Store = (() => {
  // These names stay the same in every version. A changed name would leave people's games behind.
  const OLD = 'lantern-isle-v1', BUILD = '2026-12-25', before = (id) => OLD + ':' + id + ':before', WHO = 'lantern-isle-who', LIST = 'lantern-isle-players', copy = (id) => OLD + ':' + id;
  const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const drop = (k) => { try { localStorage.removeItem(k); } catch (e) { /* nothing to remove */ } };
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new No('offline')), ms))]);
  class No extends Error { constructor(code, more) { super(code); this.code = code; Object.assign(this, more); } }
  const plain = (o) => JSON.parse(JSON.stringify(o));
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

  // ---------- The three places. push() gives back another device's copy if there is a newer one ----------
  const home = {
    async ask(what, body) {
      let r; try { r = await within(fetch('api/' + what, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }), 8000); } catch (e) { throw new No('offline'); }
      const o = await r.json().catch(() => ({})); if (!r.ok) throw new No(o.error || 'offline', { seconds: o.seconds, rev: o.rev, state: o.state }); return o;
    },
    list: async () => (await home.ask('players')).players,
    create: (name, state, card, pin) => home.ask('create', { name, state, card, pin }),
    open: (id, pin) => home.ask('open', { id, pin }),
    async push(w, state, card) {
      try { w.rev = (await home.ask('save', { id: w.id, token: w.token, rev: w.rev, state, card })).rev; return null; }
      catch (e) { if (e.code !== 'newer') throw e; w.rev = e.rev; return e.state; }
    },
    remove: (w) => home.ask('remove', { id: w.id, token: w.token }),
    board: async (w) => (await home.ask('board', { id: w.id, token: w.token })).cards,
  };
  let db = null, mine = '';
  const claude = {
    async all() {
      const s = await within(db.collection(mine).get(), 10000);
      // An empty answer from the browser's own cache does not mean that nothing is stored.
      if (!s.docs.length && s.metadata && s.metadata.fromCache) throw new No('offline');
      return s.docs.map((d) => d.data()).filter((d) => d && d.id && d.name && d.state).sort((a, b) => (a.id < b.id ? -1 : 1));
    },
    list: async () => (await claude.all()).map((d) => ({ id: d.id, name: d.name })),
    async create(name, state, card) {
      if ((await claude.all()).some((d) => same(d.name, name))) throw new No('name_taken');
      const id = newId(), rev = newId(); await within(db.doc(mine + '/' + id).set(plain({ id, name, rev, state, card })), 10000); return { id, name, rev };
    },
    async open(id) { const s = await within(db.doc(mine + '/' + id).get(), 10000); if (!s.exists) throw new No(s.metadata && s.metadata.fromCache ? 'offline' : 'no_player'); return plain(s.data()); },
    async push(w, state, card) {
      const now = await claude.open(w.id); if (now.rev !== w.rev) { w.rev = now.rev; return now.state; }
      const rev = newId(); await within(db.doc(mine + '/' + w.id).set(plain({ id: w.id, name: w.name, rev, state, card })), 10000); w.rev = rev; return null;
    },
    remove: (w) => within(db.doc(mine + '/' + w.id).delete(), 10000),
    board: async () => (await claude.all()).filter((d) => d.card).map((d) => Object.assign({}, d.card, { id: d.id, name: d.name })),
  };
  const device = {
    list: async () => (get(LIST) || []).map((p) => ({ id: p.id, name: p.name })),
    async create(name, state) {
      if ((get(LIST) || []).some((p) => same(p.name, name))) throw new No('name_taken');
      const id = newId(); if (!put(copy(id), { state })) throw new No('blocked'); return { id, name };
    },
    async open(id) { const p = (get(LIST) || []).find((x) => x.id === id), c = get(copy(id)); if (!p || !c) throw new No('no_player'); return { id, name: p.name, state: c.state }; },
    push: async () => null, remove: async () => {},
    board: async () => (get(LIST) || []).map((p) => [p, get(copy(p.id))]).filter(([, c]) => c && c.state.share).map(([p, c]) => Object.assign(Core.card(c.state, Core.dayKey(new Date())), { id: p.id, name: p.name })),
  };

  let place = device, who = null, state = null, timer = 0, sending = null;
  const X = {
    kind: 'device', trouble: '', stored: true, onmerge() {},
    get who() { return who; }, get last() { return get(WHO); },
    get old() { const o = get(OLD); return o && o.v === 1 && o.welcomed ? o : null; },
    oldTaken() { put(OLD + ':before-players', get(OLD)); drop(OLD); },
    async init() {
      if (window.claude && window.claude.use) {
        try {
          const [d, u] = await within(Promise.all([window.claude.use('db'), window.claude.use('user')]), 12000), id = d && u && (await u.id());
          if (id) { db = d; mine = 'data/users/' + id; place = claude; X.kind = 'claude'; }
        } catch (e) { /* no storage here: this browser keeps the players */ }
      } else if (/^http:$/.test(location.protocol)) {
        try { await home.list(); place = home; X.kind = 'home'; } catch (e) { /* an ordinary web server */ }
      }
    },
    list: () => place.list(),
    // If the players cannot be reached, the ones used on this device before can still play.
    offline() { place = device; X.kind = 'device'; },
    async create(name, st, pin) {
      const w = await place.create(name, st, st.share ? Core.card(st, Core.dayKey(new Date())) : null, pin); enter(w, st, !!pin); return st;
    },
    async open(id, pin) {
      const o = await place.open(id, pin), c = get(copy(id));
      // Changes that never reached the shared place are joined in now.
      let st = c && c.dirty && c.state ? Core.merge(c.state, o.state) : o.state; const b = get(before(id)); st = Core.rescue(st, b && b.state);
      // The first time a new version opens a game, the game is put aside as it was.
      if (st.build !== BUILD) { if (b) drop(before(id)); put(before(id), { date: Core.dayKey(new Date()), build: st.build || '', state: st }); }
      enter(o, st, !!pin); return st;
    },
    // Called after every change in the game.
    save(st) {
      if (!who) return; state = st; st.at = Date.now(); st.build = BUILD;
      X.stored = put(copy(who.id), { dirty: place !== device, state: st });
      if (place !== device) { clearTimeout(timer); timer = setTimeout(X.push, 1500); }
    },
    async push() {
      clearTimeout(timer); if (!who || !state || place === device) return; if (sending) { await sending; if (!who || !(get(copy(who.id)) || {}).dirty) return; }
      const w = who, st = state;
      sending = (async () => {
        try {
          for (let i = 0; i < 3; i++) {
            const at = st.at, other = await place.push(w, st, st.share ? Core.card(st, Core.dayKey(new Date())) : null);
            if (other) { X.onmerge(Core.merge(st, other)); continue; }
            if (st.at === at && who === w) put(copy(w.id), { dirty: false, state: st });
            break;
          }
          X.trouble = '';
        } catch (e) { X.trouble = e.code || 'offline'; if (X.trouble === 'offline' && who === w) timer = setTimeout(X.push, 20000); }
      })();
      await sending; sending = null;
    },
    async board() { return who ? place.board(who) : []; },
    async pin(p) { who.token = (await home.ask('pin', { id: who.id, token: who.token, pin: p })).token; put(WHO, { id: who.id, name: who.name, pin: !!p }); },
    // After "Start over" the old game is really gone from this device.
    forget() { if (who) drop(before(who.id)); },
    async remove() {
      const w = who; await place.remove(w); who = state = null; clearTimeout(timer);
      drop(copy(w.id)); drop(before(w.id)); drop(WHO); put(LIST, (get(LIST) || []).filter((p) => p.id !== w.id));
    },
    async leave() { try { await within(X.push(), 3000); } catch (e) { /* the copy here is sent next time */ } who = state = null; },
  };
  function enter(w, st, pin) {
    who = { id: w.id, name: w.name, rev: w.rev, token: w.token }; state = st; X.trouble = '';
    put(LIST, (get(LIST) || []).filter((p) => p.id !== w.id).concat({ id: w.id, name: w.name })); put(WHO, { id: w.id, name: w.name, pin });
    X.stored = put(copy(w.id), { dirty: false, state: st });
    // Asks the browser not to clear this page to save space. Firefox would put up a question, so it is left out there.
    if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {});
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) X.push(); });
  return X;
})();
