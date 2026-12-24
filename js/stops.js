/* The eight stops of the journey. Each returns:
   group    everything on the stop
   seat(v)  where the message sits, written into v
   pick(k)  answers a choice made in the text or on the model
   tick(t, dt, move) runs each frame; `move(from, to, speed)` eases, or jumps when motion is off
   hits     models a visitor can click, with the choice each one stands for */
import * as THREE from 'three';
import { C, box, cyl, ball, cone, ring, at, group, platform, bake, label, tower, antennaHead, phone, house, tree, cloud, car, rack, globe } from './models.js';

const TAU = Math.PI * 2;
const pop = (x) => { if (x <= 0) return 0; if (x >= 1) return 1; const c = 1.9, y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; };
const dummy = new THREE.Object3D();
function blocks(n, w, h, d, color, r = 0.12) {
  const src = box(w, h, d, 0xffffff, r), m = new THREE.InstancedMesh(src.geometry, new THREE.MeshStandardMaterial({ roughness: 0.6 }), n);
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) m.setColorAt(i, c);
  return m;
}
function setAt(m, i, x, y, z, sx = 1, sy = sx, sz = sx) {
  dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
  m.setMatrixAt(i, dummy.matrix);
}

/* 0. The town */
function town() {
  const g = group(platform(12.5, C.teal)), parts = [];
  const add = (o, delay) => { g.add(o); parts.push({ o, delay, s: o.scale.x }); return o; };
  const road = at(ring(8.2, 0.75, C.ink), 0, 0.02, 0);
  road.rotation.x = Math.PI / 2; road.scale.z = 0.06; g.add(road);
  add(at(tower(8.5), 0, 0, 0), 0.05);
  const spots = [[-5, -1.5, C.orange], [-3.6, -4.6, C.white], [0.6, -5.4, C.pink], [4.4, -3.8, C.yellow], [5.2, 0.6, C.white], [-4.6, 3, C.yellow]];
  spots.forEach(([x, z, c], i) => add(at(house(c, i % 2 ? C.violet : C.ink, 1), x, 0, z), 0.2 + i * 0.07));
  [[-10.6, -3], [-9.8, -5.2], [10.4, -3.4], [9.6, 5.2], [-10.4, 3.6], [2.2, -10.6], [-3, -10.8], [6.4, -9], [-6.8, 9.6]].forEach(([x, z], i) => add(at(tree(0.8 + (i % 3) * 0.18, i % 3 ? C.green : 0x1f9d6b), x, 0, z), 0.35 + i * 0.05));
  const ph = add(at(phone(0.92), 0.6, 0, 6.1), 0.6);
  ph.rotation.y = 0.12;
  const cars = [car(C.orange), car(C.violet), car(C.yellow)];
  cars.forEach((c, i) => add(c, 0.7 + i * 0.08));
  const clouds = [at(cloud(1.1), -8, 11, -4), at(cloud(0.9), 7.6, 12.4, -5), at(cloud(0.7), 9.5, 8.6, 2)];
  clouds.forEach((c, i) => add(c, 0.5 + i * 0.1));
  const waves = [0, 1, 2].map(() => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 10, 72), new THREE.MeshBasicMaterial({ color: C.white, transparent: true }));
    w.rotation.x = Math.PI / 2; w.position.y = 10.6; g.add(w);
    return w;
  });
  let age = 0;
  return {
    group: g, hits: [],
    seat: (v, t) => v.set(3.5, 5.5 + Math.sin(t * 2.2) * 0.22, 6.6),
    pick() {},
    tick(t, dt, move, on) {
      age = on ? age + dt : 9;
      parts.forEach((p) => p.o.scale.setScalar(p.s * Math.max(0.001, pop((age - p.delay) / 0.55))));
      cars.forEach((c, i) => {
        const a = t * 0.42 * (i === 1 ? -1 : 1) + i * 2.3, r = i === 1 ? 7.75 : 8.65;
        c.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r);
        c.rotation.y = -a - (i === 1 ? -1 : 1) * Math.PI / 2;
      });
      clouds.forEach((c, i) => { c.position.x += Math.sin(t * 0.3 + i * 2) * 0.004; });
      waves.forEach((w, i) => { const k = (t * 0.42 + i / 3) % 1; w.scale.setScalar(1.6 + k * 11); w.material.opacity = (1 - k) * 0.95; });
    },
  };
}

/* 1. What changed: the same number of blocks as the numbers in the text */
function compare() {
  const N = 220, g = group();
  const left = at(box(8, 1.2, 11, C.ink, 0.4), -6, -0.6, 0), right = at(box(13, 1.2, 11, C.violet, 0.4), 5.5, -0.6, 0);
  g.add(left, right, at(label('4G', { h: 1.5 }), -6, -0.35, 5.56), at(label('5G', { h: 1.5 }), 5.5, -0.35, 5.56));
  g.children.slice(-2).forEach((l) => { l.rotation.x = -0.02; l.position.y = 0.2; l.position.z = 5.9; });
  const m = blocks(N, 1, 1, 1, C.white, 0.14);
  g.add(m);
  const now = new Float32Array(N * 4), goal = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { now.set([i % 2 ? 5 : -6, 14, 0, 0], i * 4); m.setColorAt(i, new THREE.Color(i < 20 ? C.white : C.yellow)); }
  /* Blocks 0 to 19 belong to 4G, the rest to 5G. */
  function pile(first, count, cx, cols, rows, size) {
    for (let i = 0; i < count; i++) {
      const x = i % cols, z = Math.floor(i / cols) % rows, y = Math.floor(i / (cols * rows));
      goal.set([cx + (x - (cols - 1) / 2) * size * 1.08, size * (0.5 + y * 1.06), (z - (rows - 1) / 2) * size * 1.08, size], (first + i) * 4);
    }
  }
  function pick(k) {
    for (let i = 0; i < N; i++) goal[i * 4 + 3] = 0;
    if (k === 'speed') { pile(0, 1, -6, 1, 1, 2.1); pile(20, 20, 5.5, 2, 2, 2.1); }
    if (k === 'delay') { pile(0, 10, -6, 2, 1, 2.1); pile(20, 1, 5.5, 1, 1, 2.1); }
    if (k === 'devices') { pile(0, 10, -6, 5, 2, 1); pile(20, 100, 5.5, 10, 10, 1); }
  }
  pick('speed');
  return {
    group: g, hits: [], pick,
    seat: (v, t) => v.set(-6, 8.2 + Math.sin(t * 2.2) * 0.25, 1),
    tick(t, dt, move) {
      for (let i = 0; i < N; i++) {
        const o = i * 4, speed = 9 - (i % 20) * 0.22;
        for (let a = 0; a < 4; a++) now[o + a] = move(now[o + a], goal[o + a], speed);
        setAt(m, i, now[o], now[o + 1], now[o + 2], Math.max(0.0001, now[o + 3]));
      }
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

/* 2. The journey: phone, tower, core, internet */
function journey() {
  const g = group(), xs = [-11.4, -3.8, 3.8, 11.4], tops = [6.6, 9.9, 7.4, 7.6];
  const colors = [C.orange, C.yellow, C.violet, C.white];
  const things = [phone(0.95), tower(5.2), group(at(rack(3.4, 5, 2.8, C.white, 4), 0, 0, 0)), globe(2.1)];
  things[0].rotation.y = 0.25;
  const pads = things.map((o, i) => { const p = at(group(platform(3.1, colors[i]), o), xs[i], 0, Math.abs(i - 1.5) * 1.3 - 1); g.add(p); return p; });
  for (let i = 0; i < 3; i++) {
    const a = pads[i].position, b = pads[i + 1].position;
    for (let k = 1; k < 6; k++) { const q = k / 6; g.add(at(ball(0.17, C.ink), a.x + (b.x - a.x) * q, 0.5 + tops[i] + (tops[i + 1] - tops[i]) * q + Math.sin(q * Math.PI) * 1.6, a.z + (b.z - a.z) * q)); }
  }
  const keys = ['phone', 'tower', 'core', 'internet'];
  let to = 0, from = 0, go = 1;
  return {
    group: g, hits: pads.map((o, i) => ({ o, k: keys[i] })),
    pick(k) { const i = keys.indexOf(k); if (i === to) return; from = to; to = i; go = 0; },
    seat(v, t) {
      const e = go * go * (3 - 2 * go), a = pads[from].position, b = pads[to].position;
      v.set(a.x + (b.x - a.x) * e, 0.7 + tops[from] + (tops[to] - tops[from]) * e + Math.sin(e * Math.PI) * 1.8 + Math.sin(t * 2.2) * 0.14, a.z + (b.z - a.z) * e + 0.2);
    },
    tick(t, dt, move, on) {
      go = on ? Math.min(1, go + dt / 0.8) : 1;
      pads.forEach((p, i) => { const s = move(p.scale.x, i === to ? 1.13 : 0.94, 9); p.scale.setScalar(s); });
      things[3].userData.world.rotation.y = t * 0.5;
    },
  };
}

/* 3. Inside the tower: four parts that come apart */
function oran() {
  const ru = group(at(cyl(0.34, 0.34, 1.6, C.ink, 16), 0, 0.8, 0), at(antennaHead(), 0, 1.6, 0));
  ru.children[1].scale.setScalar(1.25);
  const du = rack(4.6, 3, 3.4, C.orange, 2), cu = rack(6.4, 4, 4, C.violet, 3, C.sky);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 1), new THREE.MeshStandardMaterial({ color: C.yellow, roughness: 0.45, flatShading: true }));
  core.castShadow = true;
  const o1 = ring(2.5, 0.1, C.ink), o2 = ring(2.5, 0.1, C.ink);
  o1.rotation.x = 1.2; o2.rotation.set(1.2, 1.1, 0);
  const ric = group(core, o1, o2);
  const g = group(platform(9.5, C.white), ru, du, cu, ric);
  const parts = {
    ru: { o: ru, shut: [-1.4, 7.1, 0], open: [-1.8, 11.4, 0] },
    du: { o: du, shut: [-1.4, 4, 0], open: [-1.8, 6.4, 0] },
    cu: { o: cu, shut: [-1.4, 0, 0], open: [-1.8, 0.2, 0] },
    ric: { o: ric, shut: [4.6, 4.4, 0], open: [6.2, 9, 0] },
  };
  Object.values(parts).forEach((p) => p.o.position.set(...p.shut));
  const links = [...Array(9)].map(() => { const b = ball(0.16, C.ink); g.add(b); return b; });
  let on = 'ru';
  return {
    group: g, hits: Object.entries(parts).map(([k, p]) => ({ o: p.o, k })),
    pick(k) { on = k; },
    seat(v, t) { const p = parts[on].o.position; v.set(p.x + (on === 'ric' ? 0 : -5), p.y + (on === 'ric' ? 3.9 : 1.9) + Math.sin(t * 2.2) * 0.2, p.z + 1.4); },
    tick(t, dt, move, live, near) {
      for (const [k, p] of Object.entries(parts)) {
        const goal = near ? p.open : p.shut, up = near && k === on;
        p.o.position.set(move(p.o.position.x, goal[0] + (up ? 0.8 : 0), 6), move(p.o.position.y, goal[1], 6), move(p.o.position.z, up ? 2.6 : 0, 7));
        p.o.scale.setScalar(move(p.o.scale.x, up ? 1.12 : 1, 8));
      }
      core.rotation.y = t * 0.6; o1.rotation.z = t * 0.9; o2.rotation.z = -t * 0.7;
      links.forEach((b, i) => {
        const p = [ru, du, cu][Math.floor(i / 3)].position, q = ((i % 3) + 1) / 4;
        b.position.set(p.x + 3.2 + (ric.position.x - 2.6 - p.x - 3.2) * q, p.y + 1.6 + (ric.position.y - p.y - 1.6) * q, 0);
      });
    },
  };
}

/* 4. The core: a gate, a signpost and a tunnel */
function core() {
  const g = group(platform(12, C.white));
  const arm = group(at(box(4.4, 0.34, 0.34, C.white, 0.12), 2.2, 0, 0));
  for (let i = 0; i < 3; i++) arm.add(at(box(0.6, 0.36, 0.36, C.red, 0.1), 0.9 + i * 1.3, 0, 0));
  const amf = at(group(at(box(3, 3.6, 2.6, C.violet, 0.3), 0, 1.8, 0), at(box(1.9, 1.3, 0.14, C.sky, 0.06), 0, 2.3, 1.3), at(box(3.6, 0.5, 3.2, C.ink, 0.2), 0, 3.8, 0), at(cyl(0.3, 0.3, 1.7, C.ink, 16), 2.4, 0.85, 1.4), at(arm, 2.4, 1.5, 1.4)), -7.4, 0, 0.6);
  const boards = [C.yellow, C.pink, C.teal].map((c, i) => {
    const b = group(box(3.4, 0.95, 0.3, c, 0.14), at(cone(0.62, 0.8, c, 3), 1.95, 0, 0));
    b.children[1].rotation.z = -Math.PI / 2; b.children[1].scale.z = 0.3;
    return at(b, 0, 6.3 - i * 1.35, 0);
  });
  const smf = at(group(at(cyl(0.24, 0.3, 7.2, C.ink, 16), 0, 3.6, 0), at(cyl(1.5, 1.7, 0.5, C.violet), 0, 0.25, 0), ...boards), 0, 0, -4.4);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.75, 6.4, 48, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: C.teal, roughness: 0.6, side: THREE.DoubleSide }));
  shell.rotation.set(0, 0, Math.PI / 2); shell.castShadow = shell.receiveShadow = true;
  const arch = group(shell);
  for (const x of [-3.2, 3.2]) { const rim = at(ring(2.75, 0.42, C.violet, Math.PI), x, 0, 0); rim.rotation.y = Math.PI / 2; arch.add(rim); }
  const lane = at(box(17, 0.24, 2.7, C.ink, 0.1), -4.2, 0.1, 0);
  const upf = at(group(arch, lane), 6.6, 0, 4.4);
  g.add(amf, smf, upf);
  const cargo = [...Array(7)].map((_, i) => { const b = box(1.1, 1, 1.1, [C.yellow, C.orange, C.pink, C.sky][i % 4], 0.2); upf.add(b); return b; });
  const parts = { amf, smf, upf };
  let on = 'amf', flow = 0;
  const seats = { amf: [-3.4, 2, 2.8], smf: [3.6, 4.6, -3.6], upf: [1.6, 3.2, 4.8] };
  const s = new THREE.Vector3(...seats.amf);
  return {
    group: g, hits: Object.entries(parts).map(([k, o]) => ({ o, k })),
    pick(k) { on = k; },
    seat: (v, t) => v.set(s.x, s.y + Math.sin(t * 2.2) * 0.2, s.z),
    tick(t, dt, move) {
      s.set(move(s.x, seats[on][0], 5), move(s.y, seats[on][1], 5), move(s.z, seats[on][2], 5));
      for (const [k, o] of Object.entries(parts)) o.scale.setScalar(move(o.scale.x, k === on ? 1.12 : 0.94, 8));
      arm.rotation.z = move(arm.rotation.z, on === 'amf' ? 0.15 : 1.15, 5);
      boards.forEach((b, i) => { b.rotation.y = move(b.rotation.y, on === 'smf' ? Math.sin(t * 1.6 + i * 2) * 0.6 : i * 0.5 - 0.5, 5); });
      flow += dt * (on === 'upf' ? 6.5 : 2.4);
      cargo.forEach((b, i) => b.position.set(-12.2 + ((flow + i * 2.35) % 16.4), 0.75, 0));
    },
  };
}

/* 5. The waves: long ones pass the wall, short ones stop there */
function waves() {
  const NX = 46, NZ = 7, g = group(at(box(33, 1, 10.5, C.violet, 0.4), 0, -0.5, 0));
  const m = blocks(NX * NZ, 0.44, 1, 0.98, C.white, 0.1);
  const wall = group();
  for (let y = 0; y < 5; y++) for (let z = 0; z < 4; z++) wall.add(at(box(1.1, 1.24, 2.3, (y + z) % 2 ? C.orange : C.pink, 0.16), 0, 0.64 + y * 1.28, -3.6 + z * 2.4 + (y % 2 ? 0.3 : -0.3)));
  const cell = phone(0.9);
  cell.rotation.y = -0.45;
  const lit = cell.userData.screen.material, good = new THREE.Color(C.teal), bad = new THREE.Color(0x6d6480);
  g.add(m, at(bake(wall), 3.2, 0, 0), at(tower(6), -14, 0, 0), at(cell, 14, 0, 0.6));
  const BANDS = {
    low: { len: 9.5, amp: 3.4, pass: 0.86, fade: 0.006, c: C.yellow },
    mid: { len: 4.4, amp: 3, pass: 0.42, fade: 0.02, c: C.teal },
    high: { len: 1.75, amp: 2.8, pass: 0.02, fade: 0.05, c: C.pink },
  };
  const now = { len: 9.5, amp: 3.4, pass: 0.86, fade: 0.006 }, tint = new THREE.Color(C.yellow), goalTint = new THREE.Color(C.yellow);
  let on = 'low', phase = 0;
  return {
    group: g, hits: [],
    pick(k) { on = k; goalTint.set(BANDS[k].c); },
    seat: (v, t) => v.set(-14, 11.4 + Math.sin(t * 2.2) * 0.2, 0.6),
    tick(t, dt, move) {
      for (const k in now) now[k] = move(now[k], BANDS[on][k], 5);
      tint.lerp(goalTint, move(0, 1, 6));
      phase += dt * 5.2;
      for (let i = 0; i < NX; i++) {
        const x = -11.6 + i * 0.52, d = x + 11.6, past = x > 3.2, inWall = Math.abs(x - 3.2) < 0.85;
        const a = now.amp * Math.exp(-d * now.fade * 2) * (past ? now.pass : 1);
        const h = inWall ? 0.001 : 0.18 + a * (0.5 + 0.5 * Math.sin((d / now.len) * TAU - phase));
        for (let z = 0; z < NZ; z++) { const n = i * NZ + z, hz = h * (1 - Math.abs(z - 3) * 0.06); setAt(m, n, x, hz / 2, (z - 3) * 1.12, 1, hz, 1); m.setColorAt(n, tint); }
      }
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      lit.color.lerp(on === 'high' ? bad : good, move(0, 1, 5));
    },
  };
}

/* 6. The slices: one pipe, three lanes */
function slices() {
  const g = group(), pipe = at(cyl(6.4, 6.4, 4.5, C.ink, 56), -12, 2.4, 0);
  pipe.rotation.z = Math.PI / 2; pipe.scale.set(0.55, 1, 1);
  const rim = at(ring(6.1, 0.55, C.orange), -9.8, 2.4, 0);
  rim.rotation.y = Math.PI / 2; rim.scale.y = 0.55;
  g.add(pipe, rim);
  const lane = (z, c) => { const l = at(group(at(box(23, 0.8, 3.7, c, 0.35), 2.2, 0.4, 0)), 0, 0, z); g.add(l); return l; };
  const lanes = { embb: lane(-4.3, C.violet), urllc: lane(0, C.white), mmtc: lane(4.3, C.yellow) };
  const films = [0, 1, 2, 3].map(() => {
    const play = at(cone(0.6, 0.9, C.white, 3), 0, 1.35, 1.12);
    play.rotation.z = -Math.PI / 2; play.scale.z = 0.25;
    const f = group(at(box(3.6, 2.5, 2.1, C.orange, 0.3), 0, 1.3, 0), play);
    lanes.embb.add(f);
    return f;
  });
  const amb = car(C.white, true);
  amb.scale.setScalar(1.25); lanes.urllc.add(amb);
  const n = 90, dots = blocks(n, 0.42, 0.42, 0.42, C.teal, 0.14);
  lanes.mmtc.add(dots);
  let on = 'embb', p = 0;
  return {
    group: g, hits: Object.entries(lanes).map(([k, o]) => ({ o, k })),
    pick(k) { on = k; },
    seat: (v, t) => v.set(-11.4, 7.2 + Math.sin(t * 2.2) * 0.2, 1),
    tick(t, dt, move) {
      p += dt;
      for (const [k, l] of Object.entries(lanes)) l.position.y = move(l.position.y, k === on ? 1.7 : -0.5, 7);
      const run = (q) => -8.6 + (((q % 21) + 21) % 21), edge = (x) => Math.min(1, Math.max(0.001, Math.min((x + 8.8) / 1.4, (12.6 - x) / 1.4)));
      films.forEach((f, i) => { f.position.set(run(p * 3 + i * 5.25), 0.8, 0); f.scale.setScalar(edge(f.position.x)); });
      const ax = run(p * 13); amb.position.set(ax, 0.8, 0); amb.rotation.y = Math.PI; amb.scale.setScalar(1.25 * edge(ax));
      for (let i = 0; i < n; i++) { const x = run(p * 1.1 + i * 0.7 + (i % 3) * 0.23), y = 1.02 + Math.abs(Math.sin(p * 3 + i)) * 0.25; setAt(dots, i, x, y, ((i % 6) - 2.5) * 0.56, edge(x)); }
      dots.instanceMatrix.needsUpdate = true;
    },
  };
}

/* 7. NetPulse 5G, on a big screen */
function netpulse(texture) {
  const g = group(platform(11.5, C.yellow)), face = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshBasicMaterial({ map: texture }));
  const set = at(group(box(17.2, 11.2, 0.9, C.ink, 0.42), at(face, 0, 0, 0.47)), 0, 8.4, 0);
  g.add(set, at(cyl(0.8, 0.9, 3, C.ink), 0, 1.5, -0.2), at(cyl(3.2, 3.6, 0.5, C.ink), 0, 0.25, 0), at(tower(3.6), -8.6, 0, 3), at(house(C.pink, C.violet, 0.9), 8.2, 0, 3.4), at(tree(1), 6, 0, 5.6), at(tree(0.8), -6, 0, 6));
  set.rotation.x = -0.04;
  return { group: g, hits: [{ o: set, k: 'open' }], pick() {}, seat: (v, t) => v.set(4.4, 15.1 + Math.abs(Math.sin(t * 2.6)) * 0.6, 0.3), tick() {} };
}

export const makeStops = (texture) => [town(), compare(), journey(), oran(), core(), waves(), slices(), netpulse(texture)];
