// The head is one smooth sculpted surface with a painted face, so there are no
// seams between nose, jaw and chin. The haircut is a second surface grown from
// the same shape.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const smoothstep = THREE.MathUtils.smoothstep;
const g = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));

// Point on the head for a unit direction. +Z is the face.
function surface(d, out) {
  const { x, y, z } = d;
  out.set(x * 0.144, y * 0.187, z * 0.16);
  if (y < 0) {
    const k = -y;
    out.x *= 1 - 0.23 * k ** 2 + 0.07 * g(y, -0.66, 0.17); // lean cheeks, defined jaw
    out.z *= 1 - 0.05 * k * k;
    if (k > 0.84) out.y = -0.187 * (0.84 + (k - 0.84) * 0.6); // flat-bottomed chin
  }
  const front = smoothstep(z, 0.15, 0.7);
  if (front > 0) {
    out.z += front * (
      0.019 * g(x, 0, 0.085) * g(y, -0.21, 0.08) // nose tip
      + 0.01 * g(x, 0, 0.055) * g(y, -0.04, 0.17) // bridge
      + 0.005 * (g(x, 0.095, 0.05) + g(x, -0.095, 0.05)) * g(y, -0.24, 0.05)
      + 0.007 * g(x, 0, 0.5) * g(y, 0.19, 0.08) // brow
      - 0.006 * (g(x, 0.36, 0.14) + g(x, -0.36, 0.14)) * g(y, 0.04, 0.09) // eye sockets
      + 0.004 * g(x, 0, 0.19) * g(y, -0.45, 0.06) // lips
      + 0.017 * g(x, 0, 0.3) * g(y, -0.82, 0.15) // chin
    );
  }
  return out;
}

// A unit sphere with its seam at the back of the head.
function sphere(w, h) {
  const geo = new THREE.SphereGeometry(1, w, h);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

// ---------- the painted face ----------
function paintFace(skin, { beard, closed }) {
  const W = 2048, H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.fillStyle = `#${new THREE.Color(skin).getHexString()}`;
  c.fillRect(0, 0, W, H);
  // draw in head units: x to his left, y up
  c.translate(W / 2, H / 2);
  c.scale(W / (2 * Math.PI * 0.163), -H / 0.4);
  c.lineCap = c.lineJoin = 'round';

  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const soft = (x, y, rx, ry, rgba) => {
    c.save();
    c.translate(x, y); c.scale(rx, ry);
    const r = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, rgba); r.addColorStop(1, rgba.replace(/[\d.]+\)$/, '0)'));
    c.fillStyle = r;
    c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill();
    c.restore();
  };
  const path = (pts) => {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 4) c.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
  };
  const stroke = (pts, width, color) => { path(pts); c.strokeStyle = color; c.lineWidth = width; c.stroke(); };
  const fill = (pts, color) => { path(pts); c.fillStyle = color; c.fill(); };

  for (const s of [-1, 1]) {
    soft(s * 0.082, -0.04, 0.045, 0.032, 'rgba(226,108,88,0.14)'); // warmth in the cheeks
    soft(s * 0.058, 0.01, 0.036, 0.024, 'rgba(140,74,52,0.12)'); // sockets
    soft(s * 0.016, -0.012, 0.008, 0.036, 'rgba(140,74,52,0.13)'); // sides of the nose
    soft(s * 0.0125, -0.05, 0.006, 0.0042, 'rgba(105,48,34,0.55)'); // nostrils
  }
  soft(0, -0.056, 0.024, 0.007, 'rgba(140,74,52,0.22)');
  soft(0, -0.014, 0.0055, 0.035, 'rgba(255,232,212,0.3)');
  soft(0, 0.066, 0.075, 0.035, 'rgba(255,232,208,0.2)');

  if (beard) {
    const hair = (x, y, color) => stroke([x, y, x + (rand() - 0.5) * 0.002, y - 0.002, x + x * 0.012, y - 0.0045], 0.0013, color);
    // one outline: sideburn, cheek line, round the mouth and under the jaw
    const outline = [
      -0.234, 0.035, -0.226, -0.045, -0.17, -0.082, -0.095, -0.108, -0.052, -0.08,
      -0.03, -0.054, 0, -0.063, 0.03, -0.054, 0.052, -0.08, 0.095, -0.108, 0.17, -0.082,
      0.226, -0.045, 0.234, 0.035, 0.265, 0.03, 0.255, -0.085, 0.175, -0.16,
      0.09, -0.205, 0, -0.205, -0.09, -0.205, -0.175, -0.16, -0.255, -0.085, -0.265, 0.03, -0.234, 0.035,
    ];
    c.save();
    c.filter = 'blur(5px)';
    fill(outline, 'rgba(48,30,20,0.42)');
    c.restore();
    c.save();
    path(outline); c.clip();
    soft(0, -0.155, 0.065, 0.042, 'rgba(26,16,11,0.5)'); // densest on the chin
    for (let i = 0; i < 5200; i++) {
      hair((rand() - 0.5) * 0.53, -0.21 + rand() * 0.25, rand() < 0.72 ? 'rgba(24,14,9,0.42)' : 'rgba(110,76,55,0.28)');
    }
    c.restore();
    // ragged single hairs soften the cheek line
    for (let i = 0; i < 260; i++) {
      const s = i % 2 ? 1 : -1, u = rand();
      hair(s * (0.06 + u * 0.16), -0.104 + u * u * 0.048 + (rand() - 0.5) * 0.012, 'rgba(36,21,14,0.4)');
    }
    fill([-0.044, -0.079, -0.024, -0.056, 0, -0.065, 0.024, -0.056, 0.044, -0.079, 0.02, -0.068, 0, -0.072, -0.02, -0.068, -0.044, -0.079], 'rgba(34,20,13,0.72)'); // moustache
    fill([-0.012, -0.104, 0, -0.1, 0.012, -0.104, 0.006, -0.128, 0, -0.128, -0.006, -0.128, -0.012, -0.104], 'rgba(34,20,13,0.66)'); // soul patch
  }

  // eyes
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 0.058, 0.008);
    c.scale(s * 1.24, 1.24);
    if (closed) {
      stroke([-0.021, 0.001, 0, -0.008, 0.023, 0.003], 0.0042, '#2a1710');
    } else {
      const almond = [-0.022, -0.001, -0.004, 0.0155, 0.023, 0.005, 0.005, -0.012, -0.022, -0.001];
      fill(almond, '#fbf7f3');
      c.save();
      path(almond); c.clip();
      c.fillStyle = '#24130b'; c.beginPath(); c.arc(0, 0.001, 0.0101, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6b3d20'; c.beginPath(); c.arc(0, 0.001, 0.0086, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#100805'; c.beginPath(); c.arc(0, 0.001, 0.0048, 0, Math.PI * 2); c.fill();
      soft(0, 0.012, 0.028, 0.0075, 'rgba(60,30,20,0.4)');
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(0.0034 * s, 0.0046, 0.0027, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(-0.0035 * s, -0.0028, 0.0012, 0, Math.PI * 2); c.fill();
      c.restore();
      stroke([-0.023, -0.001, -0.004, 0.017, 0.0255, 0.0062], 0.0048, '#24120b');
      stroke([-0.015, -0.0065, 0.004, -0.012, 0.019, 0.001], 0.0013, 'rgba(100,52,38,0.45)');
      stroke([-0.019, 0.012, -0.001, 0.0235, 0.022, 0.016], 0.0016, 'rgba(120,65,46,0.4)');
    }
    // thick, straight brow
    fill([-0.027, 0.037, -0.004, 0.0445, 0.02, 0.042, 0.03, 0.04, 0.037, 0.03, 0.022, 0.0345, 0.004, 0.0345, -0.012, 0.0345, -0.027, 0.028], '#22120c');
    for (let i = 0; i < 80; i++) {
      const u = rand(), x = -0.027 + u * 0.058, y = 0.0335 + Math.min(u * 3, 1) * 0.0045 - Math.max(0, u - 0.7) * 0.018 + (rand() - 0.5) * 0.008;
      stroke([x, y, x + 0.003, y + 0.0025, x + 0.008, y + 0.002], 0.001, 'rgba(32,17,11,0.6)');
    }
    c.restore();
  }

  // an easy, confident smile
  fill([-0.041, -0.0735, 0, -0.083, 0.042, -0.0715, 0.024, -0.099, 0, -0.099, -0.024, -0.099, -0.041, -0.0735], '#8f3f38');
  fill([-0.035, -0.0755, 0, -0.084, 0.036, -0.074, 0.02, -0.0915, 0, -0.0915, -0.02, -0.0915, -0.035, -0.0755], '#f6efe8');
  fill([-0.041, -0.0735, -0.015, -0.07, 0, -0.0755, 0.015, -0.07, 0.042, -0.0715, 0, -0.085, -0.041, -0.0735], '#ad5f54');
  fill([-0.037, -0.078, 0, -0.096, 0.039, -0.076, 0.022, -0.105, 0, -0.105, -0.022, -0.105, -0.037, -0.078], '#c4766a');
  soft(0.002, -0.095, 0.014, 0.0038, 'rgba(255,212,196,0.5)');
  soft(0, -0.109, 0.022, 0.0055, 'rgba(120,62,45,0.22)');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function face(look) {
  const geo = sphere(128, 96);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  const d = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    surface(d.fromBufferAttribute(pos, i), p);
    pos.setXYZ(i, p.x, p.y, p.z);
    uv.setY(i, 0.5 + p.y / 0.4);
  }
  geo.computeVertexNormals();
  const open = paintFace(look.skin, look);
  const shut = paintFace(look.skin, { ...look, closed: true });
  const mat = new THREE.MeshLambertMaterial({ map: open, emissive: 0x706660, emissiveMap: open });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.blink = (closed) => { mat.map = mat.emissiveMap = closed ? shut : open; };
  return mesh;
}

// ---------- the haircut ----------
// Height of the hairline around the head: forehead, temples, over the ear, nape.
const LINE = [[-1, -0.72], [-0.5, -0.64], [-0.24, -0.36], [-0.1, 0.17], [0.3, 0.18], [0.58, 0.46], [0.82, 0.61], [1, 0.63]];
function hairline(z) {
  let i = 1;
  while (i < LINE.length - 1 && z > LINE[i][0]) i++;
  const [z0, y0] = LINE[i - 1], [z1, y1] = LINE[i];
  return y0 + (y1 - y0) * THREE.MathUtils.clamp((z - z0) / (z1 - z0), 0, 1);
}

function hair(look, full) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const geo = sphere(coarse ? 112 : 160, coarse ? 88 : 128);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const base = new THREE.Color(0x1b120e), shine = new THREE.Color(0x6b4634), skin = new THREE.Color(look.skin);
  const d = new THREE.Vector3(), p = new THREE.Vector3(), tint = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i);
    const { x, y, z } = d;
    const front = smoothstep(z, 0.45, 0.85);
    // a clean hairline with one loose lock over the forehead
    let line = hairline(z);
    if (full) line -= front * (0.09 * g(x, 0.3, 0.14) + 0.055 * Math.sin(x * 15 + 0.8) + 0.02 * Math.sin(x * 37) - 0.05 * g(x, -0.45, 0.14));
    const rear = smoothstep(-z, 0.12, 0.55);
    if (full) line += rear * 0.07 * Math.sin(Math.atan2(x, -z) * 13);
    const depth = y - line;
    const cover = smoothstep(depth, -0.015, full ? 0.2 : 0.1);
    const top = smoothstep(y, 0.3, 0.9);
    let volume = 0.035;
    let ridge = 0;
    const lift = g(y, 0.74, 0.24) * smoothstep(z, 0.1, 0.75);
    if (full) {
      const flow = x * 0.85 + y * 0.45 - z * 0.3 + 0.1 * Math.sin(y * 17 + z * 6) + 0.05 * Math.sin(x * 13 - y * 9);
      ridge = Math.sin(flow * 34) * 0.6 + Math.sin(flow * 71 + z * 9) * 0.4;
      volume += 0.035 + top * (0.11 + 0.03 * x) + 0.17 * lift
        - 0.07 * g(x, -0.47, 0.05) * top // the parting
        + 0.02 * Math.sin(x * 8 + z * 5) * Math.sin(z * 7 - y * 5) * top
        + ridge * 0.022 * (0.5 + top);
      // length and body at the back, flicking out a little at the neck
      volume += rear * (0.05 + 0.065 * g(y, -0.5, 0.24));
      // soft S-shaped waves over the whole head
      volume += 0.034 * Math.sin(y * 19 + 2.4 * Math.sin(x * 6 + z * 4)) * (0.45 + 0.55 * Math.max(rear, top));
      volume += 0.036 * lift * Math.sin(x * 17 + y * 11 + 1.6 * Math.sin(z * 9)); // waves across the front
    }
    surface(d, p).multiplyScalar(depth < -0.015 ? 0.95 : 0.99 + cover * volume);
    // the lower back hangs down the neck, standing clear of the skin
    const hang = full && depth > -0.015 ? rear * smoothstep(-y, 0.2, 0.85) : 0;
    pos.setXYZ(i, p.x * (1 + hang * 0.05) + (full ? cover * lift * 0.022 : 0),
      p.y + cover * (full ? top * 0.006 + lift * 0.012 : 0) - hang * 0.022, p.z - hang * 0.012);

    tint.copy(base).lerp(shine, Math.max(0, ridge) * 0.75 * Math.max(top, rear * 0.8));
    // faded sides
    const side = smoothstep(Math.abs(x), 0.55, 0.85) * (1 - smoothstep(y, -0.05, 0.42)) * smoothstep(z, -0.3, -0.05);
    tint.lerp(skin, side * 0.22);
    tint.toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const material = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x33241c });
  const mesh = new THREE.Mesh(geo, material);
  if (full) mesh.add(new THREE.Mesh(locks(), material));
  return mesh;
}

// Separate S-shaped locks that roll off the front and fall across the forehead.
function locks() {
  const parts = [];
  const d = new THREE.Vector3();
  const dark = new THREE.Color(0x1d130e), light = new THREE.Color(0x8a5c40), tint = new THREE.Color();
  // [start x, end x, end height, width, lift]
  const list = [
    [-0.5, -0.7, 0.57, 0.012, 1.15], [-0.34, -0.14, 0.62, 0.016, 1.27], [-0.2, 0.1, 0.52, 0.018, 1.3],
    [-0.06, 0.3, 0.4, 0.017, 1.29], [0.08, 0.46, 0.34, 0.012, 1.21], [0.2, 0.66, 0.46, 0.015, 1.25],
    [0.34, 0.76, 0.5, 0.012, 1.18], [-0.26, 0.24, 0.68, 0.017, 1.33], [-0.02, 0.54, 0.6, 0.017, 1.3],
    [-0.4, -0.3, 0.72, 0.014, 1.26],
  ];
  list.forEach(([x0, x1, y1, width, lift], n) => {
    const points = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const x = x0 + (x1 - x0) * t + 0.11 * Math.sin(t * Math.PI * 3 + n * 0.45);
      const y = 0.86 + (y1 - 0.86) * t * t + 0.045 * Math.sin(t * Math.PI * 3 + n * 0.45 + 1.6);
      d.set(x, y, Math.sqrt(Math.max(0.05, 1 - x * x - y * y))).normalize();
      const out = lift + 0.045 * Math.sin(t * Math.PI) + 0.025 * Math.sin(t * Math.PI * 4) - (lift - 1.09) * t * t;
      points.push(surface(d, new THREE.Vector3()).multiplyScalar(out));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 28, width, 8, false);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      curve.getPointAt(t, c);
      const taper = Math.max(0.06, Math.sin(Math.PI * (0.12 + t * 0.88)) ** 0.7);
      for (let j = 0; j <= 8; j++) {
        const k = i * 9 + j;
        v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(taper).add(c);
        pos.setXYZ(k, v.x, v.y, v.z);
        tint.copy(dark).lerp(light, Math.max(0, Math.sin(t * Math.PI * 3 + n * 0.45 + j * 0.5)) * 0.75).toArray(colors, k * 3);
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    parts.push(geo);
  });
  return mergeGeometries(parts);
}

export function makeHead(skinMat, look) {
  const head = new THREE.Group();
  const front = face(look);
  head.add(front, hair(look, look.fullHair));
  const inner = new THREE.MeshLambertMaterial({ color: new THREE.Color(look.skin).multiplyScalar(0.72), emissive: 0x2a150c });
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.034, 20, 14), skinMat);
    ear.position.set(s * 0.143, -0.008, -0.012);
    ear.scale.set(0.38, 1.0, 0.72);
    ear.rotation.y = s * 0.25;
    const hollow = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0045, 8, 20, Math.PI * 1.5), inner);
    hollow.position.set(s * 0.156, -0.006, -0.012);
    hollow.rotation.set(0, s * (Math.PI / 2 + 0.2), s > 0 ? -0.8 : -0.8);
    head.add(ear, hollow);
  }
  head.userData.blink = front.userData.blink;
  return head;
}
