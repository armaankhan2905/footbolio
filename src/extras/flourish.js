// Small broadcast touches: the next part of the match sweeps across the pitch,
// panels catch a floodlight under the pointer, and a gold spark trails the mouse.
import { animate, inView } from 'motion';
import { on } from './hub.js';

export function setupFlourish({ reducedMotion }) {
  spotlight();
  if (reducedMotion) return;
  stingers();
  countUps();
  if (matchMedia('(pointer: fine)').matches) sparks();
}

// a big outlined word in the open space beside the panel as each chapter comes on
function stingers() {
  const chapters = [...document.querySelectorAll('.chapter')];
  const band = document.createElement('div'), word = document.createElement('span');
  band.className = 'stinger';
  band.setAttribute('aria-hidden', 'true');
  band.append(word);
  document.body.append(band);
  let last = 0, playing;
  on('chapter', (i) => {
    const forward = i > last ? 1 : -1;
    const changed = i !== last;
    last = i;
    playing?.complete(); // finished, not stopped: a stopped one can leave its word on screen
    word.style.opacity = 0;
    // nothing over the opening or the plain page
    if (!changed || i === 0 || document.body.classList.contains('facts')) return;
    // the panel must never cover it: start where the panel ends and stop short of the dock
    const panel = chapters[i].querySelector('.stack, .panel');
    const from = panel.getBoundingClientRect().right + 24;
    const room = innerWidth - from - 100;
    if (room < 320) return; // a phone's sheet leaves no room beside it
    band.style.left = `${from}px`;
    band.style.width = `${room}px`;
    word.textContent = chapters[i].dataset.title;
    word.style.fontSize = '100px';
    // as big as fits, with a little left over for the slant and the slide
    word.style.fontSize = `${Math.min(150, (100 * (room - 80)) / word.offsetWidth)}px`;
    playing = animate(word, { opacity: [0, 1, 1, 0], x: [forward * 36, 0, 0, forward * -36], skewX: [-8, -8, -8, -8] },
      { duration: 1.4, times: [0, 0.2, 0.75, 1], ease: 'easeInOut' });
  });
}

// headline figures run up from zero the first time they are seen
function countUps() {
  for (const node of document.querySelectorAll('.stats strong')) {
    const [, number, rest] = node.textContent.match(/^(\d+(?:\.\d+)?)(.*)$/) ?? [];
    if (!number) continue; // the captain's "C" stays as it is
    const places = number.split('.')[1]?.length ?? 0, final = node.textContent;
    const stop = inView(node, () => {
      animate(0, Number(number), { duration: 1.4, ease: 'easeOut', onUpdate: (v) => { node.textContent = v.toFixed(places) + rest; }, onComplete: () => { node.textContent = final; } });
      stop();
    }, { amount: 1 });
  }
}

// the panel nearest the pointer lights up where it is
function spotlight() {
  addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.panel:not(.hero), dialog');
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - box.left}px`);
    card.style.setProperty('--my', `${e.clientY - box.top}px`);
  }, { passive: true });
}

// a short comet of gold behind a moving mouse, drawn only while there is something to draw
function sparks() {
  const canvas = document.createElement('canvas');
  canvas.className = 'sparks';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const dots = [];
  let running = false;
  const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  size();
  addEventListener('resize', size);
  function draw() {
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = dots.length - 1; i >= 0; i--) {
      const d = dots[i];
      d.life -= 0.035;
      if (d.life <= 0) { dots.splice(i, 1); continue; }
      d.x += d.vx; d.y += d.vy; d.vy += 0.05;
      g.globalAlpha = d.life * 0.8;
      g.fillStyle = d.color;
      g.beginPath();
      g.arc(d.x, d.y, d.r * d.life, 0, Math.PI * 2);
      g.fill();
    }
    running = dots.length > 0;
    if (running) requestAnimationFrame(draw);
  }
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || Math.hypot(e.movementX, e.movementY) < 4) return;
    dots.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 1.2,
      r: 1.5 + Math.random() * 2.5, life: 1, color: Math.random() < 0.8 ? '#ffc93c' : '#ffffff' });
    if (dots.length > 60) dots.shift();
    if (!running) { running = true; requestAnimationFrame(draw); }
  }, { passive: true });
}
