// The night stadium that holds every chapter: sky, pitch, stands, crowd, floodlights.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, textPlane, fitText, glow, lambert, basic, mesh, DISPLAY } from './util.js';

export const SPACING = 36;
const START = 34;
const END = -7 * SPACING - 34;
const LENGTH = START - END;
const MID = (START + END) / 2;

function sky() {
  const group = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(180, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uLow: { value: new THREE.Color(0x14203f) }, uHigh: { value: new THREE.Color(0x03040b) }, uGlow: { value: new THREE.Color(0x1f1233) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 vP; uniform vec3 uLow, uHigh, uGlow;
        void main(){
          float h = normalize(vP).y;
          vec3 c = mix(uLow, uHigh, smoothstep(0., .5, h));
          c += uGlow * pow(1. - abs(h), 6.);
          gl_FragColor = vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  group.add(dome);
  const n = 600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, y = 0.12 + Math.random() * 0.85, r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * r * 170, y * 170, Math.sin(a) * r * 170], i * 3);
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  group.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xcfd9ff, size: 1.4, sizeAttenuation: false, fog: false })));
  const moon = mesh(new THREE.CircleGeometry(5, 32), basic(0xf3efdc, { fog: false }), group, -55, 62, -140);
  moon.lookAt(0, 0, 0);
  const halo = glow(0x8ea2ff, 34, 0.35);
  halo.material.fog = false;
  halo.position.copy(moon.position);
  group.add(halo);
  return group;
}

function pitch(scene) {
  // mown bands with blades leaning each way, so the stripes catch the light
  const stripes = canvasTexture(512, 1024, (g, w, h) => {
    g.fillStyle = '#1a7a3f'; g.fillRect(0, 0, w, h / 2);
    g.fillStyle = '#125e30'; g.fillRect(0, h / 2, w, h / 2);
    for (let i = 0; i < 26000; i++) {
      const y = Math.random() * h, light = y < h / 2;
      const shade = Math.random();
      g.strokeStyle = shade > 0.5 ? `rgba(150,225,140,${light ? 0.13 : 0.08})` : 'rgba(0,28,10,.15)';
      g.lineWidth = 1 + Math.random();
      const x = Math.random() * w;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 5, y + (light ? -1 : 1) * (4 + Math.random() * 9)); g.stroke();
    }
  });
  stripes.anisotropy = 12;
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping;
  stripes.repeat.set(6, LENGTH / 8);
  const grass = mesh(new THREE.PlaneGeometry(48, LENGTH), lambert(0xffffff, { map: stripes }), scene, 0, 0, MID);
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  mesh(new THREE.PlaneGeometry(240, LENGTH + 120), lambert(0x070b16), scene, 0, -0.05, MID).rotation.x = -Math.PI / 2;

  const lines = [];
  const bar = (w, d, x, z) => {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    g.translate(x, 0.006, z);
    lines.push(g);
  };
  const ring = (r, z) => {
    const g = new THREE.RingGeometry(r - 0.06, r + 0.06, 64);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.006, z);
    lines.push(g);
  };
  for (const s of [-1, 1]) bar(0.14, LENGTH - 8, s * 18, MID);
  bar(36, 0.14, 0, START - 4);
  bar(36, 0.14, 0, END + 4);
  for (let i = 0; i <= 6; i += 2) { ring(5, -i * SPACING); bar(36, 0.1, 0, -i * SPACING); }
  mesh(mergeGeometries(lines), basic(0xbfe8cc, { transparent: true, opacity: 0.6, depthWrite: false }), scene);
}

function stands(scene) {
  const steps = [];
  const heads = [], colors = [], seeds = [];
  const palette = ['#ffc93c', '#3d7bff', '#e8ecf6', '#ff5d73', '#2ee6a6', '#56607e', '#56607e', '#3a4260'].map((c) => new THREE.Color(c));
  for (const side of [-1, 1]) {
    for (let row = 0; row < 8; row++) {
      const x = side * (24.5 + row * 1.35), y = 0.55 + row * 0.82;
      const g = new THREE.BoxGeometry(1.4, y * 2, LENGTH);
      g.translate(x, 0, MID);
      steps.push(g);
      const gap = matchMedia('(pointer: coarse)').matches ? 1.3 : 0.82;
      for (let z = END + 1; z < START; z += gap) {
        if (Math.random() < 0.18) continue;
        const c = palette[(Math.random() * palette.length) | 0];
        heads.push(x - side * 0.2 + (Math.random() - 0.5) * 0.3, y + 0.34 + Math.random() * 0.12, z + (Math.random() - 0.5) * 0.3);
        colors.push(c.r * 0.85, c.g * 0.85, c.b * 0.85);
        seeds.push(Math.random());
      }
    }
    mesh(new THREE.BoxGeometry(0.5, 1.3, LENGTH), lambert(0x1a2448), scene, side * 23.2, 0.65, MID);
    mesh(new THREE.BoxGeometry(5, 0.4, LENGTH), lambert(0x10172e), scene, side * 37, 11.2, MID);
    mesh(new THREE.BoxGeometry(0.18, 0.18, LENGTH), basic(0x4d7dff), scene, side * 34.5, 11, MID);
  }
  // the home end behind the last goal, dressed in the stripes of his shirt
  const kit = ['#1c62d1', '#c21a4b'].map((c) => new THREE.Color(c));
  const back = -7 * SPACING - 16;
  for (let row = 0; row < 6; row++) {
    const y = 0.5 + row * 0.52, z = back - row * 1.1;
    const g = new THREE.BoxGeometry(44, y * 2, 1.15);
    g.translate(0, 0, z);
    steps.push(g);
    for (let x = -21.6; x < 21.8; x += 0.58) {
      if (Math.random() < 0.08) continue;
      const c = Math.random() < 0.07 ? palette[0] : kit[Math.abs(Math.floor(x / 2.4)) % 2];
      heads.push(x + (Math.random() - 0.5) * 0.2, y + 0.32 + Math.random() * 0.1, z + 0.2);
      colors.push(c.r, c.g, c.b);
      seeds.push(Math.random());
    }
  }
  mesh(mergeGeometries(steps), lambert(0x131a33), scene);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(heads, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 1));
  const uniforms = { uTime: { value: 0 }, uCheer: { value: 0 }, uScale: { value: 500 }, uWave: { value: 999 } };
  const crowd = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, vertexColors: true,
    vertexShader: `attribute float seed; uniform float uTime, uCheer, uScale, uWave;
      varying vec3 vC; varying float vSeed, vArms, vDim, vLight;
      void main(){
        vec3 p = position;
        float rise = exp(-pow((p.z - uWave) / 3.2, 2.));
        p.y += sin(uTime*(2.+seed*3.) + seed*40.) * .05 + uCheer * abs(sin(uTime*7. + seed*30.)) * .45 + rise * 1.1;
        vec4 mv = modelViewMatrix * vec4(p,1.);
        // a few are always on their feet with their arms up; a roar or the wave lifts everyone
        float keen = step(.84, seed) * step(.2, sin(uTime*1.6 + seed*50.));
        float scarf = step(.5, seed) * step(seed, .57);
        vArms = max(max(keen, scarf), step(.25, max(uCheer * step(.25, fract(seed*7.3)), rise)));
        // phone torches and camera flashes
        float torch = step(.955, fract(seed*13.7)) * (.45 + .55*sin(uTime*2.3 + seed*90.));
        float flash = step(.9985, fract(seed*91.7 + floor(uTime*6.)*.137));
        vLight = max(torch, flash * 2.);
        vSeed = seed;
        vC = color * (1. + uCheer*.6 + rise*1.4);
        vDim = .3 + .7 * (1. - smoothstep(45., 150., -mv.z));
        gl_PointSize = min(uScale * 1.02 / -mv.z, 52.);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float uTime; varying vec3 vC; varying float vSeed, vArms, vDim, vLight;
      float limb(vec2 p, vec2 a, vec2 b){ vec2 pa = p-a, ba = b-a; return length(pa - ba*clamp(dot(pa,ba)/dot(ba,ba), 0., 1.)); }
      void main(){
        vec2 p = vec2(gl_PointCoord.x - .5, .5 - gl_PointCoord.y);
        // swaying from side to side, each in their own time
        p.x -= sin(uTime*(1.4 + vSeed) + vSeed*60.) * .06 * (p.y + .5);
        vec2 m = vec2(abs(p.x), p.y);
        float tone = fract(vSeed*5.9);
        vec3 skin = mix(vec3(.82,.57,.42), vec3(.36,.22,.15), tone);
        vec3 c = vec3(0.); float hit = 0.;
        if (length(vec2(max(m.x - .09, 0.), min(p.y + .09, 0.) * .0 + max(p.y + .09, 0.))) < .12 && p.y < .05) { c = vC * (.8 + .35*(p.y + .5)); hit = 1.; }
        vec2 hand = mix(vec2(.24,-.34), vec2(.29,.27), vArms);
        if (limb(m, vec2(.17,-.07), hand) < .055) { c = vC * .9; hit = 1.; }
        if (length(m - hand) < .065) { c = skin; hit = 1.; }
        float head = length(p - vec2(0., .14));
        if (head < .125) { c = p.y > .19 - tone*.02 ? vec3(.09,.06,.05) + tone*.08 : skin; hit = 1.; }
        if (vSeed > .5 && vSeed < .57 && m.x < .4 && abs(p.y - .32) < .065) {
          c = mod(floor(p.x*9. + 20.), 2.) < 1. ? vec3(.76,.07,.24) : vec3(1.,.79,.18); hit = 1.;
        }
        c *= vDim;
        if (vLight > 0.) {
          float d = length(p - vec2(.29,.36));
          float shine = smoothstep(.16, 0., d) * vLight;
          if (shine > .04) { c = mix(c, vec3(.95,.97,1.), min(shine*1.6, 1.)); hit = 1.; }
        }
        if (hit < .5) discard;
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  crowd.frustumCulled = false;
  scene.add(crowd);
  return uniforms;
}

// LED boards round the pitch, forever scrolling
function banners(scene) {
  const messages = [['ARMAAN KHAN · #10', '#ffc93c', '#10152b'], ['MATCHDAY', '#2450d8', '#ffffff'],
    ['BUILD · SHIP · REPEAT', '#a8123e', '#ffffff'], ['CHANDIGARH', '#0b1126', '#ffc93c'], ['AI / ML', '#2450d8', '#ffffff']];
  const tex = canvasTexture(2048, 96, (g, w, h) => {
    const cell = w / messages.length;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    messages.forEach(([text, back, ink], i) => {
      g.fillStyle = back; g.fillRect(i * cell, 0, cell + 1, h);
      g.fillStyle = ink;
      fitText(g, text, i * cell + cell / 2, h / 2 + 3, cell * 0.86, h * 0.66, DISPLAY);
    });
    // the gaps between the diodes
    g.fillStyle = 'rgba(0,0,0,.28)';
    for (let x = 0; x < w; x += 5) g.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 1);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  const ribbon = (width, x, y, z, turn, height) => {
    const geo = new THREE.PlaneGeometry(width, height);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (width / 24));
    mesh(geo, basic(0xffffff, { map: tex }), scene, x, y, z).rotation.y = turn;
  };
  for (const side of [-1, 1]) ribbon(LENGTH, side * 22.92, 0.72, MID, -side * Math.PI / 2, 1.15);
  return tex;
}

function floodlights(scene) {
  const lampGeo = new THREE.PlaneGeometry(0.55, 0.55);
  const lampMat = basic(0xf4f7ff, { side: THREE.DoubleSide });
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, 16 * 12);
  const m = new THREE.Object3D();
  let n = 0;
  for (let k = 0; k < 8; k++) {
    const z = 4 - k * SPACING - 16;
    for (const side of [-1, 1]) {
      mesh(new THREE.CylinderGeometry(0.22, 0.34, 20, 6), lambert(0x3a456b), scene, side * 34, 10, z);
      for (let i = 0; i < 12; i++) {
        m.position.set(side * 34 - side * 0.3, 19.6 + Math.floor(i / 4) * 0.75, z - 1.2 + (i % 4) * 0.8);
        m.rotation.set(0, -side * Math.PI / 2, 0);
        m.updateMatrix();
        lamps.setMatrixAt(n++, m.matrix);
      }
      const g = glow(0x9db4ff, 13, 0.55);
      g.position.set(side * 33, 20.3, z);
      scene.add(g);
    }
  }
  scene.add(lamps);
}

// Chandigarh beyond the far end: the Shivalik hills, the city and the Open Hand.
// It travels with the camera, so it always sits on the horizon.
function horizon() {
  const group = new THREE.Group();
  const flat = (color) => basic(color, { fog: false });
  const ridge = (z, base, amp, color, seed) => {
    const s = new THREE.Shape();
    s.moveTo(-170, -4);
    for (let x = -170; x <= 170; x += 10) {
      s.lineTo(x, base + Math.sin(x * 0.037 + seed) * amp + Math.sin(x * 0.11 + seed * 2) * amp * 0.4);
    }
    s.lineTo(170, -4);
    mesh(new THREE.ShapeGeometry(s), flat(color), group, 0, 0, z);
  };
  ridge(-6, 13, 4, 0x121a3a, 1);
  ridge(-3, 8, 2.6, 0x0d1430, 4);

  const windows = [];
  for (let i = 0; i < 46; i++) {
    const x = -90 + i * 4 + Math.random() * 2, h = 2.5 + Math.random() * 6;
    mesh(new THREE.PlaneGeometry(2.6 + Math.random() * 1.4, h), flat(0x090f26), group, x, h / 2, -1);
    for (let k = 0; k < h; k++) {
      if (Math.random() < 0.45) windows.push(x - 0.8 + Math.random() * 1.6, 0.6 + k * 0.9, -0.8);
    }
  }
  const lights = new THREE.BufferGeometry();
  lights.setAttribute('position', new THREE.Float32BufferAttribute(windows, 3));
  group.add(new THREE.Points(lights, new THREE.PointsMaterial({ color: 0xffd98a, size: 1.8, sizeAttenuation: false, fog: false })));

  // the Open Hand, Chandigarh's emblem
  const h = new THREE.Shape();
  h.moveTo(-0.8, 0);
  h.bezierCurveTo(-3, 0.4, -4.4, 2, -5, 3.6);
  h.quadraticCurveTo(-7.4, 4.4, -8, 6.6);
  h.quadraticCurveTo(-5.4, 6.4, -3.8, 4.8);
  h.bezierCurveTo(-4.4, 7, -4, 9, -3, 9.8);
  h.quadraticCurveTo(-1.9, 9.4, -1.9, 6.4);
  h.bezierCurveTo(-1.8, 9, -1.4, 10.8, -0.4, 10.8);
  h.quadraticCurveTo(0.7, 10.6, 0.6, 6.6);
  h.bezierCurveTo(0.9, 8.8, 1.5, 10.2, 2.4, 10);
  h.quadraticCurveTo(3.3, 9.4, 2.8, 6);
  h.bezierCurveTo(3.4, 7.4, 4.2, 8.2, 4.9, 7.6);
  h.bezierCurveTo(5.2, 4.4, 3.4, 0.8, 0.8, 0);
  h.closePath();
  const hand = new THREE.Group();
  hand.position.set(58, 0, 0);
  hand.scale.setScalar(0.82);
  mesh(new THREE.ShapeGeometry(h), flat(0x46598f), hand, 0, 9.5, 0);
  mesh(new THREE.PlaneGeometry(1.1, 10), flat(0x3a4a7c), hand, 0, 4.8, -0.05);
  mesh(new THREE.PlaneGeometry(9, 1.6), flat(0x2c3a66), hand, 0, 8.4 - 7.6, 0.05);
  const halo = glow(0x6f8fff, 22, 0.14);
  halo.material.fog = false;
  halo.position.set(0, 15, -0.5);
  hand.add(halo);
  group.add(hand);
  return group;
}

// Gates between chapters that the camera runs through.
function gates(scene) {
  const labels = ['THE ACADEMY', 'FIRST HALF', 'THE SQUAD', 'TROPHY ROOM', 'CERTIFICATIONS', 'TRAINING GROUND', 'FINAL WHISTLE'];
  return labels.map((label, i) => {
    const gate = new THREE.Group();
    gate.position.z = -(i + 0.56) * SPACING;
    const post = basic(0x4d7dff);
    for (const side of [-1, 1]) {
      mesh(new THREE.BoxGeometry(0.16, 4.6, 0.16), post, gate, side * 6, 2.3, 0);
      const g = glow(0x4d7dff, 1.6, 0.8);
      g.position.set(side * 6, 4.6, 0);
      gate.add(g);
    }
    const sign = textPlane(12, 1.3, (g, w, h) => {
      g.fillStyle = 'rgba(10,16,40,.82)'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#4d7dff'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
      fitText(g, label, w / 2, h / 2 + 5, w * 0.8, h * 0.66);
    }, { res: 80, side: THREE.DoubleSide });
    sign.position.y = 5.25;
    gate.add(sign);
    scene.add(gate);
    return gate;
  });
}

export function createStadium(scene) {
  const dome = sky();
  const skyUniforms = dome.children[0].material.uniforms;
  dome.children[0].renderOrder = -2;
  scene.add(dome);
  const skyline = horizon();
  scene.add(skyline);
  pitch(scene);
  const crowd = stands(scene);
  const boards = banners(scene);
  floodlights(scene);
  const chapterGates = gates(scene);
  const hemi = new THREE.HemisphereLight(0xc3d4ff, 0x1d4a30, 1.5);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1dc, 2.1);
  key.position.set(5, 10, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -11;
  key.shadow.camera.right = key.shadow.camera.top = 11;
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 42;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 2;
  scene.add(key.target);
  const rim = new THREE.DirectionalLight(0x5d8bff, 1.7);
  rim.position.set(-8, 6, -7);
  scene.add(key, rim);
  return { boards, dome, sky: skyUniforms, lights: { hemi, key, rim }, skyline, crowd, gates: chapterGates };
}
