// Gul = nuqtalar buluti. Har bir nuqtaning 4 ta holati bor (g'uncha -> ochilgan),
// shader ular orasida silliq o'tadi. Shu sabab har qanday gulni oddiy funksiya bilan yasash mumkin.
import * as THREE from '../vendor/three/build/three.module.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// Takrorlanadigan tasodifiy sonlar: gul har safar bir xil chiqadi.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NONE = [0, 0, 0, 0];

export class Cloud {
  constructor(seed) {
    this.rand = rng(seed);
    this.k = [[], [], [], []];
    this.color = []; this.normal = []; this.meta = []; this.extra = [];
  }
  // keys: 4 ta Vector3; t0/dur: qachon paydo bo'lib, qancha vaqtda to'liq ochiladi
  // extra: gulning o'z animatsiyasi (motion) uchun 4 ta son
  add(keys, color, normal, t0, dur, extra = NONE, size = 1) {
    for (let i = 0; i < 4; i++) this.k[i].push(keys[i].x, keys[i].y, keys[i].z);
    this.color.push(...color);
    this.normal.push(normal.x, normal.y, normal.z);
    this.meta.push(t0, dur, this.rand(), size);
    this.extra.push(extra[0], extra[1], extra[2], extra[3]);
  }
  get count() { return this.meta.length / 4; }
  // Videokarta uchun ixcham massivlar. keep < 1 bo'lsa nuqtalar siyraklashadi (telefon uchun).
  pack(keep = 1) {
    const ids = [];
    for (let i = 0, acc = 0; i < this.count; i++) { acc += keep; if (acc >= 1) { acc -= 1; ids.push(i); } }
    // aralashtirish: n-nuqta gulning istalgan joyidan bo'ladi, almashishda shu nuqta boshqa gulga uchadi
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const take = (src, n, Type, out = n, map = x => x) => {
      const a = new Type(ids.length * out);
      ids.forEach((id, m) => { for (let j = 0; j < n; j++) a[m * out + j] = map(src[id * n + j]); });
      return a;
    };
    const meta = take(this.meta, 4, Float32Array);
    if (keep < 1) for (let m = 3; m < meta.length; m += 4) meta[m] *= 1 / Math.sqrt(keep);
    return {
      k0: take(this.k[0], 3, Float32Array), k1: take(this.k[1], 3, Float32Array), k2: take(this.k[2], 3, Float32Array), position: take(this.k[3], 3, Float32Array),
      aColor: take(this.color, 3, Uint16Array, 4, x => Math.round(clamp(x / 2) * 65535)),      // 0..2 oralig'i
      aNormal: take(this.normal, 3, Int8Array, 4, x => Math.round(clamp(x, -1, 1) * 127)),
      aMeta: meta, aExtra: take(this.extra, 4, Float32Array),
    };
  }

  // Poya: Bezier egri chiziq bo'ylab nay, pastdan tepaga o'sadi.
  stem(curve, { n, r0, r1, t0, t1, color }) {
    for (let i = 0; i < n; i++) {
      const s = this.rand(), phi = this.rand() * Math.PI * 2;
      const c = curve.getPoint(s), T = curve.getTangent(s);
      const X = V(1, 0, 0.01).cross(T).normalize(), Y = T.clone().cross(X);
      const N = X.multiplyScalar(Math.cos(phi)).addScaledVector(Y, Math.sin(phi));
      const p = c.addScaledVector(N, lerp(r0, r1, s));
      this.add([p, p, p, p], color(s, phi), N, lerp(t0, t1, s), 0.5);
    }
  }

  // Barg: Bezier o'qi bo'ylab yassi, uchi ingichka tasma.
  leaf(curve, { n, width, fold = 0.35, t0, dur, color, shape = s => Math.pow(Math.sin(Math.PI * Math.pow(s * 0.97 + 0.03, 0.75)), 0.85) }) {
    const up = V(0, 1, 0);
    const at = (s, v) => {
      const c = curve.getPoint(s), T = curve.getTangent(s);
      const side = T.clone().cross(up).normalize(), N = side.clone().cross(T).normalize();
      const w = width * shape(s);
      return { p: c.addScaledVector(side, v * w).addScaledVector(N, Math.abs(v) * w * fold), N, side };
    };
    for (let i = 0; i < n; i++) {
      const s = this.rand();
      const v = this.rand() < 0.16 ? (this.rand() < 0.5 ? -1 : 1) : this.rand() * 2 - 1;
      const keys = [0.04, 0.4, 0.82, 1].map(g => at(s * g, v).p);
      const { N, side } = at(s, v);
      this.add(keys, color(s, v), N.addScaledVector(side, -v * fold).normalize(), t0, dur);
    }
  }
}
