// Draws villager portraits as SVG: studio light from the left, a cyan rim light behind, dark backdrop.
// A "look" is { id, skin, hc, hair, cloth, extra }.
(function (root) {
  const SKIN = ['#e6bd9f', '#d6a27c', '#c08a60', '#a06c46', '#7c5033', '#5a3826'];
  const STYLES = ['curly', 'bald', 'bun', 'short', 'long', 'swept', 'bob', 'braid', 'pixie', 'crop'];
  const HAIR = ['#8e3b22', '#3d2a20', '#17161a', '#d9d6d0', '#8b8f95', '#c39a55', '#a8662f', '#5c4030', '#e8e4dc', '#6b6f78'];
  const CLOTH = ['#2b4c58', '#5a3a2c', '#6b5a35', '#3b3a55', '#5c3040', '#2f4a3a', '#7a4326', '#3f4650'];

  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('');
  }
  const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const dots = (list) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');

  const BACK = {
    long: '<path d="M52 84C44 26 78 16 102 16c32 0 56 20 50 74-2 34 6 58 0 86l-34-4-4-50H86l-4 50-34 4c-6-28 4-56 4-92z"/>',
    bob: '<path d="M52 88C46 28 78 18 102 18c32 0 54 22 48 70l2 52c-10 8-24 8-34 4l-4-22H86l-4 22c-10 4-24 4-34-4z"/>',
    bun: '<circle cx="100" cy="21" r="15"/>',
    braid: '<path d="M128 40c22 14 24 50 20 76z"/>' + `<g>${dots([[148, 118, 9], [151, 132, 9], [152, 146, 9], [151, 160, 9], [149, 174, 8], [147, 187, 6]])}</g>`,
    curly: `<g>${dots([[56, 72, 13], [52, 90, 12], [54, 108, 11], [146, 72, 13], [149, 90, 12], [147, 108, 11], [66, 50, 15], [136, 50, 15], [84, 34, 16], [118, 34, 16], [101, 28, 15]])}</g>`,
  };
  const FRONT = {
    long: '<path d="M100 24C74 24 56 48 57 100c8-20 22-40 45-56 21 16 33 36 41 56 1-52-17-76-43-76z"/>',
    bob: '<path d="M57 98C52 46 76 23 100 23c26 0 48 23 43 75-2-13-6-22-13-30-20 5-42 5-60 0-7 8-11 17-13 30z"/>',
    braid: '<path d="M59 86C54 46 76 26 101 26c25 0 45 20 40 62-6-20-17-32-36-37-20 4-38 16-46 35z"/>',
    bun: '<path d="M59 86C55 46 76 27 100 27s45 19 41 59c-6-19-18-32-41-34-23 2-35 15-41 34z"/>',
    curly: '<path d="M58 84c-7-4-7-12-2-16-5-8 0-16 7-17-1-9 8-15 15-12 3-9 14-11 20-5 6-6 17-4 20 4 8-3 16 3 15 12 8 1 12 9 7 17 5 5 4 13-3 17-1-9-4-14-9-17-4 4-11 3-13-2-4 5-12 5-15-1-4 5-12 5-15 0-4 5-11 5-14 1-7 4-11 10-13 19z"/>',
    short: '<path d="M58 90C51 48 72 24 102 24c32 0 48 25 41 66-3-9-4-20-11-30-14 5-40 3-55-6-10 8-15 20-19 36z"/>',
    swept: '<path d="M58 88C53 62 57 40 74 29c24-19 60-10 70 17 4 14 1 28-2 42-3-14-8-24-16-30-17 5-35 3-50 7-10 6-15 14-18 23z"/>',
    pixie: '<path d="M57 96C49 50 70 23 102 23s49 27 41 73c-2-13-6-23-15-33-16 13-43 17-62 10-4 7-7 14-9 23z"/>',
    crop: '<path opacity=".88" d="M60 82c-2-34 17-51 40-51s42 17 40 51c-3-13-9-21-18-26-14-5-30-5-44 0-9 5-15 13-18 26z"/>',
    bald: '',
  };
  let uid = 0;

  function portrait(o) {
    const h = hash(o.id), u = 'f' + ++uid, skin = SKIN[o.skin], has = (x) => (o.extra || []).includes(x);
    const w = [40, 42.5, 38][h % 3], jw = [27, 33, 22][h % 3], ch = [14, 20, 9][h % 3], chin = [149, 147, 153][h % 3];
    const L = 100 - w, R = 100 + w, line = shade(skin, -0.62), deep = shade(skin, -0.4);
    const iris = o.skin > 3 ? '#2a1810' : ['#4a3323', '#54707a', '#4d5f45'][(h >> 3) % 3];
    const head = `M100 33C${R + 1} 33 ${R + 4} 76 ${R} 98c-2 24-${w - jw} 41-${w - ch} ${chin - 98}q-${ch} 6-${2 * ch} 0C${100 - jw} 139 ${L + 2} 122 ${L} 98 ${L - 4} 76 ${L - 1} 33 100 33z`;
    const body = 'M4 200c4-24 42-29 74-37q22 20 44 0c32 8 70 13 74 37z';
    const old = has('lines') || ['#d9d6d0', '#e8e4dc', '#8b8f95'].includes(o.hc);
    const hair = FRONT[o.hair], back = BACK[o.hair] || '';
    const brow = shade(o.hc, o.hc === '#17161a' ? 0.05 : -0.3), thick = has('eyebrows') ? 4.500 : 2.200;
    let s = `<svg viewBox="0 0 200 200" aria-hidden="true"><defs>
      <radialGradient id="${u}b" cx=".36" cy=".34" r=".85"><stop offset="0" stop-color="#3a4a55"/><stop offset=".55" stop-color="#182027"/><stop offset="1" stop-color="#090b0e"/></radialGradient>
      <linearGradient id="${u}s" x1="0" y1=".1" x2="1" y2=".25"><stop offset="0" stop-color="${shade(skin, 0.2)}"/><stop offset=".45" stop-color="${skin}"/><stop offset="1" stop-color="${shade(skin, -0.56)}"/></linearGradient>
      <linearGradient id="${u}h" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="${shade(o.hc, 0.24)}"/><stop offset=".45" stop-color="${o.hc}"/><stop offset="1" stop-color="${shade(o.hc, -0.55)}"/></linearGradient>
      <linearGradient id="${u}c" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="${shade(o.cloth, 0.22)}"/><stop offset=".5" stop-color="${o.cloth}"/><stop offset="1" stop-color="${shade(o.cloth, -0.62)}"/></linearGradient>
      <radialGradient id="${u}e"><stop offset="0" stop-color="${line}" stop-opacity=".6"/><stop offset="1" stop-color="${line}" stop-opacity="0"/></radialGradient></defs>
      <rect width="200" height="200" fill="url(#${u}b)"/>`;
    // Rim light: a cyan copy of the outline, peeking out on the right.
    s += `<g transform="translate(2.600 -.6)" fill="#3fe0f5" opacity=".85"><path class="bd" d="${body}"/><g class="hd">${back}<path d="${head}"/>${hair}</g></g>`;
    s += `<g class="hd" fill="${shade(o.hc, -0.45)}">${back}</g><g class="bd">`;
    s += `<path d="M81 132l-3 36q22 20 44 0l-3-36z" fill="${deep}"/><path d="M81 140q18 20 38 2l1 12q-20 18-40 2z" fill="${line}" opacity=".55"/><path d="${body}" fill="url(#${u}c)"/>`;
    s += ['<path d="M74 164q26 28 52 0l5 5q-31 32-62 0z" fill="#ffffff" opacity=".13"/>',
      `<path d="M77 158q23 20 46 0l3 14q-26 20-52 0z" fill="${shade(o.cloth, 0.1)}"/><path d="M75 170q26 18 50 0" stroke="#000" opacity=".35" stroke-width="2" fill="none"/>`,
      `<path d="M78 163l22 32-28 5-16-32zM122 163l-22 32 28 5 16-32z" fill="${shade(o.cloth, -0.35)}"/><path d="M78 163l22 32M122 163l-22 32" stroke="#ffffff" opacity=".22" stroke-width="1.500"/>`][(h >> 5) % 3];
    s += `</g><g class="hd"><ellipse cx="${L - 1}" cy="98" rx="5.500" ry="11" fill="${skin}"/><ellipse cx="${R + 1}" cy="98" rx="5.500" ry="11" fill="${shade(skin, -0.55)}"/>`;
    s += `<path d="${head}" fill="url(#${u}s)"/>`;
    if (o.hair === 'bald') s += `<ellipse cx="84" cy="50" rx="15" ry="8" fill="#fff" opacity=".2" transform="rotate(-24 84 50)"/>`;
    s += `<g fill="url(#${u}e)"><ellipse cx="82" cy="92" rx="17" ry="11"/><ellipse cx="119" cy="92" rx="17" ry="11"/><ellipse cx="100" cy="126" rx="15" ry="5"/><ellipse cx="101" cy="143" rx="13" ry="4"/></g>`;
    s += `<path d="M${L + 5} 108q10 8 12 24-9-8-12-24z" fill="${line}" opacity=".2"/><ellipse cx="76" cy="107" rx="10" ry="6" fill="#fff" opacity=".1"/>`;
    if (old) s += `<g stroke="${line}" stroke-width="1.300" fill="none" opacity=".5" stroke-linecap="round"><path d="M84 117q-6 7-6 15M117 117q6 7 6 15M66 97l-4-2M66 100l-4 1M134 97l4-2M134 100l4 1M75 101q7 4 14 1M112 102q7 3 14-1"/>${o.hair === 'bald' || o.hair === 'swept' || o.hair === 'bun' ? '<path d="M80 66q20-4 40 0M83 73q17-3 34 0"/>' : ''}</g>`;
    if (has('freckles')) s += `<g fill="${deep}" opacity=".75">${dots([[72, 106, 1.200], [77, 110, 1.300], [82, 107, 1.100], [87, 111, 1.100], [70, 111, 1], [113, 111, 1.100], [118, 107, 1.200], [123, 110, 1.200], [128, 107, 1], [95, 104, 1], [104, 105, 1]])}</g>`;
    for (const x of [82, 118]) {
      s += `<path d="M${x - 9} 94.500q9-7.500 18 0-9 5-18 0z" fill="#e7e2db"/><circle cx="${x}" cy="93.600" r="3.900" fill="${iris}"/><circle cx="${x}" cy="93.600" r="1.900" fill="#0b0808"/><circle cx="${x - 1.400}" cy="92.200" r="1" fill="#fff"/>`;
      s += `<path d="M${x - 10} 95q10-9 20-.5" stroke="${line}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M${x - 9} 89.500q9-5.500 18 0" stroke="${line}" stroke-width="1" opacity=".5" fill="none"/>`;
    }
    s += `<g class="lid" fill="${shade(skin, -0.14)}"><path d="M71 95q11-10 22 0-11 5-22 0z"/><path d="M107 95q11-10 22 0-11 5-22 0z"/></g>`;
    const by = has('glasses') || has('roundglasses') ? 80 : 82;
    s += `<g fill="${brow}"><path d="M70 ${by + 2}q11-8 24-3l-1 ${thick}q-12-4-23 ${thick * 0.45}z"/><path d="M130 ${by + 2}q-11-8-24-3l1 ${thick}q12-4 23 ${thick * 0.45}z"/></g>`;
    s += `<path d="M103 92q3 13 7 22 1 7-8 8 3-16 1-30z" fill="${line}" opacity=".38"/><path d="M97 92q-1 14-2 23" stroke="#fff" stroke-width="2.600" opacity=".16" stroke-linecap="round" fill="none"/><path d="M91 118q2 5 6 3M109 118q-2 5-6 3" stroke="${line}" stroke-width="1.800" fill="none" stroke-linecap="round"/>`;
    if (has('beard') || has('longbeard')) {
      const end = has('longbeard') ? 'C146 140 134 178 101 196 68 178 54 140 ' : 'C143 130 130 159 100 162 70 159 57 130 ';
      s += `<path d="M${L + 1} 102c3 16 9 21 21 21 10-6 ${2 * w - 54}-6 ${2 * w - 44} 0 12 0 18-5 21-21${end}${L + 1} 102z" fill="url(#${u}h)"/><path d="M78 134q3 12 11 19M122 134q-3 12-11 19M100 145v12" stroke="#000" opacity=".22" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    }
    const lip = shade(o.skin > 3 ? '#8a4a40' : '#a8584c', has('beard') || has('longbeard') ? -0.2 : 0);
    s += `<ellipse class="mo" cx="100" cy="134" rx="11" ry="5.500" fill="#2a0f0e"/><path d="M86 132.500q8-4 14-2 6-2 14 2-14 3.500-28 0z" fill="${shade(lip, -0.3)}"/><path class="lp" d="M88 133.500q12 3 24 0-4 7-12 7t-12-7z" fill="${lip}"/><path d="M84.500 132q15 4 31 0" stroke="${line}" stroke-width="1.300" fill="none" stroke-linecap="round"/>`;
    if (has('moustache')) s += `<path d="M100 124c-7-3-22-1-28 9 11 1 22 0 28-4 6 4 17 5 28 4-6-10-21-12-28-9z" fill="url(#${u}h)"/>`;
    s += `<g fill="url(#${u}h)">${hair}</g>`;
    if (hair && o.hair !== 'crop' && o.hair !== 'curly') s += `<path d="M68 58q8-20 28-25M74 62q8-15 22-20" stroke="#fff" opacity=".16" stroke-width="2.200" fill="none" stroke-linecap="round"/>`;
    if (has('glasses')) s += `<g fill="#9fdcea22" stroke="#dfe6ea" stroke-width="2.600"><rect x="67" y="84" width="29" height="20" rx="4"/><rect x="104" y="84" width="29" height="20" rx="4"/><path d="M96 91q4-3 8 0M67 90l-${67 - L} 1M133 90l${R - 133} 1" fill="none"/></g>`;
    if (has('roundglasses')) s += `<g fill="#9fdcea22" stroke="#d9a35c" stroke-width="2.400"><circle cx="82" cy="94" r="14"/><circle cx="118" cy="94" r="14"/><path d="M96 92q4-3 8 0M68 91l-${68 - L} 0M132 91l${R - 132} 0" fill="none"/></g>`;
    if (has('earrings')) s += `<g fill="#e9c46a"><circle cx="${L - 2}" cy="114" r="4"/><circle cx="${R + 2}" cy="114" r="4"/></g>`;
    if (has('hat')) s += '<path d="M66 54C64 8 136 8 134 54z" fill="#2a2f36"/><path d="M66 46q34 9 68 0v9q-34 9-68 0z" fill="#ff7a1a"/><path d="M34 60q66-20 132 0-66 16-132 0z" fill="#3a414a"/><path d="M34 60q66-20 132 0" stroke="#8fa1ad" stroke-width="1.500" fill="none"/>';
    if (has('cap')) s += '<path d="M55 64C50 10 150 10 145 64z" fill="#3b4650"/><path d="M53 58q47-12 94 0l1 13q-48-12-96 0z" fill="#566571"/><path d="M64 57v11M76 55v11M88 53.500v11M100 53v11M112 53.500v11M124 55v11M136 57v11" stroke="#2a323a" stroke-width="2"/>';
    s += '</g>';
    if (has('scarf')) s += '<g class="bd"><path d="M70 156q30 22 60 0l8 16q-38 24-76 0z" fill="#c65a1a"/><path d="M70 156q30 22 60 0" stroke="#ffb27a" stroke-width="2" fill="none"/><path d="M116 172l16 28h-24l-6-24z" fill="#8f3f10"/></g>';
    return s.replace('<svg ', `<svg style="--d:${-(h % 50) / 10}s" `) + '</svg>';
  }

  // Fresh faces for each check-up: every one differs in hair style and hair colour.
  function strangers(n, r) {
    const pick = root.Core.shuffle, st = pick(STYLES, r), hc = pick(HAIR, r), cl = pick(CLOTH, r);
    const ex = pick(['glasses', 'freckles', 'earrings', 'roundglasses', 'scarf', 'eyebrows', 'hat', 'cap'], r), sk = pick([0, 1, 2, 3, 4, 5], r);
    return Array.from({ length: n }, (_, i) => ({ id: 'x' + Math.floor(r() * 1e6), skin: sk[i % 6], hc: hc[i], hair: st[i], cloth: cl[i % cl.length], extra: i % 2 ? [ex[i]] : [] }));
  }
  root.Faces = { portrait, strangers, SKIN, shade };
})(window);
