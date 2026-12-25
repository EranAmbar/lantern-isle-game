// Small charts in plain SVG: one measure per chart, large text, and every number also in a table below.
const Chart = (() => {
  const INK = 'var(--ink)', SOFT = 'var(--soft)', GRID = 'var(--track)', LINE = 'var(--bar-me)', PLATE = 'var(--panel)';
  let list = [];
  const f = (n) => n.toFixed(1);
  // The drawing always runs left to right; Hebrew words inside it keep their own direction.
  const word = (t) => (Lang.he ? '\u2067' + t + '\u2069' : t);
  // Clean steps for the side scale, three or four of them.
  function ticks(max) { const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((s) => max / s <= 4) || max / 4; const out = []; for (let v = 0; v < max + step * 0.999; v += step) out.push(v); return out; }
  const table = (c) => `<details><summary>${L('Show the numbers')}</summary><table><tbody>${c.points.map((p) => `<tr><td>${p.label}</td><td>${c.show(p.y)}${p.hollow ? ` (${L('warm-up')})` : ''}</td></tr>`).join('')}${c.base ? `<tr><td>${L('Baseline')}</td><td>${c.show(c.base)}</td></tr>` : ''}</tbody></table></details>`;
  // c: { title, note, points: [{ label, y, hollow }], base, max, show(y), bars, steps: true leaves out the side numbers }
  function html(c) { list.push(c); return `<figure class="chart"><figcaption><b>${c.title}</b><span class="tip" role="status">${c.note || ''}</span></figcaption><div class="plot" data-chart="${list.length - 1}"></div>${table(c)}</figure>`; }
  function draw(box) {
    const c = list[+box.dataset.chart], n = c.points.length, W = Math.max(240, box.clientWidth), H = 178, r = 26, t = 30, b = 32, tk = ticks(Math.max(c.max || 0, c.base || 0, ...c.points.map((p) => p.y))), top = tk[tk.length - 1], l = top >= 1000 ? 56 : 44;
    const step = (W - l - r) / Math.max(1, c.bars ? n : n - 1), x = (i) => (c.bars ? l + step * (i + 0.5) : n === 1 ? (l + W - r) / 2 : l + step * i), y = (v) => H - b - (v / top) * (H - b - t);
    let s = tk.map((v) => `<line x1="${l}" x2="${W - r}" y1="${f(y(v))}" y2="${f(y(v))}" stroke="${GRID}"/>${c.steps ? '' : `<text x="${l - 9}" y="${f(y(v) + 5)}" text-anchor="end">${Lang.number(v)}</text>`}`).join('');
    const last = c.points[n - 1], wide = W / n > 74, on = c.points.map((_, i) => i).filter((i) => wide || i === 0 || i === n - 1);
    s += on.map((i) => `<text class="day" x="${f(x(i))}" y="${H - 9}" text-anchor="${c.bars || n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${word(c.points[i].label)}</text>`).join('');
    if (c.base) s += `<line x1="${l}" x2="${W - r}" y1="${f(y(c.base))}" y2="${f(y(c.base))}" stroke="${SOFT}" stroke-width="1.5" stroke-dasharray="6 4"/>`;
    if (c.bars) { const w = Math.min(24, step - 4); s += c.points.map((p, i) => { const h = Math.max(0, H - b - y(p.y)), q = Math.min(4, h); return h ? `<path d="M${f(x(i) - w / 2)} ${H - b}v${f(-(h - q))}q0 ${-q} ${q} ${-q}h${f(w - 2 * q)}q${q} 0 ${q} ${q}v${f(h - q)}z" fill="${LINE}"/>` : ''; }).join(''); }
    else {
      s += `<polyline points="${c.points.map((p, i) => f(x(i)) + ',' + f(y(p.y))).join(' ')}" fill="none" stroke="${LINE}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
      s += c.points.map((p, i) => (n > 14 && i < n - 1 && !p.hollow ? '' : `<circle cx="${f(x(i))}" cy="${f(y(p.y))}" r="5" fill="${p.hollow ? PLATE : LINE}" stroke="${p.hollow ? LINE : PLATE}" stroke-width="2"/>`)).join('');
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
  const mount = () => document.querySelectorAll('.plot').forEach(draw);
  addEventListener('resize', () => { if (document.querySelector('.plot')) mount(); });
  // One bar for each person, longest scale shared. The player's own bar is the bright one, and is also named.
  const people = (rows, max, show) => `<div class="versus">${rows.map((r) => `<div class="${r.me ? 'me' : ''}"><span>${esc(r.name)}${r.me ? ` (${L('you')})` : ''}</span><div class="bar"><i style="width:${Math.max(0, Math.min(100, (r.value / max) * 100)).toFixed(1)}%"></i></div><b>${show(r.value)}</b></div>`).join('')}</div>`;
  return { html, mount, people, clear() { list = []; } };
})();
