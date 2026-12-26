// Set dressing for each chapter. Pieces are merged by colour, so a whole set
// costs only a few draw calls, and they sit inside the chapter's own group.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lambert, basic, mesh, textPlane, fitText, glow, DISPLAY, BODY } from './util.js';
import { GOAL } from './stations.js';

// collect primitives per material, then merge each pile into one mesh
function kit() {
  const piles = new Map();
  const add = (material, geometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    g.deleteAttribute('uv');
    if (!piles.has(material)) piles.set(material, []);
    piles.get(material).push(g);
  };
  const build = (parent) => {
    for (const [material, list] of piles) parent.add(new THREE.Mesh(mergeGeometries(list), material));
  };
  return { add, build };
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const tube = (r, h, n = 10) => new THREE.CylinderGeometry(r, r, h, n);
const flat = (w, d) => new THREE.PlaneGeometry(w, d);
const DOWN = -Math.PI / 2;

const mats = {
  white: lambert(0xe9edf8, { emissive: 0x333846 }),
  steel: lambert(0x56638f, { emissive: 0x10131f }),
  navy: lambert(0x1d2a55, { emissive: 0x080c1c }),
  wood: lambert(0x8a5a33, { emissive: 0x1f1208 }),
  gold: lambert(0xffc93c, { emissive: 0x5a3c00 }),
  red: lambert(0xa8123e, { emissive: 0x2a0410 }),
  blue: lambert(0x0a4da2, { emissive: 0x041430 }),
  orange: lambert(0xff7a2f, { emissive: 0x4a1c00 }),
  dark: lambert(0x161a2b),
  chalk: basic(0xdde8e0, { transparent: true, opacity: 0.55, depthWrite: false }),
};

function sign(parent, text, w, h, x, y, z, colors = ['#0b1126', '#ffffff'], ry = 0) {
  const m = textPlane(w, h, (g, cw, ch) => {
    g.fillStyle = colors[0]; g.fillRect(0, 0, cw, ch);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = colors[1];
    fitText(g, text, cw / 2, ch / 2 + 3, cw * 0.92, ch * 0.7, DISPLAY);
  }, { res: 90, side: THREE.DoubleSide });
  m.position.set(x, y, z);
  m.rotation.y = ry;
  parent.add(m);
}

// school: the bell tower, a stack of books and bunting
function academy(group) {
  const k = kit();
  for (const [i, mat] of [mats.red, mats.blue, mats.gold, mats.navy].entries()) {
    k.add(mat, box(0.9 - i * 0.07, 0.16, 0.62), -2.2 + (i % 2) * 0.05, 0.09 + i * 0.17, 0.2, 0, i * 0.22);
  }
  k.add(mats.white, new THREE.SphereGeometry(0.2, 16, 12), -2.2, 0.98, 0.2);
  k.add(mats.wood, box(3.4, 3.2, 1), -4.6, 1.6, -7);
  k.add(mats.red, new THREE.ConeGeometry(2.5, 1.3, 4), -4.6, 3.85, -7, 0, Math.PI / 4);
  k.add(mats.white, new THREE.CircleGeometry(0.45, 24), -4.6, 2.55, -6.48);
  k.add(mats.dark, box(0.7, 1.2, 0.05), -4.6, 0.6, -6.48);
  for (const x of [-5.6, -3.6]) k.add(mats.gold, box(0.5, 0.6, 0.05), x, 1.5, -6.48);
  for (let i = 0; i < 26; i++) {
    const x = -5 + i * 0.4;
    const y = 5.3 - Math.sin((i / 25) * Math.PI) * 0.45;
    k.add([mats.red, mats.gold, mats.blue, mats.white][i % 4], new THREE.ConeGeometry(0.12, 0.28, 3), x, y, -3.2, Math.PI);
  }
  k.build(group);
  sign(group, 'SCHOOL', 1.8, 0.42, -4.6, 3, -6.46, ['#ffc93c', '#10152b']);
}

// university: the entrance gate
function campus(group) {
  const k = kit();
  for (const x of [-6.6, 6.6]) {
    k.add(mats.red, box(0.9, 6.6, 0.9), x, 3.3, -6);
    k.add(mats.gold, box(1.15, 0.3, 1.15), x, 6.75, -6);
  }
  k.add(mats.red, box(12.4, 0.95, 0.5), 0, 7.2, -6);
  for (let i = -5; i <= 5; i++) k.add(mats.steel, tube(0.04, 1.2), i * 0.55 + (i < 0 ? -3.1 : 3.1), 0.6, -6);
  k.build(group);
}

// the dugout beside the squad pitch
function dugout(group) {
  const k = kit();
  for (const side of [-1, 1]) {
    const x = side * 8.3;
    k.add(mats.wood, box(0.6, 0.12, 4.2), x, 0.5, 2);
    k.add(mats.navy, box(0.14, 1.5, 4.6), x + side * 0.5, 0.95, 2);
    k.add(mats.navy, box(1.4, 0.1, 4.6), x, 1.75, 2);
    for (const z of [0.2, 3.8]) k.add(mats.steel, tube(0.05, 0.5), x, 0.25, z);
    for (let i = 0; i < 5; i++) k.add(i % 2 ? mats.red : mats.blue, tube(0.09, 0.3, 8), x - side * 0.55, 0.15, 0.6 + i * 0.7);
  }
  k.build(group);
}

// trophy room: red carpet and rope barriers
function carpet(group) {
  const k = kit();
  k.add(mats.red, flat(2.6, 9), 0, 0.014, 2.2, DOWN);
  for (const x of [-1.5, 1.5]) k.add(mats.gold, flat(0.08, 9), x * 0.93, 0.02, 2.2, DOWN);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = 2.2 + i * 1.6;
      k.add(mats.gold, tube(0.045, 0.9), side * 1.75, 0.45, z);
      k.add(mats.gold, new THREE.SphereGeometry(0.085, 10, 8), side * 1.75, 0.93, z);
      if (i < 3) k.add(mats.red, new THREE.TorusGeometry(0.8, 0.03, 6, 20, Math.PI * 0.42), side * 1.75, 1.6, z + 0.8, 0, Math.PI / 2, Math.PI * 1.29);
    }
  }
  k.build(group);
}

// training ground: agility ladder, hoops and a mini goal
function drills(group) {
  const k = kit();
  for (const x of [-5.1, -4.3]) k.add(mats.gold, box(0.06, 0.03, 4.4), x, 0.02, 0.6);
  for (let i = 0; i <= 8; i++) k.add(mats.gold, box(0.86, 0.03, 0.06), -4.7, 0.02, -1.6 + i * 0.55);
  for (let i = 0; i < 6; i++) {
    k.add(i % 2 ? mats.red : mats.blue, new THREE.TorusGeometry(0.36, 0.035, 8, 28), 4.4 + (i % 2) * 0.62, 0.04, -1.4 + i * 0.62, DOWN);
  }
  for (const x of [3.4, 5.8]) k.add(mats.white, tube(0.05, 1.2), x, 0.6, -5);
  k.add(mats.white, tube(0.05, 2.4), 4.6, 1.2, -5, 0, 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const x = -4.3 + i * 0.7;
    k.add(mats.orange, new THREE.CapsuleGeometry(0.22, 1, 4, 10), x, 0.95, -3.4);
    k.add(mats.orange, new THREE.SphereGeometry(0.17, 12, 10), x, 1.9, -3.4);
    k.add(mats.dark, tube(0.05, 0.5), x, 0.2, -3.4);
  }
  k.build(group);
}

// the final: penalty box, corner flags and a bank of press photographers
function finale(group) {
  const k = kit();
  const goal = GOAL.z;
  const line = (w, d, x, z) => k.add(mats.chalk, flat(w, d), x, 0.011, z, DOWN);
  line(14, 0.1, 0, goal + 9);
  for (const x of [-7, 7]) line(0.1, 9, x, goal + 4.5);
  line(8.4, 0.1, 0, goal + 3);
  for (const x of [-4.2, 4.2]) line(0.1, 3, x, goal + 1.5);
  line(36, 0.12, 0, goal);
  k.add(mats.chalk, new THREE.RingGeometry(2.6, 2.7, 40, 1, Math.PI * 1.22, Math.PI * 0.56), 0, 0.011, goal + 7.6, DOWN);
  for (const x of [-11, 11]) {
    k.add(mats.white, tube(0.035, 1.5), x, 0.75, goal);
    k.add(mats.gold, box(0.5, 0.32, 0.02), x + (x < 0 ? 0.26 : -0.26), 1.33, goal);
  }
  for (let i = 0; i < 12; i++) {
    const x = (i < 6 ? -8.6 : 4.6) + (i % 6) * 0.8;
    const z = goal - 2.6 - (i % 2) * 0.5;
    k.add(mats.navy, new THREE.CapsuleGeometry(0.2, 0.35, 4, 8), x, 0.55, z);
    k.add(mats.wood, new THREE.SphereGeometry(0.13, 10, 8), x, 1.04, z);
    k.add(mats.dark, box(0.28, 0.18, 0.2), x, 0.88, z + 0.24);
  }
  k.build(group);
  // camera flashes
  return Array.from({ length: 6 }, (_, i) => {
    const flash = glow(0xffffff, 1.5, 0);
    flash.position.set((i < 3 ? -7.6 : 5.6) + (i % 3) * 1.5, 0.92, goal - 2.3);
    group.add(flash);
    return flash;
  });
}

export function createScenery(stations) {
  academy(stations[1].group);
  campus(stations[2].group);
  dugout(stations[3].group);
  carpet(stations[4].group);
  drills(stations[6].group);
  const flashes = finale(stations[7].group);
  return {
    // busy: a goal has just gone in, so the photographers go wild
    update(dt, busy) {
      for (const f of flashes) {
        f.material.opacity = Math.max(0, f.material.opacity - dt * 7);
        if (Math.random() < dt * (busy ? 7 : 0.5)) f.material.opacity = 0.95;
      }
    },
  };
}
