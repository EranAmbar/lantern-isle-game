// Small charts in plain SVG: one measure per chart, large text, and every number also in a table below.
// Light and shade give the line, the dots and the columns a body. They never change where a value stands.
const Chart = (() => {
  const INK = 'var(--ink)', SOFT = 'var(--soft)', GRID = 'var(--track)', LINE = 'var(--bar-me)', PLATE = 'var(--panel)';
  let list = [], made = 0;
  // Shading for one drawing: the fill below the line, a dot lit from the upper left, and a round column.
  const paints = (n) => `<defs><linearGradient id="area${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--bar-me)" stop-opacity=".42"/><stop offset="1" stop-color="var(--bar-me)" stop-opacity=".03"/></linearGradient><radialGradient id="ball${n}" cx=".34" cy=".28" r=".78"><stop offset="0" stop-color="var(--ball)"/><stop offset=".38" stop-color="var(--bar-hi)"/><stop offset="1" stop-color="var(--bar-me)"/></radialGradient><linearGradient id="col${n}"><stop offset="0" stop-color="var(--bar-me)"/><stop offset=".34" stop-color="var(--bar-hi)"/><stop offset="1" stop-color="var(--bar-lo)"/></linearGradient><filter id="soft${n}" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="3"/></filter></defs>`;
  const f = (n) => n.toFixed(1);
  // The drawing always runs left to right; Hebrew words inside it keep their own direction.
  const word = (t) => (Lang.he ? '\u2067' + t + '\u2069' : t);
  // Clean steps for the side scale, three or four of them.
  function ticks(max) { const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((s) => max / s <= 4) || max / 4; const out = []; for (let v = 0; v < max + step * 0.999; v += step) out.push(v); return out; }
  const table = (c) => (c.ages ? ageTable(c) : `<details><summary>${L('Show the numbers')}</summary><table><tbody>${c.points.map((p) => `<tr><td>${p.label}</td><td>${c.show(p.y)}${p.hollow ? ` (${L('warm-up')})` : ''}</td></tr>`).join('')}${c.base ? `<tr><td>${L('Baseline')}</td><td>${c.show(c.base)}</td></tr>` : ''}${c.band ? `<tr><td>${c.band[2]}</td><td>${L('{0} to {1}', f(c.band[0]), f(c.band[1]))}</td></tr>` : ''}</tbody></table></details>`);
  // c: { title, note, points: [{ label, y, hollow }], base, max, show(y), bars, steps: true leaves out the side numbers, band: [from, to, name] }
  function html(c) { list.push(c); return `<figure class="chart"><figcaption><b>${c.title}</b><span class="tip" role="status">${c.note || ''}</span></figcaption><div class="plot" data-chart="${list.length - 1}"></div>${table(c)}</figure>`; }
  function draw(box) {
    if (list[+box.dataset.chart].ages) return drawAges(box, list[+box.dataset.chart]);
    const c = list[+box.dataset.chart], id = ++made, n = c.points.length, W = Math.max(240, box.clientWidth), H = 178, r = 26, t = 30, b = 32, tk = ticks(Math.max(c.max || 0, c.base || 0, ...c.points.map((p) => p.y))), top = tk[tk.length - 1], l = top >= 1000 ? 56 : 44;
    const step = (W - l - r) / Math.max(1, c.bars ? n : n - 1), x = (i) => (c.bars ? l + step * (i + 0.5) : n === 1 ? (l + W - r) / 2 : l + step * i), y = (v) => H - b - (v / top) * (H - b - t);
    let s = tk.map((v) => `<line x1="${l}" x2="${W - r}" y1="${f(y(v))}" y2="${f(y(v))}" stroke="${GRID}"/>${c.steps ? '' : `<text x="${l - 9}" y="${f(y(v) + 5)}" text-anchor="end">${Lang.number(v)}</text>`}`).join('');
    // Where most people of the player's age are: a quiet band behind everything, with its name in the corner.
    if (c.band) { const [lo, hi, name] = c.band; s = `<rect x="${l}" y="${f(y(Math.min(top, hi)))}" width="${W - r - l}" height="${f(y(lo) - y(Math.min(top, hi)))}" fill="var(--band)"/>` + s + `<text class="mark" x="${l + 6}" y="${f(y(Math.min(top, hi)) - 7)}">${word(name)}</text>`; }
    const last = c.points[n - 1], wide = W / n > 74, on = c.points.map((_, i) => i).filter((i) => wide || i === 0 || i === n - 1);
    s += on.map((i) => `<text class="day" x="${f(x(i))}" y="${H - 9}" text-anchor="${c.bars || n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${word(c.points[i].label)}</text>`).join('');
    if (c.base) s += `<line x1="${l}" x2="${W - r}" y1="${f(y(c.base))}" y2="${f(y(c.base))}" stroke="${SOFT}" stroke-width="1.5" stroke-dasharray="6 4"/>`;
    s = paints(id) + s; if (c.bars) { const w = Math.min(24, step - 4); s += c.points.map((p, i) => { const h = Math.max(0, H - b - y(p.y)), q = Math.min(4, h); return h ? `<path d="M${f(x(i) - w / 2)} ${H - b}v${f(-(h - q))}q0 ${-q} ${q} ${-q}h${f(w - 2 * q)}q${q} 0 ${q} ${q}v${f(h - q)}z" fill="url(#col${id})"/>` : ''; }).join(''); }
    else {
      const at = c.points.map((p, i) => f(x(i)) + ',' + f(y(p.y))), line = (cls, more) => `<polyline class="${cls}" pathLength="1" points="${at.join(' ')}" fill="none" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
      if (n > 1) s += `<path class="fill" d="M${f(x(0))},${H - b}L${at.join('L')}L${f(x(n - 1))},${H - b}Z" fill="url(#area${id})"/>` + line('ln', `stroke="var(--shade)" stroke-width="5" transform="translate(1 6)" filter="url(#soft${id})"`) + line('ln', `stroke="${LINE}" stroke-width="4.5"`) + line('ln', `stroke="var(--bar-hi)" stroke-width="1.6" transform="translate(-.4 -.9)"`);
      s += c.points.map((p, i) => (n > 14 && i < n - 1 && !p.hollow ? '' : `<circle class="ball" style="--i:${(i / Math.max(1, n - 1)).toFixed(2)}" cx="${f(x(i))}" cy="${f(y(p.y))}" r="${i === n - 1 ? 8 : 6}" fill="${p.hollow ? PLATE : `url(#ball${id})`}" stroke="${p.hollow ? LINE : PLATE}" stroke-width="2"/>`)).join('');
    }
    // The last value stands clear of the line: below it when the line comes down from above.
    const under = !c.bars && n > 1 && c.points[n - 2].y > last.y && y(last.y) + 26 < H - b;
    s += `<text class="end" x="${f(Math.min(W - r, x(n - 1)))}" y="${f(under ? y(last.y) + 24 : Math.max(17, y(last.y) - 12))}" text-anchor="${c.bars || n === 1 ? 'middle' : 'end'}">${word(c.show(last.y, true))}</text><g class="cross"></g>`;
    box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="${esc(c.title)}">${s}</svg>`;
    // The first and last days are always named; a day between them only when there is room for it.
    const days = [...box.querySelectorAll('.day')], end = days[days.length - 1], room = (a, b) => { const p = a.getBBox(), q = b.getBBox(); return p.x + p.width + 10 < q.x; };
    let kept = days[0];
    for (const d of days.slice(1, -1)) { if (room(kept, d) && room(d, end)) kept = d; else d.remove(); }
    // Touch, mouse and arrow keys all move the same marker; the words above the chart say what it is on.
    const svg = box.firstChild, tip = box.parentNode.querySelector('.tip'), cross = svg.querySelector('.cross'); let at = n;
    const to = (i) => { at = Math.max(0, Math.min(n - 1, i)); const p = c.points[at]; cross.innerHTML = `<line x1="${f(x(at))}" x2="${f(x(at))}" y1="${t - 8}" y2="${H - b}" stroke="${SOFT}"/>${c.bars ? '' : `<circle cx="${f(x(at))}" cy="${f(y(p.y))}" r="7" fill="${INK}" stroke="${PLATE}" stroke-width="2"/>`}`; tip.textContent = `${p.label}: ${c.show(p.y)}${p.hollow ? ` (${L('warm-up')})` : ''}`; };
    const off = () => { at = n; cross.innerHTML = ''; tip.textContent = c.note || ''; };
    const move = (e) => { const q = svg.getBoundingClientRect(), px = e.clientX - q.left; to(c.bars ? Math.floor((px - l) / step) : Math.round((px - l) / step)); };
    svg.onpointermove = svg.onpointerdown = move; svg.onpointerleave = (e) => { if (e.pointerType === 'mouse') off(); }; svg.onblur = off;
    svg.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); to(at + (e.key === 'ArrowLeft' ? -1 : 1)); } };
  }
  // ---------- The amount people hold at each age, and the player among them ----------
  // c: { title, note, ages: true, usual(age) → { lo, mid, hi }, age, start, now, show(y) }
  const YEARS = [20, 90];
  const ageTable = (c) => `<details><summary>${L('Show the numbers')}</summary><table><tbody>${c.now !== null ? `<tr><td>${L('You now')}</td><td>${c.show(c.now)}</td></tr>` : ''}${c.start !== null ? `<tr><td>${L('Your start')}</td><td>${c.show(c.start)}</td></tr>` : ''}${[50, 60, 70, 80, 90].map((a) => { const u = c.usual(a); return `<tr><td>${L('Most people at {0}', a)}</td><td>${L('{0} to {1}', f(u.lo), f(u.hi))}</td></tr>`; }).join('')}</tbody></table></details>`;
  function drawAges(box, c) {
    const id = ++made, W = Math.max(240, box.clientWidth), H = 268, l = 34, r = 14, t = 16, b = 50, x = (a) => l + ((a - YEARS[0]) / (YEARS[1] - YEARS[0])) * (W - l - r), y = (v) => H - b - ((Math.max(2, Math.min(9, v)) - 2) / 7) * (H - b - t), ages = Array.from({ length: 36 }, (_, i) => YEARS[0] + 2 * i), me = Math.max(YEARS[0], Math.min(YEARS[1], c.age));
    let s = paints(id) + `<path class="band" d="M${ages.map((a) => f(x(a)) + ' ' + f(y(c.usual(a).hi))).join('L')}L${ages.slice().reverse().map((a) => f(x(a)) + ' ' + f(y(c.usual(a).lo))).join('L')}Z" fill="var(--band)"/>`;
    s += [2, 3, 4, 5, 6, 7, 8, 9].map((v) => `<line x1="${l}" x2="${W - r}" y1="${f(y(v))}" y2="${f(y(v))}" stroke="${GRID}"/>${v % 2 ? '' : `<text x="${l - 9}" y="${f(y(v) + 5)}" text-anchor="end">${v}</text>`}`).join('');
    s += `<polyline points="${ages.map((a) => f(x(a)) + ',' + f(y(c.usual(a).mid))).join(' ')}" fill="none" stroke="${SOFT}" stroke-width="2"/>`;
    s += [20, 40, 60, 80].map((a) => `<text x="${f(x(a))}" y="${H - 28}" text-anchor="middle">${a}</text>`).join('') + `<text x="${f((l + W - r) / 2)}" y="${H - 7}" text-anchor="middle">${word(L('Age'))}</text>`;
    // The name of the band stays out of the way of the player's own names.
    const near = [c.start, c.now].some((v) => v !== null && Math.abs(v - c.usual(26).hi + 0.6) < 1);
    s += `<text class="mark" x="${l + 8}" y="${f(near ? y(c.usual(26).lo) + 22 : y(c.usual(26).hi) + 20)}">${word(L('Most people'))}</text><line x1="${f(x(me))}" x2="${f(x(me))}" y1="${t - 4}" y2="${H - b}" stroke="${SOFT}" stroke-width="1.5" stroke-dasharray="6 4"/>`;
    // The player's own dots, each with its name. The names never cover each other.
    const dots = [c.start === null ? null : [c.start, L('Your start'), true], c.now === null ? null : [c.now, L('You now'), false]].filter(Boolean), side = x(me) > l + (W - l - r) * 0.45 ? -1 : 1, ys = dots.map((d) => y(d[0]) + 6);
    if (ys.length > 1 && Math.abs(ys[0] - ys[1]) < 22) { const down = ys[0] > ys[1] || dots[0][0] <= dots[1][0], m = (ys[0] + ys[1]) / 2; ys[0] = m + (down ? 11 : -11); ys[1] = m - (down ? 11 : -11); }
    s += dots.map(([v, , hollow]) => `${hollow ? '' : `<ellipse class="ball" style="--i:.6" cx="${f(x(me) + 1)}" cy="${f(y(v) + 9)}" rx="9" ry="4" fill="var(--shade)" filter="url(#soft${id})"/>`}<circle class="ball" style="--i:${hollow ? 0 : 0.6}" cx="${f(x(me))}" cy="${f(y(v))}" r="${hollow ? 7 : 11}" fill="${hollow ? PLATE : `url(#ball${id})`}" stroke="${hollow ? LINE : PLATE}" stroke-width="2.5"/>`).join('') + dots.map(([v, name], i) => `<text class="end own" x="${f(x(me) + side * 16)}" y="${f(Math.max(t + 6, Math.min(H - b - 6, ys[i])))}" text-anchor="${side < 0 ? 'end' : 'start'}">${word(name + ' ' + f(v))}</text>`).join('') + '<g class="cross"></g>';
    box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="${esc(c.title)}">${s}</svg>`;
    const svg = box.firstChild, tip = box.parentNode.querySelector('.tip'), cross = svg.querySelector('.cross'); let at = me;
    const to = (a) => { at = Math.max(YEARS[0], Math.min(YEARS[1], a)); const u = c.usual(at); cross.innerHTML = `<line x1="${f(x(at))}" x2="${f(x(at))}" y1="${t - 4}" y2="${H - b}" stroke="${INK}"/><circle cx="${f(x(at))}" cy="${f(y(u.mid))}" r="5" fill="${INK}" stroke="${PLATE}" stroke-width="2"/>`; tip.textContent = L('At {0}: most people hold {1} to {2}', at, f(u.lo), f(u.hi)); };
    const off = () => { at = me; cross.innerHTML = ''; tip.textContent = c.note || ''; };
    svg.onpointermove = svg.onpointerdown = (e) => { const q = svg.getBoundingClientRect(); to(Math.round(YEARS[0] + ((e.clientX - q.left - l) / (W - l - r)) * (YEARS[1] - YEARS[0]))); };
    svg.onpointerleave = (e) => { if (e.pointerType === 'mouse') off(); }; svg.onblur = off;
    svg.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); to(at + (e.key === 'ArrowLeft' ? -5 : 5)); } };
  }
  const mount = () => { document.querySelectorAll('.plot').forEach(draw); Film.move(document); };
  addEventListener('resize', () => { if (document.querySelector('.plot')) mount(); });
  // A chart inside a closed part of the page gets its size when that part is opened.
  document.addEventListener('toggle', (e) => { if (e.target.querySelector && e.target.querySelector('.plot')) mount(); }, true);
  // One bar for each person, longest scale shared. The player's own bar is the bright one, and is also named.
  const people = (rows, max, show) => `<div class="versus">${rows.map((r) => `<div class="${r.me ? 'me' : ''}"><span>${esc(r.name)}${r.me ? ` (${L('you')})` : ''}</span><div class="bar"><i style="width:${Math.max(0, Math.min(100, (r.value / max) * 100)).toFixed(1)}%"></i></div><b>${show(r.value)}</b></div>`).join('')}</div>`;
  return { html, mount, people, clear() { list = []; } };
})();
