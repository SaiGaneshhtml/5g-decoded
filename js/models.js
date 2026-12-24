/* The toy box: every model in the world is built here from simple rounded shapes. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

export const C = {
  ink: 0x2a2038, white: 0xfffaf3, orange: 0xff6b35, teal: 0x00c49a, violet: 0x8b5cf6,
  yellow: 0xffc233, pink: 0xff8fb0, sky: 0x5db8ff, green: 0x37b878, grey: 0xb9b3c4, red: 0xf2454f,
};

const mats = new Map(), geos = new Map();
export function mat(color) {
  if (!mats.has(color)) mats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
  return mats.get(color);
}
function geo(key, make) { if (!geos.has(key)) geos.set(key, make()); return geos.get(key); }
function mesh(g, color) {
  const m = new THREE.Mesh(g, typeof color === 'number' ? mat(color) : color);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const box = (w, h, d, color, r = 0.25) => mesh(geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2))), color);
export const cyl = (a, b, h, color, n = 28) => mesh(geo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n)), color);
export const ball = (r, color) => mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 28, 20)), color);
export const cone = (r, h, color, n = 28) => mesh(geo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)), color);
export const ring = (r, t, color, arc = Math.PI * 2) => mesh(geo(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 12, 56, arc)), color);
export function at(o, x, y, z) { o.position.set(x, y, z); return o; }
export function group(...kids) { const g = new THREE.Group(); if (kids.length) g.add(...kids); return g; }

/* Joins the parts that never move against each other, one mesh per colour, so phones draw far less. */
export function bake(g) {
  const by = new Map();
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const part = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld));
    for (const k of Object.keys(part.attributes)) if (k !== 'position' && k !== 'normal') part.deleteAttribute(k);
    part.clearGroups();
    if (!by.has(o.material)) by.set(o.material, []);
    by.get(o.material).push(part);
  });
  const out = group(...[...by].map(([m, parts]) => mesh(mergeGeometries(parts), m)));
  out.position.copy(g.position); out.quaternion.copy(g.quaternion); out.scale.copy(g.scale);
  return out;
}

/* A thin rod between two points. */
export function rod(a, b, r, color) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = cyl(r, r, 1, color, 10);
  m.position.copy(A).lerp(B, 0.5);
  m.scale.y = A.distanceTo(B);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  return m;
}

/* A round platform with soft edges; its top sits at y = 0. */
export function platform(r, color, h = 1) {
  const pts = [[0, -h], [r - 0.3, -h], [r, -h + 0.3], [r, -0.35], [r - 0.35, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  return mesh(new THREE.LatheGeometry(pts, 72), color);
}

/* Words on a model. The page carries the same words as real text. */
export function label(text, { fg = '#2a2038', bg = '#fffaf3', h = 1 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = '700 88px Gabarito, sans-serif';
  x.font = font;
  c.width = Math.ceil(x.measureText(text).width) + 72; c.height = 136;
  x.font = font; x.fillStyle = bg;
  x.beginPath(); x.roundRect(0, 0, c.width, c.height, 44); x.fill();
  x.fillStyle = fg; x.textBaseline = 'middle'; x.fillText(text, 36, 73);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(h * c.width / c.height, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
}

/* The message: a speech bubble with a face. It is the one character of the story. */
export function message() {
  const tail = at(cone(0.42, 0.9, C.white, 20), -0.55, -0.95, 0);
  tail.rotation.z = Math.PI + 0.35;
  const eye = (x) => { const e = at(ball(0.17, C.ink), x, 0.16, 0.5); e.scale.set(0.85, 1.35, 0.5); return e; };
  const smile = at(ring(0.26, 0.055, C.ink, Math.PI), 0, -0.1, 0.5);
  smile.rotation.z = Math.PI;
  const cheek = (x) => { const e = at(ball(0.15, C.pink), x, -0.16, 0.47); e.scale.z = 0.3; return e; };
  const eyes = group(eye(-0.38), eye(0.38));
  const g = group(box(2.4, 1.75, 1, C.white, 0.48), tail, eyes, smile, cheek(-0.78), cheek(0.78));
  g.userData.eyes = eyes;
  return g;
}

export function antennaHead() {
  const g = group(at(cyl(1, 0.8, 0.4, C.ink), 0, 0, 0), at(cyl(0.16, 0.16, 3.2, C.ink, 12), 0, 1.6, 0), at(ball(0.42, C.yellow), 0, 3.4, 0));
  for (let k = 0; k < 3; k++) {
    const arm = group(at(box(0.7, 2.3, 0.35, C.white, 0.16), 0, 1.4, 1.05), at(box(0.2, 0.2, 0.9, C.ink, 0.05), 0, 1.4, 0.6));
    arm.rotation.y = (k * Math.PI * 2) / 3;
    g.add(arm);
  }
  return bake(g);
}

export function tower(h = 8) {
  const g = group(), w0 = 1.55, w1 = 0.5, n = 4;
  const p = (sx, sz, t) => { const w = w0 + (w1 - w0) * t; return [sx * w, h * t, sz * w]; };
  const corner = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  corner.forEach(([a, b], i) => {
    const [c, d] = corner[(i + 1) % 4];
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, col = k % 2 ? C.white : C.orange;
      g.add(rod(p(a, b, t0), p(a, b, t1), 0.15, col), rod(p(a, b, t0), p(c, d, t1), 0.08, col), rod(p(a, b, t1), p(c, d, t1), 0.09, C.ink));
    }
  });
  g.add(at(antennaHead(), 0, h + 0.1, 0));
  return bake(g);
}

export function phone(s = 1) {
  const screen = at(box(2.5, 4.9, 0.12, new THREE.MeshStandardMaterial({ color: C.sky, roughness: 0.4 }), 0.05), 0, 0, 0.26);
  const g = group(at(group(box(3, 5.6, 0.5, C.ink, 0.24), screen, at(box(1.5, 0.62, 0.1, C.white, 0.05), -0.3, 1.3, 0.36), at(box(1.7, 0.62, 0.1, C.yellow, 0.05), 0.2, 0.4, 0.36), at(box(1.2, 0.62, 0.1, C.white, 0.05), -0.45, -0.5, 0.36)), 0, 2.8, 0));
  g.scale.setScalar(s);
  g.userData.screen = screen;
  return g;
}

export function house(color, roof = C.ink, s = 1) {
  const top = at(cone(1.75, 1.5, roof, 4), 0, 2.75, 0);
  top.rotation.y = Math.PI / 4;
  const g = group(at(box(2.2, 2.1, 2.2, color, 0.14), 0, 1.05, 0), top, at(box(0.6, 1.1, 0.1, C.ink, 0.05), -0.4, 0.55, 1.1), at(box(0.55, 0.55, 0.1, C.yellow, 0.05), 0.5, 1.2, 1.1));
  g.scale.setScalar(s);
  return bake(g);
}
export function tree(s = 1, color = C.green) {
  const g = group(at(cyl(0.16, 0.2, 1, C.ink, 10), 0, 0.5, 0), at(ball(0.85, color), 0, 1.6, 0), at(ball(0.55, color), 0.45, 2.15, 0.15));
  g.scale.setScalar(s);
  return bake(g);
}
export function cloud(s = 1) {
  const g = group(ball(1, C.white), at(ball(0.75, C.white), 1.05, -0.12, 0.1), at(ball(0.68, C.white), -1.05, -0.18, 0), at(ball(0.6, C.white), 0.3, 0.45, -0.3));
  g.scale.setScalar(s);
  return bake(g);
}
export function car(color, emergency = false) {
  const g = group(at(box(2.5, 0.8, 1.25, color, 0.28), 0, 0.7, 0), at(box(1.35, 0.75, 1.1, emergency ? color : C.white, 0.24), emergency ? 0.2 : -0.1, 1.3, 0));
  for (const x of [-0.75, 0.75]) for (const z of [-0.6, 0.6]) { const w = at(cyl(0.34, 0.34, 0.24, C.ink, 18), x, 0.34, z); w.rotation.x = Math.PI / 2; g.add(w); }
  if (emergency) g.add(at(box(0.5, 0.26, 0.5, C.sky, 0.1), 0.2, 1.8, 0), at(box(0.18, 0.6, 0.06, C.red, 0.03), -0.55, 0.8, 0.64), at(box(0.6, 0.18, 0.06, C.red, 0.03), -0.55, 0.8, 0.64));
  return bake(g);
}
export function rack(w, h, d, color, rows = 3, light = C.teal) {
  const g = group(at(box(w, h, d, color, 0.3), 0, h / 2, 0));
  for (let k = 0; k < rows; k++) {
    const y = h * (k + 0.5) / rows;
    g.add(at(box(w * 0.78, h / rows * 0.5, 0.14, C.ink, 0.06), 0, y, d / 2));
    for (let i = 0; i < 3; i++) g.add(at(ball(0.12, i === 2 ? C.yellow : light), w * (0.12 + i * 0.09), y, d / 2 + 0.1));
  }
  return bake(g);
}
export function globe(r = 2.2) {
  const land = [[0.5, 0.6, 0.62], [-0.6, 0.35, 0.7], [0.1, -0.5, 0.85], [0.85, -0.1, 0.5], [-0.8, -0.35, 0.45], [-0.1, 0.92, 0.3], [0.2, 0.2, -0.95], [-0.7, 0.4, -0.6]];
  const world = group(ball(r, C.sky));
  land.forEach(([x, y, z], i) => {
    const b = ball(1, C.green), v = new THREE.Vector3(x, y, z).normalize();
    b.position.copy(v).multiplyScalar(r * 0.93);
    b.scale.set(r * (0.3 + (i % 3) * 0.06), r * (0.24 + (i % 2) * 0.1), r * 0.12);
    b.lookAt(v.clone().multiplyScalar(r * 3));
    world.add(b);
  });
  const g = group(at(cyl(1.2, 1.4, 0.5, C.ink), 0, 0.25, 0), at(cyl(0.2, 0.2, 1, C.ink, 12), 0, 0.9, 0), at(world, 0, r + 1.1, 0));
  g.userData.world = world;
  return g;
}
