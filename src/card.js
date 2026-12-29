// The collectible player card: a portrait of the 3D avatar drawn onto a gold card.
import * as THREE from 'three';
import { animate } from 'motion';
import { createPlayer } from './scene/player.js';
import { DISPLAY, BODY, fitText } from './scene/util.js';
import { store } from './extras/hub.js';

const SIZE = 640;

function portrait(renderer) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff3dc, 0x35406a, 2.1));
  const key = new THREE.DirectionalLight(0xfff0d8, 2.2);
  key.position.set(2, 3, 4);
  const rim = new THREE.DirectionalLight(0x6d97ff, 2.6);
  rim.position.set(-3, 2, -2);
  scene.add(key, rim);
  const player = createPlayer();
  for (let i = 0; i < 40; i++) player.update(0.1, 0, 'captain');
  player.armband.visible = true;
  player.head.userData.blink(false); // never catch him mid-blink
  player.root.rotation.y = -0.22;
  player.root.children[0].visible = false; // no ground shadow
  scene.add(player.root);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
  camera.position.set(0, 1.64, 2.35);
  camera.lookAt(0, 1.55, 0);

  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 });
  const clearAlpha = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  const px = new Uint8Array(SIZE * SIZE * 4);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, px);
  renderer.setRenderTarget(null);
  renderer.setClearAlpha(clearAlpha);
  target.dispose();
  scene.traverse((o) => o.geometry?.dispose());

  // render targets are linear and upside down
  const lut = Uint8ClampedArray.from({ length: 256 }, (_, i) => {
    const c = i / 255;
    return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
  });
  const image = new ImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const s = ((SIZE - 1 - y) * SIZE + x) * 4, d = (y * SIZE + x) * 4;
      image.data[d] = lut[px[s]];
      image.data[d + 1] = lut[px[s + 1]];
      image.data[d + 2] = lut[px[s + 2]];
      image.data[d + 3] = px[s + 3];
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  canvas.getContext('2d').putImageData(image, 0, 0);
  return canvas;
}

function draw(canvas, face, legend) {
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  g.clearRect(0, 0, W, H);
  const shape = () => {
    g.beginPath();
    g.moveTo(40, 70); g.quadraticCurveTo(140, 62, 170, 20); g.quadraticCurveTo(W / 2, 58, W - 170, 20);
    g.quadraticCurveTo(W - 140, 62, W - 40, 70); g.lineTo(W - 40, H - 130);
    g.quadraticCurveTo(W - 50, H - 90, W - 110, H - 80); g.quadraticCurveTo(W / 2 + 60, H - 55, W / 2, H - 12);
    g.quadraticCurveTo(W / 2 - 60, H - 55, 110, H - 80); g.quadraticCurveTo(50, H - 90, 40, H - 130); g.closePath();
  };
  const gold = g.createLinearGradient(0, 0, W, H);
  gold.addColorStop(0, '#fff0b3'); gold.addColorStop(0.35, '#e9b83f'); gold.addColorStop(0.6, '#ffe28a'); gold.addColorStop(1, '#a8761c');
  shape(); g.fillStyle = gold; g.fill();
  g.save();
  shape(); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 14;
  for (let i = -H; i < W; i += 58) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); }
  g.drawImage(face, 120, 55, 560, 560);
  const fade = g.createLinearGradient(0, 500, 0, 620);
  fade.addColorStop(0, 'rgba(235,190,70,0)'); fade.addColorStop(1, '#e6b442');
  g.fillStyle = fade; g.fillRect(0, 500, W, 130);
  g.fillStyle = '#e6b442'; g.fillRect(0, 618, W, H);
  g.restore();
  shape(); g.strokeStyle = '#6d4a0c'; g.lineWidth = 6; g.stroke();

  g.fillStyle = '#3a2704'; g.textAlign = 'center';
  g.font = `112px ${DISPLAY}`; g.fillText('9.38', 150, 206);
  g.font = `800 26px ${BODY}`; g.fillText('CGPA', 150, 242);
  g.font = `54px ${DISPLAY}`; g.fillText('#10', 150, 320);
  g.font = `800 22px ${BODY}`; g.fillText('CAPTAIN', 150, 352);
  fitText(g, 'ARMAAN KHAN', W / 2, 700, W - 140, 92);
  g.fillRect(110, 724, W - 220, 3);
  const stats = [['10', 'PROJECTS'], ['9', 'HACKATHONS'], ['7', 'CERTS'], ['100+', 'LEETCODE'], ['93%', 'CLASS 10'], ['85%', 'CLASS 12']];
  stats.forEach(([value, label], i) => {
    // the card tapers at the bottom, so the last row has to stop well short of it
    const x = i < 3 ? 90 : W / 2 + 36, y = 776 + (i % 3) * 50;
    g.textAlign = 'left';
    g.font = `46px ${DISPLAY}`; g.fillText(value, x, y);
    g.font = `700 20px ${BODY}`; g.fillText(label, x + 100, y - 6);
  });
  g.fillRect(W / 2 - 1, 742, 2, 140);
  if (legend) {
    g.save();
    g.translate(W - 96, 118);
    g.rotate(Math.PI / 5);
    g.fillStyle = '#a8123e'; g.fillRect(-190, -30, 380, 60);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `34px ${DISPLAY}`; g.fillText('CLUB LEGEND', 0, 2);
    g.restore();
  }
}

export function setupCard(renderer) {
  const dialog = document.querySelector('#card');
  const canvas = dialog.querySelector('canvas');
  let face = null;

  function open() {
    face ??= portrait(renderer);
    draw(canvas, face, store.get('missions', []).filter((id) => id !== 'quiz').length >= 11);
    dialog.showModal();
    animate(canvas, { rotateY: [-180, 0], scale: [0.5, 1] }, { type: 'spring', duration: 1.1, bounce: 0.25 });
  }
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.x) / r.width - 0.5, y = (e.clientY - r.y) / r.height - 0.5;
    animate(canvas, { rotateY: x * 24, rotateX: -y * 18 }, { duration: 0.2 });
  });
  canvas.addEventListener('pointerleave', () => animate(canvas, { rotateY: 0, rotateX: 0 }, { duration: 0.4 }));
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  dialog.querySelector('#save-card').onclick = () => {
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'armaan-khan-player-card.png';
    a.click();
  };
  document.querySelectorAll('[data-card]').forEach((b) => { b.onclick = open; });
}
