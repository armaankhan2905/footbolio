// A spoken commentator (only when sound is on) and a souvenir match photo.
import { DISPLAY, BODY } from '../scene/util.js';
import { on as listen } from './hub.js';

export function setupCommentator() {
  const line = document.querySelector('#commentary');
  const sound = document.querySelector('#sound');
  if (!('speechSynthesis' in window)) return;
  const on = () => sound.getAttribute('aria-pressed') === 'true';
  let timer = 0;
  const say = () => {
    clearTimeout(timer);
    // wait a moment so scrolling past chapters doesn't stutter through them
    timer = setTimeout(() => {
      if (!on() || !line.textContent) return;
      speechSynthesis.cancel();
      const words = new SpeechSynthesisUtterance(line.textContent.replace(/·/g, ','));
      words.rate = 1.08;
      words.pitch = 0.95;
      speechSynthesis.speak(words);
    }, 450);
  };
  new MutationObserver(say).observe(line, { childList: true });
  sound.addEventListener('click', () => (on() ? say() : speechSynthesis.cancel()));
  listen('enter', say); // greet the visitor as they walk in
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
