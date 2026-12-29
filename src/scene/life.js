// The trophy room on a winners' night: spotlights, glinting silver and ticker tape.
import * as THREE from 'three';
import { glow, clamp } from './util.js';

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };

// ---------- 4 · the trophy room ----------
// where the five cups stand, as laid out in stations.js
const PODIUMS = [[0, -2.6, 1.55], [-2.05, -2.0, 1.15], [2.05, -2.0, 0.95], [-3.45, -1.1, 0.75], [3.45, -1.1, 0.65]];

function trophyRoom(parent, coarse) {
  // a spotlight on each cup, soft at the edges and fading towards the floor
  const beamShape = new THREE.CylinderGeometry(0.12, 0.85, 6, 24, 1, true).translate(0, 3, 0);
  const beams = PODIUMS.map(([x, z, h], i) => {
    const beam = new THREE.Mesh(beamShape, new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(i % 2 ? 0x8fb4ff : 0xffdc8a) }, uPower: { value: 0 } }, ...additive,
      vertexShader: `varying float vH, vFace;
        void main(){
          vH = uv.y;
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          vFace = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uColor; uniform float uPower; varying float vH, vFace;
        void main(){
          gl_FragColor = vec4(uColor, uPower * (.05 + .24 * vH) * (1. - smoothstep(.75, 1., vH)) * pow(vFace, 2.));
          #include <colorspace_fragment>
        }`,
    }));
    beam.position.set(x, h, z);
    parent.add(beam);
    return beam;
  });

  // glints that wink on and off round the silverware
  const glints = Array.from({ length: coarse ? 10 : 20 }, (_, i) => {
    const [x, z, h] = PODIUMS[i % PODIUMS.length];
    const s = glow(0xffffff, 0.3, 0);
    s.position.set(x + Math.sin(i * 7.3) * 0.38, h + 0.35 + ((i * 0.29) % 0.75), z + 0.42);
    parent.add(s);
    return s;
  });

  // gold ticker tape, falling for as long as anyone stays
  const COUNT = coarse ? 70 : 170;
  const tape = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.055, 0.12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), COUNT);
  const colors = ['#ffc93c', '#ffe9a8', '#d9971f', '#ffffff'].map((c) => new THREE.Color(c));
  const bits = Array.from({ length: COUNT }, (_, i) => {
    tape.setColorAt(i, colors[i % colors.length]);
    return { x: (Math.random() - 0.5) * 11, y: Math.random() * 6.5, z: -4.5 + Math.random() * 6, speed: 0.35 + Math.random() * 0.55, seed: Math.random() * 6 };
  });
  tape.frustumCulled = false;
  parent.add(tape);
  const dummy = new THREE.Object3D();

  return (dt, t, near) => {
    beams.forEach((b, i) => {
      // they come up one after another as he arrives
      b.material.uniforms.uPower.value = clamp((near - 0.35 - i * 0.07) * 3.5, 0, 1);
      b.rotation.z = Math.sin(t * 0.6 + i * 1.7) * 0.05;
    });
    glints.forEach((s, i) => {
      const flare = Math.max(0, Math.sin(t * (1.6 + (i % 5) * 0.23) + i * 2.4)) ** 8;
      s.material.opacity = flare * near;
      s.scale.setScalar(0.12 + flare * 0.3);
    });
    bits.forEach((b, i) => {
      b.y -= b.speed * dt;
      if (b.y < 0.03) b.y += 6.5;
      dummy.position.set(b.x + Math.sin(t * 1.3 + b.seed) * 0.25, b.y, b.z);
      dummy.rotation.set(t * 2.2 + b.seed, t * 1.7 + b.seed * 2, b.seed);
      dummy.updateMatrix();
      tape.setMatrixAt(i, dummy.matrix);
    });
    tape.instanceMatrix.needsUpdate = true;
  };
}

// still: the visitor asked for less motion, so the sets stay as they were
export function createLife(stations, { coarse, still }) {
  if (still) return { update() {} };
  const celebrate = trophyRoom(stations[4].group, coarse);
  return {
    update(dt, t, sNow) {
      const near = 1 - Math.abs(sNow - 4);
      if (near > 0) celebrate(dt, t, near);
    },
  };
}
