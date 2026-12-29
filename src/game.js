// Camera, the dribbling run, the penalty and the frame loop.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animate } from 'motion';
import { createStadium, SPACING } from './scene/stadium.js';
import { createStations, GOAL } from './scene/stations.js';
import { createPlayer } from './scene/player.js';
import { makeBall, blobShadow, damp, clamp, smooth, glow } from './scene/util.js';
import { squad, certificates, semesters, trophies } from './data.js';
import { createAudio } from './audio.js';
import { createBeams, createMotes, createFireworks } from './scene/fx.js';
import { setupCard } from './card.js';
import { createSetpiece } from './scene/setpiece.js';
import { createAtmosphere } from './scene/atmosphere.js';
import { createScenery } from './scene/scenery.js';
import { createSpectacle } from './scene/spectacle.js';
import { createShow } from './scene/show.js';
import { createLife } from './scene/life.js';
import { emit, on } from './extras/hub.js';
import { setupCommentator, setupPhoto } from './extras/media.js';

const $ = (s) => document.querySelector(s);
const vec = (x, y, z) => new THREE.Vector3(x, y, z);

// Per chapter, relative to the chapter centre. face 0 = towards the camera.
const SHOTS = [
  { cam: [0.25, 1.65, 4.7], look: [0, 1.2, 0], player: [0, 0, 0], face: -0.22, pose: 'juggle', shift: 0.2 },
  { cam: [0.2, 2.2, 7.4], look: [0.1, 1.95, -0.5], player: [0, 0.28, 0], face: 0, pose: 'proud', shift: 0.19, wide: 1.42 },
  { cam: [0.2, 2.9, 9.4], look: [0.2, 2.35, -1.6], player: [-2.95, 0, -0.35], face: 0.2, pose: 'present', shift: 0.19, wide: 1.22 },
  { cam: [0, 12.2, 14.4], look: [0, 0.4, 0], player: [0, 0, 6], face: 0, pose: 'captain', shift: 0.18 },
  { cam: [0, 3.5, 10.4], look: [0, 1.5, -1], player: [-0.8, 0, 0.9], face: 0.08, pose: 'lift', shift: 0.2, wide: 1.12 },
  { cam: [0, 3.1, 10.2], look: [0, 2.75, -1.5], player: [0, 0, 0.9], face: 0, pose: 'proud', shift: 0.2, wide: 1.45 },
  { cam: [0, 2.9, 8.8], look: [0, 2.1, 0], player: [0, 0, 0], face: 0, pose: 'juggle', shift: 0.19 },
  { cam: [0.5, 2.7, 8], look: [0, 1.35, -3], player: [-0.62, 0, 2.05], face: Math.PI - 0.32, pose: 'ready', shift: 0.18 },
];

const LINES = [
  'Kick-off under the Chandigarh lights. Armaan is on the ball.',
  'Head Boy with 93% in Class 10, then 85% in Class 12.',
  'Three semesters, three jumps: 9.00, 9.70, a perfect 10.',
  'Ten projects in a 4-3-3. Tap any shirt.',
  'Silverware time! Top 10 at Digital Campus 2.0.',
  'Seven certificates on the wall. Tap one to verify it.',
  'Training never stops: Python, Java, React and more.',
  'Drag from the ball to the goal, then let go.',
];
const MORE = [
  'Drag the pitch to look around him.',
  'Press W and watch the stands respond.',
  'Tap a pillar for that semester’s subjects and grades.',
  'Filter the squad: AI, security or full-stack.',
  'Tap a trophy to hear the story behind it.',
  'Two Microsoft Azure fundamentals among them.',
  'Tap a skill with a number to see which players use it.',
  'Try a free kick and curl it round the wall.',
];
// extra camera height mid-run, to clear the boards and trophies he passes
const LIFT = [0, 0, 5, 0, 2.4, 0, 0, 0];
const CERTS = 5, LAST = 7; // chapter numbers
const HALVES = ['KICK OFF', 'ACADEMY', 'FIRST HALF', 'THE SQUAD', 'TROPHIES', 'CERTIFIED', 'TRAINING', 'FULL TIME'];

// Opaque solids cast; flat signs, glows and glass do not.
function castShadows(scene) {
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.geometry.type === 'PlaneGeometry') return;
    const { material: m } = o;
    if (m.transparent || m.isShaderMaterial || m.isMeshBasicMaterial) return;
    o.castShadow = !o.userData.still;
    o.receiveShadow = true;
  });
}

export function startGame({ openProject, chapterProgress, timeline, reducedMotion, showcase }) {
  const canvas = $('#stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: (window.devicePixelRatio || 1) < 2.5, powerPreference: 'high-performance' });
  const coarse = matchMedia('(pointer: coarse)').matches;
  const maxRatio = Math.min(window.devicePixelRatio || 1, coarse ? 1.3 : 1.6);
  let ratio = maxRatio;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.08;
  // real shadows are worth it on a computer; phones keep the soft blobs
  renderer.shadowMap.enabled = !coarse;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0a1230, 26, 105);
  // something for the silverware to reflect (on the metal only: set on the whole
  // scene it would light the matte surfaces too and wash out the shadows)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  const stadium = createStadium(scene);
  const stations = createStations(scene);
  const audio = createAudio($('#sound'));
  let entered = false;
  on('enter', () => {
    entered = true;
    audio.whistle();
    if (reducedMotion || scrollY > 10) return;
    // the walk-out: the stands roar and the sky lights up as his name lands
    setTimeout(() => { cheer = 1; audio.cheer(); wave = 0; }, 900);
    for (let k = 0; k < 7; k++) setTimeout(volley, 1300 + k * 280);
  });
  if (!coarse) createBeams(scene);
  const motes = createMotes(scene, coarse ? 140 : 260);
  const fireworks = createFireworks(scene);
  setupCard(renderer);
  const scenery = createScenery(stations);
  const spectacle = createSpectacle(scene, coarse);
  const life = createLife(stations, { coarse, still: reducedMotion });
  // flame pots either side of the last goal
  const show = createShow(scene, { coarse, still: reducedMotion, jets: [-1, 1].map((s) => [s * (GOAL.halfWidth + 0.75), -LAST * SPACING + GOAL.z + 0.4]) });
  let shake = 0;
  setupCommentator();
  const savePhoto = setupPhoto(renderer, scene, camera);
  on('filter', (keep) => stations[3].bench(keep));
  on('signed', () => {
    cheer = 1;
    audio.cheer();
    burst(vec(heroPos.x, 3.6, heroPos.z + 3));
    if (!reducedMotion) for (let k = 0; k < 6; k++) setTimeout(volley, k * 220);
  });
  const pickProp = (list, key) => ray.intersectObjects(list, true)[0]?.object.userData[key] ?? -1;
  const atmosphere = createAtmosphere(scene, stadium, coarse);
  let fireworkIn = 0;
  const volley = () => fireworks.launch((Math.random() - 0.5) * 16, 6 + Math.random() * 3, -sNow * SPACING - 14 - Math.random() * 8);

  const world = (i, a) => vec(a[0], a[1], a[2] - i * SPACING);
  const shots = SHOTS.map((s, i) => ({ ...s, cam: world(i, s.cam), look: world(i, s.look), player: world(i, s.player) }));

  // the run ahead lights up only while he is on the move
  const route = new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0, depthWrite: false });
  {
    const dashes = [];
    for (let i = 0; i < shots.length - 1; i++) {
      const from = shots[i].player, to = shots[i + 1].player;
      const angle = Math.atan2(to.x - from.x, to.z - from.z);
      for (let u = 0.07; u < 0.95; u += 0.028) {
        const dz = from.z + (to.z - from.z) * u;
        if (Math.abs(dz + 3 * SPACING) < 10 || Math.abs(dz + 4 * SPACING - 2) < 6) continue; // keep the squad pitch and red carpet clean
        const d = new THREE.PlaneGeometry(0.11, 0.5);
        d.rotateX(-Math.PI / 2);
        d.rotateY(angle);
        d.translate(from.x + (to.x - from.x) * u, 0.02, from.z + (to.z - from.z) * u);
        dashes.push(d);
      }
    }
    scene.add(new THREE.Mesh(mergeGeometries(dashes), route));
  }

  const hero = createPlayer();
  scene.add(hero.root);
  const keeper = createPlayer({ stripes: ['#ff7a2f'], ink: '#14161f', sleeves: ['#ff7a2f', '#ff7a2f'], shorts: 0x14161f, socks: 0xff7a2f, band: 0x14161f, shoe: 0x22252e, fullHair: false, beard: false, back: ['KEEPER', '1'], skin: 0xc68b66 });
  keeper.root.position.set(0, 0, -LAST * SPACING + GOAL.z + 0.35);
  scene.add(keeper.root);

  // the cup Armaan holds overhead in the trophy room
  const heldCup = new THREE.Group();
  {
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd25e, metalness: 1, roughness: 0.2, envMapIntensity: 1.05, emissive: 0x4a3200, side: THREE.DoubleSide });
    const pts = [[0.001, 0], [0.1, 0], [0.04, 0.06], [0.035, 0.14], [0.13, 0.2], [0.17, 0.38], [0.15, 0.38], [0.001, 0.24]].map(([x, y]) => new THREE.Vector2(x, y));
    heldCup.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), gold));
    const shine = glow(0xffd25e, 0.9, 0.5);
    shine.position.y = 0.3;
    heldCup.add(shine);
    scene.add(heldCup);
  }

  // a warm follow-spot so he stands out in the opening shot
  const spot = new THREE.PointLight(0xffe2b0, 0, 8, 1.6);
  scene.add(spot);

  const ball = makeBall(0.17);
  const ballShadow = blobShadow(0.55);
  scene.add(ball, ballShadow);
  scene.traverse((o) => { if (o.material?.isMeshStandardMaterial) o.material.envMap = reflections; });
  if (!coarse) {
    castShadows(scene);
    ballShadow.material.opacity = 0.45;
  }

  // ---------- confetti ----------
  const COUNT = 260;
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.15), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), COUNT);
  const bits = Array.from({ length: COUNT }, (_, i) => {
    confetti.setColorAt(i, new THREE.Color(['#ffc93c', '#4d7dff', '#ff5d73', '#2ee6a6', '#ffffff'][i % 5]));
    return { p: vec(0, -10, 0), v: vec(0, 0, 0), r: Math.random() * 6 };
  });
  confetti.visible = false;
  confetti.frustumCulled = false;
  scene.add(confetti);
  let confettiLife = 0;
  const dummy = new THREE.Object3D();
  function burst(origin) {
    if (reducedMotion) return;
    confettiLife = 4;
    confetti.visible = true;
    for (const b of bits) {
      b.p.set(origin.x + (Math.random() - 0.5) * 5, origin.y + Math.random(), origin.z + Math.random() * 2);
      b.v.set((Math.random() - 0.5) * 5, 2 + Math.random() * 6, (Math.random() - 0.3) * 4);
    }
  }
  function stepConfetti(dt, t) {
    if (confettiLife <= 0) return;
    confettiLife -= dt;
    bits.forEach((b, i) => {
      b.v.y -= 6 * dt;
      b.v.multiplyScalar(1 - 1.1 * dt);
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < 0.03) { b.p.y = 0.03; b.v.set(0, 0, 0); }
      dummy.position.copy(b.p);
      dummy.rotation.set(b.r + t * 4, b.r * 2 + t * 3, b.r);
      dummy.updateMatrix();
      confetti.setMatrixAt(i, dummy.matrix);
    });
    confetti.instanceMatrix.needsUpdate = true;
    if (confettiLife <= 0) confetti.visible = false;
  }

  // ---------- set pieces ----------
  let cheer = 0;
  function flash(text, color) {
    const f = $('#goal-flash');
    f.textContent = text;
    f.style.color = color;
    animate(f, { opacity: [0, 1, 1, 0], scale: [0.5, 1.08, 1, 1.05] }, { duration: 1.7, times: [0, 0.2, 0.8, 1] });
  }
  const setpiece = createSetpiece({
    scene, z0: -LAST * SPACING, station: stations[LAST], keeper, audio,
    onFlash: flash,
    onCommentary: (text) => { $('#commentary').textContent = text; idle = 0; },
    onCheer(size) {
      cheer = 1;
      if (!reducedMotion) {
        show.pyro(0.6 + size * 0.5);
        shake = 0.3 + size * 0.1;
      }
      burst(vec(heroPos.x, 3.6, heroPos.z + 3)); // behind him, clear of the lens
      if (!reducedMotion) for (let k = 0; k < 2 + size * 2; k++) setTimeout(volley, k * 220);
    },
  });
  const shoot = (...target) => { if (sNow > LAST - 0.1) setpiece.shoot(...target); };
  $('#shoot').onclick = () => shoot();
  // on a phone the controls can be scrolled up over the ball: bring the pitch back before using them
  $('#gamebar').addEventListener('click', () => {
    const top = $('#contact').offsetTop;
    if (window.innerWidth <= 820 && window.innerHeight > window.innerWidth && scrollY > top + 8) scrollTo({ top, behavior: reducedMotion ? 'instant' : 'smooth' });
  });

  // ---------- photo poses ----------
  const posing = { name: 'wave', time: 0 };
  const poseBar = $('#poses');
  let photoMode = false;
  const setPhoto = (open) => {
    photoMode = open;
    poseBar.hidden = !open;
    document.body.classList.toggle('photo', open);
    if (!open) $('#zone-button').focus({ preventScroll: true });
    if (open) Object.assign(posing, { name: near() === LAST ? 'captain' : 'wave', time: 4 });
  };
  const near = () => Math.round(sNow);
  // the same moves, one tap away without going into photo mode
  $('#dock').addEventListener('click', (e) => {
    const name = e.target.closest('[data-emote]')?.dataset.emote;
    if (name) Object.assign(posing, { name, time: 3.5 });
  });
  $('#photo').addEventListener('click', () => setPhoto(true));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && photoMode) setPhoto(false); });
  poseBar.addEventListener('click', (e) => {
    const name = e.target.closest('[data-pose]')?.dataset.pose;
    if (!name) return;
    if (name === 'save') { savePhoto(); return; }
    if (name === 'exit') { setPhoto(false); return; }
    Object.assign(posing, { name, time: 60 });
  });
  on('chapter', (i) => {
    if (photoMode) setPhoto(false);
    drag = null;
    posing.time = 0;
    $('#gamebar').inert = i !== LAST;
    setpiece.cancelAim();
  });

  // ---------- crowd wave ----------
  let wave = -1;
  function startWave() {
    if (wave >= 0) return;
    wave = 0;
    audio.cheer();
    emit('wave');
    $('#commentary').textContent = 'Mexican wave! Watch it roll down the stands.';
    idle = 0;
  }
  $('#wave').onclick = startWave;
  addEventListener('keydown', (e) => { if ((e.key === 'w' || e.key === 'W') && !e.ctrlKey && !e.metaKey) startWave(); });

  // ---------- keepie-uppies ----------
  // whole numbers of this are the moments the ball is down on his boot
  const bounce = () => (t * 5.2 - Math.PI / 2) / (Math.PI * 2);
  const juggle = { last: null, count: 0, best: 0 };
  let hop = 0;
  const SHOUTS = ['Armaan salutes the fans!', 'He loves this crowd.', 'Still warm, coach!', 'That is captain energy.'];
  let shout = 0;
  const juggleButton = $('#juggle'), invite = juggleButton.textContent;
  let inviteTimer = 0;
  function tap() {
    if (sNow > 0.2) return;
    // a tap cuts an emote short: the ball is needed
    posing.time = 0;
    hop = 0;
    // one go per bounce, so a double tap costs nothing
    const at = bounce(), beat = Math.floor(at + 0.32), off = at - beat; // -0.32 … 0.68 around the touch
    if (beat === juggle.last) return;
    juggle.last = beat;
    const good = off < 0.22;
    juggle.count = good ? juggle.count + 1 : 0;
    juggle.best = Math.max(juggle.best, juggle.count);
    if (good) {
      audio.kick();
      emit('keepie', juggle.count);
      if (!reducedMotion) show.ripple(ball.position.x, ball.position.z, juggle.count % 5 === 0 ? 2.2 : 1);
    }
    if (good && juggle.count % 5 === 0) { audio.cheer(); cheer = 1; for (let k = 0; k < 3; k++) volley(); }
    const miss = off > 0.45 ? 'Too early' : 'Too late';
    $('#commentary').textContent = good
      ? `Keepie-uppies: ${juggle.count} · best ${juggle.best}`
      : `Dropped it! Tap as the ball reaches his boot · best ${juggle.best}`;
    showScore(good ? `Nice! ${juggle.count} in a row · best ${juggle.best}` : `${miss}! Tap as it reaches his boot`);
  }
  // phones have no commentary bar, so the score shows where the thumb is
  function showScore(text) {
    juggleButton.textContent = text;
    clearTimeout(inviteTimer);
    inviteTimer = setTimeout(() => { juggleButton.textContent = invite; }, 4000);
    idle = 0;
  }
  // a bounce that goes by untouched ends the streak there and then
  function checkSkipped() {
    if (!juggle.count || bounce() <= juggle.last + 1.22) return;
    juggle.count = 0;
    $('#commentary').textContent = `Missed one! Back to 0 · best ${juggle.best}`;
    showScore(`Missed one! Back to 0 · best ${juggle.best}`);
  }
  // timed on the press, not the release; a click with no pointer is the keyboard
  juggleButton.addEventListener('pointerdown', (e) => { if (e.button === 0) tap(); });
  juggleButton.addEventListener('click', (e) => { if (e.detail === 0) tap(); });
  // a fingertip is bigger than the ball: near it counts
  const onBall = (e) => {
    const q = ball.position.clone().project(camera);
    return Math.hypot((q.x + 1) / 2 * canvas.clientWidth - e.clientX, (1 - q.y) / 2 * canvas.clientHeight - e.clientY) < 70;
  };

  // ---------- pointer ----------
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const tip = $('#tip');
  let down = null;
  const setRay = (e) => {
    // the canvas is narrower than the window where a scrollbar shows
    pointer.set((e.clientX / canvas.clientWidth) * 2 - 1, -(e.clientY / canvas.clientHeight) * 2 + 1);
    ray.setFromCamera(pointer, camera);
  };
  const faces = stations[3].cards.map((c) => c.face);
  const pickCard = () => ray.intersectObjects(faces, false)[0]?.object.userData.project ?? -1;
  function hoverCard(i) { stations[3].setHover(i); }
  const pickCertificate = () => ray.intersectObjects(stations[CERTS].faces, false)[0]?.object.userData.certificate ?? -1;
  const look = { x: 0, y: 0 };

  // Aiming: where the drag ends is the target, how far it bows out is the bend.
  let drag = null;
  const goalPlane = new THREE.Plane(vec(0, 0, 1), -setpiece.goalZ);
  function readDrag() {
    const [x0, y0] = drag[0], [x1, y1] = drag.at(-1);
    setRay({ clientX: x1, clientY: y1 });
    const hit = ray.ray.intersectPlane(goalPlane, vec(0, 0, 0));
    if (!hit) return null;
    const length = Math.hypot(x1 - x0, y1 - y0);
    let bow = 0;
    if (length > 40) {
      for (const [x, y] of drag) {
        const off = ((y1 - y0) * (x - x0) - (x1 - x0) * (y - y0)) / length;
        if (Math.abs(off) > Math.abs(bow)) bow = off;
      }
    }
    // small wobbles are not a bend; upward drags have a negative y direction
    // (a plain tap has no length at all: dividing by it would make the ball's position NaN)
    const bend = !length || Math.abs(bow) < length * 0.05 ? 0 : clamp((-bow / length) * 3, -1.15, 1.15);
    return [hit.x, hit.y, bend];
  }
  // A shot is a drag up the pitch, or a tap inside the goal. Anything else is a slip.
  function isShot([x, y]) {
    const [x0, y0] = drag[0], [x1, y1] = drag.at(-1);
    if (Math.hypot(x1 - x0, y1 - y0) < 12) return Math.abs(x) < GOAL.halfWidth && y > 0 && y < GOAL.height;
    return y1 < y0 + 12;
  }
  const orbit = { yaw: 0, from: null };
  addEventListener('pointermove', (e) => {
    if (drag) {
      drag.push([e.clientX, e.clientY]);
      if (drag.tapOnly) return;
      const shotAim = readDrag();
      if (shotAim && isShot(shotAim)) setpiece.aim(...shotAim);
      else setpiece.cancelAim();
      return;
    }
    if (orbit.from !== null) orbit.yaw = clamp((orbit.from - e.clientX) / window.innerWidth * 2.6, -1.15, 1.15);
    look.x = e.clientX / window.innerWidth - 0.5;
    look.y = e.clientY / window.innerHeight - 0.5;
    canvas.classList.remove('pick', 'aim');
    tip.style.opacity = 0;
    if (e.target !== canvas) return;
    if (Math.abs(sNow - 3) < 0.2) {
      setRay(e);
      const i = pickCard();
      hoverCard(i);
      if (i >= 0) {
        canvas.classList.add('pick');
        tip.textContent = `${squad[i].name} — ${squad[i].tag}`;
        tip.style.left = `${clamp(e.clientX, 170, window.innerWidth - 170)}px`;
        tip.style.top = `${e.clientY}px`;
        tip.style.opacity = 1;
      }
    } else if (Math.abs(sNow - CERTS) < 0.2) {
      setRay(e);
      const i = pickCertificate();
      stations[CERTS].setHover(i);
      if (i >= 0) {
        const c = certificates[i];
        canvas.classList.add('pick');
        tip.textContent = `${c.title} — tap to open`;
        tip.style.left = `${clamp(e.clientX, 170, window.innerWidth - 170)}px`;
        tip.style.top = `${e.clientY}px`;
        tip.style.opacity = 1;
      }
    } else if (sNow > LAST - 0.1) canvas.classList.add('aim');
    else if (Math.abs(sNow - 2) < 0.2 || Math.abs(sNow - 4) < 0.2) {
      setRay(e);
      const station = Math.round(sNow);
      if (pickProp(stations[station].pickables, station === 2 ? 'semester' : 'trophy') >= 0) canvas.classList.add('pick');
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    down = [e.clientX, e.clientY];
    if (sNow > LAST - 0.1 && !photoMode) {
      drag = [down];
      // a finger that starts away from the ball is scrolling: only a tap there shoots
      drag.tapOnly = e.pointerType === 'touch' && !onBall(e);
      canvas.setPointerCapture(e.pointerId);
    } else orbit.from = e.clientX;
  });
  // swipes scroll the page everywhere, except one that picks up the ball at the goal
  canvas.addEventListener('touchstart', (e) => {
    if (sNow > LAST - 0.1 && !photoMode && e.touches.length === 1 && onBall(e.touches[0])) e.preventDefault();
  }, { passive: false });
  const release = () => { orbit.from = null; };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', () => {
    release();
    drag = null;
    setpiece.cancelAim();
  });
  canvas.addEventListener('pointerup', (e) => {
    if (drag) {
      drag.push([e.clientX, e.clientY]);
      const slid = Math.hypot(e.clientX - drag[0][0], e.clientY - drag[0][1]) > 12;
      const shotAim = readDrag(), good = !(drag.tapOnly && slid) && shotAim && isShot(shotAim);
      drag = null;
      if (good) shoot(...shotAim);
      else setpiece.cancelAim();
      return;
    }
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return;
    setRay(e);
    if (sNow < 0.2) {
      if (onBall(e) || ray.intersectObjects([hero.root, ball], true).length) tap();
    } else if (Math.abs(sNow - 3) < 0.2) {
      const i = pickCard();
      if (i >= 0) {
        tip.style.opacity = 0;
        // play him the ball first, then open the report
        audio.kick();
        stations[3].pass(i, () => openProject(i));
      }
    } else if (Math.abs(sNow - CERTS) < 0.2 && pickCertificate() >= 0) {
      showcase.openCertificate(pickCertificate());
    } else if (Math.abs(sNow - 2) < 0.2 && pickProp(stations[2].pickables, 'semester') >= 0) {
      const i = pickProp(stations[2].pickables, 'semester');
      const sem = semesters[i];
      const top = sem.subjects.filter(([, grade]) => grade === 'O').length;
      emit('semester', i);
      emit('info', { kicker: `Semester ${sem.sem}`, title: `SGPA ${sem.sgpa.toFixed(2)}`, text: `${top} of ${sem.subjects.length} subject${sem.subjects.length > 1 ? 's' : ''} graded O. Full list on the left.` });
    } else if (Math.abs(sNow - 4) < 0.2 && pickProp(stations[4].pickables, 'trophy') >= 0) {
      const cup = trophies[pickProp(stations[4].pickables, 'trophy')];
      audio.cheer();
      volley();
      showcase.openHackathon(cup.title);
    } else if (sNow < LAST - 0.1) {
      if (ray.intersectObject(hero.root, true).length) {
        hop = 1.6; cheer = Math.max(cheer, 0.6); audio.cheer();
        $('#commentary').textContent = SHOUTS[shout++ % SHOUTS.length];
      }
    }
  });

  // ---------- size & quality ----------
  let width = 0, height = 0, narrow = false;
  let sized = '';
  function resize() {
    width = canvas.clientWidth || window.innerWidth; height = canvas.clientHeight || window.innerHeight;
    // a phone's address bar sliding away fires resize; reallocating then would stutter the scroll
    const size = `${width}x${height}@${ratio}:${window.innerWidth}`;
    if (size === sized) return;
    sized = size;
    narrow = window.innerWidth <= 820 && height > width; // sideways phones use the side-by-side layout
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    stadium.crowd.uScale.value = height * ratio * 0.42;
  }
  addEventListener('resize', resize);
  resize();

  // Drop resolution if frames are slow, raise it again when there is headroom.
  let frames = 0, spent = 0, drops = 0;
  function adapt(raw) {
    if (raw > 0.25) return; // tab was asleep
    spent += raw; frames++;
    if (spent < 1.5) return;
    const avg = spent / frames;
    if (avg > 0.024 && ratio > 0.8) { ratio = Math.max(0.8, ratio - 0.25); drops++; resize(); }
    else if (avg < 0.0175 && ratio < maxRatio && drops < 2) { ratio = Math.min(maxRatio, ratio + 0.15); resize(); }
    frames = 0; spent = 0;
  }

  // ---------- frame ----------
  let sNow = chapterProgress().s;
  let intro = reducedMotion ? 0 : 1, zoom = 0, photoEase = 0, reverse = 0;
  const introPos = vec(-17, 15, 24), introLook = vec(0, 2, -14);
  let idle = 0, still = 0, arrived = false;
  const told = new Set();
  let facing = 0, last = performance.now(), active = -1, t = 0;
  const camPos = vec(0, 0, 0), camLook = vec(0, 0, 0), heroPos = shots[0].player.clone(), prev = heroPos.clone();
  const tmp = vec(0, 0, 0), ballPos = vec(0, 0, 0), stand = vec(0, 0, 0), UP = vec(0, 1, 0);

  function frame(now) {
    // the first frame can carry a timestamp older than our own clock: never step back
    const raw = Math.max(0, (now - last) / 1000);
    last = now;
    if (document.body.classList.contains('facts')) return;
    const dt = Math.min(raw, 0.05);
    t += dt;
    adapt(raw);
    checkSkipped();

    const { s: target, p } = chapterProgress();
    // long jumps (timeline clicks) glide instead of teleporting
    sNow = reducedMotion ? Math.round(target) : damp(sNow, target, 5, Math.min(raw, 0.25));
    if (Math.abs(sNow - target) < 0.001) sNow = target;
    sNow = clamp(sNow || 0, 0, shots.length - 1);

    const i = Math.min(shots.length - 1, Math.floor(sNow)), j = Math.min(shots.length - 1, i + 1);
    const f = smooth(sNow - i);
    const a = shots[i], b = shots[j];
    const near = Math.round(sNow);

    if (near !== active) {
      active = near;
      idle = 0;
      $("#tip").style.opacity = 0; // hover labels belong to the chapter just left
      canvas.classList.remove("pick", "aim");
      timeline.forEach((el, k) => el.classList.toggle('on', k === near));
      emit('chapter', near);
      $('#half').textContent = HALVES[near];
      $('#commentary').textContent = ''; // hushes the last line while he runs
      arrived = false;
    }
    // the new line waits until he is nearly there, a little short or a little past; a long jump
    // across the timeline stays quiet at the sections it only passes through
    if (!arrived && Math.abs(sNow - near) < 0.22 && Math.abs(target - near) < 0.3) {
      arrived = true;
      idle = 0;
      $('#commentary').textContent = LINES[near];
      if (!reducedMotion) animate($('#commentary'), { opacity: [0, 1] }, { duration: 0.4 });
    }
    $('#marker').style.cssText = `left:${(sNow / LAST) * 100}%;rotate:${sNow * 620}deg`;
    $('#timeline').style.setProperty('--p', sNow / LAST);
    $('#clock').textContent = `${String(Math.round((sNow / LAST) * 90)).padStart(2, '0')}'`;

    // camera
    camPos.lerpVectors(a.cam, b.cam, f);
    camLook.lerpVectors(a.look, b.look, f);
    camPos.y += Math.sin(Math.PI * f) * LIFT[i];
    const aspect = width / height;
    const back = narrow ? clamp(1.35 / Math.max(aspect, 0.4), 1.15, 1.75) : clamp(1.65 / aspect, 1, 1.3);
    camPos.sub(camLook).multiplyScalar(narrow ? back * THREE.MathUtils.lerp(a.wide ?? 1, b.wide ?? 1, f) : back).add(camLook);
    if (!coarse && !reducedMotion) { camPos.x += look.x * 0.45; camPos.y -= look.y * 0.25; }
    // follow the free-kick taker back from the goal
    const atGoal = clamp(1 - (LAST - sNow), 0, 1);
    setpiece.standOffset(stand).multiplyScalar(atGoal);
    camPos.x += stand.x * 1.1;
    camPos.z += stand.z * 0.8;
    camLook.x += stand.x * 0.65;
    camPos.y += stand.z * 0.12;
    // lean in while the kick is being taken
    const kick = setpiece.state;
    const live = near === LAST && (kick.state === 'flying' || (kick.state === 'result' && kick.time < 1.5));
    zoom = damp(zoom, live && !reducedMotion ? 1 : 0, 4, dt);
    if (zoom > 0.001) {
      camPos.lerp(tmp.set(0.2 + kick.aim.x * 0.2, 3, setpiece.goalZ + 11 + Math.max(0, stand.z)), zoom * 0.7);
      camLook.lerp(tmp.set(-0.2 + kick.aim.x * 0.3, 1.1, setpiece.goalZ), zoom * 0.7);
    }
    // after a goal, swing round to the goal side to watch him celebrate
    const cut = setpiece.scored() && kick.time > 0.55 && kick.time < 2.7 && !reducedMotion ? 1 : 0;
    reverse = damp(reverse, cut, cut ? 3.4 : 4.5, dt);
    if (reverse > 0.002) {
      const k = smooth(clamp(reverse, 0, 1));
      // travel in an arc, not through him
      camPos.lerp(tmp.set(heroPos.x + 1.3, 1.5, heroPos.z - 4.6), k);
      camPos.x += Math.sin(k * Math.PI) * 5.5;
      camLook.lerp(tmp.set(heroPos.x, 1.15, heroPos.z), k);
    }
    if (orbit.from === null) orbit.yaw = damp(orbit.yaw, 0, 2.2, dt);
    if (Math.abs(orbit.yaw) > 0.001) camPos.sub(camLook).applyAxisAngle(UP, orbit.yaw).add(camLook);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    const shift = THREE.MathUtils.lerp(a.shift, b.shift, f);
    // opening fly-in from the stands
    intro = sNow > 0.05 ? 0 : entered ? Math.max(0, intro - Math.min(raw, 0.05) / 4.2) : intro;
    if (intro > 0) {
      const k = intro * intro * intro;
      camPos.lerp(introPos, k);
      camLook.lerp(introLook, k);
      camera.position.copy(camPos);
      camera.lookAt(camLook);
    }
    photoEase = damp(photoEase, photoMode ? 1 : 0, 5, dt);
    // move the subject out from behind the text panel
    // at the goal a phone frames higher still, and a sideways one a little, so the ball clears the controls under it
    camera.setViewOffset(width, height, narrow ? 0 : -width * shift * (1 - photoEase), narrow ? height * ((aspect > 0.7 ? 0.17 : 0.21) + 0.07 * atGoal) * (1 - photoEase) : height <= 500 ? height * 0.1 * atGoal * (1 - photoEase) : 0, width, height);
    // the key light and its shadow travel with the action
    stadium.lights.key.target.position.set(camLook.x, 0, camLook.z);
    stadium.lights.key.position.set(camLook.x + 7, 15, camLook.z + 9);
    stadium.dome.position.copy(camera.position);
    stadium.skyline.position.set(camera.position.x * 0.9, 0, camera.position.z - 150);

    // the run
    prev.copy(heroPos);
    heroPos.lerpVectors(a.player, b.player, f).add(stand);
    if (near === LAST) heroPos.add(setpiece.celebration(tmp));
    const dx = heroPos.x - prev.x, dz = heroPos.z - prev.z;
    const speed = Math.hypot(dx, dz) / Math.max(dt, 0.001);
    const running = speed > 0.8;
    const want = cut ? Math.PI - 0.27 : running ? Math.atan2(dx, dz) : shots[near].face;
    facing += Math.atan2(Math.sin(want - facing), Math.cos(want - facing)) * Math.min(1, dt * 9);
    hero.root.position.copy(heroPos);
    spot.position.set(heroPos.x + 1.1, heroPos.y + 2.5, heroPos.z + 1.7);
    spot.intensity = 11 * clamp(1 - sNow * 1.5, 0, 1);

    hero.root.scale.setScalar(1 + 0.55 * Math.max(0, 1 - Math.abs(sNow - 3))); // readable from the high squad camera
    // a roulette spin as he passes each gate
    const through = (sNow % 1 - 0.56) / 0.2;
    const spin = running && !reducedMotion && through > 0 && through < 1 ? smooth(through) * Math.PI * 2 : 0;
    hero.root.rotation.y = facing + spin;

    let pose = shots[near].pose;
    if (near === LAST) pose = setpiece.pose() ?? pose;
    hop = Math.max(0, hop - dt);
    // left alone for a while, he finds something to do
    still = running || near === LAST || pose === 'juggle' || near === 3 || near === 4 ? 0 : still + dt;
    if (still > 9 && still < 11.6 && !reducedMotion) pose = ['look', 'stretch', 'clap'][Math.floor(t / 9) % 3];
    else if (still >= 11.6) still = 0;
    if (hop > 0 && !running) pose = 'wave';
    // a photo pose never interrupts a kick or its celebration
    if (posing.time > 0 && !running && !(near === LAST && setpiece.pose())) pose = posing.name;
    posing.time = Math.max(0, posing.time - dt);
    const celebrating = near === LAST && setpiece.scored();
    hero.update(dt, t, pose, celebrating && pose === 'slide' ? 0 : speed, pose === 'strike' ? 20 : 9);
    idle += dt;
    // left alone, he offers one tip for this chapter and then lets it be
    if (arrived && idle > 9 && !told.has(near)) {
      told.add(near);
      $('#commentary').textContent = near === 1 && coarse ? 'Tap Crowd and watch the stands respond.' : MORE[near];
    }
    hero.armband.visible = sNow > 0.75;

    // trophy in his hands
    const lifting = !running && near === 4;
    heldCup.visible = Math.abs(sNow - 4) < 0.3;
    if (heldCup.visible) {
      hero.root.updateMatrixWorld(true);
      hero.hands[0].getWorldPosition(heldCup.position);
      hero.hands[1].getWorldPosition(tmp);
      heldCup.position.add(tmp).multiplyScalar(0.5);
      heldCup.position.y -= lifting ? 0.06 : 0;
      heldCup.rotation.y = t;
    }

    // the ball
    const sin = Math.sin(facing), cos = Math.cos(facing);
    const local = (side, forward, y) => ballPos.set(heroPos.x + cos * side + sin * forward, y, heroPos.z - sin * side + cos * forward);
    // once a kick is on, the ball belongs to the shot, even if the camera is still settling
    if (near === LAST && (!running || celebrating || setpiece.state.state !== 'ready')) {
      setpiece.ball(ballPos, dt, ball.rotation);
    } else if (running) {
      // step-overs: the ball shifts side to side ahead of him, or stays tight in a spin
      local(spin ? Math.sin(spin) * 0.3 : Math.sin(t * 9) * 0.22, spin ? Math.cos(spin) * 0.45 : 0.75 + Math.sin(t * 7) * 0.18, 0.17);
      ball.rotation.x += dz * -5.5; ball.rotation.z += dx * -5.5;
    } else if (pose === 'juggle') {
      const u = bounce() - Math.floor(bounce());
      local(-0.1, 0.48, heroPos.y + 0.42 + Math.sin(u * Math.PI) * 0.5);
      ball.rotation.x += dt * 5; ball.rotation.y += dt * 2;
    } else {
      // set down beside him rather than snapping there
      local(-0.42, 0.25, heroPos.y + 0.17);
      if (ball.position.distanceToSquared(ballPos) < 4) ballPos.lerpVectors(ball.position, ballPos, 1 - Math.exp(-9 * dt));
    }
    route.opacity = damp(route.opacity, running ? 0.55 : 0, 5, dt);
    route.visible = route.opacity > 0.01;
    ball.position.copy(ballPos);
    ball.visible = ballShadow.visible = Math.abs(sNow - 3) > 0.35;
    ballShadow.position.set(ballPos.x, heroPos.y + 0.014, ballPos.z);

    // keeper, wall and targets
    keeper.root.visible = sNow > LAST - 1.5;
    setpiece.update(dt, t, sNow > LAST - 0.6);
    if (sNow > LAST - 1.5 && sNow <= LAST - 0.6) keeper.update(dt, t + 3, 'keeper', 0, 14);
    stepConfetti(dt, t);

    // only animate the props that can be seen
    stations.forEach((st, k) => {
      const d = Math.abs(sNow - k);
      st.group.visible = k >= Math.floor(sNow + 0.02) && k <= Math.ceil(sNow - 0.02);
      if (d < 1.1) st.update?.(dt, t, k === near ? p : 0, 1 - Math.min(1, d), camera);
    });

    life.update(dt, t, sNow);
    // chapter gates only show while he is running through them
    stadium.gates.forEach((gate, k) => { gate.visible = sNow > k + 0.04 && sNow < k + 0.96; });

    cheer = Math.max(0, cheer - dt * 0.35);
    atmosphere.update(t, camLook);
    spectacle.update(dt, t, camLook, cheer, near === LAST && setpiece.state.state === 'flying' && !reducedMotion ? ball.position : null);
    scenery.gate.position.y = -8 * smooth(clamp((sNow - 2.04) / 0.16, 0, 1));
    document.body.classList.toggle('between', Math.abs(sNow - near) > 0.04);
    if (sNow > LAST - 1) scenery.update(dt, setpiece.scored() && !reducedMotion);
    if (wave >= 0) {
      wave += dt / 4.5;
      if (wave > 1) wave = -1;
    }
    // the wave starts beside him and rolls away down the ground
    stadium.crowd.uWave.value = wave < 0 ? 999 : camLook.z + 14 - wave * 95;
    if (!reducedMotion) stadium.boards.offset.x = (t * 0.035) % 1;
    motes.uTime.value = t;
    motes.uCentre.value.copy(camLook);
    if (near === 4 && !reducedMotion && (fireworkIn -= dt) < 0) { volley(); fireworkIn = 0.8 + Math.random(); }
    fireworks.update(dt);
    stadium.crowd.uTime.value = t;
    stadium.crowd.uCheer.value = reducedMotion ? 0 : cheer;
    show.update(dt, t, reducedMotion ? 0 : cheer, height * ratio * 0.42, running && ball.visible && !reducedMotion ? ball.position : null);
    // the camera feels the goal go in; the next frame puts it back
    if (shake > 0) {
      shake = Math.max(0, shake - dt);
      camera.position.x += (Math.random() - 0.5) * shake * 0.3;
      camera.position.y += (Math.random() - 0.5) * shake * 0.3;
    }
    // behind a sheet of text a phone only needs an occasional frame: the rest goes to scrolling
    if (!coarse || !document.body.classList.contains('reading') || ++skipped % 3 === 0) renderer.render(scene, camera);
  }
  let skipped = 0;
  renderer.setAnimationLoop(frame);

  return { hoverCard };
}
