// Effects that answer what the visitor does: camera flashes in the stands, flame
// jets for a goal, a gold trail off his boot and a ripple under a clean touch.
import * as THREE from 'three';
import { glow, clamp } from './util.js';
import { SPACING } from './stadium.js';

// phones and cameras going off all round the ground, far more of them on a big moment
function flashbulbs(scene, count) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1, row = Math.random() * 7;
    pos.set([side * (24 + row * 1.35), 1.9 + row * 0.82, 24 - Math.random() * (7 * SPACING + 46)], i * 3);
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const uniforms = { uTime: { value: 0 }, uCheer: { value: 0 }, uScale: { value: 500 } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float seed; uniform float uTime, uCheer, uScale; varying float vA;
      void main(){
        // each bulb keeps its own clock and is lit for a sliver of it
        float beat = fract(uTime * (.11 + seed * .17) + seed * 37.);
        float width = .012 + uCheer * step(.4, fract(seed * 13.)) * .09;
        float lit = step(beat, width);
        vA = lit * (1. - beat / width * .6);
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        gl_PointSize = lit * clamp(uScale * .75 / -mv.z, 3., 26.);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vA;
      void main(){
        vec2 p = gl_PointCoord - .5;
        float core = 1. - smoothstep(.05, .5, length(p));
        float star = max(0., 1. - abs(p.x) * 14.) * (1. - abs(p.y) * 2.) + max(0., 1. - abs(p.y) * 14.) * (1. - abs(p.x) * 2.);
        gl_FragColor = vec4(.9, .95, 1., vA * clamp(core * core + star * .6, 0., 1.));
      }`,
  }));
  points.frustumCulled = false;
  scene.add(points);
  return { uniforms, points };
}

// a pool of glowing dots; adding light means a dot fades out just by darkening
function particles(scene, count, size) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3), base = new Float32Array(count * 3);
  const age = new Float32Array(count).fill(1), span = new Float32Array(count).fill(1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    size, map: glow(0xffffff, 1).material.map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);
  let next = 0;
  return {
    spawn(x, y, z, vx, vy, vz, color, life) {
      const i = next++ % count, k = i * 3;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      vel[k] = vx; vel[k + 1] = vy; vel[k + 2] = vz;
      color.toArray(base, k);
      age[i] = 0; span[i] = life;
      points.visible = true;
    },
    step(dt, gravity) {
      if (!points.visible) return;
      let alive = false;
      for (let i = 0; i < count; i++) {
        const k = i * 3;
        age[i] += dt;
        const left = clamp(1 - age[i] / span[i], 0, 1);
        if (left) alive = true;
        vel[k + 1] -= gravity * dt;
        pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
        col[k] = base[k] * left; col[k + 1] = base[k + 1] * left; col[k + 2] = base[k + 2] * left;
      }
      points.visible = alive;
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    },
  };
}

// jets: x, z of each flame pot
export function createShow(scene, { coarse, still, jets }) {
  const { uniforms: bulbs, points: flashes } = flashbulbs(scene, coarse ? 220 : 520);
  flashes.visible = !still; // flashing lights are movement too
  const flames = particles(scene, coarse ? 320 : 760, 1.05);
  const sparks = particles(scene, coarse ? 50 : 90, 0.3);
  const hot = [0xfff1b0, 0xffc93c, 0xff7a2f].map((c) => new THREE.Color(c));
  const gold = [0xffc93c, 0xffe9a8].map((c) => new THREE.Color(c));
  const rings = Array.from({ length: 3 }, () => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48),
      new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    scene.add(ring);
    return { ring, age: 1 };
  });
  let burn = 0, owed = 0, trailOwed = 0, nextRing = 0;

  return {
    pyro(seconds = 1.2) { burn = seconds; },
    ripple(x, z, big = 1) {
      const r = rings[nextRing++ % rings.length];
      Object.assign(r, { age: 0, big });
      r.ring.position.set(x, 0.03, z);
      r.ring.visible = true;
    },
    // trail: the ball's position while he is dribbling, otherwise null
    update(dt, t, cheer, scale, trail) {
      bulbs.uTime.value = t;
      bulbs.uCheer.value = cheer;
      bulbs.uScale.value = scale;

      if (burn > 0) {
        burn -= dt;
        owed += dt * (coarse ? 55 : 130); // flames a second from each pot
        for (; owed >= 1; owed--) {
          for (const [x, z] of jets) {
            flames.spawn(x + (Math.random() - 0.5) * 0.25, 0.15, z, (Math.random() - 0.5) * 0.9, 9 + Math.random() * 4, (Math.random() - 0.5) * 0.9,
              hot[(Math.random() * 3) | 0], 0.45 + Math.random() * 0.3);
          }
        }
      }
      flames.step(dt, 7);

      if (trail) {
        trailOwed += dt * 45;
        for (; trailOwed >= 1; trailOwed--) {
          sparks.spawn(trail.x + (Math.random() - 0.5) * 0.2, trail.y + (Math.random() - 0.3) * 0.2, trail.z + (Math.random() - 0.5) * 0.2,
            (Math.random() - 0.5) * 0.7, 0.4 + Math.random() * 0.8, (Math.random() - 0.5) * 0.7, gold[(Math.random() * 2) | 0], 0.5 + Math.random() * 0.4);
        }
      }
      sparks.step(dt, 1.6);

      for (const r of rings) {
        if (!r.ring.visible) continue;
        r.age += dt / 0.7;
        r.ring.scale.setScalar(0.2 + r.age * 1.5 * r.big);
        r.ring.material.opacity = Math.max(0, 1 - r.age) * 0.9;
        if (r.age >= 1) r.ring.visible = false;
      }
    },
  };
}
