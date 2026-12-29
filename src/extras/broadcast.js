// The broadcast layer: headline figures on the opening shot, a match programme to
// jump anywhere, an "up next" prompt and a live score once the kicking starts.
import { animate, stagger } from 'motion';
import { semesters, squad, hackathons, certificates } from '../data.js';
import { on } from './hub.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

// one line about each chapter, in page order
const TEASERS = [
  'Meet the number 10',
  'Head Boy, 93% in Class 10',
  `CGPA ${semesters.at(-1).cgpa.toFixed(2)} at Chitkara`,
  `${squad.length} projects, ${squad.filter((p) => p.live).length} with live demos`,
  `${hackathons.length} hackathons`,
  `${certificates.length} certificates`,
  'Languages, frameworks and tools',
  'Contact, and beat the keeper',
];

export function setupBroadcast({ reducedMotion, chapterProgress }) {
  const chapters = [...document.querySelectorAll('.chapter')];
  const go = (i) => chapters[i]?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
  const minute = (i) => `${Math.round((i / (chapters.length - 1)) * 90)}'`;
  const here = () => Math.round(chapterProgress().s);

  // ---------- the match programme ----------
  const menu = $('#menu'), list = $('#menu-list'), opener = $('#scoreboard');
  list.append(...chapters.map((c, i) => el('li', {}, el('button', {
    type: 'button',
    onclick: () => { menu.close(); go(i); },
  }, el('em', { textContent: minute(i) }), el('b', { textContent: c.dataset.title }), el('span', { textContent: TEASERS[i] })))));

  function openMenu() {
    if (menu.open) return;
    const now = here();
    [...list.children].forEach((li, i) => li.firstChild.setAttribute('aria-current', i === now ? 'true' : 'false'));
    menu.showModal();
    list.children[now].firstChild.focus({ preventScroll: true });
    if (reducedMotion) return;
    animate(menu, { opacity: [0, 1], y: [-24, 0] }, { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] });
    animate([...list.children], { opacity: [0, 1], x: [-24, 0] }, { delay: stagger(0.03), duration: 0.3 });
  }
  opener.onclick = openMenu;
  menu.querySelector('.close').onclick = () => menu.close();
  menu.onclick = (e) => { if (e.target === menu) menu.close(); };

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (document.querySelector('dialog[open]') || !$('#loader').classList.contains('done')) return;
    if (e.key === 'm' || e.key === 'M') { e.preventDefault(); openMenu(); }
    else if (/^[1-8]$/.test(e.key)) go(Number(e.key) - 1);
  });

  // ---------- up next ----------
  const next = $('#next');
  let upcoming = 1;
  next.onclick = () => go(upcoming);
  function label(i) {
    upcoming = i >= chapters.length - 1 ? 0 : i + 1;
    next.querySelector('small').textContent = upcoming ? 'Up next' : 'Full time';
    next.querySelector('b').textContent = upcoming ? chapters[upcoming].dataset.title : 'Replay';
    next.classList.toggle('replay', !upcoming);
    next.title = upcoming ? `Up next: ${chapters[upcoming].dataset.title}` : 'Back to kick off';
    if (!reducedMotion) animate(next.querySelector('span'), { opacity: [0, 1], y: [8, 0] }, { duration: 0.3 });
  }
  on('chapter', label);
  label(0);

  // ---------- keepie-uppie counter, big enough to play for ----------
  const combo = el('div', { className: 'combo' }, el('strong'), el('span'));
  combo.setAttribute('aria-hidden', 'true');
  document.body.append(combo);
  let fade;
  on('keepie', (count) => {
    combo.firstChild.textContent = count;
    combo.lastChild.textContent = count % 5 === 0 ? 'What a touch!' : 'in a row';
    combo.classList.toggle('hot', count >= 5);
    fade?.stop();
    fade = animate(combo, { opacity: [1, 1, 0] }, { duration: 1.6, times: [0, 0.7, 1] });
    if (!reducedMotion) animate(combo.firstChild, { scale: [1.7, 1], rotate: [count % 2 ? 9 : -9, 0] }, { type: 'spring', bounce: 0.55, duration: 0.5 });
  });
  on('chapter', (i) => { if (i) { fade?.stop(); combo.style.opacity = 0; } });

  // ---------- share ----------
  const share = $('#share'), shareLabel = share.textContent;
  let reset = 0;
  share.onclick = async () => {
    const url = 'https://footbolio.vercel.app/';
    try {
      if (navigator.share) return await navigator.share({ title: document.title, url });
      await navigator.clipboard.writeText(url);
      share.textContent = 'Link copied';
    } catch (err) {
      if (err.name === 'AbortError') return; // the visitor closed the share sheet
      share.textContent = 'footbolio.vercel.app';
    }
    clearTimeout(reset);
    reset = setTimeout(() => { share.textContent = shareLabel; }, 2500);
  };

  // ---------- the live score ----------
  const half = $('#half');
  on('score', ({ goals, taken }) => {
    half.textContent = `AK ${goals} - ${taken - goals} GK`;
    if (!reducedMotion) animate(opener, { scale: [1.25, 1] }, { type: 'spring', bounce: 0.55, duration: 0.6 });
  });
  const glow = el('div', { className: 'goal-glow' });
  glow.setAttribute('aria-hidden', 'true');
  document.body.append(glow);
  on('goal', () => {
    if (!reducedMotion) animate(glow, { opacity: [0, 1, 0] }, { duration: 1.4, times: [0, 0.2, 1] });
  });
}
