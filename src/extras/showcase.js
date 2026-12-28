// The certificate wall, the hackathon fixture list and the report that opens from either.
import { animate, inView, stagger } from 'motion';
import { certificates, hackathons, squad } from '../data.js';
import { emit } from './hub.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const picture = (src, alt = '') => el('img', { src, alt, loading: 'lazy', decoding: 'async' });
const verified = () => {
  const badge = el('em', { title: 'Verifiable online' });
  badge.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg>';
  return badge;
};
// numbered in the order shown, which is the portfolio's order rather than by date
const matchday = (i) => i + 1;

export function setupShowcase({ openProject, reducedMotion }) {
  const dialog = $('#report');
  let list = certificates, index = 0;

  // ---------- the report ----------
  function show(items, i, from = 0) {
    list = items;
    index = (i + list.length) % list.length;
    const item = list[index];
    const match = list === hackathons;
    const title = item.name ?? item.title;
    dialog.style.setProperty('--c', item.color);
    $('#r-kicker').textContent = match ? `Matchday ${matchday(index)} · Full time` : 'Certificate';
    $('#r-title').textContent = title;
    $('#r-by').textContent = item.by;
    const result = $('#r-result');
    result.hidden = !match;
    if (match) result.replaceChildren(el('span', { textContent: item.team ?? 'Armaan Khan' }), el('strong', { textContent: item.result ?? 'Played' }), el('span', { textContent: item.name }));
    Object.assign($('#r-image'), { src: item.image, alt: `${title} certificate awarded to Armaan Khan` });
    $('#r-paper').href = item.image;
    const facts = match
      ? [['Date', item.date], ['Team', item.team], ['Result', item.result ? `${item.result} team` : 'Participated'], ['Built', item.project]]
      : [['Issued', item.date], ['ID', item.id], ['Skills', item.skills?.join(', ')]];
    $('#r-facts').replaceChildren(...facts.filter(([, v]) => v).flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));

    const links = [];
    if (item.url) links.push(el('a', { className: 'btn primary', href: item.url, target: '_blank', rel: 'noopener', textContent: 'Verify credential ↗' }));
    const player = squad.findIndex((p) => p.name === item.project);
    if (player >= 0) links.push(el('button', { type: 'button', className: 'btn primary', textContent: `Scout ${item.project}`, onclick: () => { dialog.close(); openProject(player); } }));
    links.push(el('a', { className: 'btn', href: item.image, target: '_blank', rel: 'noopener', textContent: 'Full size ↗' }));
    $('#r-links').replaceChildren(...links);
    $('#r-count').textContent = `${index + 1} of ${list.length}`;

    if (!dialog.open) {
      dialog.showModal();
      if (!reducedMotion) animate(dialog, { opacity: [0, 1], y: [50, 0], scale: [0.95, 1] }, { type: 'spring', bounce: 0.25, duration: 0.5 });
    }
    dialog.scrollTop = 0;
    if (!reducedMotion) {
      if (from) animate($('#r-body'), { opacity: [0, 1], x: [from * 36, 0] }, { duration: 0.28 });
      if (match) animate('#r-result strong', { scale: [2.4, 1], rotate: [-14, 0], opacity: [0, 1] }, { type: 'spring', bounce: 0.45, duration: 0.6, delay: 0.2 });
    }
    if (!match) emit('certificate');
  }
  const step = (by) => show(list, index + by, by);
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  $('#r-prev').onclick = () => step(-1);
  $('#r-next').onclick = () => step(1);
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  // swipe sideways to leaf through
  let touch = null;
  dialog.addEventListener('touchstart', (e) => { touch = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  dialog.addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX, dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && (window.visualViewport?.scale ?? 1) < 1.05) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  // ---------- certificate wall ----------
  $('#certificates').append(...certificates.map((c, i) => {
    const frame = el('span', { className: 'frame' }, picture(c.image), c.url ? verified() : '');
    const button = el('button', { type: 'button', onclick: () => show(certificates, i) },
      frame, el('b', { textContent: c.title }), el('small', { textContent: `${c.by} · ${c.date}` }));
    button.style.setProperty('--c', c.color);
    return el('li', {}, button);
  }));

  // ---------- fixtures ----------
  const stats = [
    [hackathons.length, 'Matches'],
    [hackathons.filter((h) => h.result).length, 'Top finishes'],
    [new Set(hackathons.map((h) => h.team).filter(Boolean)).size, 'Teams'],
  ];
  $('#season-stats').append(...stats.map(([n, label]) => el('li', {}, el('strong', { textContent: n }), el('span', { textContent: label }))));

  $('#hackathons').append(...hackathons.map((h, i) => {
    const button = el('button', { type: 'button', className: h.result ? 'fixture placed' : 'fixture', onclick: () => show(hackathons, i) },
      el('span', {},
        el('span', { className: 'md', textContent: `MD ${matchday(i)} · ${h.date}` }),
        el('b', { textContent: h.name }),
        el('small', { textContent: h.team ? `Team ${h.team}` : h.by }),
        el('span', { className: 'stamp', textContent: h.result ? `★ ${h.result}` : 'Full time' })),
      el('span', { className: 'thumb' }, picture(h.image)));
    button.style.setProperty('--c', h.color);
    return el('li', {}, button);
  }));

  if (!reducedMotion) {
    // each fixture runs on from the wing as it is reached
    document.querySelectorAll('#hackathons li').forEach((li, i) => {
      li.style.opacity = 0;
      const stop = inView(li, () => {
        animate(li, { opacity: [0, 1], x: [i % 2 ? 60 : -40, 0], rotate: [i % 2 ? 3 : -3, 0] }, { type: 'spring', bounce: 0.35, duration: 0.7 });
        const stamp = li.querySelector('.stamp');
        animate(stamp, { scale: [2.2, 1], rotate: [-16, 0] }, { type: 'spring', bounce: 0.5, duration: 0.6, delay: 0.25 });
        stop();
      }, { amount: 0.25 });
    });
    const stop = inView('#season-stats', () => {
      document.querySelectorAll('#season-stats strong').forEach((node, i) => {
        animate(0, stats[i][0], { duration: 1.1, onUpdate: (v) => { node.textContent = Math.round(v); } });
      });
      animate('#season-stats li', { scale: [0.7, 1] }, { type: 'spring', bounce: 0.5, delay: stagger(0.1) });
      stop();
    });
  }

  // the ball keeps level with the middle of the screen, whichever element is scrolling
  const track = $('.fixtures'), ball = $('.fixture-ball');
  let queued = false;
  const roll = () => {
    queued = false;
    const { top, height } = track.getBoundingClientRect();
    const y = Math.max(0, Math.min(height - 16, window.innerHeight * 0.6 - top));
    ball.style.transform = `translateY(${y}px) rotate(${y * 4}deg)`;
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(roll); } }, { passive: true, capture: true });

  return {
    openCertificate: (i) => show(certificates, i),
    openHackathon: (name) => show(hackathons, Math.max(0, hackathons.findIndex((h) => h.name.includes(name)))),
  };
}
