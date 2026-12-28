// Penalties, free kicks and the five-shot shootout at the far goal.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GOAL } from './stations.js';
import { glow, lambert, basic, clamp, damp, blobShadow } from './util.js';
import { emit, store } from '../extras/hub.js';

const PEN_SPOT = 1;
const WALL_Z = -1.3;
const TARGETS = [[-2.45, 1.9], [2.45, 1.9], [-2.45, 0.55], [2.45, 0.55]];
const CELEBRATIONS = ['cheer', 'slide', 'plane'];

function makeWall() {
  const group = new THREE.Group();
  const shirts = [], skins = [];
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.42;
    const body = new THREE.CapsuleGeometry(0.19, 0.62, 4, 12);
    body.translate(x, 1.12, 0);
    const head = new THREE.SphereGeometry(0.145, 16, 12);
    head.translate(x, 1.74, 0);
    shirts.push(body);
    skins.push(head);
    for (const s of [-1, 1]) {
      const leg = new THREE.CapsuleGeometry(0.07, 0.6, 3, 8);
      leg.translate(x + s * 0.09, 0.38, 0);
      shirts.push(leg);
    }
  }
  group.add(new THREE.Mesh(mergeGeometries(shirts), lambert(0xf0f2f8, { emissive: 0x20242e })));
  group.add(new THREE.Mesh(mergeGeometries(skins), lambert(0xc68b66, { emissive: 0x3a1f14 })));
  const shade = blobShadow(2);
  shade.scale.set(1, 0.45, 1);
  group.add(shade);
  return group;
}

export function createSetpiece({ scene, z0, station, keeper, audio, onFlash, onCommentary, onCheer }) {
  const goalZ = z0 + GOAL.z;
  const spot = new THREE.Vector3(0, 0.17, z0 + PEN_SPOT);
  const s = {
    mode: 'penalty', state: 'ready', time: 0, aim: new THREE.Vector3(), bend: 0, shotBend: 0,
    outcome: '', dive: 0, goals: 0, taken: 0, points: 0, streak: 0, run: [], wallX: 0, target: 0, hit: false, party: 0,
    best: store.get('shootout-best', 0),
  };

  const wall = makeWall();
  wall.visible = false;
  scene.add(wall);

  // glowing rings to aim for
  const ring = new THREE.Group();
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 40), basic(0xffc93c)));
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 32), basic(0xffffff)));
  const halo = glow(0xffc93c, 1.5, 0.5);
  ring.add(halo);
  scene.add(ring);
  const moveTarget = () => {
    s.target = (s.target + 1 + ((Math.random() * 3) | 0)) % TARGETS.length;
    ring.position.set(TARGETS[s.target][0], TARGETS[s.target][1], goalZ - 0.05);
  };
  moveTarget();

  // ---------- panel ----------
  const $ = (q) => document.querySelector(q);
  const modes = [...document.querySelectorAll('[data-mode]')];
  const bends = [...document.querySelectorAll('[data-bend]')];

  function hud() {
    $('#score').textContent = s.taken ? `${s.goals} of ${s.taken}, ${s.points} point${s.points === 1 ? '' : 's'}` : '';
    $('#bend').hidden = s.mode !== 'freekick';
    const dots = $('#dots');
    dots.hidden = s.mode !== 'shootout';
    dots.replaceChildren(...Array.from({ length: 5 }, (_, i) => {
      const d = document.createElement('i');
      d.className = s.run[i] === undefined ? '' : s.run[i] ? 'in' : 'out';
      return d;
    }));
  }

  function place() {
    if (s.mode === 'freekick') {
      const sx = [-1.6, 0, 1.9][(Math.random() * 3) | 0];
      spot.set(sx, 0.17, z0 + 3.5);
      s.wallX = sx * 0.55 + (sx === 0 ? (Math.random() < 0.5 ? -0.55 : 0.55) : 0);
      wall.position.set(s.wallX, 0, z0 + WALL_Z);
    } else spot.set(0, 0.17, z0 + PEN_SPOT);
    wall.visible = s.mode === 'freekick';
  }

  function setMode(mode) {
    if (s.state === 'windup' || s.state === 'flying') return;
    s.mode = mode;
    s.state = 'ready';
    s.time = 0;
    s.run = [];
    modes.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    place();
    hud();
    audio.whistle();
    onCommentary({
      penalty: 'Drag from the ball to the goal. The glowing ring is worth more.',
      freekick: 'Pick a curve, then drag to aim round the wall.',
      shootout: s.best ? `Five penalties. Your best is ${s.best}.` : 'Five penalties. Make them count.',
    }[mode]);
  }
  modes.forEach((b) => { b.onclick = () => setMode(b.dataset.mode); });
  bends.forEach((b) => {
    b.onclick = () => {
      s.bend = Number(b.dataset.bend);
      bends.forEach((o) => o.setAttribute('aria-pressed', o === b));
    };
  });
  // ---------- ball flight ----------
  const flightTime = () => (s.mode === 'freekick' ? 0.85 : 0.62);
  function path(u, out) {
    const free = s.mode === 'freekick';
    out.lerpVectors(spot, s.aim, u);
    out.x += s.shotBend * Math.sin(u * Math.PI) * 1.75;
    out.y += Math.sin(u * Math.PI) * (free ? 0.95 : 0.45);
    return out;
  }
  // the flight path shown while aiming
  const DOTS = 22;
  const preview = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.95, depthTest: false }), DOTS);
  preview.frustumCulled = false;
  preview.renderOrder = 5;
  preview.visible = false;
  scene.add(preview);
  const marker = new THREE.Object3D();
  const setAim = (x, y, bend) => {
    s.aim.set(clamp(x, -4, 4), clamp(y, 0.18, 3.2), goalZ - 0.4);
    // on a free kick the chosen curve wins; on "Straight" a curved drag still bends it
    s.shotBend = (s.mode === 'freekick' && s.bend) || bend || 0;
  };
  function aim(x, y, bend = 0) {
    if (s.state !== 'ready') return;
    setAim(x, y, bend);
    for (let i = 0; i < DOTS; i++) {
      const u = (i + 1) / DOTS;
      path(u * 0.97, marker.position);
      marker.scale.setScalar(1.15 - u * 0.35);
      marker.updateMatrix();
      preview.setMatrixAt(i, marker.matrix);
    }
    preview.instanceMatrix.needsUpdate = true;
    preview.visible = true;
  }
  const wallAt = () => (spot.z - (z0 + WALL_Z)) / (spot.z - s.aim.z);

  function shoot(x = (Math.random() - 0.5) * 5.6, y = 0.3 + Math.random() * 1.9, bend = 0) {
    preview.visible = false;
    if (s.state !== 'ready') return false;
    setAim(x, y, bend);
    const onTarget = Math.abs(x) < GOAL.halfWidth - 0.15 && y < GOAL.height - 0.08;
    s.hit = onTarget && Math.hypot(x - ring.position.x, y - ring.position.y) < 0.5;
    s.outcome = onTarget ? 'goal' : 'wide';
    const corner = Math.abs(x) > 2.1 || y > 1.7;
    let saveChance = corner ? 0.12 : 0.45;
    if (Math.abs(s.shotBend) > 0.25) saveChance *= 0.7; // bend is harder to read
    if (s.hit) saveChance = 0.04;
    if (onTarget && Math.random() < saveChance) s.outcome = 'saved';
    if (s.mode === 'freekick') {
      const p = path(wallAt(), new THREE.Vector3());
      if (Math.abs(p.x - s.wallX) < 0.86 && p.y < 2.05) s.outcome = 'blocked';
    }
    s.dive = s.outcome === 'saved' ? clamp(x, -2.6, 2.6) : (x > 0 ? -1 : 1) * (0.9 + Math.random() * 1.4);
    s.state = 'windup';
    s.time = 0;
    return true;
  }

  function resolve() {
    s.state = 'result';
    s.time = 0;
    s.taken++;
    const scored = s.outcome === 'goal';
    if (s.mode === 'shootout') s.run.push(scored);
    if (scored) {
      s.goals++;
      s.streak++;
      const points = 1 + (s.hit ? 2 : 0) + (s.mode === 'freekick' ? 1 : 0);
      s.points += points;
      s.party = (s.party + 1) % CELEBRATIONS.length;
      station.ripple(s.aim.x, s.aim.y);
      audio.cheer();
      onCheer(s.hit ? 2 : 1);
      onFlash(s.hit ? 'BullsEye!' : s.streak % 3 === 0 ? 'HAT-TRICK!' : 'GOOOAL!', '#ffc93c');
      onCommentary(s.hit ? `BullsEye! Right through the ring! +${points} points.` : `What a finish! +${points} point${points > 1 ? 's' : ''}.`);
      emit('goal', { mode: s.mode, target: s.hit, goals: s.goals });
    } else {
      s.streak = 0;
      onFlash({ saved: 'SAVED!', wide: 'WIDE!', blocked: 'BLOCKED!' }[s.outcome], '#ff7a8c');
      onCommentary({ saved: 'Big save. Go again!', wide: 'Just wide. Go again!', blocked: 'Into the wall! Try another curve, or aim higher.' }[s.outcome]);
    }
    station.setScore(s.goals, s.taken);
    emit('score', s);
    hud();
  }

  function next() {
    s.state = 'ready';
    s.time = 0;
    if (s.hit) moveTarget();
    if (s.mode === 'shootout' && s.run.length >= 5) {
      const total = s.run.filter(Boolean).length;
      if (total > s.best) { s.best = total; store.set('shootout-best', total); }
      onFlash(`${total} / 5`, total >= 4 ? '#ffc93c' : '#cdd8ff');
      onCommentary(['Shake it off, the gaffer still believes.', 'A warm-up. Again!', 'Getting there.', 'Solid shootout.', 'Clinical! Nearly perfect.', 'PERFECT FIVE. Sign this fan up.'][total]);
      if (total >= 4) onCheer(2);
      s.run = [];
    }
    if (s.mode === 'freekick') place();
    hud();
  }

  place();
  hud();

  return {
    state: s,
    spot,
    goalZ,
    shoot,
    aim,
    cancelAim: () => { preview.visible = false; },
    setMode,
    // how far his standing place has moved from the penalty position
    standOffset: (out) => out.set(spot.x, 0, spot.z - (z0 + PEN_SPOT)),
    scored: () => s.state === 'result' && s.outcome === 'goal',
    pose() {
      if (s.state === 'windup') return 'windup';
      if (s.state === 'flying' || (s.state === 'result' && s.time < 0.3)) return 'strike';
      if (s.state === 'result') return s.outcome === 'goal' ? CELEBRATIONS[s.party] : 'idle';
      return null;
    },
    // the run he makes while celebrating
    celebration(out) {
      if (!(s.state === 'result' && s.outcome === 'goal') || s.time < 0.3) return out.set(0, 0, 0);
      const u = Math.min(1, (s.time - 0.3) / 1.7), ease = 1 - (1 - u) ** 3;
      const kind = CELEBRATIONS[s.party];
      if (kind === 'slide') return out.set(0.9 * ease, 0, -1.5 * ease);
      if (kind === 'plane') return out.set(Math.sin(u * Math.PI * 2) * 1.1, 0, -(1 - Math.cos(u * Math.PI * 2)) * 0.9);
      return out.set(0, 0, 0);
    },
    ball(out, dt, spin) {
      if (s.state === 'ready' || s.state === 'windup') return out.copy(spot);
      if (s.state === 'flying') {
        const u = s.time / flightTime();
        path(u, out);
        if (s.outcome === 'saved' && u > 0.9) out.z = Math.max(out.z, keeper.root.position.z + 0.25);
        spin.x -= dt * 22;
        spin.y += dt * s.shotBend * 14;
        return out;
      }
      // drop into the net, or rebound
      if (s.outcome === 'goal') out.z = Math.max(goalZ - 1.7, out.z - dt * 9 * Math.max(0, 1 - s.time * 4));
      if (s.outcome === 'saved') { out.x += dt * 1.4 * Math.sign(s.dive || 1); out.z += dt * 2.4; }
      if (s.outcome === 'blocked') { out.z += dt * 2.6 * Math.max(0, 1 - s.time); out.x += dt * 0.8; }
      out.y = Math.max(0.17, out.y - dt * (2 + s.time * 7));
      return out;
    },
    update(dt, t, awake) {
      s.time += dt;
      if (s.state === 'windup' && s.time > 0.34) {
        s.state = 'flying'; s.time = 0; audio.kick();
      } else if (s.state === 'flying') {
        if (s.outcome === 'blocked' && s.time / flightTime() >= wallAt()) { audio.kick(); resolve(); } else if (s.time > flightTime()) resolve();
      } else if (s.state === 'result' && s.time > (s.outcome === 'goal' ? 3.2 : 1.7)) next();

      // the wall steps aside for the celebration shot
      const toasting = s.state === 'result' && s.outcome === 'goal' && s.time > 0.5;
      wall.visible = awake && s.mode === 'freekick' && !toasting;
      const jumping = s.state === 'flying' ? Math.sin(Math.min(1, s.time / flightTime()) * Math.PI) * 0.3 : 0;
      wall.position.y = damp(wall.position.y, jumping, 14, dt);
      ring.visible = awake && s.state !== 'result';
      ring.rotation.z = t * 0.8;
      ring.scale.setScalar(1 + Math.sin(t * 4) * 0.07);

      if (!awake) return;
      const diving = s.state === 'flying' || (s.state === 'result' && s.time < 1.2);
      const kx = diving ? s.dive : Math.sin(t * 1.7) * 0.5;
      keeper.root.position.x = damp(keeper.root.position.x, kx, diving ? 7 : 3, dt);
      const tilt = diving ? clamp(-s.dive / 2.2, -1, 1) * 1.15 : 0;
      keeper.root.rotation.z = damp(keeper.root.rotation.z, tilt, 8, dt);
      keeper.root.position.y = damp(keeper.root.position.y, diving ? clamp(s.aim.y - 1, 0.1, 0.9) : 0, 8, dt);
      keeper.update(dt, t + 3, diving ? 'dive' : 'keeper', 0, 14);
    },
  };
}
