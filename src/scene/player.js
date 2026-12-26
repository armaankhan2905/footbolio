// A stylised Armaan: textured fringe with faded sides, short beard, navy zip
// hoodie over a white tee, dark jeans. Faces +Z.
import * as THREE from 'three';
import { makeHead } from './head.js';
import { lambert, basic, mesh, textPlane, blobShadow, damp, bake, DISPLAY } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const tube = (points, radius, closed = false, seg = 24) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, 'catmullrom', 0.2), seg, radius, 6, closed);

function limb(rTop, rBottom, length, mat, parent) {
  const g = new THREE.Group();
  parent.add(g);
  mesh(new THREE.CylinderGeometry(rTop, rBottom, length, 12), mat, g, 0, -length / 2, 0);
  mesh(new THREE.SphereGeometry(rTop, 12, 8), mat, g);
  mesh(new THREE.SphereGeometry(rBottom, 12, 8), mat, g, 0, -length, 0);
  return g;
}

export function createPlayer(options = {}) {
  const look = {
    skin: 0xe4b08a, hoodie: 0x1c2740, jeans: 0x222a3d, shoe: 0xf1f1f4, shirt: 0xf2f2f4,
    fullHair: true, beard: true, badge: 'AK', back: ['ARMAAN', '10'], ...options,
  };
  const skin = lambert(look.skin, { emissive: new THREE.Color(look.skin).multiply(new THREE.Color(0x706660)) });
  const hoodie = lambert(look.hoodie, { emissive: 0x070a14 });
  const trim = lambert(0x2b3a5c, { emissive: 0x070a14 });
  const jeans = lambert(look.jeans, { emissive: 0x05070c });
  const shoe = lambert(look.shoe, { emissive: 0x222222 });

  const root = new THREE.Group();
  const shadow = blobShadow(1.3);
  root.add(shadow);
  const body = new THREE.Group();
  root.add(body);
  const hips = new THREE.Group();
  hips.position.y = 0.98;
  body.add(hips);

  const pelvis = mesh(new THREE.CylinderGeometry(0.17, 0.155, 0.16, 16), jeans, hips, 0, -0.02, 0);
  pelvis.scale.z = 0.72;

  const legs = [1, -1].map((s) => {
    const hip = limb(0.092, 0.072, 0.44, jeans, hips);
    hip.position.set(s * 0.093, -0.05, 0);
    const knee = limb(0.072, 0.056, 0.43, jeans, hip);
    knee.position.y = -0.44;
    const foot = new THREE.Group();
    foot.position.y = -0.43;
    knee.add(foot);
    const top = mesh(new THREE.CapsuleGeometry(0.066, 0.13, 4, 12), shoe, foot, 0, -0.025, 0.055);
    top.rotation.x = Math.PI / 2;
    top.scale.set(1.05, 1, 0.82);
    mesh(new THREE.BoxGeometry(0.135, 0.03, 0.265), lambert(0x3d7bff, { emissive: 0x10224a }), foot, 0, -0.072, 0.055);
    return { hip, knee, foot };
  });

  const torso = new THREE.Group();
  hips.add(torso);
  const profile = [[0.001, 0], [0.165, 0], [0.175, 0.05], [0.17, 0.17], [0.208, 0.33], [0.243, 0.45], [0.232, 0.53], [0.162, 0.6], [0.075, 0.63], [0.001, 0.63]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const chest = mesh(new THREE.LatheGeometry(profile, 24), hoodie, torso);
  chest.scale.z = 0.68;
  const hem = mesh(new THREE.TorusGeometry(0.168, 0.022, 8, 28), trim, torso, 0, 0.025, 0);
  hem.rotation.x = Math.PI / 2;
  hem.scale.y = 0.69;
  // open collar with black tee, zipper, drawstrings, pocket seams
  const vee = new THREE.BufferGeometry().setFromPoints([V(-0.062, 0.6, 0.096), V(0, 0.55, 0.13), V(0.062, 0.6, 0.096), V(-0.062, 0.6, 0.096), V(0, 0.455, 0.157), V(0, 0.55, 0.13), V(0, 0.55, 0.13), V(0, 0.455, 0.157), V(0.062, 0.6, 0.096)]);
  vee.computeVertexNormals();
  mesh(vee, lambert(look.shirt, { side: THREE.DoubleSide }), torso);
  const metal = basic(0xb8c2d6);
  mesh(tube([V(0, 0.45, 0.156), V(0, 0.33, 0.138), V(0, 0.17, 0.12), V(0, 0.04, 0.124)], 0.005), metal, torso);
  mesh(new THREE.BoxGeometry(0.018, 0.038, 0.01), metal, torso, 0, 0.43, 0.165);
  for (const s of [-1, 1]) {
    mesh(tube([V(s * 0.06, 0.6, 0.12), V(s * 0.078, 0.52, 0.158), V(s * 0.072, 0.38, 0.15)], 0.006), trim, torso);
    mesh(new THREE.SphereGeometry(0.011, 8, 6), metal, torso, s * 0.072, 0.375, 0.15);
    mesh(tube([V(s * 0.035, 0.19, 0.122), V(s * 0.11, 0.13, 0.108), V(s * 0.14, 0.07, 0.09)], 0.005), trim, torso);
  }
  if (look.badge) {
    const badge = textPlane(0.12, 0.06, (g, w, h) => {
      g.fillStyle = '#dbe4ff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${h * 0.82}px ${DISPLAY}`; g.fillText(look.badge, w / 2, h / 2);
    }, { res: 600 });
    badge.position.set(-0.105, 0.43, 0.151);
    badge.rotation.y = -0.42;
    torso.add(badge);
  }
  if (look.back) {
    const print = (text, w, h, y, z) => {
      const m = textPlane(w, h, (g, cw, ch) => {
        g.fillStyle = '#ffc93c'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `${ch * 0.86}px ${DISPLAY}`; g.fillText(text, cw / 2, ch / 2 + 2);
      }, { res: 600 });
      m.position.set(0, y, z);
      m.rotation.y = Math.PI;
      torso.add(m);
    };
    print(look.back[0], 0.24, 0.07, 0.385, -0.158);
    print(look.back[1], 0.2, 0.15, 0.25, -0.14);
  }
  // shoulder line
  const yoke = mesh(new THREE.CapsuleGeometry(0.086, 0.33, 6, 14), hoodie, torso, 0, 0.51, -0.004);
  yoke.rotation.z = Math.PI / 2;
  yoke.scale.z = 0.8;
  // lowered hood
  const hood = mesh(new THREE.TorusGeometry(0.11, 0.05, 10, 24), hoodie, torso, 0, 0.6, -0.035);
  hood.rotation.x = Math.PI / 2 - 0.3;
  const hoodBack = mesh(new THREE.SphereGeometry(0.11, 16, 12), hoodie, torso, 0, 0.53, -0.13);
  hoodBack.scale.set(1.15, 0.95, 0.62);

  mesh(new THREE.CylinderGeometry(0.08, 0.092, 0.15, 20), skin, torso, 0, 0.665, -0.004);
  const chain = mesh(new THREE.TorusGeometry(0.074, 0.006, 6, 30), basic(0xd9dde6), torso, 0, 0.615, 0.022);
  chain.rotation.x = Math.PI / 2 + 0.42;
  const head = makeHead(skin, look);
  head.position.y = 0.89;
  head.scale.setScalar(1.18);
  torso.add(head);

  const arms = [1, -1].map((s) => {
    const shoulder = limb(0.082, 0.058, 0.3, hoodie, torso);
    shoulder.position.set(s * 0.252, 0.51, 0);
    const elbow = limb(0.056, 0.043, 0.17, hoodie, shoulder);
    elbow.position.y = -0.3;
    // sleeves pushed up, forearm showing
    mesh(new THREE.TorusGeometry(0.043, 0.013, 8, 18), trim, elbow, 0, -0.17, 0).rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.04, 0.029, 0.12, 10), skin, elbow, 0, -0.23, 0);
    const hand = new THREE.Group();
    hand.position.y = -0.33;
    elbow.add(hand);
    const palm = mesh(new THREE.SphereGeometry(0.044, 12, 10), skin, hand);
    palm.scale.set(0.62, 1.05, 0.95);
    for (let k = 0; k < 4; k++) {
      mesh(new THREE.CapsuleGeometry(0.0105, 0.04 - Math.abs(k - 1.5) * 0.006, 3, 6), skin, hand, 0, -0.056, -0.028 + k * 0.019);
    }
    mesh(new THREE.CapsuleGeometry(0.015, 0.035, 3, 6), skin, hand, -s * 0.012, -0.005, 0.042).rotation.x = -0.6;
    return { shoulder, elbow, hand };
  });

  // captain's armband (the Head Boy chapter hands it over)
  const armband = new THREE.Group();
  armband.position.y = -0.17;
  arms[0].shoulder.add(armband);
  mesh(new THREE.CylinderGeometry(0.074, 0.071, 0.075, 20, 1, true), lambert(0xffc93c, { emissive: 0x7a5200, side: THREE.DoubleSide }), armband);
  const cMark = textPlane(0.065, 0.065, (g, w, h) => {
    g.fillStyle = '#141414'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${h * 0.9}px ${DISPLAY}`; g.fillText('C', w / 2, h / 2 + 3);
  }, { res: 600 });
  cMark.position.set(0.0755, 0, 0);
  cMark.rotation.y = Math.PI / 2;
  armband.add(cMark);
  armband.visible = false;

  // ---- animation ----
  const zero = () => ({
    hipL: 0, hipR: 0, hipLz: 0, hipRz: 0, kneeL: 0, kneeR: 0,
    shL: 0, shR: 0, shLz: 0.1, shRz: -0.1, elL: -0.12, elR: -0.12, elLz: 0, elRz: 0,
    lean: 0, twist: 0, headX: 0, headY: 0, y: 0,
  });
  const current = zero();
  let phase = 0;
  let blink = 2;

  const poses = {
    idle: () => ({}),
    juggle: (t) => {
      const k = Math.max(0, Math.sin(t * 5.2));
      return { hipR: -0.3 - k * 0.55, kneeR: 0.35 + k * 0.15, shLz: 0.5, shRz: -0.55, elL: -0.5, elR: -0.5, lean: 0.06, headX: 0.22 };
    },
    proud: (t) => ({ shLz: 0.75, shRz: -0.75, elLz: -1.55, elRz: 1.55, elL: -0.15, elR: -0.15, headX: -0.06, headY: Math.sin(t * 0.7) * 0.15, hipLz: 0.07, hipRz: -0.07 }),
    present: (t) => ({ shLz: 1.4 + Math.sin(t * 2) * 0.04, shL: -0.35, elL: -0.3, headY: 0.35, twist: 0.1, shRz: -0.75, elRz: 1.55 }),
    captain: (t) => ({ shL: -0.55, shR: -0.62, shLz: -0.05, shRz: 0.05, elL: -0.9, elR: -0.95, elLz: -1.25, elRz: 1.25, hipLz: 0.1, hipRz: -0.1, headY: Math.sin(t * 0.6) * 0.2 }),
    lift: (t) => ({ shL: -2.85, shR: -2.85, shLz: 0.22, shRz: -0.22, elL: -0.25, elR: -0.25, headX: -0.18, y: Math.max(0, Math.sin(t * 3.2)) * 0.06, hipLz: 0.1, hipRz: -0.1 }),
    wave: (t) => ({ shR: -0.25, shRz: -2.45, elRz: -0.35 + Math.sin(t * 8) * 0.4, elR: -0.2, headY: -0.1 }),
    ready: (t) => ({ lean: 0.14, hipL: -0.22, hipR: 0.18, kneeL: 0.24, kneeR: 0.3, shLz: 0.42, shRz: -0.42, elL: -0.5, elR: -0.5, headX: 0.18, y: -0.03 + Math.sin(t * 2.4) * 0.008 }),
    windup: () => ({ hipR: 0.95, kneeR: 1.5, hipL: -0.3, kneeL: 0.3, shL: -0.8, shLz: 0.9, shR: 0.7, shRz: -0.6, lean: 0.16, twist: 0.25, headX: 0.25 }),
    strike: () => ({ hipR: -1.25, kneeR: 0.12, hipL: 0.12, kneeL: 0.18, shL: 0.5, shLz: 0.9, shR: -0.7, shRz: -0.6, lean: -0.1, twist: -0.25 }),
    cheer: (t) => ({ shL: -0.3, shR: -0.3, shLz: 2.5, shRz: -2.5, elL: -0.2, elR: -0.2, headX: -0.25, y: Math.abs(Math.sin(t * 6)) * 0.22, hipLz: 0.16, hipRz: -0.16, kneeL: 0.2, kneeR: 0.2 }),
    keeper: (t) => ({ lean: 0.2, hipLz: 0.26, hipRz: -0.26, hipL: -0.3, hipR: -0.3, kneeL: 0.55, kneeR: 0.55, shLz: 1.0, shRz: -1.0, shL: -0.5, shR: -0.5, elL: -0.7, elR: -0.7, y: -0.09 + Math.sin(t * 5) * 0.015 }),
    dive: () => ({ shL: -0.1, shR: -0.1, shLz: 2.7, shRz: -2.7, hipLz: 0.2, hipRz: -0.2 }),
  };

  // speed: metres per second across the ground, used to drive the run cycle
  function update(dt, t, poseName = 'idle', speed = 0, stiffness = 9) {
    const target = { ...zero(), ...(poses[poseName] ?? poses.idle)(t) };
    const run = THREE.MathUtils.clamp(speed / 5, 0, 1);
    phase += dt * (5 + Math.min(speed, 14) * 0.75);
    for (const k in current) current[k] = damp(current[k], target[k], stiffness, dt);
    const s = Math.sin(phase), c = Math.cos(phase);
    const mix = (a, b) => a + (b - a) * run;
    const breathe = Math.sin(t * 1.8);

    legs[0].hip.rotation.set(mix(current.hipL, -s * 0.85), 0, mix(current.hipLz, 0.02));
    legs[1].hip.rotation.set(mix(current.hipR, s * 0.85), 0, mix(current.hipRz, -0.02));
    legs[0].knee.rotation.x = mix(current.kneeL, 0.15 + Math.max(0, c) * 1.45);
    legs[1].knee.rotation.x = mix(current.kneeR, 0.15 + Math.max(0, -c) * 1.45);
    arms[0].shoulder.rotation.set(mix(current.shL, s * 0.85), 0, mix(current.shLz, 0.16));
    arms[1].shoulder.rotation.set(mix(current.shR, -s * 0.85), 0, mix(current.shRz, -0.16));
    arms[0].elbow.rotation.set(mix(current.elL, -1.35), 0, mix(current.elLz, 0));
    arms[1].elbow.rotation.set(mix(current.elR, -1.35), 0, mix(current.elRz, 0));
    torso.rotation.set(mix(current.lean, 0.22), mix(current.twist, s * 0.12), 0);
    torso.scale.set(1 + breathe * 0.006, 1 + breathe * 0.004, 1 + breathe * 0.012);
    head.rotation.set(mix(current.headX, -0.1), mix(current.headY, 0), 0);
    hips.position.y = 0.98;
    body.position.y = mix(current.y, Math.abs(c) * 0.09 - 0.02);
    shadow.scale.setScalar(1 - Math.max(0, body.position.y) * 0.8);

    blink -= dt;
    head.userData.blink(blink < 0.13);
    if (blink < 0) blink = 1.8 + Math.random() * 3;
  }

  bake(body);
  update(1, 0);
  return { root, body, update, armband, head, hands: arms.map((a) => a.hand) };
}
