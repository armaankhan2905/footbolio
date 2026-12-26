import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const DISPLAY = '"Anton", "Arial Narrow", sans-serif';
export const BODY = '"Inter Variable", system-ui, sans-serif';

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function textPlane(width, height, draw, { res = 128, opacity = 1, side = THREE.FrontSide } = {}) {
  const tex = canvasTexture(Math.round(width * res), Math.round(height * res), draw);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, side, depthWrite: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
}

export function fitText(g, text, x, y, maxWidth, size, family = DISPLAY, weight = 400) {
  let s = size;
  do { g.font = `${weight} ${s}px ${family}`; s -= 2; } while (g.measureText(text).width > maxWidth && s > 8);
  g.fillText(text, x, y);
}

const glowTex = canvasTexture(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});

export function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  s.scale.setScalar(size);
  return s;
}

const shadowTex = canvasTexture(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,0,.6)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});

export function blobShadow(size) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  return m;
}

export const lambert = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
export const basic = (color, extra) => new THREE.MeshBasicMaterial({ color, ...extra });

export function mesh(geo, mat, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent?.add(m);
  return m;
}

export const damp = THREE.MathUtils.damp;
export const clamp = THREE.MathUtils.clamp;
export const smooth = (t) => t * t * (3 - 2 * t);

// Merge sibling meshes that share a material, one draw call per joint and colour.
export function bake(root) {
  for (const child of [...root.children]) if (child.children.length) bake(child);
  const buckets = new Map();
  for (const c of root.children) {
    if (!c.isMesh || c.children.length || c.material.map) continue;
    if (!buckets.has(c.material)) buckets.set(c.material, []);
    buckets.get(c.material).push(c);
  }
  for (const [material, list] of buckets) {
    if (list.length < 2) continue;
    const parts = list.map((m) => {
      m.updateMatrix();
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.deleteAttribute('uv');
      return g.applyMatrix4(m.matrix);
    });
    root.add(new THREE.Mesh(mergeGeometries(parts), material));
    list.forEach((m) => root.remove(m));
  }
}

// Football: black patches around the 12 icosahedron vertices.
export function makeBall(radius = 0.17) {
  const geo = new THREE.IcosahedronGeometry(radius, 5);
  const phi = (1 + Math.sqrt(5)) / 2;
  const seeds = [];
  for (const a of [-1, 1]) for (const b of [-phi, phi]) {
    seeds.push(new THREE.Vector3(0, a, b), new THREE.Vector3(a, b, 0), new THREE.Vector3(b, 0, a));
  }
  seeds.forEach((v) => v.normalize());
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    const mid = a.add(b).add(c).normalize();
    const dark = seeds.some((s) => mid.angleTo(s) < 0.34);
    const shade = dark ? 0.02 : 0.92;
    for (let k = 0; k < 9; k++) col[i * 3 + k] = shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, emissive: 0x1c1c22 }));
}
