/* Small UI helpers:
   - Themed cursor: see style.css (desktop only).
   - Themed tooltips: every element with a title="..." shows a styled bubble instead of the browser's white box.
     Desktop: hover or keyboard focus. Phone: tap the element (e.g. the numbers on the home screen). */
(() => {
  'use strict';
  const tip = document.createElement('div');
  tip.className = 'tip-pop';
  tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  let cur = null, timer = null, hideTimer = null;

  const adopt = el => {                       // move title -> data-tip so the browser's own box never appears
    const t = el.getAttribute('title');
    if (t) { el.setAttribute('data-tip', t); el.removeAttribute('title'); }
    return el.getAttribute('data-tip');
  };
  const place = el => {
    const r = el.getBoundingClientRect();
    tip.style.maxWidth = Math.min(300, innerWidth - 16) + 'px';
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    const x = Math.max(8, Math.min(r.left + r.width / 2 - tw / 2, innerWidth - tw - 8));
    let y = r.top - th - 10, below = false;
    if (y < 8) { y = r.bottom + 10; below = true; }
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    tip.classList.toggle('below', below);
  };
  const show = el => {
    const t = adopt(el);
    if (!t) return;
    clearTimeout(hideTimer);
    tip.textContent = t; tip.classList.add('on'); place(el); cur = el;
  };
  const hide = () => { clearTimeout(timer); tip.classList.remove('on'); cur = null; };
  const target = e => e.target.closest && e.target.closest('[title], [data-tip]');

  document.addEventListener('mouseover', e => {
    const el = target(e);
    if (!el || el === cur) return;
    clearTimeout(timer);
    adopt(el);
    timer = setTimeout(() => show(el), 250);
  });
  document.addEventListener('mouseout', e => {
    const el = target(e);
    if (el && !el.contains(e.relatedTarget)) hide();
  });
  document.addEventListener('focusin', e => { const el = target(e); if (el) show(el); });
  document.addEventListener('focusout', hide);
  // phones: tap something that has an explanation -> show it for a few seconds
  document.addEventListener('pointerup', e => {
    if (e.pointerType !== 'touch') return;
    const el = target(e);
    if (!el) return hide();
    show(el);
    clearTimeout(hideTimer); hideTimer = setTimeout(hide, 3000);
  });
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') hide(); });   // page changes on click
  addEventListener('scroll', hide, { passive: true });
  addEventListener('resize', hide);
})();
