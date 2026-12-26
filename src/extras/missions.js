// The fan zone tray: kick-off time, crowd wave, photo mode and small missions
// that unlock as a visitor explores.
import { animate } from 'motion';
import { on, emit, store } from './hub.js';

// id, what to do, which chapter it happens in
const MISSIONS = [
  ['kickoff', 'Dribble out of the centre circle', 'school'],
  ['keepie', 'Juggle the ball five times', 'kickoff'],
  ['scout', 'Read a scouting report', 'squad'],
  ['verify', 'Check a certificate', 'certifications'],
  ['wave', 'Start a Mexican wave', 'kickoff'],
  ['goal', 'Score a penalty', 'contact'],
  ['topbins', 'Hit a glowing target', 'contact'],
  ['freekick', 'Bend in a free kick', 'contact'],
  ['hattrick', 'Score three goals', 'contact'],
  ['fulltime', 'Reach the final whistle', 'contact'],
  ['signed', 'Sign the transfer offer', 'contact'],
];
const TICK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg>';

export function setupMissions(reducedMotion) {
  const $ = (s) => document.querySelector(s);
  // saved progress may hold missions that no longer exist
  const done = new Set(store.get('missions', []).filter((id) => MISSIONS.some((m) => m[0] === id)));
  const button = $('#zone-button'), tray = $('#zone'), list = $('#missions'), toast = $('#toast');
  toast.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg><div><span></span><strong></strong></div>';
  let queue = Promise.resolve();

  function render() {
    button.querySelector('b').textContent = `${done.size}/${MISSIONS.length}`;
    // unfinished ones first: they are the reason to look
    const order = [...MISSIONS].sort((a, b) => done.has(a[0]) - done.has(b[0]));
    list.replaceChildren(...order.map(([id, title, chapter]) => {
      const li = document.createElement('li');
      li.className = done.has(id) ? 'done' : '';
      li.innerHTML = `<button type="button"><i>${done.has(id) ? TICK : ''}</i><span></span></button>`;
      li.querySelector('span').textContent = title;
      li.querySelector('button').onclick = () => {
        toggle(false);
        document.getElementById(chapter).scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
      };
      return li;
    }));
  }

  function announce(kicker, title) {
    queue = queue.then(async () => {
      toast.querySelector('span').textContent = kicker;
      toast.querySelector('strong').textContent = title;
      const quick = { duration: reducedMotion ? 0 : 0.3 };
      await animate(toast, { opacity: [0, 1], y: [16, 0] }, quick);
      await new Promise((r) => setTimeout(r, 2000));
      await animate(toast, { opacity: 0, y: 8 }, quick);
    });
  }

  function unlock(id) {
    const mission = MISSIONS.find((m) => m[0] === id);
    if (!mission || done.has(id)) return;
    done.add(id);
    store.set('missions', [...done]);
    render();
    // leaving the centre circle is a mission, but not worth interrupting anyone for
    if (id !== 'kickoff') announce('Mission complete', mission[1]);
    if (done.size === MISSIONS.length) {
      announce('Every mission done', 'Your player card now says Club Legend');
      emit('legend');
    }
  }

  function toggle(open) {
    if (open === !tray.hidden) return;
    tray.hidden = !open;
    button.setAttribute('aria-expanded', open);
    if (open && !reducedMotion) animate(tray, { opacity: [0, 1], y: [14, 0], scale: [0.98, 1] }, { duration: 0.22 });
  }
  button.onclick = () => toggle(tray.hidden);
  addEventListener('pointerdown', (e) => { if (!tray.contains(e.target) && !button.contains(e.target)) toggle(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
  // the tray gets out of the way of whatever it started
  for (const id of ['#wave', '#photo', '#help-button']) $(id).addEventListener('click', () => toggle(false));

  const help = $('#help');
  $('#help-button').onclick = () => help.showModal();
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
    unlock(mode === 'freekick' ? 'freekick' : 'goal');
    if (target) unlock('topbins');
    if (goals >= 3) unlock('hattrick');
  });
  render();
}
