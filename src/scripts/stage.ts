// Puts one 3D model on a canvas: drag to rotate, X-ray sweep, repair run, take-apart slider, part labels.
import * as THREE from 'three';
import { builders, type Model } from './models';

// A bright photo studio: large soft boxes and dark gaps, so paint and metal show their shape
function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x3b3d41);
  const box = (i: number, w: number, h: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(9, 9, 3, 0, 6, 0); box(7, 1.6, 5, -7, 1.5, 3); box(6, 1.4, 5, 7, 1.5, 2); box(4.5, 9, 1.1, 0, 3, 7); box(2.6, 9, 1, 0, 2, -7);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.02).texture; g.dispose();
  return t;
}

const xrayMaterial = (plane: THREE.Plane, strength: number, tint = [0.62, 0.82, 1.0], fill = 0.035) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, clipping: true, clippingPlanes: [plane],
  uniforms: { uS: { value: strength }, uC: { value: new THREE.Vector3(...tint) }, uF: { value: fill }, uPlane: { value: new THREE.Vector4() }, uBand: { value: 0 }, uT: { value: 0 } },
  vertexShader: `#include <common>
#include <clipping_planes_pars_vertex>
varying vec3 vN; varying vec3 vV;
void main() {
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
#include <clipping_planes_vertex>
vN = transformedNormal; vV = -mvPosition.xyz; }`,
  fragmentShader: `#include <clipping_planes_pars_fragment>
uniform float uS; uniform vec3 uC; uniform float uF; uniform vec4 uPlane; uniform float uBand; uniform float uT; varying vec3 vN; varying vec3 vV;
void main() {
#include <clipping_planes_fragment>
float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
float d = dot(uPlane.xyz, -vV) + uPlane.w;
float band = (1.0 - smoothstep(0.0, 0.28, d)) * step(0.0, d) * uBand;
float lines = step(0.55, fract(d * 26.0 - uT * 3.0));
vec3 col = uC * (uF + f * uS);
col += vec3(1.0, 0.24, 0.27) * band * (0.35 + f * 1.6 + lines * 0.45);
col += vec3(1.0) * (1.0 - smoothstep(0.0, 0.018, d)) * step(0.0, d) * uBand * 0.9;
gl_FragColor = vec4(col, 1.0); }`,
});

interface Part { key: string; label: string; href?: string }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function mount(el: HTMLElement) {
  const canvas = el.querySelector('canvas')!, box = el.querySelector<HTMLElement>('.scene__view')!;
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 800 ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(); scene.environment = studio(renderer);
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 6, 5); scene.add(key);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 120);
  const model: Model = await builders[el.dataset.scene!](el), rig = new THREE.Group(), pivot = new THREE.Group();
  pivot.add(model.group); rig.add(pivot); scene.add(rig);

  // ---- fit: the space the model needs while it spins, closed and taken apart
  const measure = (p: number) => {
    model.update?.(0.5, p); rig.updateMatrixWorld(true);
    const all = new THREE.Box3(), b = new THREE.Box3();
    model.group.traverse((m) => {
      if (!(m instanceof THREE.Mesh) || m.userData.skip) return;
      if (m instanceof THREE.InstancedMesh) { m.computeBoundingBox(); b.copy(m.boundingBox!).applyMatrix4(m.matrixWorld); } else b.setFromObject(m);
      all.union(b);
    });
    return all;
  };
  const CAR = new THREE.Box3(new THREE.Vector3(-2.35, -0.64, -0.62), new THREE.Vector3(2.35, 0.64, 0.62));
  let shut = model.organs ? CAR : measure(0);
  if (!model.organs) { pivot.position.copy(shut.getCenter(new THREE.Vector3())).negate(); shut = measure(0); }
  const radius = (b: THREE.Box3) => Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z)), tall = (b: THREE.Box3) => Math.max(-b.min.y, b.max.y);
  const R0 = radius(shut), Y0 = tall(shut), open = el.querySelector('[data-open]') ? measure(1) : shut, R1 = Math.max(R0, radius(open)), Y1 = Math.max(Y0, tall(open));
  el.dataset.fit = [R0, Y0, model.tilt, model.organs ? 1.02 : 0.98, cam.fov].map((x) => +x.toFixed(4)).join(',');
  model.update?.(0.5, 0);
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(box); size();
  const distance = (p: number) => {
    const R = R0 + (R1 - R0) * p, Y = Y0 + (Y1 - Y0) * p, half = Math.tan((cam.fov * Math.PI) / 360);
    return Math.max(R / Math.sin(Math.atan(half * cam.aspect)), (Y + R * model.tilt) / half + R * 0.5) * (model.organs ? 1.02 : 0.98);
  };

  // ---- X-ray twin: same shapes, glowing edges, cut by the opposite plane
  const solid = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 99), ghost = new THREE.Plane(new THREE.Vector3(1, 0, 0), -99);
  const shell = xrayMaterial(ghost, model.organs ? 0.3 : 0.5, undefined, model.organs ? 0.035 : 0.02), hot = xrayMaterial(ghost, 1.05, [1.0, 0.36, 0.3], 0.1), coreSet = new Set<THREE.Object3D>(), organSet = new Set(Object.values(model.organs ?? {}).flat());
  model.core?.forEach((c) => c.traverse((x) => coreSet.add(x)));
  const list: THREE.Mesh[] = [];
  model.group.traverse((m) => { if (m instanceof THREE.Mesh) list.push(m); });
  const glass = el.dataset.look === 'glass';
  for (const m of list) {
    const ms: THREE.Material[] = Array.isArray(m.material) ? m.material : [m.material];
    if (glass) {
      if (!organSet.has(m) && !m.userData.skip) ms.forEach((x) => { const g = x as THREE.MeshPhysicalMaterial; g.transparent = true; g.opacity = g.metalness > 0.8 ? 0.55 : 0.26; g.depthWrite = false; });
      continue;
    }
    ms.forEach((x) => (x.clippingPlanes = [organSet.has(m) ? ghost : solid]));
    if (organSet.has(m) || m.userData.skip) continue;
    const look = coreSet.has(m) ? hot : shell;
    const twin = m instanceof THREE.InstancedMesh ? new THREE.InstancedMesh(m.geometry, look, m.count) : new THREE.Mesh(m.geometry, look);
    if (twin instanceof THREE.InstancedMesh) twin.instanceMatrix = (m as THREE.InstancedMesh).instanceMatrix;
    twin.userData.skip = true; twin.frustumCulled = false; m.add(twin);
  }
  let sweep = 1, sweepTo = 1; // 1 = solid, 0 = X-ray
  let mode = 'solid' as string, run = 0, touched = false;

  // ---- labels
  const parts: Part[] = el.dataset.parts ? JSON.parse(el.dataset.parts) : Object.keys(model.anchors ?? {}).map((k) => ({ key: k, label: k }));
  const layer = el.querySelector<HTMLElement>('.scene__labels')!, hud = el.querySelector<HTMLElement>('.scene__hud'), host = el.closest('section');
  const tags = parts.filter((q) => model.anchors?.[q.key]).map((q) => {
    const n = document.createElement(q.href ? 'a' : 'span'); n.className = 'tag'; if (q.href) (n as HTMLAnchorElement).href = q.href;
    n.innerHTML = '<i></i><b></b>'; n.querySelector('b')!.textContent = q.label; layer.append(n);
    return { n, p: q, o: model.anchors![q.key] };
  });

  // ---- modes
  const tint = (k: string, color: number, glow: number) => model.organs?.[k]?.forEach((m) => { const x = m.material as THREE.MeshPhysicalMaterial; x.color.set(color); x.emissive.set(color); x.emissiveIntensity = glow; });
  const rest = () => Object.keys(model.organs ?? {}).forEach((k) => tint(k, glass ? 0x6f8fb0 : 0x8fb6d8, glass ? 0.18 : 0.28));
  rest();
  const only = (i: number) => tags.forEach((t, k) => t.n.classList.toggle('is-now', k === i));
  const setMode = (m: string) => {
    mode = m; run++; sweepTo = m === 'solid' ? 1 : 0; el.dataset.mode = m; host?.classList.toggle('is-xray', m !== 'solid');
    el.querySelectorAll<HTMLButtonElement>('button[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    rest(); tags.forEach((t) => t.n.classList.remove('is-now', 'is-done')); if (hud) hud.textContent = '';
    if (m === 'repair') repair(run);
    if (m === 'xray' && tags.length && el.dataset.focusable === undefined) cycle(run);
  };
  // highlights one part after another
  async function cycle(id: number) { await wait(1200); for (let i = 0; run === id; i = (i + 1) % tags.length) { only(i); rest(); tint(tags[i].p.key, 0xff4a4e, 0.9); await wait(1700); } }
  // red while worked on, green when done
  async function repair(id: number) {
    await wait(1300);
    for (const [i, t] of tags.entries()) {
      if (run !== id) return;
      t.n.classList.add('is-now'); tint(t.p.key, 0xff3b40, 1.1); if (hud) hud.textContent = `${t.p.label}: repairing`;
      await wait(1200); if (run !== id) return;
      tint(t.p.key, 0x2fc46b, 0.75); t.n.classList.replace('is-now', 'is-done'); if (hud) hud.textContent = `${t.p.label}: done (${i + 1} of ${tags.length})`;
      await wait(450);
    }
    if (run !== id) return;
    if (hud) hud.textContent = 'All parts done'; await wait(2200); if (run === id) setMode('solid');
  }
  el.querySelectorAll<HTMLButtonElement>('button[data-mode]').forEach((b) => b.addEventListener('click', () => { touched = true; setMode(b.dataset.mode!); }));

  // ---- drag to rotate
  let yaw = model.yaw, pitch = 0, vel = 0, dragging = false, px = 0, py = 0, zoom = 1, zoomTo = 1, yawTo: number | null = null;
  canvas.addEventListener('pointerdown', (e) => { dragging = touched = true; yawTo = null; zoomTo = 1; px = e.clientX; py = e.clientY; vel = 0; canvas.setPointerCapture(e.pointerId); el.classList.add('is-drag'); });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    vel = (e.clientX - px) * 0.0075; yaw += vel;
    if (e.pointerType === 'mouse') pitch = Math.min(0.4, Math.max(-0.1, pitch + (e.clientY - py) * 0.004));
    px = e.clientX; py = e.clientY;
  });
  const end = () => { dragging = false; el.classList.remove('is-drag'); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('keydown', (e) => { const k = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key]; if (k) { e.preventDefault(); touched = true; vel = 0; yawTo = null; yaw += k; } });
  // turn to one part (used by the 360-degree check)
  el.addEventListener('focus-part', (e) => {
    const k = (e as CustomEvent<string>).detail, o = model.anchors?.[k]; if (!o) return;
    vel = 0; pitch = o.position.y < -0.2 ? -0.3 : 0.1; zoomTo = 0.74;
    const { x, z } = o.position, want = Math.abs(z) < 0.5 ? (x < 0 ? 2.2 : -0.75) : Math.atan2(-x, z) * 0.45 + (z < 0 ? Math.PI : 0);
    yawTo = yaw + ((((want - yaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
    only(tags.findIndex((t) => t.p.key === k)); rest(); tint(k, 0xff2a2f, 1.5);
  });

  let on = false, raf = 0, p = 0;
  const t0 = performance.now(), viewPlane = new THREE.Plane(), v = new THREE.Vector3(), look = new THREE.Vector3(), aim = new THREE.Vector3();
  const draw = () => {
    p += (Number(el.dataset.p ?? 0) - p) * 0.1;
    model.update?.(still ? 1 : (performance.now() - t0) / 1000, p);
    if (yawTo !== null) yaw += (yawTo - yaw) * 0.06; else if (!dragging) { yaw += vel; if (touched) vel *= 0.94; }
    zoom += (zoomTo - zoom) * 0.06;
    rig.rotation.set(pitch, yaw, 0); rig.updateMatrixWorld(true);
    const d = distance(p) * zoom, now = zoomTo < 1 ? tags.find((t) => t.n.classList.contains('is-now')) : undefined;
    if (now) now.o.getWorldPosition(aim).multiplyScalar(0.6); else aim.set(0, 0, 0);
    look.lerp(aim, 0.06);
    cam.position.set(look.x * 0.5, d * model.tilt + look.y, d); cam.lookAt(look); cam.updateMatrixWorld();
    sweep += Math.sign(sweepTo - sweep) * Math.min(Math.abs(sweepTo - sweep), still ? 1 : 0.012);
    const span = (model.organs ? 2.4 : R1) + 0.05, edge = (1 - sweep * 2) * span; // the scan moves along the model's own length
    if (sweep >= 1) { solid.set(v.set(1, 0, 0), 1e3); ghost.set(v.set(1, 0, 0), -1e3); }
    else if (sweep <= 0) { solid.set(v.set(1, 0, 0), -1e3); ghost.set(v.set(1, 0, 0), 1e3); }
    else { solid.set(v.set(1, 0, 0), -edge).applyMatrix4(pivot.matrixWorld); ghost.copy(solid).negate(); }
    viewPlane.copy(ghost).applyMatrix4(cam.matrixWorldInverse);
    for (const mat of [shell, hot]) { mat.uniforms.uPlane.value.set(viewPlane.normal.x, viewPlane.normal.y, viewPlane.normal.z, viewPlane.constant); mat.uniforms.uBand.value = sweep > 0 && sweep < 1 ? 1 : 0; mat.uniforms.uT.value = (performance.now() - t0) / 1000; }
    renderer.render(scene, cam);
    const w = box.clientWidth, h = box.clientHeight;
    for (const t of tags) { t.o.getWorldPosition(v).project(cam); t.n.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`; t.n.classList.toggle('flip', v.x > 0.3); }
    if (on) raf = requestAnimationFrame(draw);
  };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); } }).observe(el);
  draw(); el.classList.add('is-live'); el.dataset.ready = '';
  if (!still) setTimeout(() => { if (!touched && yawTo === null) vel = 0.0012; }, 2600);
  if (el.dataset.start) setMode(el.dataset.start);
  el.dispatchEvent(new CustomEvent('ready'));
  // the hero shows its X-ray once by itself
  if (el.dataset.intro !== undefined && !still) { await wait(5200); if (!touched && mode === 'solid') { setMode('xray'); await wait(6500); if (!touched && (mode as string) === 'xray') setMode('solid'); } }
}
