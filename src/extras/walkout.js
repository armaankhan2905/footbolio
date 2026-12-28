// The opening: the ticket is torn, the floodlights come on and Armaan is announced.
import { animate, stagger } from 'motion';
import { on } from './hub.js';

const el = (className, ...children) => {
  const node = document.createElement('div');
  node.className = className;
  node.append(...children);
  return node;
};
// one span a letter, so a name can land letter by letter
const letters = (word, className) => el(className, ...[...word].map((c) => Object.assign(document.createElement('span'), { textContent: c })));

export function setupWalkout({ reducedMotion }) {
  tiltTicket(reducedMotion);
  if (reducedMotion) return;
  on('enter', () => {
    // someone coming back halfway down the page wants their place, not a show
    if (scrollY > 10 || document.body.classList.contains('facts')) return;
    // hide the interface at once, and start when the torn ticket has left the screen
    document.body.classList.add('walkout-on');
    setTimeout(play, 650);
  });
}

function play() {
  const dark = el('walkout-dark'), top = el('walkout-bar top'), bottom = el('walkout-bar bottom');
  const number = el('walkout-number', '10');
  const kicker = el('walkout-kicker', 'Wearing the number 10');
  const first = letters('Armaan', 'walkout-name'), last = letters('Khan', 'walkout-name gold');
  const sub = el('walkout-kicker', 'AI and ML engineer in the making · Chitkara University');
  const title = el('walkout-title', kicker, first, last, sub);
  const skip = el('walkout-skip', 'Tap to skip');
  const show = el('walkout', dark, number, top, bottom, title, skip);
  show.setAttribute('aria-hidden', 'true');
  document.body.append(show);

  // the floodlights bang on in stages
  animate(dark, { opacity: [1, 1, 0.55, 0.8, 0.35, 0.5, 0] }, { duration: 2.6, times: [0, 0.12, 0.16, 0.3, 0.34, 0.55, 1], ease: 'linear' });
  animate([top, bottom], { scaleY: [0, 1] }, { duration: 0.4 });
  animate(number, { opacity: [0, 1], scale: [1.5, 1] }, { duration: 1.6, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] });
  animate([...first.children, ...last.children], { opacity: [0, 1], y: ['0.7em', '0em'], rotateX: [-90, 0] },
    { delay: stagger(0.055, { startDelay: 0.35 }), type: 'spring', bounce: 0.35, duration: 0.7 });
  animate([kicker, sub], { opacity: [0, 1], y: [16, 0] }, { delay: stagger(0.75, { startDelay: 0.2 }), duration: 0.5 });

  let over = false, timer = 0;
  const inputs = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  function end() {
    if (over) return;
    over = true;
    clearTimeout(timer);
    inputs.forEach((type) => removeEventListener(type, end));
    show.style.pointerEvents = 'none';
    document.body.classList.remove('walkout-on');
    animate(title, { opacity: 0, scale: 1.14 }, { duration: 0.4 });
    animate([top, bottom], { scaleY: 0 }, { duration: 0.45 });
    animate(show, { opacity: 0 }, { duration: 0.55 }).then(() => show.remove());
    const hero = document.querySelectorAll('.panel.hero > *');
    animate(hero, { opacity: [0, 1], x: [-60, 0] }, { delay: stagger(0.09, { startDelay: 0.1 }), type: 'spring', bounce: 0.3, duration: 0.8 });
    animate('.hud.top', { opacity: [0, 1], y: [-30, 0] }, { duration: 0.5, delay: 0.2 });
    animate('.hud.bottom', { opacity: [0, 1], y: [30, 0] }, { duration: 0.5, delay: 0.3 });
  }
  timer = setTimeout(end, 3100);
  // wait a beat: the key or tap that opened the gates must not also skip the show
  setTimeout(() => { if (!over) inputs.forEach((type) => addEventListener(type, end, { passive: true })); }, 250);
}

// the ticket leans towards the pointer and catches the light as it turns
function tiltTicket(reducedMotion) {
  const loader = document.querySelector('#loader'), ticket = loader.querySelector('.ticket');
  if (reducedMotion || !matchMedia('(pointer: fine)').matches) return;
  loader.addEventListener('pointermove', (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    ticket.style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 16}deg)`;
    ticket.style.setProperty('--glare', `${50 + x * 160}%`);
  });
}
