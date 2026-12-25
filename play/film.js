// The moving 3D pictures: villagers, animals and market goods. They were filmed with tools/studio and lie in film/.
// If a picture does not load, the drawing from faces.js, animals.js or app.js takes its place.
const Film = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)'), at = (f) => 'film/' + f, ACROSS = 6;
  // Pictures in a grid: how many there are, and how long one round takes
  const CLIPS = { hi: [30, 1250], yay: [24, 1000], oops: [18, 750], turn: [24, 2400] };
  const drawn = (n) => (Game.VILLAGER[n] ? Faces.portrait(Game.VILLAGER[n]) : Animals.names.includes(n) ? Animals.draw(n) : Game.ICON[n]);

  const photo = (n) => `<img class="photo" src="${at(n + '.webp')}" alt="" draggable="false" data-film="${n}">`;
  // The still picture and the film start with the same moment, so nothing jumps while the film loads.
  const video = (file, cls, more) => `<video class="${cls}" src="${at(file)}" muted loop playsinline disablepictureinpicture preload="auto" tabindex="-1" aria-hidden="true" ${more}></video>`;
  const face = (n) => `<div class="face film">${photo(n)}${still.matches ? '' : video(n + '.mp4', 'rest', 'autoplay') + video(n + '-talk.mp4', 'talk', '')}</div>`;
  const reel = (n) => `<span class="reel" data-reel="${n}"></span>`;

  // Shows a clip in a reel. "once" plays it one time, "loop" goes on, "sway" goes there and back.
  async function play(reelEl, clip, how) {
    if (!reelEl) return; const n = reelEl.dataset.reel, [count, ms] = CLIPS[clip], rows = Math.ceil(count / ACROSS);
    let img = reelEl.querySelector(`img[data-clip="${clip}"]`);
    if (!img) { img = new Image(); img.dataset.clip = clip; img.alt = ''; img.draggable = false; img.style.width = ACROSS * 100 + '%'; img.src = at(`${n}-${clip}.webp`); }
    try { await img.decode(); } catch (e) { if (!reelEl.querySelector('img')) reelEl.innerHTML = drawn(n); return; }
    if (how !== 'ready') { [...reelEl.children].forEach((x) => { if (x !== img) x.remove(); }); }
    if (!img.isConnected) reelEl.append(img); if (how === 'ready') return;
    const spot = (i) => `translate(${-(i % ACROSS) * (100 / ACROSS)}%, ${-Math.floor(i / ACROSS) * (100 / rows)}%)`;
    img.getAnimations().forEach((a) => a.cancel());
    if (still.matches) { img.style.transform = spot(clip === 'hi' ? 14 : clip === 'turn' ? 12 : 6); return; }
    const frames = Array.from({ length: count }, (_, i) => ({ transform: spot(i), offset: i / count, easing: 'steps(1, end)' })); frames.push({ transform: spot(count - 1), offset: 1 });
    img.animate(frames, { duration: ms / Game.speed, iterations: how === 'once' ? 1 : Infinity, direction: how === 'sway' ? 'alternate' : 'normal', fill: 'forwards' });
  }
  // Fills every reel that turns by itself, such as a parcel. Called after each new page.
  const start = (root) => root.querySelectorAll('.reel[data-sway]').forEach((r) => play(r, 'turn', 'sway'));
  const good = (n) => reel(n).replace('<span ', '<span data-sway ');

  // Loads pictures ahead of time, so that a card shows its face the moment it is turned. Waits three seconds at most.
  const ready = (names) => Promise.race([Promise.all(names.map((n) => { const i = new Image(); i.src = at(n + '.webp'); return i.decode().catch(() => {}); })), new Promise((r) => setTimeout(r, 3000))]);
  // While a voice plays, the villager on the page speaks.
  const talk = (on) => document.querySelectorAll('.face video.talk').forEach((v) => { if (on) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); });

  addEventListener('playing', (e) => { if (e.target.tagName === 'VIDEO') e.target.classList.add('on'); }, true);
  addEventListener('error', (e) => { const n = e.target.dataset && e.target.dataset.film; if (n) e.target.outerHTML = drawn(n); }, true);
  return { face, photo, reel, good, play, start, ready, talk, CLIPS };
})();
