const K = {};
K.pos = () => dash.colors[0];
K.neg = () => dash.colors[1];
K.mute = 'var(--cds-chart-muted)';
K.pct = (v, d = 0) => { const a = Math.abs(v).toFixed(d); return (Number(a) === 0 ? '' : v > 0 ? '+' : '\u2212') + a + '%'; };
K.get = (el, id) => {
  const s = dash.data(id);
  if (s.status !== 'loading') el.classList.remove('dash-skeleton');
  if (s.status === 'ok') { el.replaceChildren(); return s.data; }
  el.textContent = s.status === 'error' ? 'This chart could not load its data.' : '—';
  return null;
};
K.frame = (el, h, m, label) => {
  const w = Math.max(260, el.clientWidth);
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', h).attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', label);
  return { svg, w, h, x0: m.l, x1: w - m.r, y0: m.t, y1: h - m.b };
};
K.tip = (el) => {
  const t = d3.select(el).append('div').attr('class', 'tt').style('display', 'none');
  return {
    show(ev, title, rows) {
      t.style('display', 'block').selectAll('*').remove();
      t.append('div').attr('class', 'tt-h').text(title);
      rows.forEach(([a, b]) => { const r = t.append('div').attr('class', 'tt-r'); r.append('span').text(a); r.append('b').text(b); });
      const [x, y] = d3.pointer(ev, el), n = t.node(), W = el.clientWidth;
      t.style('left', Math.max(0, Math.min(W - n.offsetWidth, x + 14 + n.offsetWidth > W ? x - n.offsetWidth - 14 : x + 14)) + 'px').style('top', Math.max(0, y - n.offsetHeight - 10) + 'px');
    },
    hide() { t.style('display', 'none'); }
  };
};
K.yaxis = (f, y, fmt, n = 5) => {
  const g = f.svg.append('g').attr('class', 'ax');
  y.ticks(n).forEach((v) => {
    g.append('line').attr('x1', f.x0).attr('x2', f.x1).attr('y1', y(v)).attr('y2', y(v)).style('stroke', v === 0 ? 'var(--cds-chart-reference)' : 'var(--cds-chart-grid)');
    g.append('text').attr('x', f.x0 - 6).attr('y', y(v)).attr('dy', '0.32em').attr('text-anchor', 'end').text(fmt(v));
  });
};
K.hbars = (el, rows, o) => {
  const rh = o.rh || 26, narrow = el.clientWidth < 480, lw = narrow ? (o.lwn || 116) : (o.lw || 170);
  const f = K.frame(el, rows.length * rh + 8, { l: lw, r: 54, t: 4, b: 4 }, o.label), tip = K.tip(el);
  const lo = Math.min(0, d3.min(rows, o.v)), hi = Math.max(0, d3.max(rows, o.v));
  const x = d3.scaleLinear([lo, hi], [f.x0 + (lo < 0 ? 46 : 0), f.x1]);
  rows.forEach((d, i) => {
    const v = o.v(d), y = f.y0 + i * rh, a = x(Math.min(0, v)), b = x(Math.max(0, v)), g = f.svg.append('g').attr('class', 'mk');
    g.append('text').attr('class', 'lb').attr('x', 0).attr('y', y + rh / 2).attr('dy', '0.32em').text(narrow && o.sn ? o.sn(d) : o.n(d));
    g.append('rect').attr('x', a).attr('y', y + 5).attr('width', Math.max(1, b - a)).attr('height', rh - 10).attr('rx', 3).style('fill', o.c ? o.c(d) : v < 0 ? K.neg() : K.pos());
    g.append('text').attr('class', 'vl').attr('x', v < 0 ? a - 6 : b + 6).attr('y', y + rh / 2).attr('dy', '0.32em').attr('text-anchor', v < 0 ? 'end' : 'start').text(o.f(v));
    g.append('rect').attr('x', 0).attr('y', y).attr('width', f.w).attr('height', rh).style('fill', 'transparent').on('pointermove', (e) => tip.show(e, o.n(d), o.t(d))).on('pointerleave', tip.hide);
  });
  f.svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', f.y0).attr('y2', f.y1).style('stroke', 'var(--cds-chart-reference)');
};
K.vbars = (el, rows, o) => {
  const f = K.frame(el, o.h || 260, { l: 44, r: 8, t: 20, b: o.vals && rows.some((d) => o.ks.some((k) => d[k.k] < 0)) ? 42 : 26 }, o.label), tip = K.tip(el);
  const ks = o.ks, x = d3.scaleBand(rows.map(o.x), [f.x0, f.x1]).paddingInner(0.22).paddingOuter(0.1);
  const all = rows.flatMap((d) => ks.map((k) => d[k.k]));
  const y = d3.scaleLinear([Math.min(0, d3.min(all)), Math.max(0, d3.max(all))], [f.y1, f.y0]).nice();
  K.yaxis(f, y, o.f);
  const sub = d3.scaleBand(ks.map((k) => k.k), [0, x.bandwidth()]).paddingInner(ks.length > 1 ? 0.08 : 0);
  const step = Math.ceil(rows.length / ((f.x1 - f.x0) / (o.tw || 40)));
  rows.forEach((d, i) => {
    const g = f.svg.append('g').attr('class', 'mk');
    ks.forEach((k) => {
      const v = d[k.k];
      g.append('rect').attr('x', x(o.x(d)) + sub(k.k)).attr('width', Math.max(1, sub.bandwidth())).attr('y', y(Math.max(0, v))).attr('height', Math.max(1, Math.abs(y(v) - y(0)))).attr('rx', 2).style('fill', k.c ? k.c(d) : v < 0 ? K.neg() : K.pos());
      if (o.vals && x.bandwidth() > 30) g.append('text').attr('class', 'vl').attr('x', x(o.x(d)) + sub(k.k) + sub.bandwidth() / 2).attr('y', v < 0 ? y(v) + 13 : y(v) - 5).attr('text-anchor', 'middle').text(o.f(v));
    });
    if (i % step === 0) f.svg.append('text').attr('class', 'tk').attr('x', x(o.x(d)) + x.bandwidth() / 2).attr('y', f.h - 8).attr('text-anchor', 'middle').text(o.xl ? o.xl(d) : o.x(d));
    g.append('rect').attr('x', x(o.x(d))).attr('width', x.bandwidth()).attr('y', f.y0).attr('height', f.y1 - f.y0).style('fill', 'transparent').on('pointermove', (e) => tip.show(e, o.th ? o.th(d) : String(o.x(d)), o.t(d))).on('pointerleave', tip.hide);
  });
  return { f, x, y };
};
K.lines = (el, rows, o) => {
  const f = K.frame(el, o.h || 300, { l: 50, r: o.r || 14, t: 14, b: 26 }, o.label), tip = K.tip(el);
  const x = (o.time ? d3.scaleUtc() : d3.scaleLinear()).domain(d3.extent(rows, o.x)).range([f.x0, f.x1]);
  const vals = rows.flatMap((d) => [...o.ks.map((k) => d[k.k]), ...(o.band || []).map((b) => d[b])]).filter((v) => v != null);
  const y = d3.scaleLinear(o.dom || d3.extent(vals), [f.y1, f.y0]).nice();
  K.yaxis(f, y, o.f);
  x.ticks(Math.max(3, Math.floor((f.x1 - f.x0) / 90))).forEach((v) => f.svg.append('text').attr('class', 'tk').attr('x', x(v)).attr('y', f.h - 8).attr('text-anchor', 'middle').text(o.xf(v)));
  if (o.band) f.svg.append('path').attr('d', d3.area().x((d) => x(o.x(d))).y0((d) => y(d[o.band[0]])).y1((d) => y(d[o.band[1]]))(rows)).style('fill', K.mute).style('opacity', 0.22);
  if (o.ref != null) f.svg.append('line').attr('x1', f.x0).attr('x2', f.x1).attr('y1', y(o.ref)).attr('y2', y(o.ref)).style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '4 4');
  if (o.area) f.svg.append('path').attr('d', d3.area().x((d) => x(o.x(d))).y0(y(0)).y1((d) => y(d[o.ks[0].k]))(rows)).style('fill', o.ks[0].c).style('opacity', 0.18);
  o.ks.forEach((k) => f.svg.append('path').attr('d', d3.line().defined((d) => d[k.k] != null).x((d) => x(o.x(d))).y((d) => y(d[k.k]))(rows)).style('fill', 'none').style('stroke', k.c).style('stroke-width', k.w || 2).style('stroke-dasharray', k.d || null).style('stroke-linejoin', 'round'));
  const rule = f.svg.append('line').attr('y1', f.y0).attr('y2', f.y1).style('stroke', 'var(--cds-chart-axis)').style('display', 'none');
  const bis = d3.bisector(o.x).center;
  f.svg.append('rect').attr('x', f.x0).attr('y', f.y0).attr('width', f.x1 - f.x0).attr('height', f.y1 - f.y0).style('fill', 'transparent').on('pointermove', (e) => {
    const d = rows[bis(rows, x.invert(d3.pointer(e, f.svg.node())[0]))];
    rule.style('display', null).attr('x1', x(o.x(d))).attr('x2', x(o.x(d)));
    tip.show(e, o.th(d), o.t(d));
  }).on('pointerleave', () => { rule.style('display', 'none'); tip.hide(); });
  return { f, x, y };
};
window.K = K;
