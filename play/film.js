// Pictures: the villagers' portraits in people/ (see tools/portraits.py), the animals and market goods, filmed with tools/studio, in film/,
// and the island's own buildings as small moving islands, with the arrow, the lanterns and the signs, in art/ (tools/studio/places.js).
// If a picture does not load, it is asked for again until it comes. Nothing else ever takes its place, so the game looks the same all the time.
const Film = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)'), at = (f) => 'film/' + f, ACROSS = 6;
  const pic = (n) => (Game.VILLAGER[n] ? `people/${n}.webp` : at(n + '.webp'));
  // Pictures in a grid: how many there are, and how long one round takes
  const CLIPS = { hi: [30, 1250], yay: [24, 1000], oops: [18, 750], turn: [24, 2400] };
  // Asks for a picture again after a short wait that grows a little each time. The address changes, or the browser would not try again.
  const retry = (img, src) => new Promise((r) => { const n = +(img.dataset.tries || 0) + 1; img.dataset.tries = n; img.style.opacity = 0; img.onload = () => { img.style.opacity = ''; }; setTimeout(() => { img.src = `${src}?again=${n}`; r(); }, Math.min(8000, 700 * n)); });

  const photo = (n) => `<img class="photo" src="${pic(n)}" alt="" draggable="false" data-film="${n}">`;
  // The bars move while the villager on the page speaks (see .speaking in style.css).
  const face = (n) => `<div class="face film">${photo(n)}<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div>`;
  const reel = (n) => `<span class="reel" data-reel="${n}"></span>`;

  // Shows a clip in a reel. "once" plays it one time, "loop" goes on, "sway" goes there and back, "still" is one picture.
  async function play(reelEl, clip, how) {
    if (!reelEl) return; const n = reelEl.dataset.reel, [count, ms] = CLIPS[clip], rows = Math.ceil(count / ACROSS);
    let img = reelEl.querySelector(`img[data-clip="${clip}"]`);
    if (!img) { img = new Image(); img.dataset.clip = clip; img.alt = ''; img.draggable = false; img.style.width = ACROSS * 100 + '%'; img.src = at(`${n}-${clip}.webp`); }
    for (;;) try { await img.decode(); break; } catch (e) { if (!reelEl.isConnected) return; await retry(img, at(`${n}-${clip}.webp`)); }
    if (how !== 'ready') { [...reelEl.children].forEach((x) => { if (x !== img) x.remove(); }); }
    if (!img.isConnected) reelEl.append(img); if (how === 'ready') return;
    const spot = (i) => `translate(${-(i % ACROSS) * (100 / ACROSS)}%, ${-Math.floor(i / ACROSS) * (100 / rows)}%)`;
    img.getAnimations().forEach((a) => a.cancel());
    if (how === 'still') { img.style.transform = spot({ hi: 14, yay: 6, oops: 6, turn: 12 }[clip]); return; }
    if (still.matches) { img.style.transform = spot(clip === 'hi' ? 14 : clip === 'turn' ? 12 : 6); return; }
    const frames = Array.from({ length: count }, (_, i) => ({ transform: spot(i), offset: i / count, easing: 'steps(1, end)' })); frames.push({ transform: spot(count - 1), offset: 1 });
    img.animate(frames, { duration: ms / Game.speed, iterations: how === 'once' ? 1 : Infinity, direction: how === 'sway' ? 'alternate' : 'normal', fill: 'forwards' });
  }
  // Fills every reel that turns by itself, such as a parcel. Called after each new page.
  const start = (root) => { root.querySelectorAll('.reel[data-sway]').forEach((r) => play(r, 'turn', 'sway')); move(root); };
  const good = (n) => reel(n).replace('<span ', '<span data-sway ');

  // ---------- The small islands: art('inn'). A still picture at once, and it starts to move when its film is there ----------
  const loaded = {}, url = (n) => `url(art/${n}.webp)`;
  const art = (n, cls) => `<u class="art ${cls || ''}" data-art="${n}" aria-hidden="true" style="--a:${url(n)};--b:${url(n + '-b')};--al:${url(n + '-live')};--bl:${url(n + '-live-b')}"></u>`;
  // A small sign, such as a coin or a tick. Its picture is set in style.css, so that it follows the dark or bright look.
  const sign = (n, cls) => `<u class="sign s-${n} ${cls || ''}" aria-hidden="true"></u>`;
  // Bars and graphs begin to grow when they come into view, so nobody misses it further down the page.
  const eye = 'IntersectionObserver' in window ? new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('wait'); eye.unobserve(e.target); } }), { threshold: 0.25 }) : null;
  const GROW = '.way, .rail, .bar, .plot, .string, .beads';
  function move(root) {
    if (still.matches) return; if (eye && Game.speed === 1) root.querySelectorAll(GROW).forEach((x) => { if (x.dataset.eye) return; x.dataset.eye = 1; x.classList.add('wait'); eye.observe(x); }); const look = document.documentElement.classList.contains('bright') ? '-live-b' : '-live';
    root.querySelectorAll('.art:not(.quiet)').forEach((x, i) => {
      const n = x.dataset.art + look, go = () => { if (loaded[n] === 1) x.classList.add('on'); }; x.style.setProperty('--n', i);
      if (loaded[n] === 1) return go(); if (!loaded[n]) { const im = new Image(); im.src = `art/${n}.webp`; loaded[n] = im.decode().then(() => { loaded[n] = 1; }, () => { loaded[n] = 0; }); } loaded[n].then(go);
    });
  }

  // Loads pictures ahead of time, so that a card shows its face the moment it is turned. Waits three seconds at most.
  const ready = (names) => Promise.race([Promise.all(names.map((n) => { const i = new Image(); i.src = pic(n); return i.decode().catch(() => {}); })), new Promise((r) => setTimeout(r, 3000))]);

  addEventListener('error', (e) => { const n = e.target.dataset && e.target.dataset.film; if (n && e.target.isConnected) retry(e.target, pic(n)); }, true);
  return { face, photo, reel, good, play, start, move, art, sign, ready, CLIPS };
})();
