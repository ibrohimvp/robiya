import * as THREE from '../vendor/three/build/three.module.js';
import { flowerVert, flowerFrag, quadVert, blurFrag, ditherFrag } from './shaders.js';
import { makeSmoke, makeSparks } from './air.js';
import { list } from './flowers/list.js';

const $ = id => document.getElementById(id), canvas = $('stage');
const { clamp } = THREE.MathUtils;

// Sinov uchun: ?t=4.6&a=1.2&s=8&m=0.5 (o'sish, burchak, soniya, sochilish) sahnani shu holatda to'xtatadi
const query = new URLSearchParams(location.search), frozen = query.has('t');
// Gul harakati sahifaning mazmuni, u doim ishlaydi. Windows'da animatsiya o'chirilgan bo'lsa, faqat yozuv va panel harakati to'xtaydi.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Telefon va kuchsiz qurilmalarda nuqtalar ikki baravar kam
const light = query.has('yengil') || matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
const KEEP = light ? 0.5 : 1;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // rangni ditherFrag o'zi tayyorlaydi

// ---------- Sahna va nuqta effekti ----------
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
const v3 = () => ({ value: new THREE.Vector3() });
const shared = { uTime: { value: 0 }, uAngle: { value: 0 }, uPoint: { value: 1 }, uRes: { value: new THREE.Vector2() }, uDust: v3(), uIntro: { value: frozen ? 1 : 0 } };
const smokeU = { ...shared, uAngle: { value: 0 }, uRise: { value: 0 }, uSpan: { value: 1 }, uMidY: { value: 0 }, uSmoke: v3(), uCrest: v3() };
const smoke = makeSmoke(smokeU); scene.add(smoke);

const target = depthBuffer => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer });
const low = target(true);
const [nearA, nearB, wideA, wideB] = Array.from({ length: 4 }, () => target(false));
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
const quadScene = new THREE.Scene(); quadScene.add(quad);
const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: quadVert, fragmentShader, uniforms, depthTest: false, depthWrite: false });
const blur = pass(blurFrag, { tSrc: { value: null }, uStep: { value: new THREE.Vector2() } });
const dither = pass(ditherFrag, { tScene: { value: low.texture }, tNear: { value: nearB.texture }, tWide: { value: wideB.texture }, uGrid: { value: new THREE.Vector2() }, uCell: { value: 4 } });

function draw(material, to) { quad.material = material; renderer.setRenderTarget(to); renderer.render(quadScene, camera); }
function blurTo(src, mid, out, k) {
  blur.uniforms.tSrc.value = src.texture; blur.uniforms.uStep.value.set(k / mid.width, 0); draw(blur, mid);
  blur.uniforms.tSrc.value = mid.texture; blur.uniforms.uStep.value.set(0, k / mid.height); draw(blur, out);
}

let maxDpr = 2;
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, maxDpr)); renderer.setSize(innerWidth, innerHeight, false);
  const W = canvas.width, H = canvas.height;
  const cell = Math.max(2, Math.round(Math.min(W * 1.35, H) / 310)), cols = W / cell, rows = H / cell;
  low.setSize(Math.ceil(cols), Math.ceil(rows));
  for (const t of [nearA, nearB]) t.setSize(Math.ceil(cols / 2), Math.ceil(rows / 2));
  for (const t of [wideA, wideB]) t.setSize(Math.ceil(cols / 5), Math.ceil(rows / 5));
  dither.uniforms.uGrid.value.set(low.width, low.height); dither.uniforms.uCell.value = cell;
  shared.uRes.value.set(low.width, low.height);
  camera.aspect = low.width / low.height;
  // Panel egallagan pastki qism hisobga olinadi: gul uning ustidagi joyga sig'adi
  const panel = clamp($('dock').offsetHeight / innerHeight, 0, 0.4);
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const halfY = Math.max(1.56 / (1 - panel * 0.8), 1.36 / camera.aspect), dist = halfY / half + 0.5;
  const fill = halfY * (1 - panel * 0.8) - 1.56;                    // tik ekrandagi ortiqcha joy
  const midY = 0.02 - halfY * panel * 0.8 + Math.min(0.35, fill * 0.35);
  camera.position.set(0, midY + 0.5, dist); camera.lookAt(0, midY, 0); camera.updateProjectionMatrix();
  smokeU.uSpan.value = 2 * half * dist; smokeU.uMidY.value = midY;
  shared.uPoint.value = low.height / (2 * half) * 0.0135;
}

// ---------- Gullar ----------
const STILL = 'void motion(inout vec3 p, inout vec3 c, float b) {}', SAME = 'float openness(float b) { return b; }';
const entries = new Map(list.map((item, index) => [item.id, { ...item, index, ready: false }]));
let current = entries.get(query.get('gul')) ?? entries.get(list[0].id), first = true, hold = 0;

// Gul hali tayyor bo'lmaganda ham nuqtalar darhol ko'rinadi: ular keyin birinchi gulga yig'iladi
shared.uDust.value.set(1.3, 0.6, 0.42);
const dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
  uniforms: { ...shared, uGrow: { value: 1 }, uAlive: { value: 0 }, uScatter: { value: 1 }, uSway: { value: 0 } },
  fragmentShader: flowerFrag, vertexShader: flowerVert.replace('//MOTION', `${SAME}\n${STILL}`),
}));
{
  const n = 50000, meta = new Float32Array(n * 4).fill(1), zero = () => new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  for (const k of ['position', 'k0', 'k1', 'k2', 'aColor', 'aNormal']) dust.geometry.setAttribute(k, zero());
  dust.geometry.setAttribute('aMeta', new THREE.BufferAttribute(meta, 4));
  dust.geometry.setAttribute('aExtra', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
}
dust.frustumCulled = false; dust.visible = !frozen; scene.add(dust);

function install(entry, info, arrays) {
  const sizes = { aColor: [4, true], aNormal: [4, true], aMeta: [4, false], aExtra: [4, false] };
  const geometry = new THREE.BufferGeometry();
  for (const [name, array] of Object.entries(arrays)) geometry.setAttribute(name, new THREE.BufferAttribute(array, ...(sizes[name] ?? [3, false])));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
  const uniforms = { ...shared, uGrow: { value: 0 }, uAlive: { value: 0 }, uScatter: { value: 1 }, uSway: { value: info.sway ?? 1 } };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms, fragmentShader: flowerFrag, vertexShader: flowerVert.replace('//MOTION', `${info.openness ?? SAME}\n${info.motion ?? STILL}`),
  }));
  points.frustumCulled = false;
  const sparks = makeSparks(uniforms, arrays.position, info), group = new THREE.Group();
  group.add(points, sparks); group.visible = false;
  group.scale.setScalar(info.frame?.scale ?? 1); group.position.y = info.frame?.y ?? 0;
  scene.add(group);
  Object.assign(entry, { ready: true, info, uniforms, group, tilt: info.frame?.tilt ?? 0 });
  for (const a of Object.values(geometry.attributes)) a.onUpload(function () { this.array = null; });   // xotira faqat videokartada
  if (entry === current) enter(entry);
}

// Yasovchi oqim: bittadan, tanlangan gul navbatsiz
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
let building = null;
function buildNext() {
  if (building) return;
  const next = !current.ready ? current : [...entries.values()].find(e => !e.ready);
  if (!next) { worker.terminate(); return; }
  building = next; worker.postMessage({ id: next.id, keep: KEEP });
}
worker.onmessage = ({ data }) => { install(entries.get(data.id), data.info, data.arrays); building = null; buildNext(); };
worker.onerror = () => fail('Gullarni yuklab bo‘lmadi. Sahifani yangilab ko‘ring.');
function fail(text) { const n = $('note'); n.textContent = text; n.hidden = false; }

// Yangi gul chang holatida kutadi va undan yig'iladi. Ko'rinib turgan bo'lsa, turgan joyidan davom etadi.
function enter(entry) {
  const u = entry.uniforms;
  if (entry.group.visible) return;
  u.uScatter.value = 1; u.uGrow.value = entry.info.grown; u.uAlive.value = 0;
  hold = first ? Math.max(0.2, 1.1 - shared.uTime.value) : 0.15; first = false;
}

function select(id) {
  const entry = entries.get(id);
  if (!entry || entry === current) return;
  current = entry; label();
  history.replaceState(null, '', '?gul=' + id);
  if (entry.ready) enter(entry); else buildNext();
}
const step = d => select(list[(current.index + d + list.length) % list.length].id);

// ---------- Panel ----------
const buttons = list.map((item, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.title = `${item.name} (${i + 1})`;
  b.textContent = item.name;
  b.addEventListener('click', () => select(item.id));
  $('picker').append(b);
  entries.get(item.id).button = b;
  return b;
});
function label() {
  for (const b of buttons) b.setAttribute('aria-pressed', b === current.button);
  current.button.scrollIntoView({ behavior: calm || first ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  const t = $('title');
  t.querySelector('h1').textContent = current.name; t.querySelector('p').textContent = current.latin;
  if (!calm) { t.classList.remove('swap'); void t.offsetWidth; t.classList.add('swap'); }
  document.title = `${current.name} · Dither gullar`;
  canvas.setAttribute('aria-label', `Aylanib turgan, nuqtalardan iborat 3D gul: ${current.name}`);
}

// ---------- Boshqaruv ----------
let angle = 0, idle = 0.32, speed = idle, tilt = 0, drag = null;
canvas.addEventListener('pointerdown', e => { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); speed = 0; });
canvas.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  const dx = (e.clientX - drag.x) * 0.008;
  angle += dx; speed = clamp(dx * 60, -6, 6);
  tilt = clamp(tilt + (e.clientY - drag.y) * 0.004, -0.35, 0.6);
  drag.x = e.clientX; drag.y = e.clientY;
});
const release = e => { if (drag?.id === e.pointerId) drag = null; };
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
  else if (list[+e.key - 1]) select(list[+e.key - 1].id);
  else if (e.key.toLowerCase() === 'r' && current.ready) { current.uniforms.uGrow.value = current.uniforms.uAlive.value = 0; }
  else return;
  e.preventDefault();
});

// ---------- Kadrlar ----------
const OUT = 1.5, IN = 2.6, goal = new THREE.Vector3();
let last = performance.now(), slow = 0, colored = false;
function advance(dt) {
  shared.uIntro.value = Math.min(1, shared.uIntro.value + dt / 0.8);
  if (!current.ready) { for (const e of entries.values()) if (e.ready && e.group.visible) scatter(e, dt); return; }
  for (const e of entries.values()) if (e !== current && e.ready && e.group.visible) {
    if (scatter(e, dt) < 1) return;                                 // avval eskisi to'liq sochilsin
    e.group.visible = false;                                        // shu kadrda nuqtalar yangi gulga o'tadi
  }
  const u = current.uniforms, { grown } = current.info;
  if (!current.group.visible) {                                     // chang gulga aylanadigan lahza
    current.group.visible = true; dust.visible = false;
    if (!drag) { angle = -0.25 - idle * (hold + IN); speed = idle; }  // yig'ilib bo'lganda old tomoni bilan tursin
  }
  smokeU.uRise.value += dt;
  if (hold > 0) { hold -= dt; return; }
  u.uScatter.value = Math.max(0, u.uScatter.value - dt / IN);
  u.uGrow.value = Math.min(grown, u.uGrow.value + dt);
  if (u.uGrow.value >= grown && u.uScatter.value <= 0) u.uAlive.value += dt;   // yig'ilib bo'lgandan keyingi vaqt
}
const scatter = (e, dt) => (e.uniforms.uScatter.value = Math.min(1, e.uniforms.uScatter.value + dt / OUT));
function frame(now) {
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
  if (frozen) {
    if (current.ready) {
      const u = current.uniforms; current.group.visible = true;
      u.uGrow.value = smokeU.uRise.value = +query.get('t'); u.uScatter.value = +(query.get('m') ?? 0);
      shared.uTime.value = u.uAlive.value = +(query.get('s') ?? 0); angle = +(query.get('a') ?? 0);
    }
  } else {
    shared.uTime.value += dt; advance(dt);
    if (!drag) { speed += (idle - speed) * Math.min(1, dt * 1.6); angle += speed * dt; tilt -= tilt * Math.min(1, dt * 0.8); }
    // sekin qurilmada aniqlikni pasaytiramiz (fon rejimidagi uzilishlar hisobga olinmaydi)
    if (raw < 0.2) slow = raw > 0.026 ? slow + raw : Math.max(0, slow - raw * 2);
    if (slow > 2.5 && maxDpr > 1) { maxDpr = maxDpr > 1.5 ? 1.5 : 1; slow = 0; resize(); }
  }
  shared.uAngle.value = angle;
  smokeU.uAngle.value = frozen ? angle : smokeU.uAngle.value + speed * dt;
  if (current.ready) {                                              // havo rangi yangi gulga oqib o'tadi
    const soft = frozen ? 1 : Math.min(1, dt * 2.2), k = colored ? soft : 1, { air } = current.info; colored = true;
    smokeU.uSmoke.value.lerp(goal.fromArray(air.smoke), k); smokeU.uCrest.value.lerp(goal.fromArray(air.crest), k);
    shared.uDust.value.lerp(goal.fromArray(air.crest).multiplyScalar(2.2), soft);
  }
  for (const e of entries.values()) if (e.ready && e.group.visible) e.group.rotation.set(tilt + e.tilt, angle, 0);
  renderer.setRenderTarget(low); renderer.render(scene, camera);
  blurTo(low, nearA, nearB, 0.5);
  blurTo(nearB, nearA, nearB, 1.0);
  blurTo(nearB, wideA, wideB, 0.4);          // avval silliq kichraytirish, keyin yoyish
  blurTo(wideB, wideA, wideB, 1.0);
  blurTo(wideB, wideA, wideB, 1.5);
  draw(dither, null);
  requestAnimationFrame(frame);
}

label(); resize(); buildNext();
addEventListener('resize', resize);
canvas.addEventListener('webglcontextrestored', () => location.reload());
requestAnimationFrame(frame);
