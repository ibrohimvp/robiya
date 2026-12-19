import { Cloud, V, clamp, lerp, smooth, mix3 } from '../cloud.js';
import { petal, placer, rimAt, thread, stemCurve, stemGreen, leafCurve, leafColor, grass, SCALE } from '../petal.js';

const DEEP = [0.22, 0.006, 0.020], CORAL = [1.10, 0.085, 0.095], PEACH = [1.35, 0.30, 0.21], CREAM = [1.85, 1.12, 0.88];

// Qavatlar: markazda mayda jingalak, chetda keng kosasimon gulbarglar
function bloom(c, { at, axis, size, t0, open = 1, density = 1, count = 36 }) {
  const place = placer(at, axis, size), opens = [0, 0.1, 0.62, 1].map(x => x * open), R = c.rand;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1), guard = smooth(0.70, 0.84, u), seed = R() * 6.283, jig = (R() - 0.5) * 0.16;
    const W = lerp(lerp(0.19, 0.34, u), 0.46, guard), len = lerp(lerp(0.46, 0.74, u), 0.96, guard) * (0.95 + R() * 0.1);
    petal(c, {
      place, opens, len, r0: 0.045 + 0.06 * u, n: Math.round(lerp(1700 + 2000 * u, 6400, guard) * density),
      phi: o => i * 2.39996 + (1 - o / open) * 0.5, t0: t0 + (1 - u) * 1.1, dur: 2.2, edge: 0.13, size: lerp(1, 1.35, guard),
      tip: v => 1 - 0.028 * (1 + Math.sin(v * 6 + seed)) - 0.05 * Math.exp(-((v / 0.16) ** 2)),          // notekis uchlar
      width: s => W * Math.pow(s * 0.95 + 0.05, 0.62) * Math.sqrt(Math.max(0, 1 - 0.985 * Math.pow(s, 4.2))),
      angle: (s, o) => {
        const closed = lerp(0.66, -0.62, s);
        const cup = lerp(lerp(0.46, 1.12, u), lerp(1.28, 1.60, (u - 0.75) * 4), guard) * (1 - 0.82 * smooth(0, 0.75, s)) + jig * s - lerp(0.30, 0, guard) * s * s + guard * 0.55 * Math.pow(s, 5);
        return lerp(closed, cup, o);
      },
      rho: (o, r) => Math.max(r, 0.06) * lerp(1.05, lerp(1.1, 1.3, guard), o),
      lift: (s, v, o) => o * lerp(0.030, 0.026, guard) * Math.sin(v * lerp(6.5, 5, guard) + seed) * s * s * s,
      color: (s, v, r) => {
        let k = mix3(DEEP, CORAL, clamp(smooth(0.12, 0.80, s) + 0.28 * (r - 0.5)));
        k = mix3(k, PEACH, smooth(0.55, 1, s) * lerp(0.80, 0.62, guard));
        const vein = Math.pow(0.5 + 0.5 * Math.cos(v * 27 + s * 4 * Math.sign(v)), 7);
        k = mix3(k, CREAM, vein * 0.13 * smooth(0.15, 0.8, s));
        return mix3(k, CREAM, rimAt(s, v, 0.95) * smooth(0.25, 0.75, s) * lerp(0.5, 1, smooth(0, 0.5, u)));
      },
      extra: [u, 0, 1, 0],
    });
  }
  if (open > 0.5) for (let i = 0; i < 70; i++) {                  // oltin changchilar
    const f = Math.sqrt((i + 0.5) / 70), a = i * 2.39996, L = 0.30 + R() * 0.08;
    thread(c, (s, k) => {
      const r = f * 0.055 + s * L * f * 0.42 * opens[k], h = 0.02 + s * L;
      return place(V(Math.cos(a) * r, h, Math.sin(a) * r).multiplyScalar(SCALE[k]));
    }, { n: 40 * density, t0: t0 + 1.1, dur: 1.8, color: s => s > 0.8 ? [1.6, 1.15, 0.30] : [1.0, 0.50, 0.10] });
  }
  for (let i = 0; i < 6; i++) petal(c, {                         // dumaloq gulkosa
    place, opens, len: 0.34, r0: 0.045, n: 700 * density, phi: i * 1.0472 + 0.4, t0, dur: 1.7,
    width: s => 0.13 * Math.sqrt(Math.max(0, 1 - s * s)), angle: (s, o) => lerp(lerp(0.9, -0.2, s), 1.75 + 0.3 * s, o), rho: () => 0.25,
    color: (s, v, r) => mix3(mix3([0.07, 0.20, 0.07], [0.26, 0.50, 0.18], r), [0.75, 0.85, 0.45], rimAt(s, v) * 0.8),
  });
}

export default function peony() {
  const c = new Cloud(101), R = c.rand, base = V(0, -1.78, 0);
  const heads = [
    { at: V(0.02, 0.36, 0.06), axis: V(0.08, 0.74, 0.60), size: 1.14, t0: 1.6, off: V(0, 0, 0), grow: [0.15, 1.7], n: 8500 },
    { at: V(-0.62, -0.40, -0.34), axis: V(-0.55, 0.66, -0.52), size: 0.76, t0: 1.25, density: 0.5, off: V(-0.05, 0, -0.03), grow: [0.2, 1.25], n: 5500 },
    { at: V(0.74, -0.16, -0.14), axis: V(0.32, 0.95, -0.05), size: 0.60, t0: 1.4, count: 24, open: 0.12, density: 0.5, off: V(0.05, 0, -0.01), grow: [0.3, 1.4], n: 5000 },
    { at: V(0.50, -0.66, 0.50), axis: V(0.28, 0.92, 0.32), size: 0.42, t0: 1.1, count: 18, open: 0.04, density: 0.4, off: V(0.03, 0, 0.04), grow: [0.35, 1.1], n: 3500 },
  ];
  for (const h of heads) {
    c.stem(stemCurve(base, h.at, h.axis, h.off), { r0: 0.038, r1: 0.027, n: h.n, t0: h.grow[0], t1: h.grow[1], color: stemGreen([0.20, 0.24, 0.09], [0.44, 0.56, 0.24]) });
    bloom(c, h);
  }
  const sprays = [[0.5, -0.42, 0.66, 0.30], [2.7, -0.62, 0.70, 0.28], [4.4, -0.55, 0.66, 0.30], [1.5, -0.98, 0.74, 0.24], [5.6, -1.00, 0.74, 0.28], [3.5, -1.20, 0.66, 0.22]];
  for (const [a, y, L, rise] of sprays) {
    const twig = leafCurve(V(0, y, 0), a, L * 0.75, rise), t0 = 0.55 + (y + 1.78) * 0.6;
    c.stem(twig, { r0: 0.012, r1: 0.008, n: 500, t0, t1: t0 + 0.5, color: () => [0.26, 0.40, 0.16] });
    for (const [s, da, l] of [[1, 0, 0.56], [0.95, 0.6, 0.46], [0.95, -0.6, 0.46], [0.55, 1.0, 0.36], [0.55, -1.0, 0.36]]) c.leaf(leafCurve(twig.getPoint(s), a + da, l, 0.16), {
      n: 1900, width: 0.085, fold: 0.18, t0: t0 + 0.35, dur: 1.2, color: leafColor(R, { dark: [0.04, 0.15, 0.06], light: [0.17, 0.44, 0.18], ribs: 6 }),
    });
  }
  grass(c, base, { count: 30, spread: 0.6, tint: [0.45, 0.22, 0.14] });
  return {
    cloud: c, grown: 5.0, frame: { tilt: 0.06 },
    air: { smoke: [0.155, 0.040, 0.030], crest: [0.60, 0.25, 0.17], spark: [1.45, 1.15, 0.90] },
    // Pion nafas oladi: qavatlar markazdan chetga to'lqin bo'lib yumiladi va yana ochiladi
    openness: /* glsl */`float openness(float b) {
      if (aExtra.z < 0.5) return b;
      float wave = 0.5 - 0.5 * cos(uAlive * 0.85 - aExtra.x * 1.5 + 0.0);
      return b * (1.0 - 0.25 * wave * smoothstep(0.0, 3.0, uAlive) * mix(1.0, 0.75, aExtra.x));
    }`,
    motion: /* glsl */`void motion(inout vec3 p, inout vec3 c, float b) {
      if (aExtra.z < 0.5) return;
      c *= 0.94 + 0.55 * pow(0.5 + 0.5 * cos(uAlive * 0.85 - aExtra.x * 4.0 + 2.4), 10.0);
    }`,
  };
}
