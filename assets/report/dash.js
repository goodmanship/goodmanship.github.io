(() => {
  const drawings = new Map(), widths = new WeakMap(), store = {};
  const paint = (el) => {
    const fn = drawings.get(el.dataset.draw);
    if (!fn) return;
    widths.set(el, el.clientWidth);
    try { fn(el); } catch (e) { console.error(el.dataset.draw, e); el.textContent = 'This part could not be drawn.'; }
  };
  const paintAll = () => document.querySelectorAll('[data-draw]').forEach((el) => { if (el.clientWidth || !el.classList.contains('ch')) paint(el); });
  const resized = new ResizeObserver((entries) => entries.forEach(({ target }) => {
    if (target.clientWidth && target.clientWidth !== widths.get(target)) paint(target);
  }));
  window.dash = {
    colors: ['var(--series-1)', 'var(--series-2)', 'var(--series-3)'],
    data: (id) => store[id] || { status: 'loading', data: [] },
    draw: (name, fn) => drawings.set(name, fn),
    setLink: (id) => history.replaceState(null, '', '#' + id),
  };
  const run = (src) => fetch(src).then((r) => r.text()).then((code) => new Function(code)());
  const load = (id) => fetch('data/' + id + '.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => { store[id] = { status: 'ok', data: Array.isArray(d) ? d : d.rows }; })
    .catch((e) => { console.error(id, e); store[id] = { status: 'error', data: [] }; });
  document.addEventListener('DOMContentLoaded', async () => {
    const ids = [...new Set([...document.querySelectorAll('[data-source]')].flatMap((el) => el.dataset.source.split(' ')))];
    await Promise.all(ids.map(load));
    await run('../assets/report/lib.js');
    await run('draw.js');
    paintAll();
    window.scrollTo(0, 0);
    document.querySelectorAll('.ch').forEach((el) => resized.observe(el));
    window.addEventListener('beforeprint', paintAll);
    document.documentElement.dataset.ready = 'true';
  });
})();
