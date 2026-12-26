// A three-question scout's quiz. The answers are all somewhere in the match.
import { animate } from 'motion';
import { emit } from './hub.js';

const QUESTIONS = [
  { q: 'What did Armaan captain in Class 10?', options: ['The chess club', 'The whole school, as Head Boy', 'The debate team'], answer: 1 },
  { q: 'Which project did he put up front, wearing number 9?', options: ['PhishShield', 'TextTrace', 'Mission Control'], answer: 0 },
  { q: 'What is his current CGPA?', options: ['8.90', '9.00', '9.38'], answer: 2 },
];

export function setupQuiz(reducedMotion) {
  const dialog = document.querySelector('#quiz');
  const title = dialog.querySelector('h2');
  const list = dialog.querySelector('.options');
  const progress = dialog.querySelector('.eyebrow');
  let index = 0, right = 0, locked = false;

  function show() {
    locked = false;
    if (index >= QUESTIONS.length) {
      progress.textContent = 'Full time';
      title.textContent = right === QUESTIONS.length ? 'Head scout! You know your player.' : `${right} of ${QUESTIONS.length}. Another look?`;
      const again = Object.assign(document.createElement('button'), { type: 'button', className: 'btn primary', textContent: 'Play again' });
      again.onclick = () => { index = right = 0; show(); };
      list.replaceChildren(again);
      if (right === QUESTIONS.length) emit('quiz');
      return;
    }
    const { q, options, answer } = QUESTIONS[index];
    progress.textContent = `Scout’s quiz · ${index + 1} of ${QUESTIONS.length}`;
    title.textContent = q;
    list.replaceChildren(...options.map((text, i) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: text });
      b.onclick = () => {
        if (locked) return;
        locked = true;
        if (i === answer) right++;
        b.classList.add(i === answer ? 'correct' : 'wrong');
        list.children[answer].classList.add('correct');
        setTimeout(() => { index++; show(); }, 900);
      };
      return b;
    }));
    if (!reducedMotion) animate([...list.children], { opacity: [0, 1], x: [24, 0] }, { delay: (i) => i * 0.07, duration: 0.3 });
  }

  document.querySelectorAll('[data-quiz]').forEach((b) => {
    b.onclick = () => { index = right = 0; show(); dialog.showModal(); };
  });
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
}
