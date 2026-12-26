// The 3D floating island (three.js r128). The game talks to it through window.World.
(function (root) {
  const T = root.THREE;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // x, z on the island; h = height of the name tag above the ground
  const PLACES = {
    market: { x: 0.5, z: 5.2, h: 4.2 }, green: { x: 8, z: 6, h: 3.6 }, inn: { x: -7.6, z: 4.2, h: 5.6 },
    dock: { x: 14.5, z: -0.5, h: 5.4 }, bell: { x: 5.6, z: -7.6, h: 9 }, light: { x: -10, z: -6.4, h: 11 },
    mill: { x: -2.2, z: -10.2, h: 7 }, farm: { x: -12.2, z: 0, h: 3 }, school: { x: 3.4, z: -2.6, h: 4 },
    library: { x: -4.2, z: -3.4, h: 4 }, lookout: { x: 10.4, z: -5, h: 5 }, workshop: { x: -5.2, z: 9.8, h: 3 },
    orchard: { x: 2.4, z: 11.4, h: 3 }, guest: { x: 1.2, z: -6.6, h: 4 }, clock: { x: -1.4, z: 0.8, h: 7 }, square: { x: 6.4, z: 1.2, h: 3 },
  };
  PLACES.docks = PLACES.dock;
  // Uneven layout, so there are no neat rows to lean on. Values run from -1 to 1 across the view.
  const LAMPS = [[-0.82, 0.5], [-0.3, 0.78], [0.28, 0.56], [0.8, 0.8], [-0.52, -0.02], [0.08, 0.02], [0.66, 0.14], [-0.8, -0.6], [0.3, -0.56]];

  let ren, cam, scene, sky, sun, hemi, rim, rooms, stars, pools = [], clouds, W = 1, H = 1, shift = 0, lift = 0, shiftTo = 0, liftTo = 0, hidden = false, ok = false;
  let view = 'hub', host, hostHow = '', walkers = [], props = [], lanes = [], rings = {}, island, yaw = 0, day = 0, dayTo = 0, spin = [], bobs = [], ships = [], bits = [], folk, lampObjs = [], built = {}, sites = {}, beam;
  const at = { p: null, l: null }, to = { p: null, l: null };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const mats = {}, C3 = (c) => new T.Color(c).convertSRGBToLinear();
  const CYAN = '#3fe0f5', EMBER = '#ff7a1a';
  // Every surface is metal or stone. The colour names below only set how light or dark the metal is.
  function mat(c, o) {
    const k = c + JSON.stringify(o || ''); if (mats[k]) return mats[k].m;
    const m = new T.MeshStandardMaterial(); if (o && o.cover) { m.bumpMap = m.roughnessMap = cover(o.cover); m.bumpScale = 0.018; }
    mats[k] = { m, c, o }; dress(mats[k]); return m;
  }
  // The bright look: the same island, painted in the named colours instead of metal. Grey parts get a colour from this list.
  let bright = false; const skies = [];
  const PAINT = { '#44505a': '#58b947', '#3a464f': '#2b9a57', '#aab6be': '#ff6256', '#5a6670': '#f0dfba', '#7d8a94': '#ffcf33', '#7b8790': '#f3e4bf', '#4a555e': '#dcb988', '#59646d': '#a86f3c', '#d5dde2': '#ffffff', '#36424f': '#2b62b0', '#4a4038': '#fffaf0', '#3a2c20': '#2f7fd6', '#7a7f84': '#d8ccb4', '#c3ced5': '#7a4a24' };
  function dress({ m, c, o }) {
    const n = new T.Color(c), L = n.r * 0.3 + n.g * 0.59 + n.b * 0.11, lit = o && o.emissive;
    m.metalness = bright || lit ? 0 : 0.72; m.roughness = bright ? 0.8 : 0.34 + (1 - L) * 0.25;
    m.color = bright ? C3(PAINT[c] || c) : C3('#0e1318').lerp(C3('#a9b6be'), Math.pow(L, 1.7));
    if (bright && L < 0.93) m.color.offsetHSL(0, 0.14, -0.05);
    if (lit) { m.emissive = C3(o.emissive); m.emissiveIntensity = o.emissiveIntensity * (bright ? 0.45 : 1); if (!bright) m.color = C3('#120a05'); }
    if (o && o.cover && !bright) { m.metalness = 0.45; m.roughness = 0.85; m.color.multiplyScalar(0.62); }
  }
  // Surfaces with a texture of their own: [material, dark colour, bright colour, dark metalness]
  const own = [], paintable = (m, a, b) => { own.push([m, a, b, m.metalness]); m.color = C3(bright ? b : a); return m; };
  // Weathered boards for walls, overlapping slates for roofs.
  const covers = {};
  function cover(kind) {
    if (covers[kind]) return covers[kind];
    const k = document.createElement('canvas'), x = k.getContext('2d'), r = root.Core.rng(8); k.width = k.height = 512; x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 512, 512);
    const rows = kind === 'boards' ? 11 : 8, h = 512 / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < (kind === 'boards' ? 3 : 9); i++) {
      const w = kind === 'boards' ? 512 / 3 : 512 / 8, a = i * w - (j % 2) * w * 0.5, b = j * h, c = 120 + r() * 70, g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, `rgb(${c * 0.55},${c * 0.55},${c * 0.55})`); g.addColorStop(0.18, `rgb(${c},${c},${c})`); g.addColorStop(1, `rgb(${c * 1.25},${c * 1.25},${c * 1.25})`);
      x.fillStyle = g; x.fillRect(a, b, w - 2, h - 2); for (let q = 0; q < (kind === 'boards' ? 10 : 3); q++) { const v = r() * 60; x.fillStyle = `rgba(${v},${v},${v},.16)`; x.fillRect(a + r() * w, b + r() * h, kind === 'boards' ? 30 + r() * 60 : 2, kind === 'boards' ? 1 : 12); }
    }
    const t = new T.CanvasTexture(k); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (kind === 'slates') t.repeat.set(0.45, 0.45); return (covers[kind] = t);
  }
  let haloTex; const halos = [];
  function halo(c, size, a) {
    if (!haloTex) { const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); haloTex = new T.CanvasTexture(k); }
    const s = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color: c, transparent: true, opacity: a === undefined ? 0.6 : a, depthWrite: false, blending: T.AdditiveBlending })); s.scale.set(size, size, 1); s.userData.a = s.material.opacity; halos.push(s); return s;
  }
  function mesh(g, c, x, y, z, o) {
    const m = new T.Mesh(g, typeof c === 'string' ? mat(c, o) : c);
    m.position.set(x || 0, y || 0, z || 0); m.castShadow = m.receiveShadow = true;
    return m;
  }
  const box = (w, h, d, c, x, y, z, o) => mesh(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, o);
  const cyl = (a, b, h, c, x, y, z, n, o) => mesh(new T.CylinderGeometry(a, b, h, Math.max(n || 0, 18)), c, x, y + h / 2, z, o);
  const ball = (r, c, x, y, z, d, o) => mesh(r < 0.6 ? new T.SphereGeometry(r, 20, 14) : new T.IcosahedronGeometry(r, d === undefined ? 1 : d), c, x, y, z, o);
  const group = (...m) => { const g = new T.Group(); m.forEach((x) => x && g.add(x)); return g; };
  function roof(w, h, d, c, y) {
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
    return mesh(g, c, 0, y, 0, { cover: 'slates' });
  }
  const GLOW = { emissive: '#ff8f3c', emissiveIntensity: 1.15 };
  function house(w, h, d, wall, top, o) {
    o = o || {};
    const dx = o.door || 0, f = d / 2, trim = '#4a4038', g = group(box(w, h, d, wall, 0, 0, 0, { cover: 'boards' }), roof(w + 0.6, o.rise || h * 0.75, d + 0.6, top, h), box(w + 0.12, 0.16, d + 0.12, trim, 0, 0, 0));
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(0.12, h, 0.12, trim, x * w / 2, 0, z * f));
    g.add(box(0.62, 1.15, 0.08, '#3a2c20', dx, 0, f + 0.03), box(0.78, 0.1, 0.16, trim, dx, 1.15, f + 0.04), box(0.08, 1.15, 0.14, trim, dx - 0.35, 0, f + 0.04), box(0.08, 1.15, 0.14, trim, dx + 0.35, 0, f + 0.04), box(0.9, 0.09, 0.45, '#7a7f84', dx, 0, f + 0.24), ball(0.035, '#ffffff', dx + 0.2, 0.55, f + 0.1));
    for (const x of [-w * 0.3, w * 0.3]) if (Math.abs(x - dx) > 0.5) { const y = h * 0.42; g.add(box(0.5, 0.55, 0.05, '#ffd88a', x, y, f + 0.02, GLOW), box(0.62, 0.07, 0.16, trim, x, y - 0.07, f + 0.04), box(0.62, 0.07, 0.12, trim, x, y + 0.55, f + 0.04), box(0.06, 0.6, 0.12, trim, x - 0.28, y, f + 0.04), box(0.06, 0.6, 0.12, trim, x + 0.28, y, f + 0.04), box(0.035, 0.55, 0.08, trim, x, y, f + 0.03), box(0.5, 0.035, 0.08, trim, x, y + 0.27, f + 0.03)); }
    if (o.chimney) g.add(box(0.42, 1.5, 0.42, '#8a5a4a', w * 0.28, h + 0.3, -d * 0.2));
    return g;
  }
  // Tall cypress shapes in dark metal
  const tree = (s) => { const b = mesh(new T.SphereGeometry(0.5, 14, 12), '#44505a', 0, 1.35 * s, 0); b.scale.set(1.05 * s, 2.1 * s, 1.05 * s); return group(cyl(0.07 * s, 0.1 * s, 0.6 * s, '#5a4a40', 0, 0, 0, 8), b); };
  const pine = (s) => { const b = mesh(new T.ConeGeometry(0.48 * s, 2.9 * s, 16), '#3a464f', 0, 1.75 * s, 0); return group(cyl(0.07 * s, 0.1 * s, 0.5 * s, '#5a4a40', 0, 0, 0, 8), b); };

  function airship(c, c2, s) {
    const b = mesh(new T.SphereGeometry(1, 28, 18), '#aab6be', 0, 1.35, 0); b.scale.set(2.5, 0.72, 0.72);
    const g = group(b, box(1.5, 0.3, 0.42, '#5a6670', 0.1, 0.3, 0), box(1.0, 0.1, 0.44, '#ffd88a', 0.25, 0.42, 0, GLOW), box(0.75, 0.05, 1.5, '#7d8a94', -2.05, 1.33, 0), box(0.75, 1.35, 0.05, '#7d8a94', -2.05, 0.7, 0));
    for (let i = -2; i <= 2; i++) { const r = mesh(new T.TorusGeometry(0.725 * Math.sqrt(1 - (i * 0.8) ** 2 / 6.25), 0.018, 6, 36), '#5a6670', i * 0.8, 1.35, 0); r.rotation.y = Math.PI / 2; g.add(r); }
    const h = halo(CYAN, 1.6, 0.8); h.position.set(2.4, 1.35, 0); g.add(h); g.scale.setScalar(s); return g;
  }

  // Repeatable wobble from position, so touching edges move together.
  const wob = (x, y, z) => { const s = Math.sin(x * 12.99 + y * 78.23 + z * 37.72) * 43758.5; return s - Math.floor(s) - 0.5; };
  const edge = (a) => 1 + 0.05 * Math.sin(3 * a + 0.6) + 0.035 * Math.sin(5 * a + 1.8);
  // Fine stone grain, so large surfaces do not look like plastic.
  function grain(m, times) {
    const k = document.createElement('canvas'), n = (k.width = k.height = 256), x = k.getContext('2d'), d = x.createImageData(n, n), r = root.Core.rng(3), oct = [8, 16, 32, 64].map((c) => ({ c, v: Array.from({ length: c * c }, r) }));
    const val = ({ c, v }, a, b) => { const X = (a / n) * c, Y = (b / n) * c, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), q = (p, o) => v[((j + o) % c) * c + ((i + p) % c)]; return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - w) + (q(0, 1) * (1 - u) + q(1, 1) * u) * w; };
    for (let i = 0; i < n * n; i++) { const a = i % n, b = (i / n) | 0, v = 95 + 150 * (0.4 * val(oct[0], a, b) + 0.28 * val(oct[1], a, b) + 0.2 * val(oct[2], a, b) + 0.12 * val(oct[3], a, b)); d.data.set([v, v, v, 255], i * 4); }
    x.putImageData(d, 0, 0); const t = new T.CanvasTexture(k); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(times, times); m.bumpMap = t; m.bumpScale = 0.035; m.roughnessMap = t; return m;
  }
  function land() {
    const g = group();
    const shape = (geo, k) => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = edge(Math.atan2(z, x)), n = wob(Math.round(x * 50) / 50, Math.round(y * 50) / 50, Math.round(z * 50) / 50) * k;
        p.setXYZ(i, x * e * (1 + n * 0.12), y + n, z * e * (1 - n * 0.12));
      }
      geo.computeVertexNormals(); return geo;
    };
    const top = shape(new T.CylinderGeometry(16, 15.6, 1, 56), 0); g.add(mesh(top, paintable(grain(new T.MeshStandardMaterial({ metalness: 0.2, roughness: 0.95 }), 5), '#1c252b', '#4fae34'), 0, -0.5, 0));
    g.add(mesh(shape(new T.CylinderGeometry(15.7, 14.6, 1.4, 48, 1), 0), '#59646d', 0, -1.6, 0));
    const rock = shape(new T.CylinderGeometry(14.7, 1.2, 15, 26, 6), 1.5); g.add(mesh(rock, paintable(new T.MeshStandardMaterial({ metalness: 0.35, roughness: 0.6, flatShading: true }), '#4a555e', '#b57a43'), 0, -9.6, 0));
    g.children[2].receiveShadow = false;
    // Paths
    const lanePaint = paintable(new T.MeshStandardMaterial({ metalness: 0.3, roughness: 0.55, side: T.DoubleSide }), '#5b666e', '#f6e0a8');
    const lane = (pts, w) => {
      const c = new T.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), n = 26, v = [], idx = [];
      for (let i = 0; i <= n; i++) {
        const p = c.getPoint(i / n), t = c.getTangent(i / n);
        v.push(p.x - t.z * w, 0.025, p.z + t.x * w, p.x + t.z * w, 0.025, p.z - t.x * w);
        if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(v, 3)); b.setIndex(idx); b.computeVertexNormals();
      const m = mesh(b, lanePaint, 0, 0, 0); m.castShadow = false; g.add(m);
    };
    lane([[-7.6, 6.6], [-3, 7], [0.5, 7.4], [5, 7.6], [8, 6.5]], 0.62); lane([[0.5, 7.4], [1.6, 3], [6, -0.4], [14.5, -0.5]], 0.62);
    lane([[1.6, 3], [-1, -1.6], [-6, -4.4], [-9.6, -4.4]], 0.5); lane([[-1, -1.6], [0.6, -4.4], [5.6, -5.8]], 0.5); lane([[-7.6, 6.6], [-10, 3], [-12, 1.6]], 0.5);
    return g;
  }

  const lampHalo = () => { const h = halo(CYAN, 6, 0.75); h.position.y = 8.3; return h; };
  const lawn = (r, c) => { const m = cyl(r, r, 0.05, c, 0, 0, 0, 28); m.castShadow = false; return m; };
  const MAKE = {
    market() {
      const g = group();
      [['#e8574a', -1.7, 0.2, 0.25], ['#2b8f9e', 0.9, -0.5, -0.1], ['#f2b33d', 2.6, 1.1, -0.5]].forEach(([c, x, z, r]) => {
        const s = group(box(1.7, 0.75, 0.8, '#a8703f', 0, 0, 0, { cover: 'boards' }));
        for (let i = 0; i < 5; i++) s.add(box(0.38, 0.09, 1.25, i % 2 ? '#fff6e6' : c, -0.76 + i * 0.38, 1.75, 0.1));
        for (const a of [-0.8, 0.8]) for (const b of [-0.4, 0.6]) s.add(cyl(0.05, 0.05, 1.8, '#7a5132', a, 0, b, 5));
        for (let i = 0; i < 4; i++) s.add(ball(0.17, ['#d94b3d', '#f2b33d', '#8bbf4d', '#d98236'][i], -0.55 + i * 0.36, 0.9, 0.1, 0));
        s.position.set(x, 0, z); s.rotation.y = r; g.add(s);
      });
      g.add(cyl(0.45, 0.5, 0.7, '#8a5a34', -3, 0, 1.3, 10), box(0.7, 0.6, 0.7, '#b98147', 1, 0, 1.6, { cover: 'boards' }));
      return g;
    },
    green() {
      const g = group(cyl(2.7, 2.8, 0.16, '#7b8790', 0, 0, 0, 48), cyl(2.3, 2.3, 0.08, '#4a555e', 0, 0.14, 0, 48));
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39, x = Math.cos(a) * 2.15, z = Math.sin(a) * 2.15; g.add(cyl(0.11, 0.13, 2.5, '#d5dde2', x, 0.2, z, 16), cyl(0.18, 0.18, 0.1, '#d5dde2', x, 2.66, z, 16)); }
      const ring = mesh(new T.TorusGeometry(2.15, 0.15, 10, 60), '#d5dde2', 0, 2.86, 0); ring.rotation.x = Math.PI / 2;
      const h = halo(CYAN, 2.6, 0.75); h.position.y = 0.95; g.add(ring, cyl(0.42, 0.2, 0.55, '#59646d', 0, 0.2, 0, 24), cyl(0.32, 0.32, 0.06, CYAN, 0, 0.74, 0, 24, { emissive: CYAN, emissiveIntensity: 2.2, metalness: 0 }), h);
      return g;
    },
    inn() {
      const g = house(4, 2.3, 3, '#fff0d6', '#c8503c', { chimney: 1, rise: 1.9 }), s = house(2.2, 1.7, 2.2, '#f6dfb8', '#d9694f'); s.position.set(2.9, 0, 0.4);
      g.add(s, box(0.08, 1.7, 0.08, '#5c3a25', -2.7, 0, 1.9), box(0.9, 0.6, 0.08, '#2b8f9e', -2.7, 1.1, 1.95)); g.rotation.y = 0.35; return g;
    },
    dock() {
      const g = group(); for (let i = 0; i < 9; i++) g.add(box(0.72, 0.14, 2.2, i % 2 ? '#a8703f' : '#b98147', -1 + i * 0.76, 0.05, 0));
      for (const x of [1.6, 4.9]) for (const z of [-1, 1]) g.add(cyl(0.1, 0.1, 2.6, '#7a5132', x, -1.4, z, 6));
      for (const z of [-1, 1]) g.add(ball(0.2, '#ffd88a', 4.9, 1.4, z, 1, GLOW));
      g.add(house(1.8, 1.4, 1.5, '#dbe9ea', '#2b7f8e')); g.children[g.children.length - 1].position.set(-1.6, 0, -2.1); return g;
    },
    light() {
      const g = group(ball(1.9, '#5a6670', 0, 0, 0, 0), ball(1.3, '#4a555e', 1.6, -0.1, 0.8, 0));
      for (let i = 0; i < 5; i++) g.add(cyl(1.02 - i * 0.12, 1.14 - i * 0.12, 1.3, i % 2 ? '#e8574a' : '#fff6e6', 0, 1.2 + i * 1.3, 0, 16));
      g.add(cyl(0.82, 0.82, 0.16, '#36424f', 0, 7.7, 0, 16), cyl(0.42, 0.42, 0.9, '#e8fbff', 0, 7.86, 0, 20, { emissive: '#8ff0ff', emissiveIntensity: 2.4, metalness: 0 }), lampHalo(), mesh(new T.ConeGeometry(0.75, 0.8, 14), '#c8503c', 0, 9.15, 0));
      beam = mesh(new T.ConeGeometry(1.5, 14, 18, 1, true), new T.MeshBasicMaterial({ color: '#7feaff', transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), 0, 0, 0);
      beam.geometry.translate(0, -7, 0); beam.geometry.rotateZ(Math.PI / 2); beam.castShadow = beam.receiveShadow = false; beam.position.y = 8.3; g.add(beam); return g;
    },
    mill() {
      const g = group(cyl(1.05, 1.5, 4, '#fff0d6', 0, 0, 0, 10), mesh(new T.ConeGeometry(1.3, 1.4, 10), '#7a5aa0', 0, 4.7, 0), box(0.6, 1.1, 0.1, '#5c3a25', 0, 0, 1.45)), b = group(ball(0.2, '#5c3a25', 0, 0, 0, 0));
      for (let i = 0; i < 4; i++) { const w = group(box(0.62, 2.5, 0.06, '#f7ead0', 0.2, 0.25, 0), box(0.1, 2.7, 0.1, '#8a5a34', -0.12, 0.1, 0)); w.rotation.z = (i * Math.PI) / 2; b.add(w); }
      b.position.set(0, 3.8, 1.35); g.add(b); spin.push([b, 'z', 0.5]); return g;
    },
    farm() {
      const g = house(2.4, 1.6, 2, '#c8503c', '#5c4a52'); g.children[2].scale.set(1.5, 1, 1);
      for (let i = 0; i < 4; i++) { const r = box(2.6, 0.16, 0.3, '#a87646', 0.2, 0, 2 + i * 0.55); g.add(r); for (let k = 0; k < 6; k++) g.add(ball(0.15, k % 2 ? '#6fb04e' : '#e0963b', -0.9 + k * 0.44, 0.26, 2 + i * 0.55, 0)); }
      g.rotation.y = 0.9; return g;
    },
    school() { const g = house(2.6, 1.7, 2, '#f9e3a8', '#2b7f8e'); g.add(box(0.6, 0.9, 0.6, '#fff6e6', 0, 2.7, 0.2), mesh(new T.ConeGeometry(0.55, 0.7, 4), '#2b7f8e', 0, 3.95, 0.2)); return g; },
    // Things you can build
    bell() {
      const g = group(box(2.2, 0.4, 2.2, '#b8a5b8', 0, 0, 0)); for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) g.add(box(0.3, 5.4, 0.3, '#f7ead0', x, 0.4, z));
      g.add(box(2.1, 0.2, 2.1, '#b98147', 0, 3.4, 0), box(2.2, 0.25, 2.2, '#b98147', 0, 5.8, 0), mesh(new T.ConeGeometry(1.8, 1.6, 4), '#a63d6b', 0, 6.85, 0));
      g.children[g.children.length - 1].rotation.y = Math.PI / 4;
      const b = group(cyl(0.26, 0.72, 1, '#f2b33d', 0, -1.1, 0, 14, { metalness: 0.4, roughness: 0.4 }), ball(0.17, '#a87408', 0, -1.15, 0)); b.position.y = 5.7; g.add(b); bobs.push([b, 'swing']); return g;
    },
    library() { const g = house(3, 1.9, 2.2, '#d7c3e6', '#5b4b9a'); for (const x of [-1.2, -0.7, 0.7, 1.2]) g.add(cyl(0.1, 0.12, 1.8, '#fff6e6', x, 0, 1.4, 8)); g.add(box(3.2, 0.2, 0.8, '#fff6e6', 0, 1.8, 1.25)); return g; },
    lookout() { const g = group(cyl(0.55, 0.7, 3, '#a8703f', 0, 0, 0, 8), cyl(1.25, 1.1, 0.25, '#b98147', 0, 3, 0, 10), mesh(new T.ConeGeometry(1.35, 1, 10), '#3c8d5a', 0, 5, 0)); for (let i = 0; i < 5; i++) g.add(cyl(0.05, 0.05, 1.3, '#7a5132', Math.cos(i * 1.257) * 1, 3.2, Math.sin(i * 1.257) * 1, 5)); const t = cyl(0.1, 0.17, 0.9, '#f2b33d', 0.6, 3.6, 0, 8); t.rotation.z = -1.3; g.add(t); return g; },
    workshop() { const g = house(2.6, 1.5, 2, '#c9a27a', '#4b5fa8', { chimney: 1 }), w = mesh(new T.TorusGeometry(0.6, 0.12, 6, 14), '#8a5a34', 1.7, 0.7, 0.8); g.add(w, box(1, 0.5, 0.6, '#b98147', -1.9, 0, 0.6)); return g; },
    orchard() { const g = group(lawn(2.1, '#97cf70')); [[-1.2, -0.6], [0.2, -1], [1.3, 0], [-0.6, 0.8], [0.8, 1.1]].forEach(([x, z]) => { const t = tree(0.95, '#68b357'); for (let i = 0; i < 5; i++) t.add(ball(0.12, '#e8453b', Math.cos(i * 1.3) * 0.47, 1.1 + (i % 3) * 0.3, Math.sin(i * 1.3) * 0.47, 0)); t.position.set(x, 0, z); g.add(t); }); return g; },
    guest() { const g = house(2.2, 1.6, 1.9, '#ffd9c7', '#a63d6b', { chimney: 1 }), h = house(1.7, 1.4, 1.6, '#cfe8df', '#c8503c'); h.position.set(-2.2, 0, 0.4); g.add(h); return g; },
    clock() {
      const g = group(box(1.5, 4.4, 1.5, '#f7ead0', 0, 0, 0), box(1.8, 0.2, 1.8, '#b98147', 0, 4.4, 0), mesh(new T.ConeGeometry(1.35, 1.9, 4), '#2b7f8e', 0, 5.55, 0)); g.children[2].rotation.y = Math.PI / 4;
      const f = mesh(new T.CylinderGeometry(0.55, 0.55, 0.1, 20), '#ffffff', 0, 3.6, 0.77); f.rotation.x = Math.PI / 2; g.add(f, box(0.07, 0.4, 0.05, '#22303a', 0, 3.6, 0.85), box(0.3, 0.07, 0.05, '#22303a', 0.13, 3.57, 0.85)); return g;
    },
    square() { const g = group(lawn(1.9, '#ecd5a2'), cyl(0.95, 1.1, 0.4, '#b8a5b8', 0, 0, 0, 14), cyl(0.78, 0.78, 0.08, CYAN, 0, 0.38, 0, 30, { emissive: CYAN, emissiveIntensity: 0.9, metalness: 0 }), cyl(0.12, 0.18, 1.1, '#d6c8d8', 0, 0.3, 0, 8), cyl(0.45, 0.15, 0.2, '#d6c8d8', 0, 1.35, 0, 12)); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(cyl(0.05, 0.05, 1.7, '#7a5132', Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7, 5), ball(0.17, '#ffd88a', Math.cos(a) * 1.7, 1.75, Math.sin(a) * 1.7, 1, GLOW)); } return g; },
  };
  // ---------- People: jointed figures with a real walking stride ----------
  // Profiles must run upwards, or the surface ends up inside out.
  const lathe = (pts, n) => new T.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts).map(([r, y]) => new T.Vector2(r, y)), n || 18);
  let BODY;
  // `who` is a villager from content.js: the figure gets the same skin, hair and clothes as in the pictures.
  const TONE = ['#dfa27c', '#cb8a62', '#b0724a', '#8e5836', '#663c26', '#4a2a1c'];
  function person(i, size, who) {
    BODY = BODY || {
      thigh: lathe([[0.001, 0.05], [0.085, 0.02], [0.098, -0.1], [0.088, -0.25], [0.062, -0.42], [0.056, -0.47], [0.001, -0.48]]),
      shin: lathe([[0.001, 0.03], [0.058, 0], [0.07, -0.1], [0.062, -0.22], [0.04, -0.38], [0.036, -0.44], [0.001, -0.45]]),
      arm: lathe([[0.001, 0.055], [0.062, 0.02], [0.064, -0.08], [0.052, -0.2], [0.043, -0.3], [0.001, -0.31]]),
      fore: lathe([[0.001, 0.02], [0.046, -0.01], [0.049, -0.08], [0.036, -0.2], [0.029, -0.27], [0.001, -0.275]]),
      trunk: lathe([[0.001, -0.08], [0.125, -0.06], [0.155, 0.02], [0.135, 0.14], [0.128, 0.2], [0.155, 0.32], [0.188, 0.44], [0.18, 0.52], [0.11, 0.58], [0.055, 0.62], [0.05, 0.7], [0.001, 0.71]], 24),
      coat: lathe([[0.225, -0.43], [0.242, -0.44], [0.236, -0.42], [0.21, -0.15], [0.182, 0.0], [0.142, 0.16], [0.13, 0.2]], 24),
      head: new T.SphereGeometry(1, 28, 22), cap: new T.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, 1.62), beard: new T.SphereGeometry(1, 22, 14, 0.25, Math.PI - 0.5, 1.72, 0.95), lip: new T.TorusGeometry(0.034, 0.0045, 8, 18, 2.2), brow: new T.TorusGeometry(0.03, 0.0052, 6, 12, 1.5), hand: new T.SphereGeometry(0.04, 12, 10), foot: new T.SphereGeometry(0.06, 14, 10), joint: new T.SphereGeometry(1, 16, 12), collar: new T.TorusGeometry(0.082, 0.026, 10, 28), belt: new T.TorusGeometry(0.137, 0.014, 8, 32),
    };
    const cloth = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: C3(c), metalness: 0.25, roughness: 0.72, side: T.DoubleSide }, o));
    const soft = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: C3(c), metalness: 0, roughness: 0.6 }, o));
    const v = who || { skin: 1, hc: '#5c4030', hair: 'short', cloth: '#7a4a2c', extra: ['collar'] }, extra = v.extra || [];
    const skin = soft(TONE[v.skin]), wear = soft(v.cloth, { roughness: 0.85, side: T.DoubleSide }), legs = cloth('#191e23'), boot = cloth('#0d0f12', { metalness: 0.6, roughness: 0.35 }), hair = soft(v.hc, { roughness: 0.7 }), dark = soft('#1c1310', { roughness: 0.18 }), white = soft('#f4efe8', { roughness: 0.3 });
    const at = (x, y, z, ...m) => { const g = group(...m); g.position.set(x, y, z); return g; }, knob = (r, m, x, y, z) => { const k = mesh(BODY.joint, m, x, y, z); k.scale.setScalar(r); k.castShadow = r > 0.06; return k; };
    const P = { g: new T.Group(), seed: i * 1.7 };
    const leg = (x) => { const foot = mesh(BODY.foot, boot, 0, -0.455, 0.045); foot.scale.set(0.85, 0.66, 1.95); const shin = mesh(BODY.shin, legs); shin.scale.set(1.12, 1, 1.12); const knee = at(0, -0.44, 0, shin, knob(0.066, legs), knob(0.05, boot, 0, -0.42, 0), foot); return { knee, hip: at(x, 0, 0, mesh(BODY.thigh, legs), knob(0.086, legs), knee) }; };
    const arm = (x) => { const hand = mesh(BODY.hand, skin, 0, -0.3, 0.004); hand.scale.set(0.62, 1.4, 0.95); const thumb = mesh(BODY.hand, skin, x > 0 ? -0.022 : 0.022, 0.005, 0.03); thumb.scale.set(0.35, 0.62, 0.35); hand.add(thumb); const sleeve = mesh(BODY.fore, wear); sleeve.scale.set(1.12, 0.93, 1.12); const elbow = at(0, -0.285, 0, sleeve, knob(0.051, wear), hand); return { elbow, hand, sh: at(x, 0.49, 0, mesh(BODY.arm, wear), knob(0.064, wear, 0, 0.004, 0), elbow) }; };
    P.l = leg(-0.085); P.r = leg(0.085); P.al = arm(-0.19); P.ar = arm(0.19);
    // A round, friendly face: open eyes, light brows and a smile
    const oval = (m, x, y, z, sx, sy, sz) => { const k = mesh(BODY.joint, m, x, y, z); k.scale.set(sx, sy, sz); k.castShadow = false; return k; };
    const skull = mesh(BODY.head, skin); skull.scale.set(0.102, 0.12, 0.106); P.head = at(0, 0.8, 0.02, skull, oval(skin, 0, -0.012, 0.106, 0.014, 0.015, 0.016));
    for (const k of [-1, 1]) {
      const brow = mesh(BODY.brow, hair, k * 0.04, 0.022, 0.092); brow.rotation.set(-0.3, k * 0.35, 0.82); brow.castShadow = false;
      P.head.add(oval(white, k * 0.038, 0.016, 0.088, 0.019, 0.021, 0.012), oval(dark, k * 0.037, 0.015, 0.0965, 0.0105, 0.012, 0.006), oval(white, k * 0.037 + 0.004, 0.02, 0.102, 0.0028, 0.0028, 0.002), oval(skin, k * 0.102, -0.004, -0.004, 0.012, 0.026, 0.017), brow);
    }
    const lip = mesh(BODY.lip, soft('#8c3f38'), 0, -0.024, 0.0985); lip.rotation.set(0.1, 0, Math.PI + 0.47); lip.castShadow = false; P.head.add(lip);
    if (v.hair !== 'bald') { const lock = mesh(BODY.cap, hair, 0, 0.007, -0.003); lock.scale.set(0.114, 0.134, 0.121); lock.rotation.x = -0.62; P.head.add(lock); }
    if (v.hair === 'bun') P.head.add(oval(hair, 0, 0.125, -0.045, 0.042, 0.04, 0.042));
    if (v.hair === 'long' || v.hair === 'bob' || v.hair === 'braid') P.head.add(oval(hair, 0, v.hair === 'bob' ? -0.045 : -0.09, -0.052, 0.108, v.hair === 'bob' ? 0.085 : 0.14, 0.062));
    if (v.hair === 'curly') for (let k = 0; k < 9; k++) { const w = k * 0.7; P.head.add(oval(hair, Math.cos(w) * 0.085, 0.07 + 0.035 * Math.sin(k * 2.1), -0.02 - Math.abs(Math.sin(w)) * 0.07 + (k % 3) * 0.02, 0.04, 0.04, 0.04)); }
    if (extra.includes('beard') || extra.includes('longbeard')) { const long = extra.includes('longbeard'), b = mesh(BODY.beard, hair, 0, long ? -0.012 : 0.004, 0.004); b.scale.set(0.11, long ? 0.18 : 0.135, 0.114); P.head.add(b); }
    if (extra.includes('moustache')) P.head.add(oval(hair, -0.014, -0.036, 0.1, 0.019, 0.007, 0.01), oval(hair, 0.014, -0.036, 0.1, 0.019, 0.007, 0.01));
    if (extra.includes('cap') || extra.includes('hat')) { const felt = soft('#2c3f4c', { roughness: 0.9 }), top = mesh(BODY.cap, felt, 0, 0.038, -0.006); top.scale.set(0.118, 0.105, 0.12); top.rotation.x = -0.12; P.head.add(top, oval(felt, 0, 0.045, extra.includes('hat') ? 0 : 0.075, extra.includes('hat') ? 0.165 : 0.085, 0.008, extra.includes('hat') ? 0.165 : 0.085)); }
    const trunk = mesh(BODY.trunk, wear), collar = mesh(BODY.collar, extra.includes('scarf') || extra.includes('collar') ? soft('#d2691e', { roughness: 0.9 }) : wear, 0, 0.575, 0.005), neck = mesh(new T.CylinderGeometry(0.05, 0.062, 0.17, 18), skin, 0, 0.64, 0.004), belt = mesh(BODY.belt, boot, 0, 0.19, 0); trunk.scale.set(1.05, 1, 0.72); collar.rotation.x = Math.PI / 2 + 0.12; belt.rotation.x = Math.PI / 2; belt.scale.y = 0.74;
    P.chest = at(0, 0, 0, trunk, collar, neck, belt, P.al.sh, P.ar.sh, P.head); P.hips = at(0, 0.93, 0, P.chest, P.l.hip, P.r.hip);
    const coat = mesh(BODY.coat, wear); coat.scale.z = 0.8; coat.scale.y = i % 3 === 2 ? 0.55 : 1; P.hips.add(coat);
    const seam = mesh(new T.BoxGeometry(0.012, 0.36, 0.01), boot, 0.01, 0.38, 0.1); seam.rotation.x = -0.09; P.chest.add(seam); for (let b = 0; b < 4; b++) P.chest.add(knob(0.009, white, 0.03, 0.24 + b * 0.08, 0.103 + b * 0.008));
    P.g.add(P.hips); P.g.scale.setScalar(size); return P;
  }
  function walk(P, ph) {
    const s = Math.sin(ph), c = Math.cos(ph), up = (x) => Math.pow(Math.max(0, x), 1.4);
    P.l.hip.rotation.x = -0.46 * s - 0.04; P.r.hip.rotation.x = 0.46 * s - 0.04; P.l.knee.rotation.x = 0.1 + 0.95 * up(c); P.r.knee.rotation.x = 0.1 + 0.95 * up(-c);
    P.al.sh.rotation.set(0.38 * s, 0, -0.09); P.ar.sh.rotation.set(-0.38 * s, 0, 0.09); P.al.elbow.rotation.x = -0.32 - 0.16 * Math.max(0, -s); P.ar.elbow.rotation.x = -0.32 - 0.16 * Math.max(0, s);
    P.hips.position.y = 0.915 + 0.018 * Math.cos(2 * ph); P.hips.rotation.y = 0.07 * s; P.chest.rotation.set(0.05, -0.15 * s, 0); P.head.rotation.set(0, 0.08 * s, 0);
  }
  // Standing: weight shifts, breathing, looking around, and a gesture that suits the place.
  function stand(P, t, how) {
    const q = t + P.seed, sway = Math.sin(q * 0.55), br = Math.sin(q * 1.5);
    P.hips.position.set(sway * 0.02, 0.918, 0); P.hips.rotation.set(0, sway * 0.05, sway * 0.02); P.l.hip.rotation.set(-0.03 - sway * 0.03, 0, -sway * 0.02 - 0.04); P.r.hip.rotation.set(-0.03 + sway * 0.05, 0, -sway * 0.02 + 0.04); P.l.knee.rotation.x = 0.05 + Math.max(0, sway) * 0.14; P.r.knee.rotation.x = 0.05 + Math.max(0, -sway) * 0.14;
    P.chest.rotation.set(0.02 + br * 0.01, 0, -sway * 0.03); P.chest.scale.set(1 + br * 0.008, 1, 1 + br * 0.014); P.head.rotation.set(0.03 + Math.sin(q * 0.8) * 0.04, Math.sin(q * 0.37) * 0.32, -sway * 0.03);
    P.al.sh.rotation.set(0.04 + br * 0.015, 0, -0.12); P.al.elbow.rotation.set(-0.28, 0, 0); P.ar.sh.rotation.set(0.04, 0, 0.12); P.ar.elbow.rotation.set(-0.28, 0, 0);
    if (how === 'wave') { const k = 0.5 + 0.5 * Math.min(1, Math.max(-1, 2.2 * Math.sin(q * 0.5))); P.ar.sh.rotation.set(-0.25 * k, 0, 0.12 + 2.05 * k); P.ar.elbow.rotation.set(-0.28 * (1 - k), 0, k * (0.55 + 0.32 * Math.sin(q * 6))); }
    if (how === 'talk') { const a = Math.sin(q * 1.1), b = Math.sin(q * 1.73 + 1); P.ar.sh.rotation.set(-0.38 - a * 0.16, 0, 0.3 + b * 0.05); P.ar.elbow.rotation.set(-1.75 - b * 0.32, 0, 0.45 + a * 0.2); P.al.sh.rotation.set(-0.2 - b * 0.1, 0, -0.2); P.al.elbow.rotation.set(-1.25 - a * 0.3, 0, 0.25); P.head.rotation.x += Math.sin(q * 2.3) * 0.035; }
    if (how === 'lantern') { P.ar.sh.rotation.set(-1.25 + br * 0.03, 0, 0.18); P.ar.elbow.rotation.set(-0.5, 0, 0); P.head.rotation.set(-0.08, 0.2 + sway * 0.15, 0); }
  }

  // ---------- The head on the title screen: brushed steel, with the parts you train lit from inside ----------
  let bust, glow;
  function sculpt(N, M) {
    const Y = [1, 0.965, 0.86, 0.68, 0.42, 0.14, -0.1, -0.3, -0.5, -0.68, -0.83, -0.95, -1.03, -1.05], Wd = [0.001, 0.22, 0.43, 0.59, 0.7, 0.72, 0.69, 0.66, 0.62, 0.55, 0.46, 0.34, 0.17, 0.001];
    const F = [0.001, 0.28, 0.52, 0.7, 0.8, 0.79, 0.75, 0.74, 0.745, 0.74, 0.72, 0.68, 0.5, 0.001], B = [0.001, 0.32, 0.62, 0.84, 0.97, 0.98, 0.9, 0.74, 0.5, 0.26, 0.1, 0.0, -0.15, -0.3];
    const tan = (A, i) => (i <= 0 || i >= Y.length - 1 ? 0 : (A[i + 1] - A[i - 1]) / (Y[i + 1] - Y[i - 1]));
    const mid = (A, y) => {
      if (y > 0.14) return A[5] * Math.pow(Math.max(0, 1 - ((y - 0.14) / 0.86) ** 2.25), 0.5);
      let i = 5; while (i < Y.length - 2 && y < Y[i + 1]) i++;
      const h = Y[i + 1] - Y[i], t = (y - Y[i]) / h, u = t * t, v = u * t, m0 = i === 5 ? 0 : tan(A, i);
      return Math.max(-0.3, (2 * v - 3 * u + 1) * A[i] + (v - 2 * u + t) * h * m0 + (3 * u - 2 * v) * A[i + 1] + (v - u) * h * tan(A, i + 1));
    };
    const v = [], idx = [], G = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2), S = (x, y, cx, cy, sx, sy) => G(x, y, cx, cy, sx, sy) + G(x, y, -cx, cy, sx, sy);
    for (let j = 0; j <= N; j++) {
      const y = -0.025 + 1.025 * Math.cos((j / N) * Math.PI), w = Math.max(0.001, mid(Wd, y)), f = mid(F, y), b = mid(B, y);
      for (let i = 0; i <= M; i++) {
        const u = (i / M) * 2 - 1, a = Math.PI * (0.62 * u + 0.38 * u ** 3), cs = Math.cos(a), sn = Math.sin(a), sq = Math.sign(sn) * Math.pow(Math.abs(sn), 0.92);
        const x = w * sq, m = 0.5 + 0.5 * cs; let z = -0.02 + (b * -1) * (1 - m) + f * m; z = cs > 0 ? f * Math.pow(cs, 0.86) : b * cs;
        let q = 0;
        if (cs > 0) {
          q += 0.055 * S(x, y, 0.24, 0.17, 0.17, 0.06) + 0.03 * G(x, y, 0, 0.16, 0.12, 0.08) - 0.125 * S(x, y, 0.265, 0.02, 0.125, 0.085) + 0.075 * S(x, y, 0.27, 0.0, 0.088, 0.05) - 0.022 * S(x, y, 0.27, -0.022, 0.085, 0.011) - 0.03 * S(x, y, 0.125, -0.02, 0.04, 0.07);
          q += 0.1 * G(x, y, 0, 0.0, 0.05, 0.13) + 0.15 * G(x, y, 0, -0.17, 0.056, 0.13) + 0.17 * G(x, y, 0, -0.325, 0.066, 0.066) + 0.075 * S(x, y, 0.085, -0.355, 0.038, 0.042) - 0.05 * S(x, y, 0.045, -0.41, 0.026, 0.018) - 0.03 * G(x, y, 0, -0.46, 0.05, 0.04);
          q += 0.05 * S(x, y, 0.42, -0.14, 0.14, 0.1) - 0.055 * S(x, y, 0.4, -0.5, 0.13, 0.17) + 0.045 * G(x, y, 0, -0.58, 0.23, 0.16);
          q += 0.045 * S(x, y, 0.05, -0.555, 0.07, 0.03) + 0.05 * G(x, y, 0, -0.655, 0.12, 0.036) - 0.045 * G(x, y, 0, -0.602, 0.165, 0.011) - 0.045 * G(x, y, 0, -0.745, 0.13, 0.036) + 0.075 * G(x, y, 0, -0.88, 0.13, 0.085) - 0.02 * S(x, y, 0.19, -0.6, 0.03, 0.04);
        }
        v.push(x, y, z + q);
      }
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const k = j * (M + 1) + i; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function makeBust() {
    glow = { brain: { value: 1 }, eyes: { value: 0 }, ears: { value: 0 }, mouth: { value: 0 }, time: { value: 0 } };
    const m = new T.MeshStandardMaterial({ color: C3('#97a3ab'), metalness: 0.9, roughness: 0.36 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { gBrain: glow.brain, gEyes: glow.eyes, gEars: glow.ears, gMouth: glow.mouth, gTime: glow.time });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vAt; uniform float gBrain,gEyes,gEars,gMouth,gTime;
        float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
        float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
        float spot(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return exp(-dot(d,d));}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec3 p=vAt; vec3 q=p*4.2; q+=1.5*vec3(ns(q+3.1),ns(q+7.7),ns(q+1.3)); float fold=abs(ns(q*1.25)-.5)*2.; float ridge=pow(smoothstep(.03,.72,fold),1.25);
          float skull=smoothstep(.3,.44,p.y+.30*smoothstep(.25,-.5,p.z)); float gap=smoothstep(.006,.035,abs(p.x));
          float wave=.72+.28*sin(gTime*1.3-p.z*3.-p.y*2.); vec3 cy=vec3(.03,.62,.82);
          diffuseColor.rgb*=mix(1.,.10+.3*ridge,skull*gBrain);
          totalEmissiveRadiance+=cy*skull*gap*gBrain*wave*(.03+.85*ridge);
          float front=step(0.,p.z);
          totalEmissiveRadiance+=cy*1.5*gEyes*front*(spot(p.xy,vec2(.27,0.),vec2(.12,.055))+spot(p.xy,vec2(-.27,0.),vec2(.12,.055)));
          totalEmissiveRadiance+=vec3(1.,.25,.03)*.75*gMouth*front*spot(p.xy,vec2(0.,-.605),vec2(.15,.05));
        }`);
    };
    const head = mesh(sculpt(230, 260), m); head.castShadow = head.receiveShadow = true;
    const steel = new T.MeshStandardMaterial({ color: C3('#6f7b84'), metalness: 0.9, roughness: 0.4 }), earMat = new T.MeshStandardMaterial({ color: C3('#97a3ab'), metalness: 0.9, roughness: 0.36, emissive: C3(CYAN), emissiveIntensity: 0 });
    const ear = (k) => { const o = mesh(new T.TorusGeometry(0.125, 0.034, 12, 40, 5.1), earMat); o.scale.set(0.72, 1.25, 1); o.rotation.z = 0.6; const i = mesh(new T.TorusGeometry(0.062, 0.03, 10, 30, 4.4), earMat, 0.012, -0.01, 0.008); i.scale.set(0.8, 1.3, 1); const l = mesh(new T.SphereGeometry(0.045, 14, 12), earMat, 0.03, -0.165, 0); const c = mesh(new T.SphereGeometry(0.1, 16, 12), earMat, 0.01, 0, -0.035); c.scale.set(0.8, 1.3, 0.35); const e = group(o, i, l, c); e.position.set(k * 0.715, -0.1, -0.07); e.rotation.y = k * 1.2; e.scale.x = k * -1; return e; };
    const line = new T.CatmullRomCurve3([[0.42, 0.55], [0.4, 0.2], [0.41, -0.1], [0.46, -0.32], [0.64, -0.5], [1.0, -0.66], [1.5, -0.84], [1.84, -1.08], [1.98, -1.4], [1.95, -2], [1.9, -2.6]].map(([r, y]) => V(r, y, 0))).getPoints(110);
    const ng = new T.LatheGeometry(line.reverse().map((p) => new T.Vector2(p.x, p.y)), 160, Math.PI), at = ng.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.abs(Math.atan2(x, z)), r = Math.hypot(x, z), k = Math.max(0, Math.min(1, (0.3 - y) / 0.78)), on = Math.max(0, 1 - Math.max(0, -0.5 - y) * 6);
      const b = 0.075 * on * Math.exp(-(((a - (1.15 - 0.98 * k)) / (0.24 - 0.08 * k)) ** 2)) - 0.05 * Math.exp(-((a / 0.2) ** 2) - (((y + 0.52) / 0.09) ** 2)) + 0.05 * Math.exp(-(((y + 0.6 + 0.06 * Math.min(1.4, a)) / 0.05) ** 2)) * (a > 0.12 && a < 1.3 ? 1 : 0.2);
      at.setX(i, (x / r) * (r + b)); at.setZ(i, (z / r) * (r + b));
    }
    ng.computeVertexNormals(); const neck = mesh(ng, steel, 0, -1.35, -0.16); neck.scale.z = 0.62;
    const env = studio(true); [m, steel, earMat].forEach((x) => { x.envMap = env; });
    const turn = group(head, ear(1), ear(-1)), back = halo(CYAN, 7, 0.2); back.position.set(0.3, 0.3, -2.4);
    bust = group(turn, neck, back); bust.position.set(0, 80, 0); bust.userData = { turn, earMat }; bust.visible = false; scene.add(bust);
  }
  const PARTS = { eyes: [0.27, 0, 0.75], ears: [0.74, -0.08, 0.02], mouth: [0.1, -0.6, 0.78], brain: [0, 0.72, 0.5] };

  const BUILDABLE = ['bell', 'library', 'lookout', 'workshop', 'orchard', 'guest', 'clock', 'square'];

  // A dark photo studio for the metal to reflect: a big soft light on the left, a cyan strip on the right.
  function studio(dark, bright) {
    const s = new T.Scene(), p = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: C3(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    // A painted sphere, not scene.background: this three.js version stores a plain background wrongly in the reflection map.
    s.add(new T.Mesh(new T.SphereGeometry(40, 16, 12), new T.MeshBasicMaterial({ color: C3(bright ? '#5f8fae' : dark ? '#04070a' : '#1a242b'), side: T.BackSide })));
    if (dark) { p('#eaf4ff', 7, 1.8, 9, -10, 3, 2.2); p('#b4c4ce', 0.55, 7, 6, -5, 4, 9); p('#ffffff', 2.6, 8, 2, -2, 10, 1); p('#3fe0f5', 5, 1.4, 11, 10, 1, -4); }
    else if (bright) { p('#fff6e0', 1.2, 10, 8, -9, 8, 5); p('#e8f6ff', 0.8, 12, 4, 0, 10, 0); }
    else { p('#eef6ff', 9, 7, 8, -9, 6, 5); p('#ffffff', 4, 12, 2.5, 0, 10, 0); p('#3fe0f5', 6, 1.6, 12, 10, 1, -3); p('#8fb0c4', 1.6, 4, 7, 5, 2, 10); p('#ff7a1a', 1.2, 8, 1, 0, -8, 4); }
    const g = new T.PMREMGenerator(ren), t = g.fromScene(s, 0.03).texture; g.dispose(); return t;
  }
  function init(canvas) {
    if (!T) return false;
    cam = new T.PerspectiveCamera(36, 1, 0.5, 500);
    try { ren = new T.WebGLRenderer({ canvas, antialias: true }); } catch (e) { ren = null; }
    if (!ren) return false;
    ok = true;
    ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.25; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); scene.fog = new T.FogExp2('#0a0f13', 0.0042); rooms = [studio()]; scene.environment = rooms[0];
    sky = new T.Mesh(new T.SphereGeometry(260, 24, 16), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() } },
      vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 p;uniform vec3 a,b,c;void main(){float h=p.y;vec3 k=mix(b,a,smoothstep(-.12,.42,h));k=mix(k,c,smoothstep(-.12,-.6,h));gl_FragColor=vec4(k,1.);}',
    }));
    hemi = new T.HemisphereLight('#9fc4d8', '#11161b', 0.35); sun = new T.DirectionalLight('#fff', 1);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 5, far: 90 });
    rim = new T.DirectionalLight(CYAN, 0.9); rim.position.set(24, 10, -26);
    island = new T.Group(); scene.add(sky, hemi, sun, rim, island); island.add(land());
    const pts = [], sr = root.Core.rng(11); for (let i = 0; i < 700; i++) { const a = sr() * 6.283, h = 0.02 + sr() * 0.95, q = Math.sqrt(1 - h * h) * 240; pts.push(Math.cos(a) * q, h * 240, Math.sin(a) * q); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); stars = new T.Points(sg, new T.PointsMaterial({ color: '#a9c6d4', size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.55, fog: false })); scene.add(stars);

    const r = root.Core.rng(5), puffs = [0, 1, 2].map((q) => {
      const k = document.createElement('canvas'); k.width = k.height = 256; const x = k.getContext('2d');
      for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()), u = 128 + Math.cos(a) * d * 70, v = 142 + Math.sin(a) * d * 36, z = 22 + r() * 34, g = x.createRadialGradient(u, v, 0, u, v, z), lit = Math.round(70 + 120 * Math.max(0, 1 - v / 190) + r() * 25); g.addColorStop(0, `rgba(${lit},${lit},${lit},.34)`); g.addColorStop(1, `rgba(${lit},${lit},${lit},0)`); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
      // The same puff in pure white, for the bright look.
      const u = document.createElement('canvas'); u.width = u.height = 256; const y = u.getContext('2d'); y.drawImage(k, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, 256, 256);
      const maps = [new T.CanvasTexture(k), new T.CanvasTexture(u)]; skies.push(maps);
      return new T.SpriteMaterial({ map: maps[0], color: '#43596a', transparent: true, opacity: 0.6, depthWrite: false, rotation: (q - 1) * 0.12 });
    });
    clouds = new T.Group();
    for (let i = 0; i < 120; i++) { const m = new T.Sprite(puffs[i % 3]), a = r() * 6.283, q = 20 + Math.sqrt(r()) * 95, z = 24 + r() * 30; m.position.set(Math.cos(a) * q, -15 - r() * 9, Math.sin(a) * q); m.scale.set(z * 1.7, z * 0.75, 1); clouds.add(m); }
    // Pools of real light: warm from the inn, market and school windows, cyan from the pavilion and lighthouse.
    [['#ff9a4a', 1.5, 11, -6.4, 2.2, 7.4], ['#ff9a4a', 1.3, 9, 0.5, 2.4, 7.2], ['#ff9a4a', 0.9, 8, 3.4, 1.8, -0.4], [CYAN, 1.6, 10, 8, 1.7, 6], [CYAN, 1.5, 17, -10, 8.6, -4.6]].forEach(([c, k, d, x, y, z]) => { const l = new T.PointLight(C3(c), k, d, 1.6); l.position.set(x, y, z); island.add(l); pools.push([l, k]); });
    island.add(clouds); makeBust();
    ['market', 'green', 'inn', 'dock', 'light', 'mill', 'farm', 'school'].forEach((k) => { const g = MAKE[k](); g.position.set(PLACES[k].x, 0, PLACES[k].z); island.add(g); props.push(g); });
    BUILDABLE.forEach((k) => {
      const g = group(cyl(1, 1, 0.06, '#d9c79a', 0, 0, 0, 18), cyl(0.05, 0.05, 1, '#8a5a34', 0, 0, 0, 5), box(0.75, 0.42, 0.06, '#fff6e6', 0, 0.8, 0.05));
      g.position.set(PLACES[k].x, 0, PLACES[k].z); island.add(g); sites[k] = g;
    });
    [[-13.6, -3.4, 1.1, 1], [-13, 4.4, 1, 0], [-10.4, 8, 1.1, 0], [-8.2, 11, 0.9, 1], [-1.6, 13.4, 1, 0], [5.4, 13.6, 1, 1], [11, 10, 0.9, 0], [12, 7.6, 1.1, 0], [13.2, 4, 0.9, 1], [12.6, -4, 0, 1], [8.4, -10.6, 1.2, 1], [3.2, -12.4, 1.1, 1], [-6, -12, 1.2, 1], [-5.6, -8, 1, 0], [-8, 0.4, 0.9, 0], [10.8, 2.2, 0.8, 0]]
      .forEach(([x, z, s, p]) => { if (!s) return; const t = p ? pine(s * 1.25) : tree(s * 1.1); t.position.set(x, 0, z); island.add(t); props.push(t); });

    folk = group(); island.add(folk);
    const curve = (p) => new T.CatmullRomCurve3(p.map(([x, z]) => V(x, 0, z)));
    lanes = [curve([[-7.4, 6.9], [-3, 7.2], [0.5, 7.7], [5, 7.9], [7, 7.6]]), curve([[0.5, 7.4], [1.6, 3], [6, -0.4], [13.4, -0.6]]), curve([[1.6, 3], [-0.2, -1.8], [-6, -4.7], [-8.6, -4.2]]), curve([[-7.6, 6.6], [-10, 3], [-11.4, 2.4]]), curve([[-0.6, -1.8], [0.6, -4.4], [5, -5.6]])];
    host = person(1, 1); const hl = halo(CYAN, 1.5, 0.9); hl.position.y = -0.5; host.lamp = hl; host.ar.hand.add(hl, cyl(0.07, 0.07, 0.17, CYAN, 0, -0.55, 0, 14, { emissive: CYAN, emissiveIntensity: 2, metalness: 0 })); host.g.visible = false; island.add(host.g);
    Object.keys(PLACES).forEach((k) => { if (k === 'docks') return; const p = PLACES[k], r = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: haloTex, color: CYAN, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); r.rotation.x = -Math.PI / 2; r.position.set(p.x, 0.07, p.z); r.userData.to = 0; island.add(r); rings[k] = r; });
    const roam = airship('', '', 0.9), home = airship('', '', 1), far = airship('', '', 0.8);
    home.position.set(19.4, 0.2, 2.6); home.rotation.y = -0.5; island.add(roam, home, far); bobs.push([home, 'float', 0.2]);
    ships.push({ o: roam, r: 25, y: 7, s: 0.055, a: 2.4 }, { o: far, r: 38, y: 2, s: -0.035, a: 4.4 });
    LAMPS.forEach((_, i) => {
      const lit = paintable(new T.MeshStandardMaterial({ emissive: C3(CYAN), emissiveIntensity: 0, roughness: 0.16, metalness: 0.5 }), '#2c3740', '#ff7a14');
      const cap = mesh(new T.TorusGeometry(0.42, 0.07, 10, 30), '#c3ced5', 0, 0.86, 0), foot = mesh(new T.TorusGeometry(0.46, 0.09, 10, 30), '#c3ced5', 0, -0.86, 0), hl = halo(CYAN, 6.4, 0); cap.rotation.x = foot.rotation.x = Math.PI / 2;
      const g = group(mesh(new T.SphereGeometry(0.95, 32, 24), lit, 0, 0, 0), cap, foot, cyl(0.03, 0.03, 0.5, '#c3ced5', 0, 0.86, 0, 8), hl);
      g.visible = false; scene.add(g); lampObjs.push({ g, lit, hl, on: 0, to: 0 });
    });
    wear(); setPose(true); resize(); paint();
    addEventListener('resize', resize); new ResizeObserver(resize).observe(canvas.parentElement);
    let px = null; canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('pointerdown', (e) => { px = e.clientX; }); addEventListener('pointerup', () => { px = null; });
    addEventListener('pointermove', (e) => { if (px !== null && view === 'hub') { yaw = Math.max(-0.7, Math.min(0.7, yaw - (e.clientX - px) * 0.005)); px = e.clientX; setPose(); } });
    requestAnimationFrame(tick);
    return true;
  }

  function setPose(now) {
    if (!cam) return;
    const asp = Math.max(0.4, (W - Math.abs(shiftTo) * 2) / H);
    if (view === 'dock') { to.p = V(18, 9, 18); to.l = V(60, 12, -30); }
    else if (view === 'title' && !bright) { const d = Math.max(6.4, 5 / asp); to.p = V(0.5, 80.1, d); to.l = V(0, 79.72, 0); }
    else if (view === 'hub' || view === 'title') { const d = Math.min(120, Math.max(56, 72 / asp)) * (view === 'title' ? 1.22 : 1), up = 0.5; to.p = V(Math.sin(yaw) * d * Math.cos(up), d * Math.sin(up), Math.cos(yaw) * d * Math.cos(up)); to.l = V(1.5, -0.6, 0); }
    else { const p = PLACES[view], d = Math.max(9.6, 8 / asp, p.h * 1.5); to.p = V(p.x + 0.9, 1.75, p.z + d); to.l = V(p.x, 1.2 + p.h * 0.17, p.z); }
    if (now || calm || !at.p) { at.p = to.p.clone(); at.l = to.l.clone(); }
  }
  const lerpC = (list, t) => { const k = t * (list.length - 1), i = Math.min(list.length - 2, Math.floor(k)); return new T.Color(list[i]).lerp(new T.Color(list[i + 1]), k - i); };
  // Puts the dark or the bright look on everything that is already there.
  function wear() {
    if (!ok) return;
    Object.values(mats).forEach(dress); own.forEach(([m, a, b, k]) => { m.color = C3(bright ? b : a); m.metalness = bright ? 0 : k; });
    if (bright && !rooms[1]) rooms[1] = studio(false, true); scene.environment = rooms[bright ? 1 : 0]; scene.fog.color = new T.Color(bright ? '#9fd4f2' : '#0a0f13');
    hemi.color = new T.Color(bright ? '#e6f6ff' : '#9fc4d8'); hemi.groundColor = new T.Color(bright ? '#b9d98f' : '#11161b'); rim.color = new T.Color(bright ? '#ffffff' : CYAN); rim.intensity = bright ? 0.3 : 0.9;
    stars.visible = !bright; pools.forEach(([l, k]) => { l.intensity = bright ? 0 : k; }); halos.forEach((h) => { h.material.opacity = h.userData.a * (bright ? 0.4 : 1); });
    skies.forEach((maps, i) => { const m = clouds.children[i].material; m.map = maps[bright ? 1 : 0]; m.color.set(bright ? '#ffffff' : '#43596a'); if (bright) m.color.multiplyScalar(1.7); m.opacity = bright ? 0.75 : 0.6; });
    lampObjs.forEach((l) => { l.lit.emissive = C3(bright ? '#fff0a0' : CYAN); }); Object.values(rings).forEach((r) => { r.material.blending = bright ? T.NormalBlending : T.AdditiveBlending; });
    paint();
  }
  function paint() {
    if (bright) {
      const s = sky.material.uniforms; s.a.value = lerpC(['#2f98ee', '#3f9ce6', '#5b8ede'], day); s.b.value = lerpC(['#c4ecff', '#d9f1ff', '#ffdcae'], day); s.c.value = lerpC(['#8fd3fb', '#9ad6f8', '#f9c795'], day);
      sun.color = lerpC(['#fff4dc', '#ffeecb', '#ffd39a'], day).convertSRGBToLinear(); sun.intensity = 1.75 - day * 0.25; sun.position.set(-20 + day * 6, 26 - day * 11, 18); hemi.intensity = 0.3; ren.toneMappingExposure = 0.92; beam.material.opacity = 0.05; return;
    }
    sky.material.uniforms.a.value = lerpC(['#070b0f', '#070a0e', '#06070a'], day); sky.material.uniforms.b.value = lerpC(['#16303c', '#1a2a33', '#4a2814'], day); sky.material.uniforms.c.value = lerpC(['#070b0e', '#070a0d', '#0c0807'], day);
    sun.color = lerpC(['#e9f4ff', '#f2ece6', '#ffb27a'], day).convertSRGBToLinear(); sun.intensity = 2.7 - day * 0.8; sun.position.set(-20 + day * 6, 26 - day * 11, 18);
    ren.toneMappingExposure = 1.25; beam.material.opacity = 0.07 + day * 0.07; const t = view === 'title'; hemi.intensity = t ? 0.06 : 0.35;
    if (t) { sun.intensity = 0.3; ren.toneMappingExposure = 1.05; [['a', '#050607'], ['b', '#0e1a21'], ['c', '#060708']].forEach(([k, c]) => { sky.material.uniforms[k].value = new T.Color(c); }); }
  }

  function lampSpot(i) {
    const c = new T.PerspectiveCamera(36, W / H, 0.5, 500); c.position.set(18, 9, 18); c.lookAt(60, 12, -30); c.updateMatrixWorld();
    const d = 26, h = Math.tan((18 * Math.PI) / 180) * d, w = Math.min(h * (W / H), h * 1.75);
    return V(LAMPS[i][0] * w * 0.86, LAMPS[i][1] * h * (W < H ? 0.64 : 0.56) - h * (W < H ? 0.22 : 0.1), -d).applyMatrix4(c.matrixWorld);
  }
  function resize() {
    const p = ren && ren.domElement.parentElement; if (!p) return;
    W = p.clientWidth || 1; H = p.clientHeight || 1;
    const best = Math.min(devicePixelRatio || 1, 2); ren.setPixelRatio([best, Math.min(best, 1), 0.75][Math.min(step, 2)]); ren.setSize(W, H, false);
    cam.aspect = W / H; cam.setViewOffset(W, H, shift, lift, W, H); cam.updateProjectionMatrix();
    lampObjs.forEach((l, i) => l.g.position.copy(lampSpot(i)));
    setPose(calm);
  }

  let last = 0, slow = 0, step = 0, rest = false, skip = 0;
  // Older computers: if frames stay slow for a few seconds, first draw fewer pixels, then drop shadows.
  function ease(dt) {
    slow = Math.max(0, slow + (dt > 0.042 ? dt : -dt * 2)); if (slow < 3 || step > 2) return; slow = 0; step++;
    if (step === 3) { ren.shadowMap.enabled = false; scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } resize();
  }
  function tick(ms) {
    requestAnimationFrame(tick);
    if (hidden || document.hidden) { last = ms; return; }
    // Behind a page that covers nearly everything, one picture in three is enough. The page itself then moves smoothly on slower phones.
    if (rest && ++skip % 3) return;
    const dt = Math.min(rest ? 0.15 : 0.05, (ms - last) / 1000 || 0), t = ms / 1000; last = ms; if (!rest) ease(dt);
    if (Math.abs(shift - shiftTo) + Math.abs(lift - liftTo) > 0.3) { const e = 1 - Math.exp(-dt * 5); shift += (shiftTo - shift) * e; lift += (liftTo - lift) * e; cam.setViewOffset(W, H, shift, lift, W, H); }
    const k = calm ? 1 : 1 - Math.exp(-dt * 2.6);
    at.p.lerp(to.p, k); at.l.lerp(to.l, k); cam.position.copy(at.p); cam.lookAt(at.l);
    if (Math.abs(day - dayTo) > 0.002) { day += (dayTo - day) * (calm ? 1 : 1 - Math.exp(-dt * 1.5)); paint(); }
    if (!calm) {
      spin.forEach(([o, a, s]) => { o.rotation[a] += s * dt; });
      bobs.forEach(([o, kind, y]) => { if (kind === 'swing') o.rotation.z = Math.sin(t * 1.4) * 0.12; else o.position.y = y + Math.sin(t * 0.9) * 0.22; });
      if (beam) beam.rotation.y = t * 0.35;
    }
    walkers.forEach((w) => {
      if (calm) return; w.rest -= dt; const near = Math.min(w.u, 1 - w.u);
      if (w.rest > 0) { stand(w, t, w.how); return; }
      w.ph += dt * 5.4 * w.v; w.u += (w.dir * dt * 0.8 * w.v) / w.len; if (w.u >= 1 || w.u <= 0) { w.u = Math.max(0, Math.min(1, w.u)); w.dir *= -1; w.rest = 4 + ((w.ph * 7) % 5); w.how = w.how === 'talk' ? '' : 'talk'; }
      const p = lanes[w.lane].getPointAt(w.u), d = lanes[w.lane].getTangentAt(w.u), a = Math.atan2(d.x * w.dir, d.z * w.dir); w.g.position.set(p.x + d.z * w.off, 0.03, p.z - d.x * w.off); let e = a - w.g.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); w.g.rotation.y += e * Math.min(1, dt * 5); walk(w, w.ph);
    });
    if (host.g.visible) stand(host, calm ? 1.4 : t, hostHow);
    Object.keys(rings).forEach((k) => { const r = rings[k], a = r.userData.to; r.material.opacity += (a * (calm ? 1 : 0.8 + 0.2 * Math.sin(t * 1.8)) - r.material.opacity) * Math.min(1, dt * 4); r.visible = r.material.opacity > 0.01; });
    if (bust.visible) {
      const c = calm ? 0 : t % 9, step = Math.floor(c / 3), on = calm ? 0.8 : Math.sin(((c % 3) / 3) * Math.PI) ** 0.7, b = bust.userData; glow.time.value = calm ? 0 : t;
      ['eyes', 'ears', 'mouth'].forEach((k, i) => { const g = calm || i === step ? on : 0; if (k === "ears") b.earMat.emissiveIntensity = g * 0.7; glow[k].value = g; }); root.World.part = calm ? '' : ['eyes', 'ears', 'mouth'][step];
      if (!calm) { b.turn.rotation.set(0.05 + Math.sin(t * 0.5) * 0.03, -0.42 + Math.sin(t * 0.26) * 0.34, Math.sin(t * 0.33) * 0.02); bust.position.y = 80 + Math.sin(t * 1.25) * 0.012; } else b.turn.rotation.y = -0.45;
    }
    ships.forEach((s) => { if (!calm) s.a += s.s * dt; s.o.position.set(Math.cos(s.a) * s.r, s.y + Math.sin(t * 0.7 + s.r) * (calm ? 0 : 0.35), Math.sin(s.a) * s.r - 6); s.o.rotation.y = -s.a - Math.PI / 2 + (s.s < 0 ? Math.PI : 0) + Math.PI; });
    for (let i = bits.length - 1; i >= 0; i--) if (bits[i](dt)) bits.splice(i, 1);
    lampObjs.forEach((l, i) => {
      l.on += (l.to - l.on) * (1 - Math.exp(-dt * 16)); l.lit.emissiveIntensity = bright ? l.on * 0.9 : 0.04 + l.on * 2.6; l.hl.material.opacity = l.on * (bright ? 0.5 : 0.85); l.g.scale.setScalar(1 + l.on * 0.1);
      if (l.g.visible && !calm) l.g.rotation.y = Math.sin(t + i) * 0.1;
    });
    ren.render(scene, cam);
    if (root.World.onframe) root.World.onframe();
  }

  function project(v) { const p = v.clone().project(cam); return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H]; }
  function sparkle(x, y, z, n) {
    if (calm || !ok) return;
    const cs = bright ? ['#ff4f4f', '#ffd21f', '#2f86ff', '#3fbf5a', '#ffffff'] : [CYAN, '#ffffff', EMBER, CYAN, '#bfe9f2'];
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), new T.MeshBasicMaterial({ color: cs[i % 5] })), a = Math.random() * 6.283, s = 2 + Math.random() * 4, v = V(Math.cos(a) * s, 3 + Math.random() * 5, Math.sin(a) * s); let life = 1.5;
      m.position.set(x, y, z); scene.add(m);
      bits.push((dt) => { life -= dt; v.y -= 7 * dt; m.position.addScaledVector(v, dt); m.scale.setScalar(Math.max(0.01, life)); if (life > 0) return false; scene.remove(m); m.geometry.dispose(); m.material.dispose(); return true; });
    }
  }
  function fly(a, b, end) {
    if (calm || !ok) return;
    const o = airship('#e8574a', '#fff6e6', 0.5); island.add(o); let t = 0; const m = a.clone().lerp(b, 0.5); m.y += 5;
    bits.push((dt) => {
      t = Math.min(1, t + dt / 2.2); const e = t * t * (3 - 2 * t), p = a.clone().lerp(m, e).lerp(m.clone().lerp(b, e), e), dir = p.clone().sub(o.position); o.position.copy(p); if (t > 0.02) o.rotation.y = Math.atan2(-dir.z, dir.x);
      if (t < 1) return false; island.remove(o); if (end) end(); return true;
    });
  }

  root.World = {
    init, PLACES, LAMPS, get ok() { return ok; }, onframe: null,
    go(v) {
      const cut = v === 'title' || view === 'title'; view = v; const dock = v === 'dock', title = v === 'title', head = title && !bright; lampObjs.forEach((l) => { l.g.visible = dock; l.to = 0; }); if (!ok) return;
      folk.visible = !dock; bust.visible = head; island.visible = !head; ships.forEach((q) => { q.o.visible = !title; }); Object.values(rings).forEach((r) => { if (v !== 'hub') r.userData.to = 0; });
      const inWay = (g) => { const q = PLACES[v], a = g.position; g.visible = title || v === 'hub' || dock || !q || !(a.z > q.z + 2 && Math.abs(a.x - q.x) < 7); };
      props.forEach(inWay); Object.keys(sites).forEach((k) => { if (built[k]) inWay(built[k]); else inWay(sites[k]); });
      const p = PLACES[v]; host.g.visible = !!p && !dock; if (p) { hostHow = { green: 'wave', market: 'talk', inn: 'talk', light: 'lantern' }[v] || ''; host.seed = 1.4 - last / 1000; host.g.position.set(p.x - 0.75, 0.03, p.z + 4.3); host.g.rotation.y = 0.3; host.ar.hand.children.forEach((c) => { c.visible = hostHow === 'lantern'; }); }
      paint(); setPose(cut);
    },
    // Lights the ground under the places you can visit: cyan for open, orange for double pay.
    mark(map) { Object.keys(rings).forEach((k) => { rings[k].userData.to = map[k] ? 0.55 : 0; if (map[k]) rings[k].material.color.set(bright ? (map[k] === 2 ? '#ff8a1f' : '#ffffff') : map[k] === 2 ? EMBER : CYAN); }); },
    // 'bright' or anything else, which means dark. It can change at any moment.
    look(v) { const k = v === 'bright'; if (k === bright) return; bright = k; if (!ok) return; wear(); if (view === 'title') root.World.go('title'); },
    part: '', partAt(k) { if (!ok || !bust.visible) return null; const v = V(...PARTS[k]); bust.userData.turn.updateWorldMatrix(true, false); return project(v.applyMatrix4(bust.userData.turn.matrixWorld)); },
    // Slides the picture so its subject stays in the part of the screen that no panel covers.
    shift(px, py) { shiftTo = px; liftTo = py || 0; if (calm || view === 'dock' || view === 'title') { shift = shiftTo; lift = liftTo; } if (ren) resize(); },
    time(t) { dayTo = t; }, sleep(on) { hidden = on; }, rest(on) { rest = on; },
    lamp(i, on) { if (lampObjs[i]) lampObjs[i].to = on ? 1 : 0; },
    // Screen position of each lantern in the dock view, worked out without waiting for the camera to arrive.
    lampAt(i) {
      if (!ok) { const p = document.getElementById('stage'); return [(LAMPS[i][0] * 0.42 + 0.5) * p.clientWidth, (0.55 - LAMPS[i][1] * 0.3) * p.clientHeight]; }
      const c = new T.PerspectiveCamera(36, W / H, 0.5, 500); c.position.set(18, 9, 18); c.lookAt(60, 12, -30); c.updateMatrixWorld(); c.updateProjectionMatrix();
      const p = lampSpot(i).project(c); return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H];
    },
    tag(k) { const p = PLACES[k]; return ok ? project(V(p.x, p.h, p.z)) : null; },
    build(list, fresh) {
      if (!ok) return;
      BUILDABLE.forEach((k) => {
        if (list.includes(k) && !built[k]) {
          const g = (built[k] = MAKE[k]()); g.position.set(PLACES[k].x, 0, PLACES[k].z); island.add(g); sites[k].visible = false;
          if (fresh === k && !calm) { let t = 0; g.scale.setScalar(0.01); bits.push((dt) => { t += dt * 1.6; const e = Math.min(1, t); g.scale.setScalar(Math.max(0.01, 1 + 2.7 * Math.pow(e - 1, 3) + 1.7 * Math.pow(e - 1, 2))); return t >= 1; }); }
          if (fresh === k) sparkle(PLACES[k].x, 3, PLACES[k].z, 40);
        } else if (!list.includes(k) && built[k]) { island.remove(built[k]); delete built[k]; sites[k].visible = true; }
      });
    },
    people(list) {
      if (!ok) return;
      while (walkers.length < Math.min(10, list.length)) {
        const i = walkers.length, w = person(i + 2, 0.74 + (i % 3) * 0.03, list[i]); Object.assign(w, { lane: i % lanes.length, u: ((i * 0.37) % 0.9) + 0.05, dir: i % 2 ? 1 : -1, v: 0.82 + (i % 4) * 0.09, ph: i * 2, off: i % 2 ? 0.24 : -0.24, rest: i % 3 === 0 ? 3 : 0, how: 'talk' });
        w.len = lanes[w.lane].getLength(); const p = lanes[w.lane].getPointAt(w.u); w.g.position.set(p.x, 0.03, p.z); stand(w, 0, ''); folk.add(w.g); walkers.push(w);
      }
      while (walkers.length > Math.min(10, list.length)) folk.remove(walkers.pop().g);
    },
    send(k) { const a = PLACES.market, b = PLACES[k]; if (ok) fly(V(a.x, 3, a.z), V(b.x, b.h * 0.7, b.z), () => sparkle(b.x, b.h * 0.7, b.z, 14)); },
    // An airship follows the lit lanterns in to the dock.
    arrive() { if (ok) fly(lampSpot(2), V(21, 4, 6)); },
    party() { let n = 0; const go = () => { const k = Object.keys(PLACES)[Math.floor(Math.random() * 15)]; sparkle(PLACES[k].x, 7, PLACES[k].z, 30); if (++n < 14) setTimeout(go, 350); }; go(); },
  };
})(window);
