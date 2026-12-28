// Matchday spectacle: an airship towing a banner, flags in the stands and a
// comet tail behind shots.
import * as THREE from 'three';
import { canvasTexture, fitText, glow, lambert, basic, mesh, DISPLAY } from './util.js';
import { SPACING } from './stadium.js';

function airship(scene) {
  const ship = new THREE.Group();
  const hull = mesh(new THREE.SphereGeometry(1, 28, 18), lambert(0xdfe6fa, { emissive: 0x2a3560 }), ship);
  hull.scale.set(4.2, 1.45, 1.45);
  const band = mesh(new THREE.TorusGeometry(1.43, 0.1, 8, 36), basic(0xa8123e), ship, 0, 0, 0);
  band.rotation.y = Math.PI / 2;
  band.scale.setScalar(0.99);
  mesh(new THREE.BoxGeometry(1.4, 0.45, 0.7), lambert(0x1d2a55), ship, 0.2, -1.55, 0);
  for (const [y, z] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) {
    mesh(new THREE.BoxGeometry(1.1, y ? 1 : 0.1, z ? 1 : 0.1), lambert(0x0a4da2, { emissive: 0x041430 }), ship, -3.8, y * 0.8, z * 0.8);
  }
  const lamp = glow(0xff5d73, 1.6, 0.8);
  lamp.position.set(4.3, 0, 0);
  ship.add(lamp);
  const banner = canvasTexture(1024, 160, (g, w, h) => {
    g.fillStyle = '#ffcb2f'; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#10152b';
    fitText(g, 'SIGN ARMAAN · OPEN TO INTERNSHIPS', w / 2, h / 2 + 5, w * 0.95, 92, DISPLAY);
  });
  const uniforms = { map: { value: banner }, uTime: { value: 0 } };
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.56, 50, 4), new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: `uniform float uTime; varying vec2 vUv;
      void main(){
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 1.1 - uTime * 4.) * .28 * (1. - uv.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv;
      void main(){
        // read the right way round from either side
        vec2 uv = gl_FrontFacing ? vUv : vec2(1. - vUv.x, vUv.y);
        gl_FragColor = texture2D(map, uv);
        #include <colorspace_fragment>
      }`,
  }));
  cloth.position.set(-10.4, -0.3, 0);
  ship.add(cloth);
  for (const y of [0.45, -1.05]) mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 4), basic(0x8ea2d8), ship, -4.6, y * 0.6, 0).rotation.z = Math.PI / 2 - y * 0.35;
  ship.scale.setScalar(0.85);
  scene.add(ship);
  return { ship, uniforms };
}

function flags(scene, count) {
  const geo = new THREE.PlaneGeometry(1.3, 0.85, 10, 3);
  geo.translate(0.65, 0, 0);
  const uniforms = { uTime: { value: 0 }, uCheer: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: `uniform float uTime, uCheer; attribute vec3 tint; varying vec3 vC; varying float vU;
      void main(){
        vec3 p = position;
        float seed = instanceMatrix[3].z;
        float speed = 4. + uCheer * 5.;
        p.z += sin(p.x * 4. - uTime * speed + seed) * .2 * p.x;
        p.y += sin(uTime * 2.3 + seed) * .12 * p.x;
        vC = tint * (.75 + .25 * sin(p.x * 4. - uTime * speed + seed)); vU = uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.);
      }`,
    fragmentShader: 'varying vec3 vC; varying float vU; void main(){ gl_FragColor = vec4(vC * (vU > .36 && vU < .64 ? 1.45 : 1.), 1.); }',
  });
  const cloths = new THREE.InstancedMesh(geo, mat, count);
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 2, 5), lambert(0x9aa6c8), count);
  const tints = new Float32Array(count * 3);
  const palette = [0xa8123e, 0x0a4da2, 0xffcb2f, 0xe9edf8].map((c) => new THREE.Color(c));
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const row = 1 + ((i * 3) % 6);
    const x = side * (24.5 + row * 1.35);
    const y = 1.1 + row * 1.64 * 0.5 + 1.4;
    const z = 24 - (i / count) * (7 * SPACING + 40) - Math.random() * 6;
    dummy.position.set(x, y, z);
    dummy.rotation.y = -side * 1.1;
    dummy.updateMatrix();
    cloths.setMatrixAt(i, dummy.matrix);
    palette[i % palette.length].toArray(tints, i * 3);
    dummy.position.y = y - 0.6;
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
  }
  geo.setAttribute('tint', new THREE.InstancedBufferAttribute(tints, 3));
  cloths.frustumCulled = poles.frustumCulled = false;
  scene.add(cloths, poles);
  return uniforms;
}

// searchlights sweeping the sky from behind the ground
function searchlights(scene, count) {
  const geo = new THREE.CylinderGeometry(5.5, 0.35, 90, 24, 1, true);
  geo.translate(0, 45, 0);
  const rig = new THREE.Group();
  const beams = Array.from({ length: count }, (_, i) => {
    const beam = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color([0x6f9bff, 0xffc93c, 0xff5d8a][i % 3]) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `varying float vH, vFace;
        void main(){
          vH = uv.y;
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          vFace = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uColor; varying float vH, vFace;
        void main(){
          gl_FragColor = vec4(uColor, pow(1. - vH, 1.3) * pow(vFace, 2.) * .3);
          #include <colorspace_fragment>
        }`,
    }));
    beam.position.x = (i - (count - 1) / 2) * (150 / count);
    beam.frustumCulled = false;
    rig.add(beam);
    return beam;
  });
  scene.add(rig);
  return (t, z) => {
    rig.position.z = z - 100;
    beams.forEach((beam, i) => {
      beam.rotation.z = Math.sin(t * (0.22 + (i % 3) * 0.07) + i * 1.9) * 0.55;
      beam.rotation.x = Math.sin(t * 0.17 + i) * 0.18;
    });
  };
}

export function createSpectacle(scene, coarse) {
  const sweep = searchlights(scene, coarse ? 4 : 6);
  const { ship, uniforms: cloth } = airship(scene);
  const fans = flags(scene, coarse ? 26 : 54);
  const tail = Array.from({ length: 10 }, (_, i) => {
    const s = glow(i < 4 ? 0xffffff : 0xffd25e, 0.55 - i * 0.035, 0);
    scene.add(s);
    return s;
  });
  const trail = [];
  return {
    // focus: where the camera looks; shot: the ball while it is in the air
    update(dt, t, focus, cheer, shot) {
      sweep(t, focus.z);
      cloth.uTime.value = t;
      fans.uTime.value = t;
      fans.uCheer.value = cheer;
      // a slow lap across the sky, well ahead of the camera
      const x = ((t * 1.6 + 46) % 92) - 46;
      ship.position.set(x, 13.2 + Math.sin(t * 0.5) * 0.5, focus.z - 54);
      if (shot) trail.unshift(shot.clone());
      else if (trail.length) trail.pop();
      if (trail.length > tail.length) trail.length = tail.length;
      tail.forEach((s, i) => {
        const p = trail[i];
        s.material.opacity = p && i < trail.length ? 0.75 * (1 - i / tail.length) : 0;
        if (p) s.position.copy(p);
      });
    },
  };
}
