/* One continuous 3D world. Scrolling moves the camera along a cable from stop to stop,
   and the message rides that cable with you. */
import * as THREE from 'three';
import { C, message } from './models.js';
import { makeStops } from './stops.js';

const GAP = 64;
export const SKY = ['#ffc94d', '#ff8d5c', '#4fdcbc', '#ff9fc0', '#7fcdfb', '#ffd566', '#58dcc0', '#b9a2ff'];
/* Camera: where it stands and what it looks at, measured from each stop. */
const VIEWS = [
  { p: [13, 19, 41], l: [0, 4.2, 0] }, { p: [-9, 15, 41], l: [0, 4.4, 0] }, { p: [4, 14, 53], l: [0, 4.6, 0] }, { p: [-13, 15, 49], l: [1.2, 8.2, 0] },
  { p: [-15, 20, 41], l: [0, 2.6, 0] }, { p: [-10, 17, 53], l: [0, 3.4, 0] }, { p: [11, 21, 44], l: [0, 1.8, 0] }, { p: [-9, 11, 44], l: [0, 7.2, 0] },
];
/* How wide each stop is, so a phone can step back far enough to see it. */
const WIDE = [25, 25, 30, 23, 25, 33, 28, 22];
const ease = (x) => x * x * (3 - 2 * x), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 420);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xffd9c2, 1.9));
  const sun = new THREE.DirectionalLight(0xfff4e2, 2.3);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 90 });
  sun.shadow.normalBias = 0.06;
  scene.add(sun, sun.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 500), new THREE.ShadowMaterial({ color: 0x2a2038, opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1; floor.receiveShadow = true;
  scene.add(floor);

  let dirty = true;
  const texture = new THREE.TextureLoader().load('assets/netpulse.webp', () => { dirty = true; });
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  const stops = makeStops(texture), last = stops.length - 1;
  stops.forEach((s, i) => { s.group.position.x = i * GAP; s.turn = s.goal = 0; scene.add(s.group); });

  /* The cable between stops */
  const cables = [];
  for (let i = 0; i < last; i++) {
    const x = i * GAP, v = (a, y, z) => new THREE.Vector3(x + a, y, z);
    const path = new THREE.CatmullRomCurve3([v(9, -0.7, 9), v(17, -0.7, 13), v(25, 2.6, 3), v(33, 5.4, -4), v(41, 2.6, 4), v(48, -0.7, 13), v(GAP - 9, -0.7, 9)]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 90, 0.24, 10), new THREE.MeshStandardMaterial({ color: C.ink, roughness: 0.6 }));
    tube.castShadow = true;
    scene.add(tube);
    cables.push({ path, tube });
  }
  const msg = message();
  scene.add(msg);

  let w = 1, h = 1, small = false, u = 0, uGoal = 0, time = 0, motion = true;
  function resize() {
    w = innerWidth; h = canvas.clientHeight || innerHeight; small = w < 640 || (w < 861 && w <= h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.75));
    renderer.setSize(w, h, false);
    const size = small ? 1024 : 2048;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    camera.aspect = w / h;
    dirty = true;
  }

  const A = new THREE.Vector3(), B = new THREE.Vector3(), look = new THREE.Vector3(), ride = new THREE.Vector3();
  function frame(view, i, out, target) {
    const far = Math.hypot(view.p[0] - view.l[0], view.p[1] - view.l[1], view.p[2] - view.l[2]);
    const across = (share) => (WIDE[i] + (small ? 0 : 5)) / 2 / (Math.tan(Math.PI / 12) * (w / h) * share) / far;
    const fit = small ? Math.max(1, across(1), 74 / far) : Math.max(clamp(1.95 / (w / h), 0.96, 1.5), across(w < 1100 ? 0.52 : 0.6));
    target.set(view.l[0] + i * GAP, view.l[1], view.l[2]);
    out.set(view.p[0], view.p[1], view.p[2]).sub(new THREE.Vector3(...view.l)).multiplyScalar(fit).add(target);
  }
  const L0 = new THREE.Vector3(), L1 = new THREE.Vector3(), pointer = { x: 0, y: 0, px: 0, py: 0 };

  function step(dt) {
    const move = motion ? (a, b, k) => a + (b - a) * (1 - Math.exp(-k * dt)) : (a, b) => b;
    if (motion) time += dt;
    u = motion ? move(u, uGoal, 7) : Math.round(uGoal);
    if (Math.abs(u - uGoal) < 0.0004) u = motion ? uGoal : u;
    const i = clamp(Math.floor(u), 0, last - 1), f = clamp(u - i, 0, 1), near = Math.round(u);

    stops.forEach((s, k) => {
      const d = Math.abs(u - k);
      s.group.visible = d < 0.985;
      if (!s.group.visible) return;
      s.turn = move(s.turn, s.goal, 9);
      s.group.rotation.y = s.turn;
      s.tick(time, motion ? dt : 0, move, motion, d < 0.45);
    });
    /* The cable is laid out as you leave and gone when you arrive, so it never crosses the words. */
    cables.forEach((c, k) => {
      const q = u - k, all = c.tube.geometry.index.count;
      c.tube.visible = q > 0.02 && q < 0.98;
      const a = clamp((q - 0.62) / 0.36, 0, 1), b = clamp(q / 0.36, 0, 1), snap = (x) => Math.floor((x * all) / 60) * 60;
      c.tube.geometry.setDrawRange(snap(a), snap(b) - snap(a));
    });

    /* The message: in its seat at a stop, on the cable in between. */
    const seat = (k, v) => { stops[k].seat(v, time); v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, stops[k].turn); v.x += k * GAP; return v; };
    const leave = ease(clamp(f / 0.2, 0, 1)), land = ease(clamp((f - 0.8) / 0.2, 0, 1));
    cables[i].path.getPointAt(clamp((f - 0.08) / 0.84, 0, 1), ride);
    ride.y += 1.7;
    seat(i, A).lerp(ride, leave);
    msg.position.copy(A.lerp(seat(i + 1, B), land));
    const riding = leave * (1 - land), lean = motion ? Math.sin(time * 9) * 0.09 * riding : 0;
    const blink = motion && time % 3.4 < 0.13 ? 0.1 : 1;
    msg.userData.eyes.scale.y = blink;

    const e = ease(f);
    frame(VIEWS[i], i, A, L0); frame(VIEWS[i + 1], i + 1, B, L1);
    camera.position.copy(A).lerp(B, e);
    camera.position.y += Math.sin(e * Math.PI) * 5;
    look.copy(L0).lerp(L1, e);
    pointer.px = move(pointer.px, motion ? pointer.x : 0, 4); pointer.py = move(pointer.py, motion ? pointer.y : 0, 4);
    camera.position.x += pointer.px * 2.4; camera.position.y -= pointer.py * 1.5;
    camera.lookAt(look);
    msg.rotation.set(0, Math.atan2(camera.position.x - msg.position.x, camera.position.z - msg.position.z) * 0.85, lean - 0.16 * riding);
    /* Words sit on alternate sides on a wide screen, below the scene on a phone. */
    const side = (k) => (k % 2 ? 1 : -1);
    const shift = small ? 0 : side(i) + (side(i + 1) - side(i)) * e;
    camera.setViewOffset(w, h, shift * w * (w < 861 ? 0.235 : 0.205), small ? h * 0.235 : h * 0.025, w, h);
    camera.updateProjectionMatrix();

    sun.target.position.set(look.x, 0, 0);
    sun.position.set(look.x - 16, 34, 20);
    renderer.render(scene, camera);
    return near;
  }

  /* Drag a stop to turn it; click a model to choose it. */
  const ray = new THREE.Raycaster(), at = new THREE.Vector2();
  function hit(x, y) {
    const s = stops[Math.round(u)];
    at.set((x / w) * 2 - 1, 1 - (y / h) * 2);
    ray.setFromCamera(at, camera);
    let best = null;
    for (const { o, k } of s.hits) { const r = ray.intersectObject(o, true)[0]; if (r && (!best || r.distance < best.d)) best = { d: r.distance, k }; }
    return best && best.k;
  }

  return {
    stops, sky: SKY, resize, step, hit,
    goTo(v) { uGoal = clamp(v, 0, last); },
    get at() { return u; },
    get settled() { return !dirty && Math.abs(u - (motion ? uGoal : Math.round(uGoal))) < 0.0005; },
    clean() { dirty = false; }, touch() { dirty = true; },
    setMotion(v) { motion = v; dirty = true; },
    turn(by) { const s = stops[Math.round(u)]; s.goal = clamp(s.goal + by, -0.85, 0.85); dirty = true; },
    get info() { return renderer.info.render; },
    unturn(k) { stops.forEach((s, i) => { if (i !== k) s.goal = 0; }); },
    point(x, y) { pointer.x = x; pointer.y = y; },
  };
}
