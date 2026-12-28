// A spoken commentator (only when sound is on) and a souvenir match photo.
import { DISPLAY, BODY } from '../scene/util.js';
import { on as listen } from './hub.js';

export function setupCommentator() {
  const line = document.querySelector('#commentary');
  const sound = document.querySelector('#sound');
  const voice = window.speechSynthesis;
  if (!voice) return;

  // every line is read out once a visit; the same line with a new score still counts as that line
  const heard = new Set();
  const key = (text) => text.replace(/\d+/g, '#').replace('points', 'point');
  const allowed = () => sound.getAttribute('aria-pressed') === 'true' && !document.hidden
    && !document.body.classList.contains('facts') && !document.querySelector('dialog[open]');

  // the best English voice the device has: British first, and a natural one over a robotic one
  let chosen = null;
  const pick = () => {
    const score = (v) => (/^en[-_]GB/i.test(v.lang) ? 4 : 0) + (/natural|neural|online|enhanced|premium/i.test(v.name) ? 3 : 0)
      + (/google|daniel|ryan|george/i.test(v.name) ? 2 : 0) + (v.default ? 1 : 0);
    chosen = voice.getVoices().filter((v) => /^en/i.test(v.lang)).sort((a, b) => score(b) - score(a))[0] ?? null;
  };
  pick();
  voice.addEventListener?.('voiceschanged', pick);

  // written for the eye, rewritten for the ear
  const spoken = (text) => text
    .replace(/(\d)-(?=\d)/g, '$1 ')
    .replace(/\+(\d)/g, 'plus $1')
    .replace(/(\d+)\.00\b/g, '$1')
    .replace(/(\d+\.\d)0\b/g, '$1')
    .replace(/\s*·\s*/g, '. ');

  let timer = 0, current = '', entered = false;
  const hush = () => { clearTimeout(timer); current = ''; voice.cancel(); };
  const say = (delay = 500) => {
    const text = line.textContent;
    if (text === current) return;
    hush(); // the old line belongs to whatever was on screen before
    // a running tally would chatter on every touch
    if (!entered || !text || text.startsWith('Keepie-uppies') || heard.has(key(text))) return;
    // wait a moment so scrolling past chapters doesn't stutter through them
    timer = setTimeout(() => {
      if (!allowed()) return;
      const words = new SpeechSynthesisUtterance(spoken(text));
      if (chosen) words.voice = chosen;
      words.lang = chosen?.lang ?? 'en-GB';
      words.rate = 1;
      words.pitch = 1;
      words.onstart = () => heard.add(key(text));
      current = text;
      voice.speak(words);
    }, delay);
  };

  new MutationObserver(() => say()).observe(line, { childList: true });
  sound.addEventListener('click', () => (sound.getAttribute('aria-pressed') === 'true' ? say() : hush()));
  // an opened report or certificate gets silence
  new MutationObserver(() => { if (document.querySelector('dialog[open]')) hush(); })
    .observe(document.body, { subtree: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  listen('enter', () => {
    entered = true;
    // iPhones only allow speech that was first started by a tap: this silent one opens the door
    if (allowed()) voice.speak(new SpeechSynthesisUtterance(''));
    say(900); // after the whistle
  });
}

export function setupPhoto(renderer, scene, camera) {
  return () => {
    // render and read in the same task, while the drawing buffer is still there
    renderer.render(scene, camera);
    const shot = renderer.domElement;
    const out = document.createElement('canvas');
    const w = Math.min(shot.width, 1600), h = Math.round((shot.height / shot.width) * w);
    const band = Math.round(w * 0.09);
    out.width = w; out.height = h + band;
    const g = out.getContext('2d');
    g.drawImage(shot, 0, 0, w, h);
    g.fillStyle = '#0b1126'; g.fillRect(0, h, w, band);
    g.fillStyle = '#ffc93c'; g.fillRect(0, h, w, Math.max(3, band * 0.07));
    g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = `${band * 0.5}px ${DISPLAY}`; g.fillText('ARMAAN KHAN · #10', w * 0.025, h + band * 0.55);
    g.textAlign = 'right'; g.fillStyle = '#8ea2d8'; g.font = `700 ${band * 0.24}px ${BODY}`;
    g.fillText('MATCHDAY · footbolio.vercel.app', w * 0.975, h + band * 0.55);
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = 'matchday-moment.png';
    a.click();
  };
}
