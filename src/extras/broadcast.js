// TV-style banner that introduces each chapter as the camera arrives.
import { animate } from 'motion';
import { on } from './hub.js';

const CARDS = [
  ['LIVE', 'Armaan Khan', 'CSE (AI/ML) · Chandigarh'],
  ['ACADEMY', 'Head Boy', '93% in Class 10 · 85% in Class 12'],
  ['FORM GUIDE', 'CGPA 9.38', 'Semester by semester: 9.00 · 9.70 · 10.00'],
  ['LINE-UP', 'The starting XI', '10 projects and their captain'],
  ['SILVERWARE', 'Nine hackathons', 'Top 10 and Top 40 finishes'],
  ['CERTIFIED', 'Seven certificates', 'Azure · AI · Security'],
  ['TRAINING', 'The toolkit', 'Python · Java · React · FastAPI'],
  ['SET PIECE', 'Your turn', 'Penalties, free kicks and a shootout'],
];

export function setupBroadcast(reducedMotion) {
  const banner = document.querySelector('#broadcast');
  let timer = 0, delay = 0, playing = null, first = true;
  const hide = () => {
    playing?.stop();
    banner.style.opacity = 0;
  };
  on('chapter', (i) => {
    clearTimeout(timer);
    clearTimeout(delay);
    hide();
    // the opening screen has its own headline
    if (first || i === 0) { first = false; return; }
    delay = setTimeout(() => {
      const [tag, title, sub] = CARDS[i];
      banner.querySelector('em').textContent = tag;
      banner.querySelector('strong').textContent = title;
      banner.querySelector('span').textContent = sub;
      if (reducedMotion) banner.style.opacity = 1;
      else playing = animate(banner, { opacity: [0, 1], clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, { duration: 0.45, ease: 'easeOut' });
      timer = setTimeout(hide, 2600);
    }, 350);
  });
}
