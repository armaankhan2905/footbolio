// Things that make the ground feel alive: tifo banners, the big screens,
// kick-off times and rain.
import * as THREE from 'three';
import { canvasTexture, fitText, lambert, mesh, glow, DISPLAY, BODY } from './util.js';
import { SPACING } from './stadium.js';
import { on, store } from '../extras/hub.js';

// ---------- giant cloth banners that ripple in the stands ----------
function tifo(scene, time, draw, x, z, side, size = 1, height = 6.4) {
  const tex = canvasTexture(1024, 512, draw);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, uTime: time },
    side: THREE.DoubleSide,
    vertexShader: `uniform float uTime; varying vec2 vUv; varying float vShade;
      void main(){
        vUv = uv;
        float w = sin(position.x * 1.4 + uTime * 2.2) * .22 + sin(position.y * 2.1 + uTime * 1.6) * .1;
        vShade = .85 + w * .5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0., 0., w), 1.);
      }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vShade;
      void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb * vShade, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(11, 5.5, 40, 16), mat);
  cloth.position.set(x, height, z);
  cloth.scale.setScalar(size);
  cloth.rotation.y = -side * (Math.PI / 2 - 0.45);
  scene.add(cloth);
}

const shirtBanner = (g, w, h) => {
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#a8123e' : '#0a4da2'; g.fillRect(i * (w / 10), 0, w / 10 + 1, h); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffcb2f';
  fitText(g, 'ARMAAN', w / 2, h * 0.2, w * 0.9, 150);
  fitText(g, '10', w / 2, h * 0.66, w * 0.6, 330);
};
// two-line chants, each one hung only once
const chant = (first, second, back = '#0b1126', ink = '#ffffff', accent = '#ffcb2f') => (g, w, h) => {
  g.fillStyle = back; g.fillRect(0, 0, w, h);
  g.strokeStyle = accent; g.lineWidth = 26; g.strokeRect(13, 13, w - 26, h - 26);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = ink; fitText(g, first, w / 2, h * 0.32, w * 0.85, 190);
  g.fillStyle = accent; fitText(g, second, w / 2, h * 0.7, w * 0.85, 200);
};

// ---------- big screens ----------
function screens(scene, count) {
  const canvas = document.createElement('canvas');
  canvas.width = 640; canvas.height = 360;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshBasicMaterial({ map: tex });
  const state = { goals: 0, taken: 0, points: 0, headline: 'MATCHDAY', sub: 'KICK OFF UNDER THE LIGHTS' };

  function draw() {
    g.fillStyle = '#070b1c'; g.fillRect(0, 0, 640, 360);
    g.fillStyle = '#ffc93c'; g.fillRect(0, 0, 640, 58);
    g.fillStyle = '#10152b'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `36px ${DISPLAY}`; g.fillText('ARMAAN KHAN  ·  #10', 320, 32);
    g.fillStyle = '#ffffff'; fitText(g, state.headline, 320, 150, 590, 112);
    g.fillStyle = '#8ea2d8'; fitText(g, state.sub, 320, 236, 590, 30, BODY, 700);
    g.fillStyle = '#17213f'; g.fillRect(0, 282, 640, 78);
    g.fillStyle = '#ffffff'; g.font = `34px ${DISPLAY}`;
    g.fillText(`GOALS ${state.goals}/${state.taken}     POINTS ${state.points}`, 320, 322);
    tex.needsUpdate = true;
  }
  draw();

  const spots = [[13.5, -25, -0.5], [12.5, -4.4 * SPACING, -0.5], [11.5, -7 * SPACING - 14, -0.4]];
  for (const [x, z, turn] of spots.slice(0, count)) {
    const stand = new THREE.Group();
    stand.position.set(x, 0, z);
    stand.rotation.y = turn;
    for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.12, 0.16, 3.4, 8), lambert(0x3a456b), stand, s * 1.9, 1.7, 0);
    mesh(new THREE.BoxGeometry(5.9, 3.5, 0.25), lambert(0x1a2448), stand, 0, 4.9, -0.14);
    mesh(new THREE.PlaneGeometry(5.6, 3.15), face, stand, 0, 4.9, 0);
    const shine = glow(0x4d7dff, 7, 0.2);
    shine.position.set(0, 4.9, -0.4);
    stand.add(shine);
    scene.add(stand);
  }

  const headlines = [
    ['MATCHDAY', 'KICK OFF UNDER THE LIGHTS'], ['HEAD BOY', '93% AND 85% IN THE BOARDS'], ['9.38 CGPA', 'CHITKARA UNIVERSITY'],
    ['STARTING XI', 'TEN PROJECTS, ONE CAPTAIN'], ['SILVERWARE', 'NINE HACKATHONS'], ['CERTIFIED', 'SEVEN BADGES'],
    ['TRAINING', '100+ LEETCODE REPS'], ['YOUR TURN', 'CAN YOU BEAT THE KEEPER?'],
  ];
  on('chapter', (i) => { [state.headline, state.sub] = headlines[i]; draw(); });
  on('score', (s) => {
    Object.assign(state, { goals: s.goals, taken: s.taken, points: s.points });
    state.headline = { goal: 'GOOOAL!', saved: 'SAVED!', wide: 'WIDE!', blocked: 'BLOCKED!' }[s.outcome];
    state.sub = s.outcome === 'goal' ? 'THE CROWD GOES WILD' : 'GO AGAIN';
    draw();
  });
}

// ---------- kick-off time and rain ----------
const TIMES = {
  night: { low: 0x14203f, high: 0x03040b, glow: 0x1f1233, fog: 0x0a1230, hemi: 1.25, key: 2.9, keyColor: 0xfff1dc },
  dusk: { low: 0xe0724a, high: 0x1c2a63, glow: 0x7a3a2a, fog: 0x4a2f45, hemi: 1.6, key: 3.3, keyColor: 0xffb070 },
  rain: { low: 0x28324a, high: 0x0b0e18, glow: 0x101422, fog: 0x1a2236, hemi: 1.3, key: 1.8, keyColor: 0xc6d6ff },
};

function makeRain(scene, time, count) {
  const pos = new Float32Array(count * 6);
  const end = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 30, y = Math.random() * 14, z = (Math.random() - 0.5) * 30;
    pos.set([x, y, z, x, y, z], i * 6);
    end.set([0, 1], i * 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('tail', new THREE.BufferAttribute(end, 1));
  const centre = { value: new THREE.Vector3() };
  const lines = new THREE.LineSegments(geo, new THREE.ShaderMaterial({
    uniforms: { uTime: time, uCentre: centre }, transparent: true, depthWrite: false,
    vertexShader: `attribute float tail; uniform float uTime; uniform vec3 uCentre;
      void main(){
        vec3 p = position;
        p.y = mod(p.y - uTime * 17., 14.) + tail * .5;
        p.x += tail * .06;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(uCentre.x, 0., uCentre.z), 1.);
      }`,
    fragmentShader: 'void main(){ gl_FragColor = vec4(.72, .82, 1., .34); }',
  }));
  lines.frustumCulled = false;
  lines.visible = false;
  scene.add(lines);
  return { lines, centre };
}

export function createAtmosphere(scene, stadium, coarse) {
  const time = { value: 0 };
  tifo(scene, time, shirtBanner, -24, -24, -1);
  tifo(scene, time, chant('CODE. KICK.', 'REPEAT.'), -24, -2.4 * SPACING, -1);
  tifo(scene, time, chant('SHIP IT', 'AND SCORE', '#a8123e'), 24, -3.55 * SPACING, 1);
  tifo(scene, time, chant('ALL HEART', 'ALL CODE'), -24, -5.45 * SPACING, -1);
  tifo(scene, time, chant('HIRE THE', 'NO. 10', '#0a4da2'), 24, -6.4 * SPACING, 1);
  // behind the last goal, small enough to sit between the panel and the goal's sign
  tifo(scene, time, chant('THE NEXT', 'BIG SIGNING', '#ffcb2f', '#10152b', '#a8123e'), -16.5, -7 * SPACING - 23, 0, 1.12, 6.6);
  screens(scene, coarse ? 2 : 3);
  const rain = makeRain(scene, time, coarse ? 500 : 1100);
  const buttons = [...document.querySelectorAll('[data-time]')];

  function set(name) {
    const c = TIMES[name];
    stadium.sky.uLow.value.set(c.low);
    stadium.sky.uHigh.value.set(c.high);
    stadium.sky.uGlow.value.set(c.glow);
    scene.fog.color.set(c.fog);
    stadium.lights.hemi.intensity = c.hemi;
    stadium.lights.key.intensity = c.key;
    stadium.lights.key.color.set(c.keyColor);
    rain.lines.visible = name === 'rain';
    buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.time === name));
    store.set('time', name);
  }
  buttons.forEach((b) => { b.onclick = () => set(b.dataset.time); });
  set(TIMES[store.get('time', 'night')] ? store.get('time', 'night') : 'night');

  return {
    update(t, focus) {
      time.value = t;
      rain.centre.value.copy(focus);
    },
  };
}
