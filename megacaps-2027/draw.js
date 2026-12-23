const K = window.K, P = K.pct;
const roots = () => document.querySelectorAll('.r');
roots().forEach((r) => dash.colors.slice(0, 3).forEach((c, i) => r.style.setProperty('--k' + i, c)));
const n0 = d3.format(',.0f');

const go = (id) => {
  const pages = [...document.querySelectorAll('.r section[data-page]')];
  const target = pages.find((p) => p.id === id) || pages.find((p) => id && p.querySelector('#' + CSS.escape(id))) || pages[0];
  if (!target) return;
  pages.forEach((p) => { p.hidden = p !== target; });
  document.querySelectorAll('.r-nav button').forEach((b) => { const on = b.dataset.go === target.id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  return target.id;
};
document.querySelectorAll('.r-nav').forEach((nav) => {
  nav.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) dash.setLink(go(b.dataset.go)); });
  nav.addEventListener('keydown', (e) => {
    const bs = [...nav.querySelectorAll('button')], i = bs.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d && i >= 0) { const b = bs[(i + d + bs.length) % bs.length]; b.focus(); dash.setLink(go(b.dataset.go)); }
  });
});
if (location.hash.length > 1) go(decodeURIComponent(location.hash.slice(1)));
let open = 'summary';
window.addEventListener('beforeprint', () => { document.querySelectorAll('.r section[data-page]').forEach((p) => { if (!p.hidden) open = p.id; p.hidden = false; }); });
window.addEventListener('afterprint', () => go(open));

dash.draw('fact', (el) => {
  const s = dash.data('facts'), row = s.status === 'ok' && s.data.find((r) => 'key=' + r.key === el.dataset.where);
  el.textContent = row ? row.value : '—';
});

const cell = (tr, text, cls) => tr.append('td').attr('class', cls || null).text(text);
dash.draw('list', (el) => {
  const d = K.get(el, 'picks'); if (!d) { el.replaceChildren(); return; }
  d.forEach((r) => {
    const tr = d3.select(el).append('tr').attr('data-key', r.t), a = tr.append('td');
    a.append('span').text(r.name); a.append('span').attr('class', 'tk2').text(r.t);
    cell(tr, r.theme); cell(tr, '$' + d3.format(',.2f')(r.price), 'n'); cell(tr, r.pe.toFixed(1), 'n'); cell(tr, P(r.upside), 'n'); cell(tr, P(r.hi), 'n'); cell(tr, r.ploss.toFixed(0) + '%', 'n');
  });
});
dash.draw('signals', (el) => {
  const d = K.get(el, 'signals'); if (!d) { el.replaceChildren(); return; }
  d.forEach((r) => {
    const tr = d3.select(el).append('tr').attr('data-key', r.signal);
    cell(tr, r.signal); cell(tr, r.effect); cell(tr, r.p <= 0.001 ? '0.1% or less' : d3.format('.1~%')(r.p), 'n');
    tr.append('td').append('span').attr('class', 'v-' + r.verdict).text(r.verdict); cell(tr, r.read);
  });
});
const link = (n, url, text) => { if (/^https?:\/\//.test(url)) n.append('a').attr('href', url).attr('target', '_blank').attr('rel', 'noopener').text(text); else n.append('span').text(text); };
dash.draw('studies', (el) => {
  const d = K.get(el, 'studies'); if (!d) { el.replaceChildren(); return; }
  d.forEach((r) => { const tr = d3.select(el).append('tr').attr('data-key', r.study); link(tr.append('td'), r.src, r.study); cell(tr, r.found); cell(tr, r.use); });
});
dash.draw('cards', (el) => {
  const d = K.get(el, 'picks'); if (!d) return;
  d.forEach((r) => {
    const c = d3.select(el).append('article').attr('class', 'card pc').attr('id', 'pick-' + r.t);
    const h = c.append('header'), b = h.append('b'); b.append('span').attr('class', 'rk').style('font-size', 'inherit').text(r.rank + '. '); b.append('span').style('color', 'inherit').style('font-size', 'inherit').text(r.name); h.append('span').text(r.t + ' · $' + d3.format(',.2f')(r.price));
    c.append('div').attr('class', 'th').text(r.theme + ' · ' + r.how + ' · score ' + r.score.toFixed(0) + ', ranked ' + r.srank + ' of 639');
    c.append('p').text(r.why);
    const k = c.append('p'); k.append('strong').text('What could sink it: '); k.append('span').text(r.risk);
    const dl = c.append('dl');
    [['This year', P(r.ytd)], ['From high', P(r.offhi)], ['RSI (14-day)', r.rsi.toFixed(0)], ['Price / 2027 EPS', r.pe.toFixed(1)], ['EPS growth, next yr', P(r.growth)], ['Analyst target', P(r.upside)]].forEach(([a, v]) => { const x = dl.append('div'); x.append('dt').text(a); x.append('dd').text(v); });
    link(c.append('div').attr('class', 'th').style('margin-top', 'auto'), r.src, 'Source');
  });
});

const D = (name, id, fn) => dash.draw(name, (el) => { const d = K.get(el, id); if (d) fn(el, d); });
D('anchors', 'anchors', (el, d) => K.hbars(el, d, { label: 'Four estimates of the S&P 500 at the end of 2027', n: (r) => r.name, v: (r) => r.level, f: n0, c: () => K.pos(), lw: 220, lwn: 150, t: (r) => [['Level', n0(r.level)], ['From today', P(r.ret, 1)]] }));
D('board', 'board', (el, d) => K.hbars(el, d, { label: 'Top 25 stocks by score', rh: 24, n: (r) => ({ TSM: 'TSMC', HPE: 'Hewlett Packard Enterprise' })[r.t] || r.name, sn: (r) => r.t, lwn: 58, lw: 200, v: (r) => r.score, f: (v) => v.toFixed(0), c: (r) => (r.status === 'Picked' ? K.pos() : K.mute), t: (r) => [['Momentum', n0(r.mom)], ['Forecast changes', n0(r.rev)], ['Star investors', n0(r.guru)], ['Quality', n0(r.qual)], ['Value and growth', n0(r.val)], ['In top 40 if reweighted', n0(r.robust) + '%'], [r.status, '']] }));
D('range', 'picks', (el, d) => {
  const rh = 30, small = el.clientWidth < 480, f = K.frame(el, d.length * rh + 28, { l: small ? 52 : 150, r: 16, t: 4, b: 24 }, 'Simulated one-year range for each pick with the analyst target'), tip = K.tip(el);
  const x = d3.scaleLinear([d3.min(d, (r) => r.lo), d3.max(d, (r) => Math.max(r.hi, r.upside))], [f.x0, f.x1]).nice();
  x.ticks(small ? 4 : 8).forEach((v) => { f.svg.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', f.y0).attr('y2', f.y1).style('stroke', v ? 'var(--cds-chart-grid)' : 'var(--cds-chart-reference)'); f.svg.append('text').attr('x', x(v)).attr('y', f.h - 6).attr('text-anchor', 'middle').text(P(v)); });
  d.forEach((r, i) => {
    const y = i * rh + f.y0 + rh / 2, g = f.svg.append('g').attr('class', 'mk');
    g.append('text').attr('class', 'lb').attr('x', 0).attr('y', y).attr('dy', '0.32em').text(small ? r.t : r.name);
    g.append('rect').attr('x', x(r.lo)).attr('width', x(r.hi) - x(r.lo)).attr('y', y - 6).attr('height', 12).attr('rx', 4).style('fill', K.pos());
    g.append('circle').attr('cx', x(r.upside)).attr('cy', y).attr('r', 5.5).style('fill', K.neg()).style('stroke', 'var(--color-panel)').style('stroke-width', 2);
    g.append('rect').attr('x', 0).attr('width', f.w).attr('y', y - rh / 2).attr('height', rh).style('fill', 'transparent').on('pointermove', (e) => tip.show(e, r.name, [['Bad year (1 in 6 worse)', P(r.lo)], ['Middle', P(r.mid)], ['Good year (1 in 6 better)', P(r.hi)], ['Analyst target', P(r.upside)], ['Chance of +50%', r.p50.toFixed(0) + '%']])).on('pointerleave', tip.hide);
  });
});
D('midterm', 'midterm', (el, d) => K.vbars(el, d, { label: 'Return in the year after each midterm since 1950', x: (r) => String(r.year), ks: [{ k: 'after' }], f: (v) => P(v), vals: true, t: (r) => [['To next October', P(r.after, 1)]], th: (r) => r.year + ' midterm' }));
D('path', 'path', (el, d) => K.lines(el, d, { label: '2026 path after the midterm against the average', x: (r) => r.day, xf: (v) => 'Day ' + v, ks: [{ k: 'avg', c: dash.colors[1] }, { k: 'now', c: dash.colors[0], w: 2.5 }], band: ['lo', 'hi'], ref: 0, f: (v) => P(v), th: (r) => 'Trading day ' + r.day, t: (r) => [...(r.now == null ? [] : [['2026', P(r.now, 1)]]), ['Average', P(r.avg, 1)], ['Middle 80%', P(r.lo) + ' to ' + P(r.hi)]] }));
D('cycle', 'cycle', (el, d) => K.vbars(el, d, { label: 'Average return by year of the presidential cycle', x: (r) => r.kind, xl: (r) => r.kind.replace(' (2027)', ''), tw: 80, ks: [{ k: 'avg', c: (r) => (r.kind.startsWith('Pre') ? K.pos() : K.mute) }], f: (v) => P(v), vals: true, t: (r) => [['Average', P(r.avg, 1)], ['Years up', r.win.toFixed(0) + '%'], ['Years', r.n]] }));
D('pre', 'pre', (el, d) => K.vbars(el, d, { label: 'Return in each pre-election year', x: (r) => String(r.year), ks: [{ k: 'ret' }], f: (v) => P(v), t: (r) => [['Return', P(r.ret, 1)], ['Worst drop inside', P(r.dd, 1)], ...(r.ff == null ? [] : [['Fed funds change', (r.ff > 0 ? '+' : '') + r.ff.toFixed(2) + ' pts']])] }));
D('months', 'months', (el, d) => K.vbars(el, d, { label: 'Average return by month', x: (r) => r.month, tw: 26, ks: [{ k: 'avg', c: () => dash.colors[0] }, { k: 'pre_avg', c: () => dash.colors[1] }], f: (v) => P(v, Number.isInteger(v) ? 0 : 1), t: (r) => [['Average', P(r.avg, 1)], ['Up', r.win.toFixed(0) + '%'], ['Pre-election average', P(r.pre_avg, 1)], ['Pre-election up', r.pre_win.toFixed(0) + '%'], ['Worst', P(r.worst, 1)], ['Best', P(r.best, 1)]] }));
D('decjan', 'decjan', (el, d) => {
  const f = K.frame(el, 190, { l: 40, r: 12, t: 8, b: 26 }, 'Every December and January return since 1950'), tip = K.tip(el);
  const x = d3.scaleLinear(d3.extent(d, (r) => r.ret), [f.x0 + 8, f.x1]).nice();
  x.ticks(6).forEach((v) => { f.svg.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', f.y0).attr('y2', f.y1).style('stroke', v ? 'var(--cds-chart-grid)' : 'var(--cds-chart-reference)'); f.svg.append('text').attr('x', x(v)).attr('y', f.h - 6).attr('text-anchor', 'middle').text(P(v)); });
  ['Dec', 'Jan'].forEach((m, i) => {
    const rows = d.filter((r) => r.month === m).sort((a, b) => a.ret - b.ret), cy = f.y0 + 40 + i * 78, put = [], c = dash.colors[0];
    f.svg.append('text').attr('class', 'lb').attr('x', 0).attr('y', cy).attr('dy', '0.32em').text(m);
    rows.forEach((r) => { let k = 0, y; const px = x(r.ret); do { y = cy + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 6.5; k++; } while (put.some((q) => (q[0] - px) ** 2 + (q[1] - y) ** 2 < 60) && k < 14); put.push([px, y]);
      f.svg.append('circle').attr('cx', px).attr('cy', y).attr('r', 4).style('fill', r.ret < 0 ? K.neg() : c).style('stroke', 'var(--color-panel)').on('pointermove', (e) => tip.show(e, m + ' ' + r.year, [['Return', P(r.ret, 1)]])).on('pointerleave', tip.hide); });
    const a = d3.mean(rows, (r) => r.ret); f.svg.append('line').attr('x1', x(a)).attr('x2', x(a)).attr('y1', cy - 34).attr('y2', cy + 34).style('stroke', 'var(--color-fg)').style('stroke-width', 2);
  });
});
D('heat', 'heat', (el, d) => {
  const ys = [...new Set(d.map((r) => r.year))], ms = [...new Set(d.map((r) => r.month))], rh = 22, f = K.frame(el, ys.length * rh + 24, { l: 40, r: 0, t: 20, b: 4 }, 'Monthly returns in each pre-election year'), tip = K.tip(el);
  const x = d3.scaleBand(ms, [f.x0, f.x1]).padding(0.05), y = d3.scaleBand(ys, [f.y0, f.y1]).padding(0.08), wide = x.bandwidth() > 40;
  ms.forEach((m) => f.svg.append('text').attr('x', x(m) + x.bandwidth() / 2).attr('y', 12).attr('text-anchor', 'middle').text(wide ? m : m[0]));
  ys.forEach((v) => f.svg.append('text').attr('x', 0).attr('y', y(v) + y.bandwidth() / 2).attr('dy', '0.32em').text(v));
  d.forEach((r) => {
    const s = Math.min(1, Math.abs(r.ret) / 10), g = f.svg.append('g').attr('class', 'mk');
    g.append('rect').attr('x', x(r.month)).attr('y', y(r.year)).attr('width', x.bandwidth()).attr('height', y.bandwidth()).attr('rx', 2).style('fill', `color-mix(in srgb, ${r.ret < 0 ? K.neg() : K.pos()} ${Math.round(10 + s * 70)}%, var(--color-panel))`).on('pointermove', (e) => tip.show(e, r.month + ' ' + r.year, [['Return', P(r.ret, 1)]])).on('pointerleave', tip.hide);
    if (wide) g.append('text').attr('class', 'vl').attr('x', x(r.month) + x.bandwidth() / 2).attr('y', y(r.year) + y.bandwidth() / 2).attr('dy', '0.32em').attr('text-anchor', 'middle').style('pointer-events', 'none').text(r.ret.toFixed(1).replace('-', '\u2212'));
  });
});
D('industries', 'industries', (el, d) => K.hbars(el, d, { label: 'Industry returns against the market in pre-election years', rh: 23, n: (r) => r.industry, lwn: 124, v: (r) => r.med, f: (v) => P(v, 0), t: (r) => [['Median gap', P(r.med, 1)], ['Beat the market', r.win.toFixed(0) + '% of years']] }));
const day = d3.utcFormat('%b %-d, %Y'), mon = d3.utcFormat('%b %y'), yy = d3.utcFormat('%Y'), dt = (rows) => rows.map((r) => ({ ...r, d: new Date(r.date + 'T00:00:00Z') }));
D('spx', 'spx', (el, d) => K.lines(el, dt(d), { label: 'S&P 500 with moving averages', time: true, h: 340, x: (r) => r.d, xf: mon, f: n0, ks: [{ k: 'm200', c: dash.colors[2] }, { k: 'm50', c: dash.colors[1] }, { k: 'close', c: dash.colors[0], w: 2 }], th: (r) => day(r.d), t: (r) => [['Close', n0(r.close)], ['50-day', n0(r.m50)], ['200-day', n0(r.m200)]] }));
D('breadth', 'breadth', (el, d) => K.lines(el, dt(d), { label: 'Share of stocks above their 200-day average', time: true, h: 300, x: (r) => r.d, xf: mon, f: (v) => v + '%', dom: [0, 100], ref: 50, ks: [{ k: 'pct', c: dash.colors[0] }], th: (r) => day(r.d), t: (r) => [['Above 200-day', r.pct.toFixed(0) + '%']] }));
D('sectors', 'sectors', (el, d) => K.hbars(el, [...d].sort((a, b) => b.ytd - a.ytd), { label: 'Sector returns in 2026', rh: 23, lw: 160, lwn: 130, n: (r) => r.name, v: (r) => r.ytd, f: (v) => P(v), t: (r) => [['This year', P(r.ytd, 1)], ['3 months', P(r.m3, 1)], ['1 month', P(r.m1, 1)], ['From high', P(r.offhi, 1)], ['Against 200-day', P(r.v200, 1)]] }));
D('soxdd', 'soxdd', (el, d) => K.lines(el, dt(d), { label: 'Chip index drawdown since 1995', time: true, h: 260, x: (r) => r.d, xf: yy, f: (v) => P(v), ref: -35, area: true, ks: [{ k: 'dd', c: dash.colors[0], w: 1.5 }], th: (r) => day(r.d), t: (r) => [['Below high', P(r.dd)]] }));
D('soxev', 'soxev', (el, d) => K.vbars(el, d, { label: 'Chip index return in the year after each 35 percent fall', h: 230, tw: 56, x: (r) => r.date.slice(0, 7), xl: (r) => r.date.slice(0, 4), ks: [{ k: 'fwd' }], f: (v) => P(v), vals: true, t: (r) => [['Next year', P(r.fwd)]] }));
D('gurus', 'gurus', (el, d) => K.hbars(el, d, { label: 'Estimated past-year return by manager', n: (r) => r.name, sn: (r) => r.name.split(' (')[0], lw: 200, lwn: 120, v: (r) => r.ret, f: (v) => P(v), c: (r) => (r.name.startsWith('Li Lu') ? K.pos() : K.mute), t: (r) => [['Past year', P(r.ret, 1)], ['Bought: ' + r.buying, '']] }));
D('lilu', 'lilu', (el, d) => K.hbars(el, d, { label: 'Li Lu holdings by weight', n: (r) => r.name, lw: 170, lwn: 150, v: (r) => r.w, f: (v) => v.toFixed(0) + '%', c: (r) => (r.chg === 'No change' ? K.mute : K.pos()), t: (r) => [['Weight', r.w.toFixed(1) + '%'], [r.chg, '']] }));
D('crowd', 'crowd', (el, d) => {
  const rh = 26, l = 150, f = K.frame(el, d.length * rh + 8, { l, r: 30, t: 4, b: 4 }, 'Stocks held and bought by star managers'), tip = K.tip(el), x = d3.scaleLinear([0, d3.max(d, (r) => r.top + r.buy)], [f.x0, f.x1]);
  d.forEach((r, i) => {
    const y = f.y0 + i * rh, g = f.svg.append('g').attr('class', 'mk');
    g.append('text').attr('class', 'lb').attr('x', 0).attr('y', y + rh / 2).attr('dy', '0.32em').text(r.name);
    g.append('rect').attr('x', x(0)).attr('y', y + 5).attr('width', Math.max(0, x(r.top) - x(0) - 1)).attr('height', rh - 10).attr('rx', 2).style('fill', dash.colors[0]);
    g.append('rect').attr('x', x(r.top) + 1).attr('y', y + 5).attr('width', Math.max(0, x(r.buy) - x(0) - 1)).attr('height', rh - 10).attr('rx', 2).style('fill', dash.colors[1]);
    g.append('text').attr('class', 'vl').attr('x', x(r.top + r.buy) + 6).attr('y', y + rh / 2).attr('dy', '0.32em').text(r.top + r.buy);
    g.append('rect').attr('x', 0).attr('y', y).attr('width', f.w).attr('height', rh).style('fill', 'transparent').on('pointermove', (e) => tip.show(e, r.name, [['In top ten', r.top], ['Bought last quarter', r.buy], [r.picked === 'yes' ? 'On my list' : 'Not on my list', '']])).on('pointerleave', tip.hide);
  });
});
D('targets', 'targets', (el, d) => K.hbars(el, d, { label: 'Strategist targets for the S&P 500', n: (r) => r.name, lw: 150, lwn: 124, v: (r) => r.level, f: n0, c: (r) => (r.name.startsWith('22') ? K.pos() : K.mute), t: (r) => [['Target', n0(r.level)]] }));
D('analogs', 'analogs', (el, d) => K.vbars(el, d, { label: 'Return in the year after each lookalike', h: 230, tw: 60, x: (r) => r.date, ks: [{ k: 'fwd' }], f: (v) => P(v), vals: true, t: (r) => [['Next year', P(r.fwd, 1)], ['Match', (r.match * 100).toFixed(0) + '%']], th: (r) => 'Year ending ' + r.date }));
D('sim', 'simhist', (el, d) => K.vbars(el, d, { label: 'Simulated one-year outcomes', h: 280, tw: 48, x: (r) => String(r.lo), xl: (r) => P(r.lo), ks: [{ k: 'basket', c: () => dash.colors[0] }, { k: 'spy', c: () => dash.colors[1] }], f: (v) => v + '%', th: (r) => (r.lo <= -50 ? 'Below ' + P(r.lo + 10) : r.lo >= 90 ? 'Above ' + P(r.lo) : P(r.lo) + ' to ' + P(r.lo + 10)), t: (r) => [['Twelve picks', r.basket.toFixed(1) + '%'], ['S&P 500', r.spy.toFixed(1) + '%']] }));
D('weights', 'picks', (el, d) => K.hbars(el, [...d].sort((a, b) => b.weight - a.weight), { label: 'Suggested weights', n: (r) => r.name, lwn: 140, v: (r) => r.weight, f: (v) => v.toFixed(0) + '%', t: (r) => [['Weight', r.weight.toFixed(1) + '%'], ['Yearly swing', r.vol.toFixed(0) + '%']] }));
D('backtest', 'backtest', (el, d) => K.vbars(el, d, { label: 'Momentum portfolio against the S&P 500 by year', h: 280, x: (r) => String(r.year), ks: [{ k: 'mom', c: () => dash.colors[0] }, { k: 'spy', c: () => K.mute }], f: (v) => P(v), t: (r) => [['30 strongest', P(r.mom, 1)], ['Average stock', P(r.eq, 1)], ['S&P 500', P(r.spy, 1)]] }));
