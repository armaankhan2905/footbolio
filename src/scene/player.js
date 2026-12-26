// A stylised Armaan in a blue-and-garnet number 10 kit, his own name on the back.
// Faces +Z.
import * as THREE from 'three';
import { makeHead } from './head.js';
import { lambert, basic, mesh, textPlane, canvasTexture, fitText, blobShadow, damp, bake, DISPLAY } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const tube = (points, radius, closed = false, seg = 24) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, 'catmullrom', 0.2), seg, radius, 6, closed);

// A turned shape hanging down from its joint. profile: [radius, distance down].
// bulge pushes the middle backwards, the way a calf muscle sits behind the shin.
function turned(profile, bulge = 0, seg = 18) {
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, -y)));
  const points = curve.getPoints(profile.length * 4).map((p) => new THREE.Vector2(Math.max(0.0005, p.x), p.y)).reverse();
  const geo = new THREE.LatheGeometry(points, seg);
  if (bulge) {
    const pos = geo.attributes.position, last = profile.at(-1)[1];
    for (let i = 0; i < pos.count; i++) {
      pos.setZ(i, pos.getZ(i) - bulge * Math.sin(Math.min(1, Math.max(0, -pos.getY(i) / last)) ** 0.7 * Math.PI));
    }
    geo.computeVertexNormals();
  }
  return geo;
}

const joint = (parent) => { const g = new THREE.Group(); parent.add(g); return g; };

const BLUE = '#0a4da2', GARNET = '#a8123e', GOLD = '#ffcb2f';

// The shirt is painted flat and wrapped around the torso: u = 0 is the middle of
// the chest, u = 0.5 the middle of the back.
function shirtTexture({ stripes, ink, back }) {
  return canvasTexture(2048, 1024, (g, w, h) => {
    const bands = 10, step = w / bands;
    for (let i = 0; i <= bands; i++) {
      g.fillStyle = stripes[i % stripes.length];
      g.fillRect((i - 0.5) * step, 0, step + 1, h);
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(8,14,40,.55)'; g.lineWidth = 12; g.fillStyle = ink;
    const print = (text, x, y, width, size) => {
      g.font = `${size}px ${DISPLAY}`;
      g.strokeText(text, x, y, width);
      fitText(g, text, x, y, width, size);
    };
    const [name, number] = back;
    print(name, w / 2, h * 0.27, 430, 122);
    print(number, w / 2, h * 0.57, 360, 345);
    // small number and initials on the front (no club or sponsor marks)
    print(number, 0, h * 0.53, 150, 135);
    print(number, w, h * 0.53, 150, 135);
    print('AK', 150, h * 0.27, 110, 76);
  });
}

const cloth = (texture) => new THREE.MeshLambertMaterial({ map: texture, emissive: 0x262626, emissiveMap: texture });

export function createPlayer(options = {}) {
  const look = {
    skin: 0xe4b08a, stripes: [BLUE, GARNET], ink: GOLD, sleeves: [BLUE, GARNET], shorts: 0x0c3d86,
    socks: 0x0a4da2, band: 0xa8123e, shoe: 0xf4f4f7, fullHair: true, beard: true, back: ['ARMAAN', '10'], ...options,
  };
  const skin = lambert(look.skin, { emissive: new THREE.Color(look.skin).multiply(new THREE.Color(0x625850)) });
  const solid = (color) => lambert(color, { emissive: new THREE.Color(color).multiplyScalar(0.12) });
  const shorts = solid(look.shorts), socks = solid(look.socks), band = solid(look.band), gold = solid(look.ink);
  const collar = solid(look.shorts);
  const shoe = lambert(look.shoe, { emissive: 0x222222 });

  const root = new THREE.Group();
  const shadow = blobShadow(1.3);
  root.add(shadow);
  const body = new THREE.Group();
  root.add(body);
  const hips = new THREE.Group();
  hips.position.y = 0.98;
  body.add(hips);

  const pelvis = mesh(new THREE.CylinderGeometry(0.172, 0.17, 0.18, 20), shorts, hips, 0, -0.03, 0);
  pelvis.scale.z = 0.72;

  const legs = [1, -1].map((s) => {
    const hip = joint(hips);
    hip.position.set(s * 0.093, -0.05, 0);
    mesh(turned([[0.09, 0.02], [0.092, 0.12], [0.083, 0.26], [0.0705, 0.38], [0.0675, 0.435], [0.057, 0.462], [0.036, 0.482], [0.002, 0.49]], -0.008), skin, hip);
    // loose shorts with a side stripe, stopping just above the knee
    mesh(turned([[0.1, 0], [0.107, 0.1], [0.112, 0.22], [0.117, 0.31], [0.113, 0.316], [0.098, 0.3]], 0, 22), shorts, hip);
    mesh(new THREE.SphereGeometry(0.102, 16, 10), shorts, hip);
    mesh(new THREE.BoxGeometry(0.01, 0.3, 0.035), band, hip, s * 0.107, -0.158, 0).rotation.z = s * 0.045;
    if (s > 0) {
      const n = textPlane(0.07, 0.07, (g, w, h) => {
        g.fillStyle = GOLD; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `${h * 0.8}px ${DISPLAY}`; g.fillText(look.back[1], w / 2, h / 2);
      }, { res: 600 });
      n.position.set(0.012, -0.235, 0.1165);
      n.rotation.x = -0.05;
      hip.add(n);
    }
    const knee = joint(hip);
    knee.position.y = -0.44;
    mesh(turned([[0.002, -0.06], [0.045, -0.045], [0.0645, 0], [0.0655, 0.03], [0.064, 0.07], [0.066, 0.12]]), skin, knee);
    // long socks up to the knee
    mesh(turned([[0.068, 0.075], [0.077, 0.14], [0.078, 0.2], [0.066, 0.3], [0.053, 0.38], [0.054, 0.43]], 0.013, 22), socks, knee);
    mesh(new THREE.CylinderGeometry(0.0735, 0.0765, 0.035, 22), band, knee, 0, -0.09, -0.003);
    mesh(new THREE.CylinderGeometry(0.0775, 0.079, 0.012, 22), gold, knee, 0, -0.118, -0.006);
    const foot = new THREE.Group();
    foot.position.y = -0.43;
    knee.add(foot);
    const top = mesh(new THREE.CapsuleGeometry(0.066, 0.13, 4, 12), shoe, foot, 0, -0.025, 0.055);
    top.rotation.x = Math.PI / 2;
    top.scale.set(1.05, 1, 0.82);
    // a thin gold sole that follows the boot, a heel tab and studs
    const sole = mesh(new THREE.CapsuleGeometry(0.067, 0.136, 4, 14), gold, foot, 0, -0.066, 0.056);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.05, 1, 0.24);
    mesh(new THREE.BoxGeometry(0.03, 0.05, 0.012), gold, foot, 0, -0.005, -0.074);
    for (const [x, z] of [[-0.035, 0.13], [0.035, 0.13], [-0.03, -0.02], [0.03, -0.02]]) mesh(new THREE.CylinderGeometry(0.009, 0.007, 0.02, 6), gold, foot, x, -0.086, z);
    return { hip, knee, foot };
  });

  const torso = new THREE.Group();
  hips.add(torso);
  const profile = [[0.15, -0.055], [0.189, -0.062], [0.187, -0.02], [0.18, 0.05], [0.172, 0.17], [0.208, 0.33], [0.243, 0.45], [0.232, 0.53], [0.162, 0.6], [0.085, 0.63], [0.001, 0.63]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const shell = new THREE.LatheGeometry(profile, 48);
  for (let i = 0; i < shell.attributes.position.count; i++) {
    shell.attributes.uv.setY(i, Math.max(0, shell.attributes.position.getY(i)) / 0.63);
  }
  const chest = mesh(shell, cloth(shirtTexture(look)), torso);
  chest.scale.z = 0.68;
  // shoulder line and collar
  const yoke = mesh(new THREE.CapsuleGeometry(0.076, 0.34, 6, 14), solid(look.sleeves[0]), torso, 0, 0.515, -0.006);
  yoke.rotation.z = Math.PI / 2;
  yoke.scale.z = 0.8;
  const neckline = mesh(new THREE.TorusGeometry(0.092, 0.016, 10, 30), collar, torso, 0, 0.622, 0);
  neckline.rotation.x = Math.PI / 2 + 0.12;

  mesh(new THREE.CylinderGeometry(0.076, 0.09, 0.13, 20), skin, torso, 0, 0.65, -0.004);
  const head = makeHead(skin, look);
  head.position.y = 0.868;
  head.scale.setScalar(1.14);
  torso.add(head);

  const arms = [1, -1].map((s, i) => {
    const sleeve = solid(look.sleeves[i]);
    const shoulder = joint(torso);
    mesh(turned([[0.062, 0], [0.066, 0.08], [0.062, 0.18], [0.05, 0.27], [0.047, 0.3], [0.04, 0.335], [0.002, 0.35]]), skin, shoulder);
    shoulder.position.set(s * 0.243, 0.505, 0);
    // short sleeve with a cuff
    mesh(new THREE.SphereGeometry(0.079, 18, 14), sleeve, shoulder);
    mesh(turned([[0.079, 0], [0.079, 0.08], [0.077, 0.15], [0.078, 0.2]], 0, 20), sleeve, shoulder);
    mesh(new THREE.CylinderGeometry(0.0785, 0.0785, 0.02, 20), collar, shoulder, 0, -0.2, 0);
    const elbow = joint(shoulder);
    mesh(turned([[0.002, -0.05], [0.036, -0.036], [0.047, 0], [0.053, 0.06], [0.048, 0.14], [0.034, 0.24], [0.031, 0.3]]), skin, elbow);
    elbow.position.y = -0.3;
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
  armband.position.y = -0.135;
  arms[0].shoulder.add(armband);
  mesh(new THREE.CylinderGeometry(0.0815, 0.0815, 0.07, 22, 1, true), lambert(0xffc93c, { emissive: 0x7a5200, side: THREE.DoubleSide }), armband);
  const cMark = textPlane(0.065, 0.065, (g, w, h) => {
    g.fillStyle = '#141414'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${h * 0.9}px ${DISPLAY}`; g.fillText('C', w / 2, h / 2 + 3);
  }, { res: 600 });
  cMark.position.set(0.083, 0, 0);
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
      return { hipR: -0.3 - k * 0.55, kneeR: 0.35 + k * 0.15, shLz: 0.34, shRz: -0.38, elL: -0.75, elR: -0.7, lean: 0.06, headX: 0.12 };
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
    slide: () => ({ hipL: 0.1, hipR: 0.1, kneeL: 2.15, kneeR: 2.15, y: -0.47, lean: -0.28, shLz: 2.25, shRz: -2.25, elL: -0.25, elR: -0.25, headX: -0.3 }),
    plane: (t) => ({ shLz: 1.55 + Math.sin(t * 5) * 0.12, shRz: -1.55 + Math.sin(t * 5) * 0.12, lean: 0.12, headX: -0.1 }),
    look: (t) => ({ headY: Math.sin(t * 1.4) * 0.65, headX: -0.1, shLz: 0.75, shRz: -0.75, elLz: -1.55, elRz: 1.55, twist: Math.sin(t * 1.4) * 0.12 }),
    stretch: (t) => ({ shL: -2.9, shR: -2.9, shLz: 0.3, shRz: -0.3, lean: -0.05 + Math.sin(t * 1.7) * 0.08, twist: Math.sin(t * 1.3) * 0.25, headX: -0.15 }),
    clap: (t) => ({ shL: -1.15, shR: -1.15, shLz: -0.12 - Math.max(0, Math.sin(t * 11)) * 0.22, shRz: 0.12 + Math.max(0, Math.sin(t * 11)) * 0.22, elL: -0.9, elR: -0.9, headX: -0.08 }),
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
    // arms stay spread for the aeroplane, even at a sprint
    const arm = poseName === 'plane' ? (a) => a : mix;
    arms[0].shoulder.rotation.set(arm(current.shL, s * 0.85), 0, arm(current.shLz, 0.16));
    arms[1].shoulder.rotation.set(arm(current.shR, -s * 0.85), 0, arm(current.shRz, -0.16));
    arms[0].elbow.rotation.set(arm(current.elL, -1.35), 0, arm(current.elLz, 0));
    arms[1].elbow.rotation.set(arm(current.elR, -1.35), 0, arm(current.elRz, 0));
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
