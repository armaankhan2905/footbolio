// Fan missions: small goals that unlock as a visitor explores the match.
import { animate } from 'motion';
import { on, emit, store } from './hub.js';

const MISSIONS = [
  ['kickoff', 'Kick off', 'Dribble out of the centre circle'],
  ['keepie', 'Silky feet', '5 keepie-uppies in a row'],
  ['scout', 'Talent scout', 'Open a player’s scouting report'],
  ['verify', 'Fact checker', 'Inspect a certificate'],
  ['wave', 'Crowd starter', 'Set off a Mexican wave'],
  ['goal', 'Ice cold', 'Score from the spot'],
  ['topbins', 'Top bins', 'Hit a glowing target'],
  ['freekick', 'Bend it', 'Score a free kick'],
  ['hattrick', 'Hat-trick', 'Score three goals'],
  ['fulltime', 'Full 90', 'Reach the final whistle'],
  ['signed', 'Sealed it', 'Sign the transfer offer'],
];

// which chapter each mission is played in
const WHERE = { kickoff: 'school', keepie: 'kickoff', scout: 'squad', verify: 'certifications', wave: 'kickoff', goal: 'contact', topbins: 'contact', freekick: 'contact', hattrick: 'contact', fulltime: 'contact', signed: 'contact' };

export function setupMissions(reducedMotion) {
  // saved progress may hold missions that no longer exist
  const done = new Set(store.get('missions', []).filter((id) => MISSIONS.some((m) => m[0] === id)));
  const button = document.querySelector('#missions-button');
  const panel = document.querySelector('#missions');
  const list = panel.querySelector('ul');
  const toast = document.querySelector('#toast');
  let queue = Promise.resolve();

  function render() {
    button.querySelector('b').textContent = `${done.size}/${MISSIONS.length}`;
    list.replaceChildren(...MISSIONS.map(([id, title, hint]) => {
      const li = document.createElement('li');
      li.className = done.has(id) ? 'done' : '';
      li.innerHTML = `<button type="button"><i></i><div><strong></strong><span></span></div></button>`;
      li.querySelector('button').onclick = () => {
        toggle(false);
        document.getElementById(WHERE[id]).scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
      };
      li.querySelector('i').textContent = done.has(id) ? '★' : '☆';
      li.querySelector('strong').textContent = title;
      li.querySelector('span').textContent = hint;
      return li;
    }));
    panel.querySelector('progress').value = done.size / MISSIONS.length;
  }

  function announce(kicker, title) {
    queue = queue.then(async () => {
      toast.querySelector('span').textContent = kicker;
      toast.querySelector('strong').textContent = title;
      if (reducedMotion) {
        toast.style.opacity = 1;
        await new Promise((r) => setTimeout(r, 2200));
        toast.style.opacity = 0;
      } else {
        await animate(toast, { opacity: [0, 1], x: [60, 0] }, { type: 'spring', bounce: 0.35, duration: 0.5 });
        await new Promise((r) => setTimeout(r, 1800));
        await animate(toast, { opacity: 0, x: 60 }, { duration: 0.25 });
      }
    });
  }

  function unlock(id) {
    if (done.has(id)) return;
    const mission = MISSIONS.find((m) => m[0] === id);
    if (!mission) return;
    done.add(id);
    store.set('missions', [...done]);
    render();
    announce('Mission complete', mission[1]);
    if (done.size === MISSIONS.length) {
      announce('Every mission done', 'Club legend!');
      emit('legend');
    }
  }

  const toggle = (open) => {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', open);
    if (open && !reducedMotion) animate(panel, { opacity: [0, 1], y: [12, 0] }, { duration: 0.25 });
  };
  button.onclick = () => toggle(panel.hidden);
  addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) toggle(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });

  // the how-to card shares the dock
  const help = document.querySelector('#help');
  document.querySelector('#help-button').onclick = () => help.showModal();
  help.querySelector('.close').onclick = () => help.close();
  help.onclick = (e) => { if (e.target === help) help.close(); };

  on('chapter', (i) => {
    if (i > 0) unlock('kickoff');
    if (i === 7) unlock('fulltime');
  });
  on('keepie', (count) => count >= 5 && unlock('keepie'));
  on('project', () => unlock('scout'));
  on('certificate', () => unlock('verify'));
  on('wave', () => unlock('wave'));
  on('signed', () => unlock('signed'));
  on('goal', ({ mode, target, goals }) => {
    if (mode !== 'freekick') unlock('goal');
    if (mode === 'freekick') unlock('freekick');
    if (target) unlock('topbins');
    if (goals >= 3) unlock('hattrick');
  });
  render();
}
