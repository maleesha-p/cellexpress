// Scroll motion. Sections marked data-r in the page arrive once as they come into view.
// The styles are in site.css under .anim. Without this file, or with reduced motion, everything is simply visible.
(() => {
  const root = document.documentElement;
  globalThis.CE_MOTION = true;
  if (!root.classList.contains('anim')) return;
  const all = [...document.querySelectorAll('[data-r]')], show = x => { if (x.classList.contains('in')) return; x.classList.add('in'); io.unobserve(x); setTimeout(() => x.classList.add('done'), 1700); };
  // Anything above the screen counts as seen, so an anchor link or a restored scroll never leaves a gap.
  const io = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting || x.boundingClientRect.top < 0) show(x.target); }), { rootMargin: '0px 0px -8% 0px' });
  all.forEach(x => io.observe(x));
  document.addEventListener('focusin', e => { for (let x = e.target.closest?.('[data-r]'); x; x = x.parentElement?.closest('[data-r]')) show(x); });
  addEventListener('beforeprint', () => all.forEach(show));

  // Large product pictures drift a little slower than the page.
  const drift = [...document.querySelectorAll('.tile>img')].map(img => ({ img, box: img.parentElement, crop: img.parentElement.classList.contains('crop') }));
  const hero = document.querySelector('.hero-img');
  let busy = false;
  const draw = () => {
    busy = false; const h = innerHeight;
    const sizes = drift.map(d => d.box.getBoundingClientRect());
    drift.forEach((d, i) => { const r = sizes[i]; if (r.bottom < 0 || r.top > h) return; const p = (r.top + r.height / 2) / h; d.img.style.translate = `0 ${(d.crop ? Math.max(0, Math.min(1, p)) * 28 : (p - .5) * 32).toFixed(1)}px`; });
    if (hero && scrollY < h * 1.5) hero.style.translate = `0 ${(scrollY * .07).toFixed(1)}px`;
    if (scrollY + h >= root.scrollHeight - 2) all.forEach(show);
  };
  const ask = () => { if (!busy) { busy = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); ask();
})();
