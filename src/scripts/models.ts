// The car is a Mercedes-AMG GT (public/models, CC BY 4.0, credited on the Terms page).
// The workshop parts are built in code.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface Model {
  group: THREE.Group;
  /** t seconds, p scroll progress 0..1 */
  update?: (t: number, p: number) => void;
  /** named points that labels follow */
  anchors?: Record<string, THREE.Object3D>;
  /** inner parts: hidden until the X-ray, and lit by the repair run */
  organs?: Record<string, THREE.Mesh[]>;
  /** the working parts: they glow red in the X-ray while the casing stays faint blue */
  core?: THREE.Object3D[];
  /** fake floor reflection, hidden during the X-ray */
  /** starting angle, and how far the camera looks down */
  yaw: number;
  tilt: number;
}

const RED = 0xc4282c;
const phys = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
const mats = () => ({
  chrome: phys({ color: 0xb9bec6, metalness: 1, roughness: 0.2, envMapIntensity: 0.8 }),
  steel: phys({ color: 0x8e939c, metalness: 1, roughness: 0.34 }),
  dark: phys({ color: 0x23262c, metalness: 0.9, roughness: 0.36 }),
  black: phys({ color: 0x0b0c0e, metalness: 0.3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }),
  red: phys({ color: RED, metalness: 0.25, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 }),
  rubber: phys({ color: 0x0d0e10, metalness: 0, roughness: 0.78 }),
  copper: phys({ color: 0xc77b4a, metalness: 1, roughness: 0.25 }),
  gold: phys({ color: 0xe0a030, metalness: 0.35, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }),
  glow: new THREE.MeshBasicMaterial({ color: 0xc4282c }),
});
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);
const at = (parent: THREE.Object3D, x: number, y: number, z: number) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };

function extrude(shape: THREE.Shape, depth: number, bevel = 0.02, curve = 12) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: curve });
  g.translate(0, 0, -depth / 2);
  return g;
}
function ringShape(r: number, inner: number) {
  const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false);
  if (inner > 0) { const h = new THREE.Path(); h.absarc(0, 0, inner, 0, Math.PI * 2, true); s.holes.push(h); }
  return s;
}
function sector(r0: number, r1: number, a: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, -a, a, false); s.absarc(0, 0, r0, a, -a, true); s.closePath();
  return s;
}
function gearPoints(teeth: number, root: number, tip: number) {
  const pts: THREE.Vector2[] = [], step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    for (const [f, r] of [[-0.5, root], [-0.3, root], [-0.13, tip], [0.13, tip], [0.3, root]] as const) pts.push(new THREE.Vector2(Math.cos(a + f * step) * r, Math.sin(a + f * step) * r));
  }
  return pts;
}
function gear(teeth: number, r: number, depth: number, bore: number, m: THREE.Material, add = 0.045) {
  const s = new THREE.Shape(gearPoints(teeth, r - add, r + add));
  if (bore) { const h = new THREE.Path(); h.absarc(0, 0, bore, 0, Math.PI * 2, true); s.holes.push(h); }
  return mesh(extrude(s, depth, 0.012, 24), m);
}

// ---- brake parts, shared by the wheel and the brake page
function brakeDisc(m: ReturnType<typeof mats>, face: THREE.Material) {
  const g = new THREE.Group();
  for (const z of [-0.07, 0.07]) {
    const s = ringShape(0.9, 0.44);
    for (let i = 0; i < 20; i++) for (let k = 0; k < 4; k++) {
      const a = (i / 20) * Math.PI * 2 + k * 0.11, r = 0.53 + k * 0.1;
      const h = new THREE.Path(); h.absarc(Math.cos(a) * r, Math.sin(a) * r, 0.02, 0, Math.PI * 2, true); s.holes.push(h);
    }
    const d = mesh(extrude(s, 0.05, 0.006, 48), face); d.position.z = z; g.add(d);
  }
  const vane = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.02, 0.1), m.dark, 40), mx = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a); mx.compose(new THREE.Vector3(Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0), q, new THREE.Vector3(1, 1, 1)); vane.setMatrixAt(i, mx); }
  g.add(vane);
  const hat = mesh(extrude(ringShape(0.46, 0.14), 0.16, 0.02, 48), m.dark); hat.position.z = 0.16; g.add(hat);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, b = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6), m.chrome); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.28); g.add(b); }
  return g;
}
function caliper(m: ReturnType<typeof mats>) {
  const g = new THREE.Group();
  const body = mesh(extrude(sector(0.6, 1.0, 0.62), 0.42, 0.05, 20), m.red); g.add(body);
  for (const a of [-0.36, 0, 0.36]) {
    const c = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 28), m.dark); c.rotation.x = Math.PI / 2; c.position.set(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.27); g.add(c);
    const r = mesh(new THREE.TorusGeometry(0.1, 0.014, 10, 32), m.chrome); r.position.copy(c.position); r.position.z = 0.3; g.add(r);
  }
  for (const a of [-0.52, 0.52]) { const b = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), m.chrome); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * 0.94, Math.sin(a) * 0.94, 0.06); g.add(b); }
  return g;
}

function hexNut(m: ReturnType<typeof mats>, s = 1) {
  const g = new THREE.Group(), sh = new THREE.Shape();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i / 6) * Math.PI * 2; i ? sh.lineTo(Math.cos(a) * s, Math.sin(a) * s) : sh.moveTo(Math.cos(a) * s, Math.sin(a) * s); }
  sh.closePath();
  const inner = new THREE.Path(); inner.absarc(0, 0, s * 0.72, 0, Math.PI * 2, true); sh.holes.push(inner);
  g.add(mesh(extrude(sh, s * 0.42, s * 0.06, 48), m.chrome));
  // the M
  const M = new THREE.Shape(), w = s * 0.46, h = s * 0.4, k = s * 0.15;
  M.moveTo(-w, -h); M.lineTo(-w, h); M.lineTo(-w + k, h); M.lineTo(0, -h * 0.12); M.lineTo(w - k, h); M.lineTo(w, h); M.lineTo(w, -h); M.lineTo(w - k, -h); M.lineTo(w - k, h * 0.3); M.lineTo(0, -h * 0.78); M.lineTo(-w + k, h * 0.3); M.lineTo(-w + k, -h); M.closePath();
  g.add(mesh(extrude(M, s * 0.26, s * 0.025), m.red));
  const thread = mesh(new THREE.TorusGeometry(s * 0.72, s * 0.025, 12, 64), m.dark); g.add(thread);
  return g;
}

export function brake(): Model {
  const m = mats(), group = new THREE.Group();
  const face = phys({ color: 0x80858d, metalness: 1, roughness: 0.32, emissive: 0xff2a10, emissiveIntensity: 0 });
  const disc = brakeDisc(m, face), cal = caliper(m); cal.rotation.z = 0.9; cal.scale.setScalar(1.06); group.add(disc, cal);
  // brake pads either side of the disc, inside the caliper
  const pads = new THREE.Group();
  for (const z of [-0.17, 0.17]) { const pad = mesh(extrude(sector(0.6, 0.94, 0.5), 0.07, 0.01, 20), m.dark); pad.position.z = z; pads.add(pad); const back = mesh(extrude(sector(0.6, 0.94, 0.52), 0.025, 0.004, 20), m.steel); back.position.z = z + Math.sign(z) * 0.05; pads.add(back); }
  pads.rotation.z = 0.9; group.add(pads);
  const n = 160, pos = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random()]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sparks = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe1571b, size: 0.026, transparent: true, depthWrite: false })); group.add(sparks);
  return {
    group, yaw: -0.55, tilt: 0.1,
    anchors: { 'Drilled disc': at(disc, -0.62, -0.35, 0.1), Caliper: at(cal, 0.82, 0, 0.3), 'Brake pads': at(pads, 0.78, 0.1, 0.2), 'Hub bolts': at(disc, 0.1, -0.3, 0.3) },
    core: [cal, pads],
    update(t, p) {
      disc.position.z = -p * 0.7; cal.position.z = p * 0.9; pads.position.z = p * 0.45; disc.rotation.z = -t * 1.6; const hot = 0.5 + 0.5 * Math.sin(t * 0.9); face.emissiveIntensity = hot * 0.22;
      for (let i = 0; i < n; i++) { const k = (t * (0.5 + seed[i][0]) * 0.8 + seed[i][1]) % 1, a = 1.5 + seed[i][2] * 0.5, r = 0.85 + k * 1.1; pos.set([Math.cos(a + k) * r, Math.sin(a + k) * r - k * k * 1.2, 0.2 + (seed[i][0] - 0.5) * k], i * 3); }
      geo.attributes.position.needsUpdate = true; (sparks.material as THREE.PointsMaterial).opacity = hot;
    },
  };
}

export function engine(): Model {
  const m = mats(), group = new THREE.Group(), R = 0.32, L = 0.95, sp = 0.72, phases = [0, Math.PI, Math.PI, 0];
  const glass = phys({ color: 0xffffff, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const crank = new THREE.Group(); group.add(crank);
  const pistons: THREE.Group[] = [], rods: THREE.Group[] = [], valves: THREE.Group[] = [];
  const rodShape = new THREE.Shape(); rodShape.moveTo(-0.1, 0); rodShape.lineTo(-0.055, L); rodShape.lineTo(0.055, L); rodShape.lineTo(0.1, 0); rodShape.closePath();
  phases.forEach((ph, i) => {
    const x = (i - 1.5) * sp;
    const main = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 32), m.chrome); main.rotation.z = Math.PI / 2; main.position.x = x - sp / 2; crank.add(main);
    const throwG = new THREE.Group(); throwG.rotation.x = ph; throwG.position.x = x; crank.add(throwG);
    const pin = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 28), m.chrome); pin.rotation.z = Math.PI / 2; pin.position.y = R; throwG.add(pin);
    for (const dx of [-0.2, 0.2]) { const s = new THREE.Shape(); s.absarc(0, -0.06, 0.4, Math.PI * 1.02, Math.PI * 1.98, false); s.lineTo(0.12, R + 0.1); s.lineTo(-0.12, R + 0.1); s.closePath(); const w = mesh(extrude(s, 0.07, 0.02, 24), m.steel); w.rotation.y = Math.PI / 2; w.position.x = dx; throwG.add(w); }
    const rod = new THREE.Group(); const rb = mesh(extrude(rodShape, 0.1, 0.02), m.steel); rb.rotation.y = Math.PI / 2; rod.add(rb);
    const big = mesh(new THREE.TorusGeometry(0.14, 0.05, 14, 32), m.steel); big.rotation.y = Math.PI / 2; rod.add(big); group.add(rod); rods.push(rod);
    const pis = new THREE.Group(); pis.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.34, 48), m.chrome));
    for (const y of [0.06, 0.1, 0.14]) { const ring = mesh(new THREE.TorusGeometry(0.301, 0.012, 8, 48), m.dark); ring.rotation.x = Math.PI / 2; ring.position.y = y; pis.add(ring); }
    group.add(pis); pistons.push(pis);
    const cyl = mesh(new THREE.CylinderGeometry(0.325, 0.325, 1.15, 48, 1, true), glass); cyl.position.set(x, 1.15, 0); group.add(cyl);
    for (const y of [0.6, 1.72]) { const tor = mesh(new THREE.TorusGeometry(0.335, 0.022, 10, 48), m.red); tor.rotation.x = Math.PI / 2; tor.position.set(x, y, 0); group.add(tor); }
    const v = new THREE.Group(); for (const z of [-0.13, 0.13]) { const st = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 12), m.chrome); st.position.set(0, 0.25, z); const hd = mesh(new THREE.CylinderGeometry(0.03, 0.11, 0.06, 24), m.chrome); hd.position.set(0, 0, z); v.add(st, hd); }
    v.position.set(x, 1.76, 0); group.add(v); valves.push(v);
  });
  const endMain = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 32), m.chrome); endMain.rotation.z = Math.PI / 2; endMain.position.x = sp * 2; crank.add(endMain);
  const fly = new THREE.Group(); fly.add(gear(48, 0.62, 0.12, 0.2, m.dark, 0.025)); fly.rotation.y = Math.PI / 2; fly.position.x = sp * 2 + 0.22; crank.add(fly); const tail = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 24), m.chrome); tail.rotation.z = Math.PI / 2; tail.position.x = sp * 2 + 0.16; crank.add(tail);
  const cams: THREE.Group[] = [];
  for (const z of [-0.13, 0.13]) { const cam = new THREE.Group(); const rodc = mesh(new THREE.CylinderGeometry(0.045, 0.045, sp * 4.3, 20), m.chrome); rodc.rotation.z = Math.PI / 2; cam.add(rodc); phases.forEach((_, i) => { const lobe = mesh(extrude((() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.08, Math.PI, 0, false); s.lineTo(0.03, 0.17); s.lineTo(-0.03, 0.17); s.closePath(); return s; })(), 0.1, 0.01), m.steel); lobe.rotation.set(0, Math.PI / 2, 0); lobe.position.x = (i - 1.5) * sp; const h = new THREE.Group(); h.rotation.x = [0, 1.57, -1.57, 3.14][i]; h.add(lobe); cam.add(h); }); cam.position.set(0, 2.38, z * 1.6); group.add(cam); cams.push(cam); }
  // timing chain
  const x0 = -sp * 2 - 0.24, sprockets: THREE.Group[] = [];
  for (const [y, z, r] of [[0, 0, 0.2], [2.38, -0.21, 0.19], [2.38, 0.21, 0.19]]) { const g = new THREE.Group(); const w = new THREE.Group(); w.add(gear(18, r, 0.07, 0.05, m.red, 0.02)); g.add(w); g.rotation.y = Math.PI / 2; g.position.set(x0, y, z); group.add(g); sprockets.push(w); }
  const path = new THREE.CatmullRomCurve3([[0, -0.2, 0], [0, 0, 0.22], [0, 1.1, 0.34], [0, 2.34, 0.42], [0, 2.58, 0.21], [0, 2.58, -0.21], [0, 2.34, -0.42], [0, 1.1, -0.34], [0, 0, -0.22]].map(([, y, z]) => new THREE.Vector3(x0, y, z)), true);
  const N = 90, chain = new THREE.InstancedMesh(new RoundedBoxGeometry(0.09, 0.038, 0.06, 2, 0.012), m.steel, N), o = new THREE.Object3D(); group.add(chain);
  const shell = phys({ color: 0x2b2f36, metalness: 0.8, roughness: 0.4, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
  const block = mesh(new RoundedBoxGeometry(sp * 4.1, 0.5, 0.95, 4, 0.08), shell); block.position.set(0, 0.62, 0); group.add(block);
  const sump = mesh(new RoundedBoxGeometry(sp * 3.6, 0.36, 1.0, 4, 0.12), phys({ color: 0x1a1d22, metalness: 0.7, roughness: 0.45 })); sump.position.set(0, -0.74, 0); group.add(sump);
  const head = mesh(new RoundedBoxGeometry(sp * 4.2, 0.3, 0.9, 4, 0.1), shell); head.position.set(0, 2.05, 0); group.add(head);
  const cover = mesh(new RoundedBoxGeometry(sp * 4.0, 0.16, 0.8, 4, 0.07), phys({ color: RED, metalness: 0.3, roughness: 0.25, clearcoat: 1 })); cover.position.set(0, 2.74, 0); group.add(cover);
  group.children.forEach((c) => (c.position.y -= 1.1));
  return {
    group, yaw: -0.55, tilt: 0.16,
    core: [crank, ...pistons, ...rods, ...valves, ...cams],
    anchors: { 'Timing chain': at(group, x0, 0.2, 0.34), Piston: at(pistons[1], 0, 0.1, 0.3), Crankshaft: at(group, 0.1, -1.4, 0.2), Valves: at(valves[2], 0, 0.3, 0.13), Camshaft: at(group, 1.0, 1.3, 0.2), Flywheel: at(group, sp * 2 + 0.3, -1.1, 0.55) },
    update(t) {
      const th = t * 2.2; crank.rotation.x = th;
      phases.forEach((ph, i) => {
        const a = th + ph, x = (i - 1.5) * sp, py = Math.cos(a) * R, pz = Math.sin(a) * R, top = py + Math.sqrt(L * L - pz * pz);
        pistons[i].position.set(x, top - 1.1 + 0.06, 0);
        rods[i].position.set(x, py - 1.1, pz); rods[i].rotation.x = Math.atan2(-pz, top - py);
        valves[i].position.y = 0.66 - Math.max(0, Math.sin(th / 2 + i * 1.57)) * 0.08;
      });
      cams.forEach((c, i) => (c.rotation.x = th / 2 + i)); sprockets.forEach((s, i) => (s.rotation.z = i ? -th / 2 : -th));
      for (let i = 0; i < N; i++) { const u = (((i / N + t * 0.05) % 1) + 1) % 1; path.getPointAt(u, o.position); const tan = path.getTangentAt(u); o.rotation.set(Math.atan2(-tan.y, tan.z), 0, 0); o.updateMatrix(); chain.setMatrixAt(i, o.matrix); }
      chain.instanceMatrix.needsUpdate = true;
    },
  };
}

export function gearbox(): Model {
  const m = mats(), group = new THREE.Group(), stages: { sun: THREE.Object3D; planets: THREE.Object3D[]; carrier: THREE.Group; g: THREE.Group; dir: number }[] = [];
  for (const [z, s, dir] of [[0.75, 1, 1], [-0.1, 0.86, -1], [-0.85, 0.72, 1]]) {
    const g = new THREE.Group(); g.position.z = z; g.scale.setScalar(s);
    const sh = ringShape(1.5, 0); sh.holes.push(new THREE.Path(gearPoints(48, 1.2 - 0.04, 1.2 + 0.05).reverse()));
    g.add(mesh(extrude(sh, 0.34, 0.03, 96), dir > 0 ? m.dark : m.red));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.46, 6), m.chrome); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * 1.38, Math.sin(a) * 1.38, 0); g.add(b); }
    const sun = gear(18, 0.45, 0.4, 0.14, m.copper, 0.035); g.add(sun);
    const carrier = new THREE.Group(); g.add(carrier); const planets: THREE.Object3D[] = [];
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2, pl = gear(15, 0.375, 0.38, 0.12, m.chrome, 0.035); pl.position.set(Math.cos(a) * 0.825, Math.sin(a) * 0.825, 0); carrier.add(pl); planets.push(pl); const pin = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.56, 24), m.steel); pin.rotation.x = Math.PI / 2; pin.position.copy(pl.position); carrier.add(pin); }
    const tri = new THREE.Shape(); for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; tri.absarc(Math.cos(a) * 0.825, Math.sin(a) * 0.825, 0.18, a - 1.05, a + 1.05, false); } tri.closePath();
    const bore = new THREE.Path(); bore.absarc(0, 0, 0.52, 0, Math.PI * 2, true); tri.holes.push(bore);
    const plate = mesh(extrude(tri, 0.05, 0.015, 24), m.steel); plate.position.z = -0.27; carrier.add(plate);
    group.add(g); stages.push({ sun, planets, carrier, g, dir });
  }
  const shaft = mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.4, 40), m.chrome); shaft.rotation.x = Math.PI / 2; group.add(shaft);
  const base = stages.map((s) => s.g.position.z);
  return {
    group, yaw: -0.65, tilt: 0.16,
    core: stages.flatMap((s) => [s.sun, s.carrier]),
    anchors: { 'Sun gear': at(stages[0].g, 0.2, 0.3, 0.25), 'Planet gear': at(stages[0].planets[0], 0, 0, 0.25), 'Ring gear': at(stages[0].g, 0, 1.35, 0.2), 'Second stage': at(stages[1].g, -1.1, -0.7, 0), Shaft: at(group, 0, 0, -1.6) },
    update(t, p) {
      stages.forEach((s, i) => {
        const th = t * 0.9 * s.dir, c = (th * 18) / 66;
        s.sun.rotation.z = th; s.carrier.rotation.z = c;
        s.planets.forEach((pl, k) => { const a = (k / 3) * Math.PI * 2; pl.rotation.z = a + (a * 18) / 15 + Math.PI + Math.PI / 15 - ((th - c) * 18) / 15 - a * 0; });
        s.g.position.z = base[i] * (1 + p * 0.7);
      });
    },
  };
}

export function ac(): Model {
  const m = mats(), group = new THREE.Group(), fan = new THREE.Group();
  const shroud = mesh(new THREE.TorusGeometry(1.28, 0.1, 24, 96), m.black), ring = mesh(new THREE.TorusGeometry(1.28, 0.028, 12, 96), m.red); ring.position.z = 0.1; group.add(shroud, ring);
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Shape(); s.moveTo(0.28, -0.1); s.bezierCurveTo(0.6, -0.24, 0.95, -0.16, 1.15, 0.12); s.bezierCurveTo(1.16, 0.28, 1.1, 0.4, 1.02, 0.46); s.bezierCurveTo(0.8, 0.2, 0.55, 0.14, 0.28, 0.14); s.closePath();
    const b = mesh(extrude(s, 0.03, 0.012, 24), m.chrome), h = new THREE.Group(); b.rotation.x = 0.5; h.add(b); h.rotation.z = (i / 9) * Math.PI * 2; fan.add(h);
  }
  const hub = mesh(extrude(ringShape(0.3, 0), 0.24, 0.06, 48), m.dark); fan.add(hub); const nut = hexNut(m, 0.17); nut.position.z = 0.2; fan.add(nut); group.add(fan);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5, arm = mesh(new RoundedBoxGeometry(1.1, 0.07, 0.07, 3, 0.03), m.dark); arm.position.set(Math.cos(a) * 0.75, Math.sin(a) * 0.75, -0.24); arm.rotation.z = a; group.add(arm); }
  // condenser coil
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 10; i++) { const y = -1.35 + i * 0.27, x = i % 2 ? 1.3 : -1.3; pts.push(new THREE.Vector3(x, y, 0), new THREE.Vector3(-x * 0.02 + (i % 2 ? -1.3 : 1.3), y, 0)); }
  const coil = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.08), 500, 0.045, 12), m.copper); coil.position.z = -0.75; group.add(coil);
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 2.8, 0.22), m.steel, 48), o = new THREE.Object3D(); for (let i = 0; i < 48; i++) { o.position.set(-1.28 + (i / 47) * 2.56, 0, -0.75); o.updateMatrix(); fins.setMatrixAt(i, o.matrix); } group.add(fins);
  const n = 420, pos = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random()]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  group.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x6f8fb5, size: 0.024, transparent: true, opacity: 0.75, depthWrite: false })));
  return {
    group, yaw: -0.5, tilt: 0.1,
    core: [coil, fan],
    anchors: { Fan: at(fan, 0.7, 0.2, 0.1), Condenser: at(coil, 1.1, 1.25, 0), 'Refrigerant line': at(coil, -1.3, -0.8, 0) },
    update(t, p) {
      fan.position.z = p * 0.8; coil.position.z = -0.75 - p * 0.8; fins.position.z = -p * 0.8; fan.rotation.z = -t * 2.6;
      for (let i = 0; i < n; i++) { const k = (t * 0.28 + seed[i][0]) % 1, a = seed[i][1] * Math.PI * 2 - k * 3, r = (0.35 + seed[i][2] * 0.75) * (1 + k * 0.35); pos.set([Math.cos(a) * r, Math.sin(a) * r, 0.1 + k * 2.6], i * 3); }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

export function battery(): Model {
  const m = mats(), group = new THREE.Group();
  group.add(mesh(new RoundedBoxGeometry(2.4, 1.35, 1.3, 6, 0.08), m.black));
  const lid = mesh(new RoundedBoxGeometry(2.46, 0.26, 1.36, 6, 0.07), m.red); lid.position.y = 0.72; group.add(lid);
  for (let i = 0; i < 6; i++) { const c = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 28), m.dark); c.position.set(-0.8 + i * 0.32, 0.87, 0.28); group.add(c); }
  const cells = new THREE.Group(); group.add(cells);
  for (let i = 0; i < 18; i++) { const pl = mesh(new THREE.BoxGeometry(0.04, 0.95, 1.05), i % 2 ? m.copper : m.steel); pl.position.set(-0.98 + i * 0.115, -0.08, 0); cells.add(pl); }
  const tops: THREE.Vector3[] = [];
  for (const x of [-0.9, 0.9]) { const tm = mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.26, 32), x < 0 ? m.chrome : m.copper); tm.position.set(x, 0.96, -0.3); group.add(tm); const cl = mesh(new THREE.TorusGeometry(0.17, 0.05, 14, 32), x < 0 ? m.dark : m.red); cl.rotation.x = Math.PI / 2; cl.position.set(x, 0.94, -0.3); group.add(cl); tops.push(new THREE.Vector3(x, 1.12, -0.3));
    const cable = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.94, -0.45), new THREE.Vector3(x * 1.1, 1.25, -0.8), new THREE.Vector3(x * 1.3, 0.9, -1.0)]), 40, 0.065, 12), x < 0 ? m.rubber : m.red); group.add(cable); }
  const b = new THREE.Shape(); [[0.12, 0.46], [-0.3, -0.06], [-0.04, -0.06], [-0.14, -0.48], [0.3, 0.08], [0.04, 0.08]].forEach(([x, y], i) => (i ? b.lineTo(x, y) : b.moveTo(x, y))); b.closePath();
  const boltMat = phys({ color: RED, emissive: 0xff2d32, emissiveIntensity: 1, roughness: 0.3 }), bolt = mesh(extrude(b, 0.05, 0.015), boltMat); bolt.position.z = 0.68; group.add(bolt);
  const arcs = [0, 1, 2].map(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xc4282c, transparent: true })); group.add(l); return l; });
  return {
    group, yaw: -0.5, tilt: 0.26,
    core: [cells, bolt],
    anchors: { Terminal: at(group, 0.9, 1.1, -0.3), Cells: at(group, -0.6, 0.1, 0.5), Cable: at(group, -1.2, 1.05, -0.95), Casing: at(group, 0.9, -0.5, 0.66) },
    update(t, p) {
      arcs.forEach((l, k) => { const a = l.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 25; i++) { const u = i / 24, j = Math.sin(u * Math.PI); a.setXYZ(i, tops[0].x + (tops[1].x - tops[0].x) * u, 1.12 + j * (0.42 + k * 0.1) + (Math.random() - 0.5) * 0.16 * j, -0.3 + (Math.random() - 0.5) * 0.16 * j); } a.needsUpdate = true; (l.material as THREE.LineBasicMaterial).opacity = Math.sin(t * (7 + k * 3)) > -0.2 ? 0.9 : 0.15; });
      boltMat.emissiveIntensity = 0.7 + Math.sin(t * 4) * 0.4;
    },
  };
}

export function scanner(): Model {
  const m = mats(), group = new THREE.Group();
  group.add(mesh(new RoundedBoxGeometry(2.7, 1.95, 0.24, 6, 0.11), m.black));
  for (const x of [-1.34, 1.34]) for (const y of [-0.96, 0.96]) { const b = mesh(new RoundedBoxGeometry(0.46, 0.46, 0.34, 5, 0.13), m.red); b.position.set(x * 0.94, y * 0.92, 0); group.add(b); }
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 700; const c = cv.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const scr = mesh(new THREE.PlaneGeometry(2.3, 1.57), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = 0.125; group.add(scr);
  const cable = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.5, -0.95, 0], [0.5, -1.5, 0], [0.1, -1.8, 0.3], [-0.6, -1.5, 0.75], [-1.15, -1.62, 0.8]].map((v) => new THREE.Vector3(...(v as [number, number, number])))), 80, 0.06, 14), m.rubber); group.add(cable);
  const plug = new THREE.Group(); plug.add(mesh(new RoundedBoxGeometry(0.5, 0.26, 0.34, 4, 0.06), m.dark)); const lip = mesh(new RoundedBoxGeometry(0.1, 0.2, 0.28, 3, 0.03), m.red); lip.position.x = -0.28; plug.add(lip); plug.position.set(-1.36, -1.63, 0.8); group.add(plug);
  const board = mesh(new RoundedBoxGeometry(2.1, 1.4, 0.04, 2, 0.02), m.dark); group.add(board);
  const chips = new THREE.Group(); group.add(chips);
  for (let i = 0; i < 14; i++) { const ch = mesh(new THREE.BoxGeometry(0.16 + (i % 3) * 0.1, 0.14 + (i % 2) * 0.12, 0.06), i % 4 ? m.steel : m.copper); ch.position.set(-0.85 + (i % 7) * 0.28, i < 7 ? 0.35 : -0.35, 0.03); chips.add(ch); }
  const mods = ['ENGINE', 'GEARBOX', 'ABS / ESP', 'AIRBAG', 'AIRMATIC', 'CLIMATE', 'BODY', 'NETWORK'];
  let last = -1;
  return {
    group, yaw: -0.45, tilt: 0.06,
    core: [board, chips],
    anchors: { 'Module list': at(group, -0.7, 0.3, 0.15), 'Live data': at(group, 0.6, 0.3, 0.15), 'OBD plug': at(group, -1.36, -1.6, 0.9) },
    update(t, p) {
      if (t - last > 0.05) {
        last = t; c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, 1024, 700);
        c.fillStyle = '#c4282c'; c.fillRect(0, 0, 1024, 74); c.fillStyle = '#fff'; c.font = '800 34px Archivo, Arial'; c.fillText('FULL MODULE SCAN', 34, 50);
        const pr = (t * 0.12) % 1; c.textAlign = 'right'; c.fillText(Math.round(pr * 100) + '%', 990, 50); c.textAlign = 'left';
        mods.forEach((x, i) => { const y = 128 + i * 52, done = pr * 9 > i + 1, on = !done && pr * 9 > i; c.fillStyle = on ? '#2a1214' : '#15171b'; c.fillRect(34, y - 32, 400, 44); c.fillStyle = done ? '#fff' : on ? '#ff6a6e' : '#666c76'; c.font = '600 25px Archivo, Arial'; c.fillText(x, 54, y); c.fillText(done ? '✓' : on ? '•••' : '', 384, y); });
        c.strokeStyle = '#22252b'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(470, 110 + i * 58); c.lineTo(990, 110 + i * 58); c.stroke(); }
        [['#e1373b', 0.9, 190], ['#f5f5f4', 1.7, 350]].forEach(([col, f, y0]) => { c.strokeStyle = col as string; c.lineWidth = 5; c.beginPath(); for (let x = 0; x <= 520; x += 5) { const u = x / 520 * 10 + t * 3 * (f as number), y = (y0 as number) + Math.sin(u) * 26 + (Math.sin(u * 3.1) > 0.94 ? -54 : 0); x ? c.lineTo(470 + x, y) : c.moveTo(470, y); } c.stroke(); });
        c.fillStyle = '#22252b'; c.fillRect(34, 600, 956, 26); c.fillStyle = '#e1373b'; c.fillRect(34, 600, 956 * pr, 26);
        c.fillStyle = '#a9afb9'; c.font = '500 24px Archivo, Arial'; c.fillText('Illustration of a module scan', 34, 668);
        tex.needsUpdate = true;
      }
    },
  };
}

export function oil(): Model {
  const m = mats(), group = new THREE.Group();
  const geo = new THREE.CircleGeometry(1.9, 96, 0, Math.PI * 2);
  // polar grid for ripples
  const R = 60, A = 120, pos: number[] = [], idx: number[] = [];
  for (let r = 0; r <= R; r++) for (let a = 0; a <= A; a++) { const rr = (r / R) * 1.9, th = (a / A) * Math.PI * 2; pos.push(Math.cos(th) * rr, 0, Math.sin(th) * rr); }
  for (let r = 0; r < R; r++) for (let a = 0; a < A; a++) { const i = r * (A + 1) + a; idx.push(i, i + 1, i + A + 1, i + 1, i + A + 2, i + A + 1); }
  geo.dispose(); const pool = new THREE.BufferGeometry(); pool.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pool.setIndex(idx);
  const liquid = mesh(pool, m.gold); (liquid.material as THREE.Material).side = THREE.DoubleSide; group.add(liquid);
  const rim = mesh(new THREE.TorusGeometry(1.93, 0.09, 20, 128), m.chrome); rim.rotation.x = Math.PI / 2; group.add(rim);
  const dish = mesh(new THREE.LatheGeometry([[0, -0.45], [1.3, -0.42], [1.75, -0.2], [1.93, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 96), m.black); (dish.material as THREE.Material).side = THREE.DoubleSide; group.add(dish);
  const dropPts: THREE.Vector2[] = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI; dropPts.push(new THREE.Vector2(0.3 * Math.sin(a) * Math.pow(Math.sin(a / 2), 1.5), 0.42 * Math.cos(a))); }
  const drops = [0, 1, 2].map(() => { const d = mesh(new THREE.LatheGeometry(dropPts, 48), m.gold); group.add(d); return d; });
  const bottle = new THREE.Group();
  const bs = new THREE.Shape(); bs.moveTo(-0.5, -0.8); bs.lineTo(0.5, -0.8); bs.lineTo(0.5, 0.35); bs.quadraticCurveTo(0.5, 0.75, 0.2, 0.9); bs.lineTo(-0.12, 0.9); bs.quadraticCurveTo(-0.5, 0.8, -0.5, 0.45); bs.closePath();
  const hole = new THREE.Path(); hole.moveTo(0.16, -0.1); hole.lineTo(0.34, -0.1); hole.lineTo(0.34, 0.34); hole.lineTo(0.22, 0.46); hole.lineTo(0.16, 0.4); hole.closePath(); bs.holes.push(hole);
  bottle.add(mesh(extrude(bs, 0.42, 0.07, 20), m.red)); const cap = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 32), m.dark); cap.position.set(0.04, 1.06, 0); bottle.add(cap);
  const label = hexNut(m, 0.2); label.position.set(-0.17, -0.3, 0.3); label.scale.z = 0.3; bottle.add(label);
  bottle.position.set(1.0, 1.95, -0.2); bottle.rotation.z = 2.15; bottle.scale.setScalar(0.85); group.add(bottle);
  const p0 = pool.attributes.position as THREE.BufferAttribute;
  group.position.y = -0.75;
  return {
    group, yaw: -0.3, tilt: 0.36,
    core: [liquid, ...drops],
    anchors: { 'MB-approved oil': at(group, 1.1, 2.2, 0.2), 'Right grade': at(group, 0.05, 0.6, 0.2), 'Exact fill level': at(group, -1.2, 0, 0.8) },
    update(t, p) {
      for (let r = 0; r <= R; r++) { const rr = (r / R) * 1.9, y = Math.sin(rr * 11 - t * 5) * 0.055 * Math.exp(-rr * 0.9); for (let a = 0; a <= A; a++) p0.setY(r * (A + 1) + a, y); }
      p0.needsUpdate = true; pool.computeVertexNormals();
      drops.forEach((d, i) => { const k = (t * 0.55 + i / 3) % 1; d.position.set(0.02, 1.35 - k * k * 1.6, 0); const s = Math.min(1, k * 5) * (k > 0.9 ? (1 - k) * 10 : 1); d.scale.set(s * 0.8, s * (0.8 + k * 0.5), s * 0.8); });
    },
  };
}

// ---- the car
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
function shadow(w: number, d: number, a = 0.62) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 126); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.68, `rgba(0,0,0,${a * 0.85})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m;
}
let file: Promise<THREE.Group> | undefined; // shared by every scene on the page
const load = () => (file ??= (() => { const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); return l.loadAsync(`${base}/models/amg-gt.glb`).then((g) => g.scene); })());

// Simple shapes for what sits under the body. Front of the car is -x, up is y.
function innards() {
  const g = new THREE.Group(), organs: Record<string, THREE.Mesh[]> = {}, anchors: Record<string, THREE.Object3D> = {};
  const add = (key: string, geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const m = mesh(geo, phys({ color: 0x8d939c, metalness: 0.2, roughness: 0.5, emissive: 0x2a4a6a, emissiveIntensity: 0.6, envMapIntensity: 0.35 })); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); (organs[key] ??= []).push(m); return m;
  };
  const H = Math.PI / 2;
  // V8
  add('engine', new RoundedBoxGeometry(0.62, 0.22, 0.34, 3, 0.04), -1.02, -0.14, 0);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) add('engine', new THREE.CylinderGeometry(0.075, 0.075, 0.3, 20), -1.24 + i * 0.15, 0.04, s * 0.17, s * 0.62); add('engine', new RoundedBoxGeometry(0.64, 0.09, 0.2, 3, 0.03), -1.02, 0.17, s * 0.26, s * 0.62); }
  add('engine', new THREE.CylinderGeometry(0.1, 0.1, 0.5, 24), -1.02, 0.16, 0, 0, 0, H);
  add('oil', new RoundedBoxGeometry(0.56, 0.12, 0.3, 3, 0.04), -1.02, -0.33, 0);
  add('oil', new THREE.CylinderGeometry(0.06, 0.06, 0.16, 20), -0.76, -0.3, 0.22);
  // gearbox at the back axle, joined to the engine by the torque tube
  add('gearbox', new THREE.CylinderGeometry(0.2, 0.13, 0.62, 28), 1.12, -0.22, 0, 0, 0, H);
  add('gearbox', new THREE.CylinderGeometry(0.24, 0.24, 0.12, 28), 0.78, -0.22, 0, 0, 0, H);
  add('gearbox', new THREE.CylinderGeometry(0.045, 0.045, 1.5, 18), 0.02, -0.24, 0, 0, 0, H);
  add('gearbox', new THREE.CylinderGeometry(0.03, 0.03, 1.7, 14), 1.3, -0.28, 0, H);
  // brakes
  for (const x of [-1.45, 1.3]) for (const z of [-0.84, 0.84]) { add('brakes', new THREE.TorusGeometry(0.17, 0.045, 14, 40), x, -0.285, z); add('brakes', new RoundedBoxGeometry(0.12, 0.2, 0.12, 3, 0.03), x + 0.2, -0.22, z); }
  // AC: condenser and compressor
  add('ac', new RoundedBoxGeometry(0.06, 0.36, 1.0, 2, 0.02), -2.0, -0.16, 0);
  for (let i = 0; i < 5; i++) add('ac', new THREE.CylinderGeometry(0.014, 0.014, 1.0, 8), -2.05, -0.3 + i * 0.07, 0, H);
  add('ac', new THREE.CylinderGeometry(0.09, 0.09, 0.2, 22), -1.45, -0.16, 0.34, 0, 0, H);
  // battery and wiring
  add('battery', new RoundedBoxGeometry(0.36, 0.24, 0.26, 3, 0.03), 1.75, -0.02, -0.4);
  for (const z of [-0.62, 0.62]) add('battery', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.7, 0, -0.4], [1.2, -0.05, z], [0, -0.22, z], [-0.9, 0, z], [-1.6, 0.02, z * 0.8]].map((v) => new THREE.Vector3(...(v as [number, number, number])))), 80, 0.018, 8), 0, 0, 0);
  // diagnostic socket and control units
  add('diagnostics', new RoundedBoxGeometry(0.14, 0.1, 0.2, 2, 0.02), -0.42, -0.02, 0.42);
  add('diagnostics', new RoundedBoxGeometry(0.2, 0.06, 0.26, 2, 0.02), -0.3, 0.02, -0.3);
  // steering, suspension struts, exhaust
  for (const x of [-1.45, 1.3]) for (const z of [-0.62, 0.62]) add('suspension', new THREE.CylinderGeometry(0.06, 0.06, 0.42, 16), x, -0.05, z);
  for (const z of [-0.3, 0.3]) add('exhaust', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.9, -0.2, z], [-0.5, -0.42, z], [0.9, -0.42, z], [1.6, -0.38, z], [2.1, -0.38, z * 1.6]].map((v) => new THREE.Vector3(...(v as [number, number, number])))), 80, 0.045, 12), 0, 0, 0);
  const spot = (k: string, x: number, y: number, z: number) => (anchors[k] = at(g, x, y, z));
  spot('engine', -1.02, 0.28, 0); spot('gearbox', 1.1, -0.05, 0); spot('brakes', -1.45, -0.285, 0.95); spot('ac', -2.05, -0.05, 0.3); spot('battery', 1.75, 0.14, -0.4); spot('oil', -0.85, -0.36, 0.25); spot('diagnostics', -0.42, 0.06, 0.42); spot('body', 0.35, -0.12, 0.95); spot('paint', 0.5, 0.6, 0); spot('suspension', 1.3, -0.05, 0.8);
  return { g, organs, anchors };
}
async function car(el: HTMLElement, o: { paint: string; tyre: string; hide: string; turn: number; color: number }): Promise<Model> {
  const src = (await load()).clone(true), outer = new THREE.Group();
  const paint = phys({ color: o.color, metalness: 0.35, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5 });
  const drop: THREE.Object3D[] = [], sized: THREE.Object3D[] = [];
  src.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const name = (m.material as THREE.Material).name;
    if (name === o.hide) { drop.push(m); return; }
    if (name === o.paint) { m.material = paint; sized.push(m); } else m.material = (m.material as THREE.Material).clone();
    if (name === o.tyre) sized.push(m);
  });
  drop.forEach((d) => d.removeFromParent());
  src.traverse((m) => {
    if (!(m instanceof THREE.Mesh) || m.material === paint) return;
    const x = m.material as THREE.MeshStandardMaterial;
    if (x.transparent || x.opacity < 1) { x.color.set(0x0b0e13); x.opacity = 0.62; x.roughness = 0.02; x.metalness = 0.3; x.envMapIntensity = 1.6; }
    if (x.name === o.tyre) { x.color.set(0x121314); x.roughness = 0.82; x.metalness = 0; }
  });
  const turned = new THREE.Group(); turned.rotation.y = o.turn; turned.add(src); outer.add(turned);
  // measure the car by its wheels and painted body; the file also holds far-off helper objects
  const box = new THREE.Box3(); outer.updateMatrixWorld(true); sized.forEach((m) => box.expandByObject(m));
  const s = box.getSize(new THREE.Vector3()), k = 4.7 / s.x, c = box.getCenter(new THREE.Vector3()).multiplyScalar(k), group = new THREE.Group();
  outer.scale.setScalar(k); outer.position.set(-c.x, -c.y, -c.z); group.add(outer);
  const gy = (-s.y * k) / 2;
  // ground shadow: a wide soft one and a darker contact one right under the body and wheels
  const sh = shadow(6.0, 3.1, 0.7); sh.position.y = gy + 0.01; sh.userData.skip = true; group.add(sh);
  const contact = shadow(4.6, 1.8, 1); contact.position.y = gy + 0.014; contact.userData.skip = true; group.add(contact);
  const { g, organs, anchors } = innards(); group.add(g);
  const target = new THREE.Color(o.color);
  el.closest('section')?.addEventListener('paint', (e) => target.set((e as CustomEvent<string>).detail));
  return { group, anchors, organs, yaw: 2.2, tilt: 0.17, update: () => { paint.color.lerp(target, 0.08); } };
}
const gt = (el: HTMLElement) => car(el, { paint: 'Material.001', tyre: 'Material.023', hide: 'Material.035', turn: -0.2276, color: Number(el.dataset.color ?? RED) });

export const builders: Record<string, (el: HTMLElement) => Model | Promise<Model>> = { brake, engine, gearbox, ac, battery, scanner, oil, body: gt, paint: gt, gt };
