import '@fontsource/anton';
import '@fontsource-variable/inter';
import './style.css';
import { animate, inView, stagger } from 'motion';
import { emit, store } from './extras/hub.js';
import { setupMissions } from './extras/missions.js';
import { setupScouting } from './extras/scouting.js';
import { setupProgramme } from './extras/programme.js';
import { setupShowcase } from './extras/showcase.js';
import { setupWalkout } from './extras/walkout.js';
import { setupFlourish } from './extras/flourish.js';
import { setupBroadcast } from './extras/broadcast.js';
import { profile, semesters, squad, skills } from './data.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const icon = (name) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('ic');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<use href="#i-${name}"/>`;
  return svg;
};
const link = (href, text, className = 'btn') => {
  const a = el('a', { href, className, target: '_blank', rel: 'noopener' }, text);
  if (className.includes('btn')) a.append(icon('out'));
  return a;
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- content from data.js ----------
$('#resume').href = profile.resume;
$('#links').append(
  link(profile.linkedin, 'LinkedIn'), link(profile.github, 'GitHub'),
  link(profile.leetcode, 'LeetCode'), link(profile.resume, 'Résumé'),
);
$('#semesters').append(...semesters.map((s) => el('details', {},
  el('summary', {}, el('span', { textContent: `Semester ${s.sem}${s.note ? ` · ${s.note}` : ''}` }), el('em', { textContent: s.sgpa.toFixed(2) }),
    Object.assign(el('i'), { style: `--v:${s.sgpa / 10}` })),
  el('ul', {}, ...s.subjects.map(([name, grade]) => el('li', {}, el('span', { textContent: name }), el('b', { textContent: grade })))),
)));
$('#skills').append(...skills.map((s) => {
  const row = el('div', {}, el('h3', { textContent: s.group }), el('ul', { className: 'tags' }, ...s.items.map((i) => el('li', { textContent: i }))));
  row.style.setProperty('--c', s.color);
  return row;
}));

// ---------- fan zone (listens before the match starts) ----------
setupMissions(reducedMotion);
setupWalkout({ reducedMotion });
setupFlourish({ reducedMotion });
// ---------- scouting report ----------
const dossier = $('#dossier');
let openIndex = 0;
function openProject(i, from = 0) {
  openIndex = (i + squad.length) % squad.length;
  const p = squad[openIndex];
  emit('project', openIndex);
  dossier.style.setProperty('--c', p.color);
  $('#d-no').textContent = p.no;
  $('#d-meta').textContent = `${p.pos} · ${p.meta}`;
  $('#d-name').textContent = p.name;
  $('#d-tag').textContent = p.tag;
  $('#d-text').textContent = p.text;
  $('#d-count').textContent = `${openIndex + 1} of ${squad.length}`;
  [...$('#d-map').children].forEach((dot, k) => dot.setAttribute('aria-current', k === openIndex));
  $('#d-tech').replaceChildren(...p.tech.map((t) => el('li', { textContent: t })));
  $('#d-links').replaceChildren(...[p.live && link(p.live, 'Live demo', 'btn primary'), link(p.repo, 'Code on GitHub')].filter(Boolean));
  if (from && !reducedMotion) {
    animate([...dossier.children].filter((n) => !n.matches('.close, .pager, .shirt, .formation')), { opacity: [0, 1], x: [from * 28, 0] }, { duration: 0.28, delay: stagger(0.02) });
  }
  if (!dossier.open) {
    dossier.showModal();
    if (!reducedMotion) animate(dossier, { opacity: [0, 1], y: [40, 0], scale: [0.95, 1] }, { type: 'spring', bounce: 0.25, duration: 0.5 });
  }
}
dossier.querySelector('.close').onclick = () => dossier.close();
dossier.onclick = (e) => { if (e.target === dossier) dossier.close(); };
$('#d-prev').onclick = () => openProject(openIndex - 1, -1);
$('#d-next').onclick = () => openProject(openIndex + 1, 1);
dossier.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') openProject(openIndex + 1, 1);
  if (e.key === 'ArrowLeft') openProject(openIndex - 1, -1);
});

let hoverCard = () => {};
$('#roster').append(...squad.map((p, i) => {
  const b = el('button', { type: 'button' }, el('i', { textContent: p.no }), el('span', { textContent: p.name }));
  if (p.live) b.append(el('em', { className: 'live-dot', title: 'Live demo' }));
  b.style.setProperty('--c', p.color);
  b.onclick = () => openProject(i);
  b.onpointerenter = b.onfocus = () => hoverCard(i);
  b.onpointerleave = b.onblur = () => hoverCard(-1);
  return b;
}));

// the side as it lines up: every dot is a project
$('#d-map').append(...squad.map((p, i) => {
  const dot = el('button', { type: 'button', title: p.name, onclick: () => openProject(i, Math.sign(i - openIndex)) });
  dot.setAttribute('aria-label', p.name);
  dot.style.cssText = `--c:${p.color};left:${50 + p.x * 40}%;top:${92 - p.y * 84}%`;
  return dot;
}));
setupScouting({ openProject, reducedMotion });
setupProgramme();
const showcase = setupShowcase({ openProject, reducedMotion });

// ---------- chapters ----------
const chapters = [...document.querySelectorAll('.chapter')];
const timeline = chapters.map((c) => {
  const a = el('a', { href: `#${c.id}` }, el('span', { textContent: c.dataset.title }), el('i'));
  a.setAttribute('aria-label', c.dataset.title);
  $('#timeline').append(a);
  return a;
});

if (!reducedMotion) {
  for (const panel of document.querySelectorAll('.panel')) {
    const stop = inView(panel, () => {
      animate([...panel.children], { opacity: [0, 1], y: [18, 0] }, { delay: stagger(0.045), duration: 0.4 });
      stop();
    }, { amount: 0.3 });
  }
}

const setFacts = (on) => {
  const current = chapters[Math.round(chapterProgress().s)];
  document.body.classList.toggle('facts', on);
  $('#facts').setAttribute('aria-pressed', on);
  $('#facts').textContent = on ? 'Back to 3D' : 'Just the facts';
  current?.scrollIntoView({ behavior: 'instant' });
};
$('#facts').onclick = () => setFacts(!document.body.classList.contains('facts'));

// s = chapter index, fractional while running between two chapters.
export function chapterProgress() {
  const vh = window.innerHeight, y = window.scrollY;
  for (let i = chapters.length - 1; i >= 0; i--) {
    const top = chapters[i].offsetTop;
    if (y < top - 1 && i > 0) continue;
    const next = chapters[i + 1];
    const hold = chapters[i].offsetHeight - vh;
    if (!next || y <= top + hold) return { s: i, p: Math.min(1, Math.max(0, (y - top) / Math.max(1, hold))) };
    return { s: i + Math.min(1, (y - top - hold) / Math.max(1, next.offsetTop - top - hold)), p: 1 };
  }
  return { s: 0, p: 0 };
}

// ---------- highlights tour and keyboard ----------
let tourTimer = 0;
const goTo = (i) => chapters[Math.max(0, Math.min(chapters.length - 1, i))].scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
const stopTour = () => { clearInterval(tourTimer); tourTimer = 0; };
$('#tour').onclick = () => {
  stopTour();
  let i = 1;
  goTo(i);
  tourTimer = setInterval(() => {
    goTo(++i);
    if (i >= chapters.length - 1) {
      stopTour();
      setTimeout(() => { if (Math.round(chapterProgress().s) === chapters.length - 1) $('#shoot').click(); }, 3200);
    }
  }, 4200);
};
for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
  addEventListener(type, (e) => { if (tourTimer && e.target.id !== 'tour') stopTour(); }, { passive: true });
}
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  const here = Math.round(chapterProgress().s);
  if (e.key === 'ArrowRight') goTo(here + 1);
  if (e.key === 'ArrowLeft') goTo(here - 1);
});

setupBroadcast({ reducedMotion, chapterProgress });

// ---------- panels fade out as they scroll away ----------
// the last panel never scrolls away, and its stacked layout would fool the sum below
const panels = [...document.querySelectorAll('.panel')].filter((p) => !p.closest('.stack'));
let fading = false;
// keep in step with the "phones" block at the end of style.css
const flow = matchMedia('(max-width: 820px) and (orientation: portrait), (orientation: landscape) and (max-height: 500px)');
const sheets = [...document.querySelectorAll('.hero h1, .chapter:not(#kickoff) > .panel, .stack')];
// a panel taller than the screen is read by scrolling the page: its section grows by just that much
let readAt = -1;
function pageThroughPanels(off) {
  const y = window.scrollY, moved = y !== readAt;
  readAt = y;
  for (const panel of panels) {
    if (panel.classList.contains('hero')) continue;
    const chapter = panel.closest('.chapter');
    const more = off ? 0 : panel.scrollHeight - panel.clientHeight;
    const height = more > 1 ? `calc(112vh + ${more}px)` : '';
    if (chapter.style.height !== height) chapter.style.height = height;
    // only a page scroll moves it, so scrolling inside the panel still works
    if (more > 1 && moved) panel.scrollTop = Math.min(more, Math.max(0, y - chapter.offsetTop));
  }
}
function fadePanels() {
  fading = false;
  const facts = document.body.classList.contains('facts');
  pageThroughPanels(facts || flow.matches);
  // phones scroll the page itself: nothing fades, but the controls step aside once a sheet is up
  if (flow.matches) {
    for (const panel of panels) panel.style.opacity = panel.style.visibility = '';
    document.body.classList.toggle('reading', !facts && sheets.some((sheet) => {
      const { top, bottom } = sheet.getBoundingClientRect();
      return top < 120 && bottom > 160;
    }));
    return;
  }
  document.body.classList.remove('reading');
  for (const panel of panels) {
    const rest = parseFloat(getComputedStyle(panel).top) || 0;
    const gone = facts ? 0 : Math.max(0, rest - panel.getBoundingClientRect().top);
    const opacity = Math.max(0, 1 - gone / (window.innerHeight * 0.28));
    panel.style.opacity = opacity;
    panel.style.visibility = opacity ? '' : 'hidden';
  }
}
const queueFade = () => { if (!fading) { fading = true; requestAnimationFrame(fadePanels); } };
addEventListener('scroll', queueFade, { passive: true });
addEventListener('resize', queueFade);
// filtering, opening a semester or a loading certificate changes how much there is to read
const resized = new ResizeObserver(queueFade);
for (const panel of panels) for (const child of panel.children) resized.observe(child);
$('#facts').addEventListener('click', queueFade);
queueFade();

// ---------- 3D (loaded after fonts so canvas text is crisp) ----------
async function boot() {
  await Promise.all([document.fonts.load('40px Anton'), document.fonts.load('600 20px "Inter Variable"')]).catch(() => {});
  try {
    const { startGame } = await import('./game.js');
    ({ hoverCard } = startGame({ openProject, chapterProgress, timeline, reducedMotion, showcase }));
  } catch (err) {
    console.error(err);
    setFacts(true);
    $('#facts').hidden = true;
    $('#sound').hidden = true;
  }
  openGates();
}

// Browsers only allow sound after a click, so the visitor hands in a ticket.
// Anyone who has muted the site before walks straight through.
function openGates() {
  const loader = $('#loader'), stub = $('#enter');
  if (document.body.classList.contains('facts') || !store.get('sound', true)) {
    loader.classList.add('done');
    emit('enter');
    return;
  }
  stub.disabled = false;
  stub.querySelector('span').textContent = 'Enter';
  $('#enter-quiet').hidden = false;
  document.documentElement.style.overflow = 'hidden';
  const enter = (quiet) => {
    if (quiet) $('#sound').click();
    document.documentElement.style.overflow = '';
    loader.classList.add('done');
    loader.inert = true;
    emit('enter');
  };
  stub.onclick = () => enter(false);
  $('#enter-quiet').onclick = () => enter(true);
  stub.focus({ focusVisible: false });
}
$('#ticket-date').textContent = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
boot();
