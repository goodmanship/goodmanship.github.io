const K = window.K, P = K.pct;
document.querySelectorAll('.r').forEach((r) => dash.colors.slice(0, 3).forEach((c, i) => r.style.setProperty('--k' + i, c)));
const $ = (v) => '$' + d3.format(',.2f')(v);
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
const link = (n, url, text) => { if (/^https?:\/\//.test(url)) n.append('a').attr('href', url).attr('target', '_blank').attr('rel', 'noopener').text(text); else n.append('span').text(text); };
const T = (name, id, key, fn) => dash.draw(name, (el) => { const d = K.get(el, id); if (!d) { el.replaceChildren(); return; } d.forEach((r) => fn(d3.select(el).append('tr').attr('data-key', r[key]), r)); });
const nm = (tr, r) => { const a = tr.append('td'); a.append('span').text(r.name); a.append('span').attr('class', 'tk2').text(r.t); };
T('list', 'picks', 't', (tr, r) => { nm(tr, r); cell(tr, r.kind); cell(tr, $(r.price), 'n'); cell(tr, String(r.cap), 'n'); cell(tr, P(r.growth), 'n'); cell(tr, r.pe == null ? 'n/a' : r.pe.toFixed(1), 'n'); cell(tr, P(r.upside), 'n'); cell(tr, r.trend); cell(tr, r.weight + '%', 'n'); });
T('tech', 'picks', 't', (tr, r) => { nm(tr, r); cell(tr, r.trend); cell(tr, $(r.price), 'n'); cell(tr, $(r.m50), 'n'); cell(tr, $(r.m200), 'n'); cell(tr, String(r.rsi), 'n'); cell(tr, P(r.offhi), 'n'); cell(tr, $(r.confirm), 'n'); cell(tr, $(r.low), 'n'); });
T('rejects', 'rejects', 'name', (tr, r) => { cell(tr, r.name); cell(tr, r.found); link(tr.append('td'), r.src, r.why); });
T('bench', 'bench', 'name', (tr, r) => { cell(tr, r.name); link(tr.append('td'), r.src, r.likes); cell(tr, r.wait); });
dash.draw('cards', (el) => {
  const d = K.get(el, 'picks'), px = dash.data('prices'); if (!d) return;
  d.forEach((r) => {
    const c = d3.select(el).append('article').attr('class', 'card pc').attr('id', 'pick-' + r.t);
    const h = c.append('header'), b = h.append('b'); b.append('span').attr('class', 'rk').style('font-size', 'inherit').text(r.rank + '. '); b.append('span').style('color', 'inherit').style('font-size', 'inherit').text(r.name); h.append('span').text(r.t + ' · ' + $(r.price));
    c.append('div').attr('class', 'th').text(r.theme + ' · ' + r.kind + ' · $' + r.cap + 'M company');
    const s = px.status === 'ok' ? px.data.filter((q) => q.t === r.t) : [];
    if (s.length) {
      const W = 300, H = 56, x = d3.scaleLinear([0, s.length - 1], [2, W - 2]), y = d3.scaleLinear(d3.extent([...s.map((q) => q.close), r.m200]), [H - 3, 3]);
      const g = c.append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('preserveAspectRatio', 'none').attr('role', 'img').attr('aria-label', r.name + ' price over the past year');
      g.append('line').attr('x1', 0).attr('x2', W).attr('y1', y(r.m200)).attr('y2', y(r.m200)).style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '4 4').attr('vector-effect', 'non-scaling-stroke');
      g.append('path').attr('d', d3.line((q, i) => x(i), (q) => y(q.close))(s)).style('fill', 'none').style('stroke', K.pos()).style('stroke-width', 2).attr('vector-effect', 'non-scaling-stroke');
    }
    c.append('p').text(r.why);
    const a = c.append('p'); a.append('strong').text('2027 catalyst: '); a.append('span').text(r.cat);
    const k = c.append('p'); k.append('strong').text('What could sink it: '); k.append('span').text(r.risk);
    const dl = c.append('dl');
    [['Past year', P(r.r12)], ['From high', P(r.offhi)], ['Sales growth', P(r.growth)], ['Price / next EPS', r.pe == null ? 'n/a' : r.pe.toFixed(1)], ['Analyst target', $(r.target)], ['Traded per day', '$' + r.adv.toFixed(1) + 'M']].forEach(([m, v]) => { const x = dl.append('div'); x.append('dt').text(m); x.append('dd').text(v); });
    link(c.append('div').attr('class', 'th').style('margin-top', 'auto'), r.src, 'Latest results');
  });
});
const D = (name, id, fn) => dash.draw(name, (el) => { const d = K.get(el, id); if (d) fn(el, d); });
D('range', 'picks', (el, d) => {
  const rh = 30, small = el.clientWidth < 480, f = K.frame(el, d.length * rh + 28, { l: small ? 52 : 170, r: 16, t: 4, b: 24 }, 'Simulated one-year range for each pick with the analyst target'), tip = K.tip(el);
  const x = d3.scaleLinear([d3.min(d, (r) => r.lo), d3.max(d, (r) => Math.max(r.hi, r.upside))], [f.x0, f.x1]).nice();
  x.ticks(small ? 4 : 8).forEach((v) => { f.svg.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', f.y0).attr('y2', f.y1).style('stroke', v ? 'var(--cds-chart-grid)' : 'var(--cds-chart-reference)'); f.svg.append('text').attr('x', x(v)).attr('y', f.h - 6).attr('text-anchor', 'middle').text(P(v)); });
  d.forEach((r, i) => {
    const y = i * rh + f.y0 + rh / 2, g = f.svg.append('g').attr('class', 'mk');
    g.append('text').attr('class', 'lb').attr('x', 0).attr('y', y).attr('dy', '0.32em').text(small ? r.t : r.name);
    g.append('rect').attr('x', x(r.lo)).attr('width', x(r.hi) - x(r.lo)).attr('y', y - 6).attr('height', 12).attr('rx', 4).style('fill', K.pos());
    g.append('circle').attr('cx', x(r.upside)).attr('cy', y).attr('r', 5.5).style('fill', K.neg()).style('stroke', 'var(--color-panel)').style('stroke-width', 2);
    g.append('rect').attr('x', 0).attr('width', f.w).attr('y', y - rh / 2).attr('height', rh).style('fill', 'transparent').on('pointermove', (e) => tip.show(e, r.name, [['Bad year (1 in 6 worse)', P(r.lo)], ['Good year (1 in 6 better)', P(r.hi)], ['Analyst target', P(r.upside)], ['Chance of loss', r.ploss + '%'], ['Chance of +50%', r.p50 + '%']])).on('pointerleave', tip.hide);
  });
});
D('factors', 'factors', (el, d) => K.hbars(el, d, { label: 'Yearly return of the smallest US stocks by type since 2000', n: (r) => r.name, lw: 210, lwn: 160, v: (r) => r.ret, f: (v) => v.toFixed(1) + '%', c: (r) => (r.group === 'Market' ? K.mute : r.ret > 8.4 ? K.pos() : K.neg()), t: (r) => [[r.group, ''], ['Per year', r.ret.toFixed(1) + '%']] }));
D('january', 'january', (el, d) => K.vbars(el, d, { label: 'Average January lead of the smallest tenth of stocks', h: 220, tw: 90, x: (r) => r.era, ks: [{ k: 'gap' }], f: (v) => P(v, 1), vals: true, t: (r) => [['January lead', P(r.gap, 1)]] }));
D('funnel', 'funnel', (el, d) => K.hbars(el, d, { label: 'Stocks left after each filter', n: (r) => r.step, lw: 270, lwn: 180, v: (r) => r.n, f: d3.format(','), c: (r) => (r.step === 'Picked' ? K.neg() : K.pos()), t: (r) => [['Stocks left', d3.format(',')(r.n)]] }));
D('sim', 'simhist', (el, d) => K.vbars(el, d, { label: 'Simulated one-year outcomes', h: 280, tw: 48, x: (r) => String(r.lo), xl: (r) => P(r.lo), ks: [{ k: 'basket', c: () => dash.colors[0] }, { k: 'spy', c: () => dash.colors[1] }], f: (v) => v + '%', th: (r) => (r.lo <= -60 ? 'Below ' + P(r.lo + 10) : r.lo >= 110 ? 'Above ' + P(r.lo) : P(r.lo) + ' to ' + P(r.lo + 10)), t: (r) => [['Ten microcaps', r.basket.toFixed(1) + '%'], ['S&P 500', r.spy.toFixed(1) + '%']] }));
