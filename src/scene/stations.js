// One prop set per chapter. Each builder returns { group, update(dt, t, p) }.
import * as THREE from 'three';
import { textPlane, fitText, glow, lambert, basic, mesh, blobShadow, canvasTexture, damp, DISPLAY, BODY } from './util.js';
import { semesters, squad, trophies, skills, certificates } from '../data.js';
import { SPACING } from './stadium.js';

const centre = (i) => new THREE.Vector3(0, 0, -i * SPACING);

function group(i, scene) {
  const g = new THREE.Group();
  g.position.copy(centre(i));
  scene.add(g);
  return g;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function board(width, height, draw, res = 110) {
  const b = new THREE.Group();
  mesh(new THREE.BoxGeometry(width + 0.25, height + 0.25, 0.18), lambert(0x222c52), b, 0, 0, -0.11);
  b.add(textPlane(width, height, draw, { res }));
  return b;
}

// ---------- 0 · kick-off ----------
function kickoff(scene) {
  const g = group(0, scene);
  const spot = glow(0x7fa2ff, 6, 0.22);
  spot.position.set(0, 1.2, -0.8);
  g.add(spot);
  return { group: g };
}

// ---------- 1 · school: head boy and board results ----------
function school(scene) {
  const g = group(1, scene);
  // podium
  mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.28, 40), lambert(0x2450d8), g, 0, 0.14, 0);
  const rim = mesh(new THREE.TorusGeometry(1.17, 0.035, 8, 48), basic(0xffc93c), g, 0, 0.29, 0);
  rim.rotation.x = Math.PI / 2;
  // score board
  const score = board(3.3, 2.5, (c, w, h) => {
    c.fillStyle = '#0b1126'; c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.fillStyle = '#8ea2d8'; c.font = `700 ${h * 0.095}px ${BODY}`; c.fillText('BOARD EXAMINATIONS', w / 2, h * 0.19);
    [['93%', 'CLASS 10', 0.27], ['85%', 'CLASS 12', 0.73]].forEach(([mark, label, at]) => {
      c.fillStyle = '#ffc93c'; fitText(c, mark, w * at, h * 0.6, w * 0.38, h * 0.3);
      c.fillStyle = '#ffffff'; c.font = `700 ${h * 0.095}px ${BODY}`; c.fillText(label, w * at, h * 0.82);
    });
    c.fillStyle = '#2b3a6e'; c.fillRect(w / 2 - 2, h * 0.3, 4, h * 0.56);
  });
  score.position.set(2.3, 2.2, -1.8);
  score.rotation.y = -0.28;
  g.add(score);
  for (const x of [1.5, 3.4]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), lambert(0x3a456b), g, x, 0.45, -1.95);

  const badge = board(2.6, 1.1, (c, w, h) => {
    c.fillStyle = '#ffc93c'; c.fillRect(0, 0, w, h);
    c.textAlign = 'center'; c.fillStyle = '#10152b';
    fitText(c, '★ HEAD BOY ★', w / 2, h * 0.66, w * 0.9, h * 0.55);
    fitText(c, 'CLASS 10 · CAPTAIN OF THE SCHOOL', w / 2, h * 0.89, w * 0.92, h * 0.15, BODY, 700);
  });
  badge.position.set(0.1, 4.25, -2.4);
  
  g.add(badge);

  // floating stars
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.09 : 0.21;
    star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: false });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc93c, metalness: 0.9, roughness: 0.3, envMapIntensity: 1, emissive: 0x5a3c00 });
  const stars = Array.from({ length: 9 }, (_, i) => {
    const m = mesh(starGeo, gold, g, Math.cos(i * 0.7) * 3.2, 3.6 + Math.sin(i * 1.9) * 0.6, -3.6 + Math.sin(i) * 0.5);
    m.scale.setScalar(0.7 + (i % 3) * 0.25);
    return m;
  });
  return {
    group: g,
    update(dt, t) {
      stars.forEach((s, i) => { s.rotation.y = t * 0.9 + i; s.position.y += Math.sin(t * 1.4 + i) * dt * 0.08; });
    },
  };
}

// ---------- 2 · college: semester pillars ----------
function college(scene) {
  const g = group(2, scene);
  const colors = [0x3d7bff, 0x2ee6a6, 0xffc93c];
  const pillars = semesters.map((s, i) => {
    const x = [-2.3, 0, 2.3][i] + 0.6;
    const h = 0.55 + (s.sgpa - 8.5) * 1.45;
    const p = new THREE.Group();
    p.position.set(x, 0, -2.2);
    g.add(p);
    const bar = mesh(new THREE.BoxGeometry(1.35, 1, 1.35), lambert(colors[i], { emissive: colors[i], emissiveIntensity: 0.28 }), p);
    const cap = textPlane(1.8, 1, (c, w, hh) => {
      c.textAlign = 'center'; c.fillStyle = '#ffffff';
      c.font = `${hh * 0.66}px ${DISPLAY}`; c.fillText(s.sgpa.toFixed(2), w / 2, hh * 0.64);
      c.fillStyle = '#a9bbee'; c.font = `700 ${hh * 0.19}px ${BODY}`; c.fillText(`SEM ${s.sem} · SGPA`, w / 2, hh * 0.94);
    });
    p.add(cap);
    bar.userData.semester = i;
    return { bar, cap, h, value: 0.01 };
  });
  const sb = board(6, 1.7, (c, w, h) => {
    c.fillStyle = '#0b1126'; c.fillRect(0, 0, w, h);
    c.textBaseline = 'middle';
    c.fillStyle = '#ffffff'; c.textAlign = 'left'; fitText(c, 'CHITKARA UNIVERSITY', w * 0.05, h * 0.36, w * 0.58, h * 0.32);
    c.fillStyle = '#8ea2d8'; c.font = `600 ${h * 0.14}px ${BODY}`; c.fillText('BE CSE (AI / ML) · 2029', w * 0.05, h * 0.72);
    c.textAlign = 'right';
    c.fillStyle = '#ffc93c'; c.font = `${h * 0.6}px ${DISPLAY}`; c.fillText('9.38', w * 0.95, h * 0.45);
    c.fillStyle = '#ffffff'; c.font = `700 ${h * 0.13}px ${BODY}`; c.fillText('CGPA', w * 0.95, h * 0.84);
  });
  sb.position.set(0.6, 5.55, -3.6);
  g.add(sb);
  return {
    group: g,
    pickables: pillars.map((pl) => pl.bar),
    update(dt, t, p, near) {
      pillars.forEach((pl, i) => {
        const target = near > 0.55 ? pl.h : 0.05;
        pl.value = damp(pl.value, target, 2.6 - i * 0.5, dt);
        pl.bar.scale.y = pl.value;
        pl.bar.position.y = pl.value / 2;
        pl.cap.position.y = pl.value + 0.6;
      });
    },
  };
}

// ---------- 3 · the squad: projects in a 4-3-3 ----------
export const formation = (x, y) => new THREE.Vector3(x * 5.4, 0, 6 - y * 13);

function card(p) {
  return canvasTexture(384, 448, (c, w, h) => {
    // shirt
    c.fillStyle = p.color;
    c.beginPath();
    c.moveTo(118, 22); c.quadraticCurveTo(192, 70, 266, 22); c.lineTo(366, 78); c.lineTo(322, 164); c.lineTo(286, 148);
    c.lineTo(286, 318); c.lineTo(98, 318); c.lineTo(98, 148); c.lineTo(62, 164); c.lineTo(18, 78); c.closePath();
    c.fill();
    c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke();
    c.textAlign = 'center'; c.fillStyle = '#0b1126';
    c.font = `150px ${DISPLAY}`; c.fillText(String(p.no), 192, 236);
    c.font = `800 30px ${BODY}`; c.fillText(p.pos, 192, 290);
    c.fillStyle = 'rgba(8,12,30,.92)'; roundRect(c, 4, 344, 376, 94, 20); c.fill();
    c.fillStyle = '#ffffff'; fitText(c, p.name.toUpperCase(), 192, 408, 344, 54);
  });
}

function squadStation(scene) {
  const g = group(3, scene);
  const mini = mesh(new THREE.PlaneGeometry(13, 16), basic(0x0a1f3c, { transparent: true, opacity: 0.55, depthWrite: false }), g, 0, 0.015, -0.4);
  mini.rotation.x = -Math.PI / 2;
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(13, 16)), new THREE.LineBasicMaterial({ color: 0x7fb0ff }));
  frame.rotation.x = -Math.PI / 2;
  frame.position.set(0, 0.03, -0.4);
  g.add(frame);

  const cards = squad.map((p, i) => {
    const holder = new THREE.Group();
    holder.position.copy(formation(p.x, p.y));
    g.add(holder);
    const face = mesh(new THREE.PlaneGeometry(1.75, 2.04), basic(0xffffff, { map: card(p), transparent: true, alphaTest: 0.02 }), holder, 0, 1.35, 0);
    face.userData.project = i;
    const ringMesh = mesh(new THREE.RingGeometry(0.55, 0.68, 32), basic(p.color, { transparent: true, opacity: 0.85, depthWrite: false }), holder, 0, 0.04, 0);
    ringMesh.rotation.x = -Math.PI / 2;
    return { holder, face, ring: ringMesh, data: p, scale: 1 };
  });

  // the passing move: back line → midfield → the striker
  const order = [7, 6, 5, 3, 4, 2, 1, 0].map((i) => cards[i].holder.position);
  const route = [new THREE.Vector3(0, 0, 6), ...order];
  const ball = mesh(new THREE.SphereGeometry(0.15, 12, 10), basic(0xffffff), g);
  const trail = Array.from({ length: 9 }, (_, i) => {
    const s = glow(0xffd25e, 0.9 - i * 0.08, 0.75 - i * 0.075);
    g.add(s);
    return s;
  });
  const along = (u, target) => {
    const n = route.length - 1;
    const x = ((u % n) + n) % n, i = Math.floor(x), f = x - i;
    target.lerpVectors(route[i], route[i + 1], f);
    target.y = 0.25 + Math.sin(f * Math.PI) * 0.9;
  };
  let hover = -1;
  let pass = null;
  const passBall = mesh(new THREE.SphereGeometry(0.2, 14, 10), basic(0xffffff), g);
  const passGlow = glow(0xffd25e, 1.3, 0.7);
  passBall.add(passGlow);
  passBall.visible = false;
  return {
    group: g,
    cards,
    pass(i, done) {
      if (!pass) pass = { i, u: 0, done };
    },
    setHover(i) { hover = i; },
    bench(keep) {
      cards.forEach((cd, i) => {
        cd.face.material.opacity = keep[i] ? 1 : 0.16;
        cd.ring.visible = keep[i];
      });
    },
    update(dt, t, p, near, camera) {
      if (pass) {
        pass.u = Math.min(1, pass.u + dt * 2.2);
        passBall.visible = true;
        passBall.position.lerpVectors(new THREE.Vector3(0, 0.3, 5.6), cards[pass.i].holder.position, pass.u);
        passBall.position.y = 0.3 + Math.sin(pass.u * Math.PI) * 1.5 + pass.u * 0.8;
        hover = pass.i;
        if (pass.u >= 1) {
          const { done } = pass;
          pass = null;
          passBall.visible = false;
          done();
        }
      }
      along(t * 1.15, ball.position);
      trail.forEach((s, i) => along(t * 1.15 - i * 0.045, s.position));
      cards.forEach((cd, i) => {
        cd.face.quaternion.copy(camera.quaternion);
        cd.scale = damp(cd.scale, hover === i ? 1.28 : 1, 10, dt);
        cd.face.scale.setScalar(cd.scale);
        cd.face.position.y = 1.35 + Math.sin(t * 1.6 + i * 1.3) * 0.07 + (cd.scale - 1) * 0.8;
        cd.ring.rotation.z = t * (hover === i ? 3 : 0.4);
      });
    },
  };
}

// ---------- 4 · trophies ----------
function cup(metal) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: metal, metalness: 1, roughness: 0.22, envMapIntensity: 1.05, emissive: metal, emissiveIntensity: 0.1, side: THREE.DoubleSide });
  const pts = [[0.001, 0], [0.26, 0], [0.25, 0.07], [0.08, 0.13], [0.055, 0.34], [0.09, 0.4], [0.22, 0.47], [0.32, 0.66], [0.35, 0.92], [0.33, 0.92], [0.3, 0.68], [0.001, 0.52]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  mesh(new THREE.LatheGeometry(pts, 28), mat, g);
  for (const s of [-1, 1]) {
    const h = mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 20, Math.PI * 1.25), mat, g, s * 0.34, 0.7, 0);
    h.rotation.z = s > 0 ? -Math.PI * 0.62 : Math.PI * 0.37;
  }
  return g;
}

function trophyStation(scene) {
  const g = group(4, scene);
  const slots = [[0, -2.6, 1.55], [-2.05, -2.0, 1.15], [2.05, -2.0, 0.95], [-3.45, -1.1, 0.75], [3.45, -1.1, 0.65]];
  const cups = trophies.map((t, i) => {
    const [x, z, h] = slots[i];
    mesh(new THREE.CylinderGeometry(0.62, 0.7, h, 6), lambert(0x1d2a55), g, x, h / 2, z);
    mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 6), basic(0x4d7dff), g, x, h, z);
    const c = cup(t.metal);
    c.position.set(x, h + 0.04, z);
    c.scale.setScalar(i === 0 ? 1.25 : 1);
    g.add(c);
    const halo = glow(t.metal, 2.2, 0.3);
    halo.position.set(x, h + 0.7, z - 0.2);
    g.add(halo);
    const plate = textPlane(1.6, 0.7, (c2, w, hh) => {
      c2.fillStyle = 'rgba(8,12,30,.92)'; roundRect(c2, 0, 0, w, hh, 14); c2.fill();
      c2.textAlign = 'center';
      c2.fillStyle = '#ffc93c'; fitText(c2, t.result, w / 2, hh * 0.45, w * 0.9, hh * 0.38);
      c2.fillStyle = '#ffffff'; fitText(c2, t.title, w / 2, hh * 0.72, w * 0.92, hh * 0.2, BODY, 700);
      c2.fillStyle = '#8ea2d8'; fitText(c2, t.sub, w / 2, hh * 0.91, w * 0.92, hh * 0.14, BODY, 500);
    }, { res: 140 });
    plate.position.set(x, Math.max(0.42, h * 0.55), z + 0.74);
    g.add(plate);
    c.traverse((o) => { o.userData.trophy = i; });
    plate.userData.trophy = i;
    return c;
  });
  return {
    group: g,
    pickables: cups,
    update(dt, t) { cups.forEach((c, i) => { c.rotation.y = Math.sin(t * 0.8 + i) * 0.5; }); },
  };
}

// ---------- 5 · certificate wall ----------
function paper(c) {
  let ctx;
  const texture = canvasTexture(512, 364, (g, w, h) => {
    ctx = g;
    g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, w, h);
    g.lineWidth = 16; g.strokeStyle = c.color; g.strokeRect(8, 8, w - 16, h - 16);
    g.lineWidth = 2; g.strokeRect(28, 28, w - 56, h - 56);
    g.textAlign = 'center'; g.fillStyle = c.color;
    g.font = `800 19px ${BODY}`; g.fillText('CERTIFICATE OF COMPLETION', w / 2, 68);
    // title on two balanced lines
    const words = c.title.split(' ');
    const cut = Math.ceil(words.length / 2);
    g.fillStyle = '#10152b';
    [words.slice(0, cut), words.slice(cut)].forEach((line, i) => fitText(g, line.join(' ').toUpperCase(), w / 2, 134 + i * 58, w - 80, 52));
    g.fillStyle = '#4b5470'; fitText(g, c.by, w / 2, 238, w - 90, 25, BODY, 700);
    g.textAlign = 'left'; g.font = `600 21px ${BODY}`; g.fillText(c.date, 52, 310);
    if (c.url) {
      g.textAlign = 'right'; g.fillStyle = c.color; g.font = `800 21px ${BODY}`; g.fillText('VERIFY ↗', w - 52, 310);
    }
    g.beginPath(); g.arc(w / 2, 296, 27, 0, Math.PI * 2); g.fillStyle = '#e9b83f'; g.fill();
    g.fillStyle = '#6d4a0c'; g.textAlign = 'center'; g.font = `30px ${DISPLAY}`; g.fillText('★', w / 2, 307);
  });
  // the drawn card stands in until the real certificate arrives
  const scan = new Image();
  scan.onload = () => {
    const { width: w, height: h } = ctx.canvas;
    const k = Math.min((w - 20) / scan.width, (h - 20) / scan.height);
    ctx.fillStyle = '#fbf8ef'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(scan, (w - scan.width * k) / 2, (h - scan.height * k) / 2, scan.width * k, scan.height * k);
    texture.needsUpdate = true;
  };
  scan.src = c.image;
  return texture;
}

function certStation(scene) {
  const g = group(5, scene);
  const wall = new THREE.Group();
  g.add(wall);
  const spots = [[-3.3, 4.25], [-1.1, 4.25], [1.1, 4.25], [3.3, 4.25], [-2.2, 2.55], [0, 2.55], [2.2, 2.55]];
  // a gallery wall, with a picture light pooled over every frame
  const W = 9.3, H = 3.75, Y = 3.42;
  const panel = mesh(new THREE.PlaneGeometry(W, H), basic(0xffffff, { map: canvasTexture(1240, 500, (c, w, h) => {
    c.fillStyle = '#111b45'; c.fillRect(0, 0, w, h);
    for (const [x, y] of spots) {
      const px = (x / W + 0.5) * w, py = (0.5 - (y + 0.55 - Y) / H) * h;
      const pool = c.createRadialGradient(px, py, 0, px, py, 190);
      pool.addColorStop(0, 'rgba(255,214,130,.62)'); pool.addColorStop(1, 'rgba(255,201,60,0)');
      c.fillStyle = pool; c.fillRect(0, 0, w, h);
    }
  }) }), wall, 0, Y, -2.72);
  panel.userData.still = true;
  const steel = lambert(0x222c52), trim = lambert(0xffc93c, { emissive: 0x5a3c00 });
  mesh(new THREE.BoxGeometry(W + 0.24, H + 0.24, 0.2), steel, wall, 0, Y, -2.84);
  mesh(new THREE.BoxGeometry(W + 0.24, 0.07, 0.3), trim, wall, 0, Y + H / 2 + 0.14, -2.84);
  for (const x of [-3.9, 3.9]) mesh(new THREE.BoxGeometry(0.2, 1.6, 0.2), steel, wall, x, 0.8, -2.84);
  const frames = certificates.map((c, i) => {
    const [x, y] = spots[i];
    const frame = new THREE.Group();
    frame.position.set(x, y, -2.58);
    wall.add(frame);
    mesh(new THREE.BoxGeometry(2.0, 1.45, 0.08), lambert(0x2a3561), frame, 0, 0, -0.05);
    const face = mesh(new THREE.PlaneGeometry(1.9, 1.35), basic(0xffffff, { map: paper(c) }), frame);
    face.userData.certificate = i;
    return { frame, face, scale: 1 };
  });
  let hover = -1;
  return {
    group: g,
    faces: frames.map((f) => f.face),
    setHover(i) { hover = i; },
    update(dt, t, p, near) {
      // the frames drop in as he arrives and lift clear when he leaves
      wall.position.y = Math.sqrt(Math.max(0, 1 - near)) * 9;
      frames.forEach((f, i) => {
        f.scale = damp(f.scale, hover === i ? 1.12 : 1, 10, dt);
        f.frame.scale.setScalar(f.scale);
      });
    },
  };
}

// ---------- 6 · training ground ----------
function training(scene) {
  const g = group(6, scene);
  const cone = new THREE.ConeGeometry(0.16, 0.36, 12);
  const orange = lambert(0xff7a2f, { emissive: 0x4a1c00 });
  for (let i = 0; i < 5; i++) mesh(cone, orange, g, -2.4 + i * 1.2, 0.18, 1.7 + (i % 2) * 0.5);
  // skills stand in two neat wings, one column per group
  const columns = [-2.95, -1.55, 1.55, 2.95];
  const chips = skills.flatMap((s, col) => s.items.map((label, row) => {
    const chip = textPlane(1.28, 0.38, (c, w, h) => {
      c.fillStyle = '#0c1431'; roundRect(c, 0, 0, w, h, 14); c.fill();
      c.fillStyle = s.color; roundRect(c, 0, 0, 10, h, 5); c.fill();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff';
      fitText(c, label, w / 2 + 4, h / 2 + 2, w * 0.84, h * 0.46, BODY, 700);
    }, { res: 170 });
    chip.position.set(columns[col], 2.95 - row * 0.52, -1.2 + Math.abs(columns[col]) * 0.22);
    chip.rotation.y = -columns[col] * 0.09;
    chip.userData = { x: columns[col], y: chip.position.y, wait: col * 0.09 + row * 0.07, seen: 0 };
    g.add(chip);
    return chip;
  }));
  const leet = board(3.2, 1.35, (c, w, h) => {
    c.fillStyle = '#0b1126'; c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.fillStyle = '#ffc93c'; c.font = `${h * 0.56}px ${DISPLAY}`; c.fillText('100+', w / 2, h * 0.6);
    c.fillStyle = '#ffffff'; c.font = `700 ${h * 0.14}px ${BODY}`; c.fillText('LEETCODE DRILLS DONE', w / 2, h * 0.86);
  });
  leet.position.set(0, 4.5, -3.6);
  g.add(leet);
  return {
    group: g,
    update(dt, t, p, near, camera) {
      // on a phone the wings tuck in and shrink so nothing is cut off
      const tight = camera.aspect < 0.7, size = tight ? 0.66 : 1;
      for (const chip of chips) {
        const u = chip.userData;
        chip.position.x = tight ? Math.sign(u.x) * (Math.abs(u.x) > 2 ? 1.78 : 0.88) : u.x;
        // they pop up one after another as he arrives
        u.seen = near > 0.7 ? u.seen + dt : 0;
        const k = THREE.MathUtils.clamp((u.seen - u.wait) / 0.35, 0, 1), pop = 1 - (1 - k) ** 3;
        chip.visible = k > 0;
        chip.scale.setScalar((0.6 + pop * 0.4) * size);
        chip.material.opacity = pop;
        chip.position.y = u.y - (1 - pop) * 0.3 + Math.sin(t * 1.2 + u.wait * 12) * 0.015;
      }
    },
  };
}

// ---------- 7 · penalty ----------
export const GOAL = { z: -5.5, halfWidth: 3.1, height: 2.45, spotZ: 1 };

function goalStation(scene) {
  const g = group(7, scene);
  const post = lambert(0xffffff, { emissive: 0x555a66 });
  const { z, halfWidth: hw, height: hh } = GOAL;
  for (const s of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.08, 0.08, hh, 10), post, g, s * hw, hh / 2, z);
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 6), post, g, s * hw, hh, z - 0.95).rotation.x = Math.PI / 2;
  }
  mesh(new THREE.CylinderGeometry(0.08, 0.08, hw * 2 + 0.16, 10), post, g, 0, hh, z).rotation.z = Math.PI / 2;
  const pts = [];
  const depth = 1.9, step = 0.31;
  const line = (a, b) => pts.push(...a, ...b);
  for (let x = -hw; x <= hw + 0.001; x += step) { line([x, 0, z - depth], [x, hh, z - depth]); line([x, hh, z], [x, hh, z - depth]); }
  for (let y = 0; y <= hh; y += step) {
    line([-hw, y, z - depth], [hw, y, z - depth]);
    for (const s of [-1, 1]) line([s * hw, y, z], [s * hw, y, z - depth]);
  }
  for (let d = 0; d <= depth; d += step) {
    line([-hw, hh, z - d], [hw, hh, z - d]);
    for (const s of [-1, 1]) line([s * hw, 0, z - d], [s * hw, hh, z - d]);
  }
  const net = new THREE.BufferGeometry();
  net.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(net, new THREE.LineBasicMaterial({ color: 0xaab6da, transparent: true, opacity: 0.35 })));
  const rest = Float32Array.from(pts);
  const hit = { x: 0, y: 0, age: 9 };
  const spot = mesh(new THREE.CircleGeometry(0.13, 20), basic(0xffffff), g, 0, 0.02, GOAL.spotZ);
  spot.rotation.x = -Math.PI / 2;
  const write = (text, color) => (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color;
    fitText(c, text, w / 2, h / 2, w * 0.95, h * 0.7);
  };
  const sign = textPlane(7, 1.15, write('BEAT THE KEEPER', '#ffffff'), { res: 90 });
  sign.position.set(0, hh + 0.9, z);
  g.add(sign);
  return {
    group: g,
    ripple(x, y) { hit.x = x; hit.y = y; hit.age = 0; },
    update(dt) {
      if (hit.age > 1.6) return;
      hit.age += dt;
      const arr = net.attributes.position.array;
      const amp = hit.age > 1.6 ? 0 : 0.55 * Math.exp(-hit.age * 2.6) * Math.cos(hit.age * 16);
      for (let i = 0; i < arr.length; i += 3) {
        if (rest[i + 2] > z - 1) continue; // only the back of the net gives
        const d = Math.hypot(rest[i] - hit.x, rest[i + 1] - hit.y);
        arr[i + 2] = rest[i + 2] - amp * Math.max(0, 1 - d / 2);
      }
      net.attributes.position.needsUpdate = true;
    },
    setScore(goals, taken) {
      const { image } = sign.material.map;
      write(`ARMAAN ${goals}  —  ${taken - goals} KEEPER`, '#ffc93c')(image.getContext('2d'), image.width, image.height);
      sign.material.map.needsUpdate = true;
    },
  };
}

export function createStations(scene) {
  return [kickoff, school, college, squadStation, trophyStation, certStation, training, goalStation].map((f) => f(scene));
}
