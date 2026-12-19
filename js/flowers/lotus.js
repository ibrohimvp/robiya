import { Cloud, V, clamp, lerp, smooth, mix3 } from '../cloud.js';
import { petal, placer, rimAt, thread, SCALE } from '../petal.js';
import * as THREE from '../../vendor/three/build/three.module.js';

const DEEP = [0.035, 0.11, 0.34], BLUE = [0.20, 0.50, 1.35], PALE = [1.05, 1.30, 1.75], RIM = [1.6, 1.75, 2.0];
const WATER = -0.80, OPENED = 4.9;

function bloom(c, { at, axis, size, t0, open = 1, density = 1 }) {
  const place = placer(at, axis, size), opens = [0, 0.1, 0.62, 1].map(x => x * open);
  const layers = [[6, 0.60, 0], [8, 0.74, 0.34], [8, 0.86, 0.68], [9, 0.92, 1]];      // soni, uzunligi, ichki(0)-tashqi(1)
  layers.forEach(([count, len, u], L) => {
    for (let i = 0; i < count; i++) petal(c, {
      place, opens, len, r0: 0.05 + 0.05 * u, n: Math.round(2600 * density), phi: (i + (L % 2) * 0.5) * 6.2832 / count + L * 0.2,
      t0: t0 + (1 - u) * 1.0, dur: 2.2,
      width: s => lerp(0.16, 0.20, u) * Math.pow(Math.sin(Math.PI * Math.pow(s * 0.95 + 0.05, 0.9)), 0.8),
      angle: (s, o) => lerp(lerp(0.50, -0.66, s), lerp(0.42, 1.42, u) * (1 - 0.42 * s) + 0.25 * u * Math.pow(s, 5), o),
      rho: (o, r) => lerp(Math.max(r, 0.05) * 1.05, 0.20, o),
      color: (s, v, r) => {
        let k = mix3(DEEP, BLUE, clamp(0.18 + 0.62 * Math.abs(v) + 0.35 * s + 0.5 * (r - 0.5)));
        const vein = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * 9 * v), 8);
        k = mix3(k, PALE, 0.45 * vein * smooth(0.95, 0.4, s));
        k = mix3(k, PALE, 0.65 * smooth(0.25, 0, s) + 0.5 * smooth(0.72, 1, s));
        return mix3(k, RIM, rimAt(s, v));
      },
    });
  });
  if (open < 0.5) return;
  const R = c.rand;
  for (let m = 0; m < 2600 * density; m++) {                     // urug'don
    const top = R() < 0.6, a = R() * 6.283, q = top ? Math.sqrt(R()) * 0.135 : 0, h = top ? 0.24 : 0.04 + R() * 0.2;
    const r = top ? q : lerp(0.06, 0.135, (h - 0.04) / 0.2);
    const hole = top && Math.sin(q * 95) * Math.cos(a * 6) > 0.45;
    const p = V(Math.cos(a) * r, h, Math.sin(a) * r);
    c.add(SCALE.map(k => place(p.clone().multiplyScalar(k))), hole ? [0.30, 0.16, 0.02] : mix3([0.75, 0.50, 0.08], [1.35, 1.05, 0.35], R()), V(0, 0, 0), t0 + 0.9, 1.6);
  }
  for (let i = 0; i < 46; i++) {                                 // changchilar
    const a = i * 2.39996, L = 0.22 + R() * 0.08, lean = 0.5 + R() * 0.35;
    thread(c, (s, k) => {
      const r = 0.09 + s * L * lean * opens[k], h = 0.03 + s * L;
      return place(V(Math.cos(a) * r, h, Math.sin(a) * r).multiplyScalar(SCALE[k]));
    }, { n: 46 * density, t0: t0 + 0.9, dur: 1.6, color: s => s > 0.8 ? [1.5, 1.25, 0.6] : [1.1, 0.65, 0.12] });
  }
}

export default function lotus() {
  const c = new Cloud(33), R = c.rand;
  const main = { at: V(0, WATER + 0.14, 0), axis: V(0.06, 1, 0.16), size: 1.22, t0: 1.2 };
  bloom(c, main);

  // Suvdagi aks: gulning xira, ag'darilgan nusxasi
  const n = c.count;
  for (let i = 0; i < n; i++) {
    if (R() > 0.22) continue;
    const keys = c.k.map(d => V(d[i * 3], 2 * WATER - d[i * 3 + 1], d[i * 3 + 2]));
    const col = [0, 1, 2].map(j => c.color[i * 3 + j] * [0.22, 0.30, 0.42][j]);
    c.add(keys, col, V(0, 0, 0), c.meta[i * 4], c.meta[i * 4 + 1], [2, R(), 0, 0]);
  }

  for (const b of [{ at: V(0.98, -0.12, -0.28), axis: V(0.16, 1, -0.05), size: 0.56, t0: 1.1 }, { at: V(-0.92, -0.32, -0.52), axis: V(-0.2, 1, -0.1), size: 0.46, t0: 1.5 }]) {
    bloom(c, { ...b, open: 0.10, density: 0.34 });
    const curve = new THREE.QuadraticBezierCurve3(V(b.at.x * 0.9, WATER, b.at.z * 0.9), V(b.at.x * 0.92, lerp(WATER, b.at.y, 0.6), b.at.z * 0.92), b.at.clone());
    c.stem(curve, { r0: 0.022, r1: 0.018, n: 1500, t0: 0.4, t1: b.t0, color: (s, phi) => mix3([0.08, 0.30, 0.22], [0.25, 0.62, 0.42], 0.5 + 0.5 * Math.sin(phi * 3)) });
  }

  // Suzuvchi barglar
  const pads = [[0.55, 1.18, 0.40], [1.95, 1.30, 0.34], [3.05, 1.12, 0.44], [4.25, 1.28, 0.36], [5.35, 1.22, 0.42]];
  pads.forEach(([a, d, r], i) => {
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d, notch = a + 2.2;
    for (let m = 0; m < 5200 * r / 0.4; m++) {
      const rim = R() < 0.14, q = rim ? 1 : Math.sqrt(R()), th = R() * 6.283;
      const gap = Math.abs(Math.atan2(Math.sin(th - notch), Math.cos(th - notch)));
      if (gap < 0.22) continue;
      const vein = Math.pow(0.5 + 0.5 * Math.cos((th - notch) * 13), 12);
      let k = mix3([0.03, 0.14, 0.12], [0.16, 0.48, 0.34], clamp(0.7 * vein * q + 0.4 * R()));
      if (rim || gap < 0.26) k = [0.55, 1.05, 0.85];
      const at = g => V(cx + Math.cos(th) * q * r * g, WATER + 0.012 + 0.03 * Math.pow(q, 6), cz + Math.sin(th) * q * r * g);
      c.add([at(0.05), at(0.5), at(0.9), at(1)], k, V(0, 1, 0), 0.4 + i * 0.16, 1.3, [3, i, d, 0]);
    }
  });

  for (let i = 0; i < 46000; i++) {                              // suv yuzasi
    const r = Math.sqrt(R()) * 2.05, a = R() * 6.283, p = V(Math.cos(a) * r, WATER, Math.sin(a) * r);
    c.add([p, p, p, p], mix3([0.20, 0.50, 0.95], [0.45, 0.85, 1.25], R()), V(0, 0, 0), 0.05 + r * 0.6, 0.6, [1, r, 0, 0]);
  }
  return {
    cloud: c, grown: OPENED, sway: 0.25, frame: { scale: 0.98, y: 0.30, tilt: 0.46 },
    air: { smoke: [0.020, 0.050, 0.14], crest: [0.14, 0.30, 0.60], spark: [0.95, 1.15, 1.4] },
    // Gul tagidan suv to'lqinlari tarqaladi, barglar ular ustida chayqaladi
    motion: /* glsl */`
    float ripple(vec2 q) {
      float r = length(q), a = r * 15.0 - uTime * 2.3;
      vec2 d = q - vec2(1.15, 0.55); float r2 = length(d), b2 = r2 * 22.0 - uTime * 2.9;
      return pow(0.5 + 0.5 * sin(a + 0.6 * sin(atan(q.y, q.x) * 3.0 + uTime * 0.2)), 7.0) * exp(-r * 0.45) + 0.55 * pow(0.5 + 0.5 * sin(b2), 9.0) * exp(-r2 * 2.2);
    }
    void motion(inout vec3 p, inout vec3 c, float b) {
      if (aExtra.x > 2.5) { p.y += 0.018 * sin(uTime * 2.3 - aExtra.z * 15.0 + p.x * 3.0); }
      else if (aExtra.x > 1.5) { p.x += 0.030 * sin(p.y * 26.0 + uTime * 2.0); c *= 0.75 + 0.5 * sin(p.y * 34.0 + uTime * 2.4); }
      else if (aExtra.x > 0.5) {
        float w = ripple(p.xz) * smoothstep(2.05, 1.2, aExtra.y);
        if (w < 0.10 + 0.25 * aMeta.z) hide = true;
        c *= w * 0.95; p.y += 0.022 * w;
      } else { p.y += 0.012 * sin(uTime * 1.2); }
    }`,
  };
}
