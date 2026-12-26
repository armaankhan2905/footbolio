// A souvenir match photo.
import { DISPLAY, BODY } from '../scene/util.js';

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
