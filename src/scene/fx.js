// Atmosphere: floodlight beams, drifting motes and fireworks. All are one draw call each.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SPACING } from './stadium.js';

export function createBeams(scene) {
  const cones = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < 7; k++) {
    for (const side of [-1, 1]) {
      const top = new THREE.Vector3(side * 33, 20.2, 4 - k * SPACING - 16);
      const foot = new THREE.Vector3(side * 9, 0, top.z + 5);
      const dir = top.clone().sub(foot);
      const g = new THREE.ConeGeometry(5, dir.length(), 20, 1, true);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize()));
      g.translate((top.x + foot.x) / 2, (top.y + foot.y) / 2, (top.z + foot.z) / 2);
      cones.push(g);
    }
  }
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying float vA; varying float vD;
      void main(){ vA = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.); vD = -mv.z;
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; varying float vD;
      void main(){ float a = pow(vA, 2.2) * .085 * smoothstep(6., 22., vD) * (1. - smoothstep(60., 130., vD));
        gl_FragColor = vec4(.55, .68, 1., a); }`,
  });
  scene.add(new THREE.Mesh(mergeGeometries(cones), material));
}

export function createMotes(scene, count = 260) {
  const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) base.set([(Math.random() - 0.5) * 26, Math.random() * 9, (Math.random() - 0.5) * 26], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(base, 3));
  const uniforms = { uTime: { value: 0 }, uCentre: { value: new THREE.Vector3() } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime; uniform vec3 uCentre; varying float vA;
      void main(){
        vec3 p = position;
        p.y = mod(p.y + uTime * (.12 + fract(position.x) * .2), 9.);
        p.x += sin(uTime * .4 + position.z) * .5;
        vA = smoothstep(0., 1.5, p.y) * (1. - smoothstep(6., 9., p.y));
        vec4 mv = modelViewMatrix * vec4(p + vec3(uCentre.x, 0., uCentre.z), 1.);
        gl_PointSize = min(34. / -mv.z, 5.);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5);
      gl_FragColor = vec4(1., .9, .65, vA * .55 * (1. - smoothstep(.2, .5, d))); }`,
  }));
  points.frustumCulled = false;
  scene.add(points);
  return uniforms;
}

export function createFireworks(scene) {
  const BURSTS = 6, N = 90;
  const colors = ['#ffc93c', '#4d7dff', '#ff5d73', '#2ee6a6', '#c38bff', '#ffffff'];
  const pool = colors.map((color) => {
    const pos = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      color, size: 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    }));
    points.visible = false;
    points.frustumCulled = false;
    scene.add(points);
    return { points, pos, vel: new Float32Array(N * 3), age: 9 };
  });
  let next = 0;
  return {
    launch(x, y, z) {
      const b = pool[next++ % BURSTS];
      b.age = 0;
      b.points.visible = true;
      const speed = 3.5 + Math.random() * 2;
      for (let i = 0; i < N; i++) {
        const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
        const s = speed * (0.75 + Math.random() * 0.25);
        b.pos.set([x, y, z], i * 3);
        b.vel.set([Math.cos(a) * r * s, u * s, Math.sin(a) * r * s], i * 3);
      }
    },
    update(dt) {
      for (const b of pool) {
        if (!b.points.visible) continue;
        b.age += dt;
        const drag = 1 - 1.3 * dt;
        for (let i = 0; i < N * 3; i += 3) {
          b.vel[i] *= drag; b.vel[i + 1] = b.vel[i + 1] * drag - 1.6 * dt; b.vel[i + 2] *= drag;
          b.pos[i] += b.vel[i] * dt; b.pos[i + 1] += b.vel[i + 1] * dt; b.pos[i + 2] += b.vel[i + 2] * dt;
        }
        b.points.geometry.attributes.position.needsUpdate = true;
        b.points.material.opacity = Math.max(0, 1 - b.age / 1.8);
        if (b.age > 1.8) b.points.visible = false;
      }
    },
  };
}
