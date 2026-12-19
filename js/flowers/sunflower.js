import { Cloud, V, clamp, lerp, smooth, mix3 } from '../cloud.js';
import { petal, placer, rimAt, stemCurve, stemGreen, leafCurve, leafColor, grass, SCALE } from '../petal.js';

const ORANGE = [0.85, 0.26, 0.015], GOLD = [1.25, 0.74, 0.05], RIM = [1.6, 1.32, 0.62];
const DISC = 0.40;

function head(c, { at, axis, size, t0, density = 1 }) {
  const place = placer(at, axis, size), R = c.rand;
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 20; i++) {
    const len = (ring ? 0.60 : 0.54) * (0.93 + R() * 0.14), droop = R() * 0.22, seed = R() * 6;
    petal(c, {
      place, len, r0: DISC * 0.94, h0: ring ? -0.02 : 0.01, n: Math.round(1500 * density), phi: (i + ring * 0.5) * 0.31416 + (R() - 0.5) * 0.06,
      t0: t0 + 0.25 + ring * 0.2 + (i % 5) * 0.05, dur: 1.9, edge: 0.16,
      width: s => 0.098 * Math.pow(Math.sin(Math.PI * Math.pow(s * 0.93 + 0.07, 0.8)), 0.75),
      angle: (s, o) => lerp(lerp(-0.35, -1.5, s), lerp(1.02, 1.32, ring) + droop + 0.35 * s * s, o),     // yopiq holda disk ustiga yig'iladi
      rho: () => 0.16,
      lift: (s, v, o) => o * 0.012 * Math.sin(s * 9 + seed),
      color: (s, v, r) => {
        let k = mix3(ORANGE, GOLD, clamp(smooth(0.02, 0.55, s) + 0.4 * (r - 0.5)));
        k = mix3(k, [0.50, 0.12, 0.01], 0.75 * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * 4 * v), 4) * smooth(0.95, 0.2, s));
        return mix3(k, RIM, rimAt(s, v));
      },
    });
  }
  // Urug'lar: oltin burchak bo'yicha, markazdan birma-bir yonadi
  const N = Math.round(460 * Math.sqrt(density));
  for (let i = 0; i < N; i++) {
    const f = (i + 0.5) / N, r = DISC * Math.sqrt(f), a = i * 2.39996, arm = (i % 21) / 21;
    const centre = V(Math.cos(a) * r, 0.085 * (1 - f * f) - 0.01, Math.sin(a) * r), w = DISC / Math.sqrt(N) * 0.82;
    const floret = f > 0.70, young = f < 0.16;
    for (let m = 0; m < 46; m++) {
      const u = R() * 2 - 1, th = R() * 6.283, q = Math.sqrt(1 - u * u), tall = floret ? 1.9 : 1;
      const d = V(Math.cos(th) * q * w, Math.abs(u) * w * tall, Math.sin(th) * q * w), top = Math.abs(u);
      const p = centre.clone().add(d);
      const col = floret ? mix3([0.36, 0.11, 0.01], [1.15, 0.58, 0.08], top) : young ? mix3([0.10, 0.14, 0.02], [0.46, 0.52, 0.12], top) : mix3([0.045, 0.014, 0.006], [0.34, 0.12, 0.035], top * top);
      c.add(SCALE.map(k => place(p.clone().multiplyScalar(lerp(0.45, 1, k)))), col, V(0, 0, 0), t0 + 0.1 + f * 1.7, 0.7, [f, arm, 1, 0]);
    }
  }
  for (let i = 0; i < 18; i++) petal(c, {                        // yashil gulkosa
    place, len: 0.36, r0: DISC * 0.75, h0: -0.07, n: 420 * density, phi: i * 0.349 + R() * 0.1, t0, dur: 1.5,
    width: s => 0.075 * Math.pow(1 - s, 0.7), angle: (s, o) => lerp(-0.4 - s, 1.35 + 0.3 * s, o), rho: () => 0.2,
    color: (s, v, r) => mix3(mix3([0.07, 0.20, 0.06], [0.24, 0.50, 0.17], r), [0.65, 0.95, 0.48], rimAt(s, v) * 0.8),
  });
  for (let m = 0; m < 4200 * density; m++) {                     // orqa tomoni
    const r = Math.sqrt(R()) * DISC, a = R() * 6.283, p = V(Math.cos(a) * r, -0.04 - 0.13 * (1 - (r / DISC) ** 2), Math.sin(a) * r);
    c.add(SCALE.map(k => place(p.clone().multiplyScalar(lerp(0.45, 1, k)))), mix3([0.07, 0.19, 0.06], [0.24, 0.46, 0.17], R()), V(0, 0, 0), t0, 0.9);
  }
}

export default function sunflower() {
  const c = new Cloud(55), R = c.rand, base = V(0, -1.78, 0);
  const heads = [
    { at: V(0.04, 0.52, 0.10), axis: V(0.08, 0.34, 0.95), size: 0.98, t0: 1.75, off: V(0, 0, 0), grow: [0.15, 1.8], n: 10000 },
    { at: V(-0.66, -0.30, -0.30), axis: V(-0.72, 0.32, -0.55), size: 0.66, t0: 1.35, density: 0.6, off: V(-0.05, 0, -0.03), grow: [0.2, 1.35], n: 6500 },
    { at: V(0.60, -0.36, -0.32), axis: V(0.50, 0.42, -0.72), size: 0.62, t0: 1.2, density: 0.55, off: V(0.05, 0, -0.03), grow: [0.2, 1.2], n: 6500 },
  ];
  for (const h of heads) {
    c.stem(stemCurve(base, h.at, h.axis, h.off, 0.30), { r0: 0.050, r1: 0.034, n: h.n, t0: h.grow[0], t1: h.grow[1], color: stemGreen([0.14, 0.32, 0.08], [0.42, 0.62, 0.20]) });
    head(c, h);
  }
  const leaves = [[0.5, -0.62, 0.74, 0.30], [2.7, -0.95, 0.80, 0.30], [4.3, -0.70, 0.74, 0.34], [1.6, -1.15, 0.78, 0.24], [5.6, -1.12, 0.76, 0.26], [3.5, -1.25, 0.66, 0.20]];
  for (const [a, y, L, rise] of leaves) c.leaf(leafCurve(V(0, y, 0), a, L, rise), {
    n: 6000, width: 0.20, fold: 0.22, t0: 0.5 + (y + 1.78) * 0.6, dur: 1.4, color: leafColor(R, { dark: [0.05, 0.17, 0.05], light: [0.24, 0.50, 0.16], rim: [0.70, 1.0, 0.45], ribs: 7 }),
    shape: s => s < 0.2 ? 0.10 : Math.pow(Math.sin(Math.PI * Math.pow((s - 0.2) / 0.8 * 0.94 + 0.06, 0.55)), 0.8) * (1 + 0.05 * Math.sin(s * 80)),
  });
  grass(c, base, { count: 40, spread: 0.65, tint: [0.45, 0.34, 0.10] });
  return {
    cloud: c, grown: 4.8, frame: { y: 0.02 },
    air: { smoke: [0.15, 0.062, 0.010], crest: [0.55, 0.27, 0.06], spark: [1.45, 1.2, 0.65] },
    // Yorug'lik urug'lar spirali bo'ylab yuguradi
    motion: /* glsl */`void motion(inout vec3 p, inout vec3 c, float b) {
      if (aExtra.z < 0.5) return;
      float arm = pow(0.5 + 0.5 * cos(6.28318 * (aExtra.y - uTime * 0.10)), 26.0);
      float ring = pow(0.5 + 0.5 * cos(6.28318 * (sqrt(aExtra.x) * 1.5 - uTime * 0.22)), 12.0);
      c = c * (1.0 + 1.6 * ring) + vec3(1.5, 0.80, 0.16) * (arm * 0.75 + ring * 0.16) * b;
    }`,
  };
}
