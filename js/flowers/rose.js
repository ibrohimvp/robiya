import { Cloud, V, clamp, lerp, smooth, mix3 } from '../cloud.js';
import { petal, placer, rimAt, stemCurve, stemGreen, leafCurve, leafColor, grass } from '../petal.js';

const DEEP = [0.26, 0.005, 0.018], RED = [1.05, 0.05, 0.075], RIM = [1.55, 0.66, 0.62];
const GOLDEN = 2.39996;

function bloom(c, { at, axis, size, t0, count = 26, open = 1, density = 1 }) {
  const place = placer(at, axis, size), opens = [0, 0.1, 0.62, 1].map(x => x * open);
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1), W = lerp(0.20, 0.47, u), wob = c.rand() * 6;
    petal(c, {
      place, opens, size: lerp(1, 1.3, u), len: lerp(0.60, 0.82, u), r0: 0.02 + 0.03 * u, n: Math.round((900 + 3300 * u) * density),
      // spiral: gulbarg ochilayotib o'q atrofida buriladi
      phi: o => i * GOLDEN + (1 - o / open) * 1.5,
      t0: t0 + (1 - u) * 1.25, dur: 2.0,                      // avval tashqi, keyin ichki qavat
      width: s => W * Math.pow(s * 0.95 + 0.05, 0.55) * Math.sqrt(Math.max(0, 1 - Math.pow(s, 7))),
      angle: (s, o) => {
        const closed = lerp(0.5, -0.32, s);
        const cup = lerp(0.62, 1.45, u) * (1 - smooth(0, 0.55, s)) + lerp(-0.16, 0.52, u) * smooth(0.1, 0.6, s);
        return lerp(closed, cup + u * u * 1.7 * Math.pow(s, 6), o);
      },
      rho: (o, r, s) => Math.max(r, 0.045) * lerp(1.04, 1.04 + 0.35 * u * s, o),
      lift: (s, v, o) => o * u * 0.03 * Math.sin(v * 5 + wob) * s * s - o * u * 0.05 * Math.pow(Math.abs(v), 4) * s,
      color: (s, v, r) => {
        let k = mix3(DEEP, RED, clamp(smooth(0.25, 0.95, s) * lerp(0.75, 1, u) + 0.3 * (r - 0.5)));
        const vein = Math.pow(0.5 + 0.5 * Math.cos(v * 24 + s * 3 * Math.sign(v)), 8);
        k = mix3(k, [1.15, 0.16, 0.18], vein * 0.35 * s);
        return mix3(k, RIM, rimAt(s, v, 0.95) * smooth(0.35, 0.8, s));
      },
      extra: [u, i * GOLDEN, 1, 0],
    });
  }
  for (let i = 0; i < 5; i++) petal(c, {                       // gulkosa
    place, opens, len: 0.5, r0: 0.03, n: 900 * density, phi: i * 1.2566, t0, dur: 1.8,
    width: s => 0.075 * Math.pow(1 - s, 0.7) * Math.pow(s + 0.1, 0.3),
    angle: (s, o) => lerp(lerp(0.75, -0.3, s), 1.9 + 0.7 * s, o),
    color: (s, v, r) => mix3(mix3([0.06, 0.18, 0.06], [0.22, 0.50, 0.18], r), [0.6, 0.95, 0.5], rimAt(s, v) * 0.8),
  });
}

export default function rose() {
  const c = new Cloud(21), R = c.rand, base = V(0, -1.78, 0);
  const heads = [
    { at: V(0.02, 0.42, 0.06), axis: V(0.10, 0.80, 0.55), size: 1.22, t0: 1.7, off: V(0, 0, 0), grow: [0.15, 1.8], n: 8000 },
    { at: V(-0.62, -0.42, -0.28), axis: V(-0.55, 0.75, -0.42), size: 0.82, t0: 1.3, density: 0.6, off: V(-0.05, 0, -0.03), grow: [0.2, 1.3], n: 5000 },
    { at: V(0.66, -0.10, -0.12), axis: V(0.35, 0.95, -0.05), size: 0.66, t0: 1.5, count: 12, open: 0.22, density: 0.6, off: V(0.05, 0, 0), grow: [0.3, 1.5], n: 5000 },
    { at: V(-0.50, -0.62, 0.58), axis: V(-0.30, 0.90, 0.35), size: 0.46, t0: 1.2, count: 9, open: 0.08, density: 0.45, off: V(-0.03, 0, 0.05), grow: [0.4, 1.2], n: 3500 },
  ];
  for (const h of heads) {
    const curve = stemCurve(base, h.at, h.axis, h.off);
    c.stem(curve, { r0: 0.036, r1: 0.024, n: h.n, t0: h.grow[0], t1: h.grow[1], color: stemGreen([0.12, 0.28, 0.09], [0.36, 0.52, 0.22]) });
    for (let i = 0; i < 7; i++) {                              // tikanlar
      const s = 0.25 + i * 0.1, p = curve.getPoint(s), a = i * 2.4, d = V(Math.cos(a), 0.25, Math.sin(a));
      for (let m = 0; m < 70; m++) {
        const k = R(), w = (1 - k) * 0.014, q = p.clone().addScaledVector(d, 0.02 + k * 0.075).add(V((R() - 0.5) * w, (R() - 0.5) * w * 2, (R() - 0.5) * w));
        c.add([q, q, q, q], mix3([0.40, 0.50, 0.20], [1.1, 0.45, 0.35], k), V(0, 0, 0), lerp(h.grow[0], h.grow[1], s) + 0.2, 0.5);
      }
    }
    bloom(c, h);
  }
  // Har shoxchada uchta bargcha
  const sprays = [[0.4, -0.35, 0.62, 0.30], [2.6, -0.75, 0.66, 0.26], [4.4, -0.55, 0.62, 0.30], [1.4, -1.05, 0.66, 0.22], [5.5, -1.0, 0.70, 0.28], [3.5, -1.25, 0.60, 0.20]];
  for (const [a, y, L, rise] of sprays) {
    const twig = leafCurve(V(0, y, 0), a, L * 0.8, rise), t0 = 0.55 + (y + 1.78) * 0.6;
    c.stem(twig, { r0: 0.012, r1: 0.008, n: 500, t0, t1: t0 + 0.5, color: () => [0.22, 0.42, 0.16] });
    for (const [s, da, l] of [[1, 0, 0.44], [0.62, 0.95, 0.34], [0.62, -0.95, 0.34]]) c.leaf(leafCurve(twig.getPoint(s), a + da, l, 0.20), {
      n: 2200, width: 0.14, fold: 0.15, t0: t0 + 0.35, dur: 1.2, color: leafColor(R, { dark: [0.04, 0.15, 0.06], light: [0.19, 0.46, 0.18], ribs: 6 }),
      shape: s => Math.pow(Math.sin(Math.PI * Math.pow(s * 0.97 + 0.03, 0.72)), 0.75) * (1 + 0.07 * Math.sin(s * 95)),
    });
  }
  grass(c, base, { count: 34, spread: 0.6 });
  return {
    cloud: c, grown: 5.0, frame: { tilt: 0.08 },
    air: { smoke: [0.16, 0.012, 0.022], crest: [0.62, 0.13, 0.13], spark: [1.3, 0.95, 0.85] },
    // Nur spiral bo'ylab markazdan tashqariga oqadi, gulbarglar sekin nafas oladi
    motion: /* glsl */`void motion(inout vec3 p, inout vec3 c, float b) {
      if (aExtra.z < 0.5) return;
      float spiral = pow(0.5 + 0.5 * sin(aExtra.x * 13.0 - uTime * 1.5), 8.0);
      c *= 0.92 + 0.75 * spiral;
      p += normalize(aNormal + 1e-4) * 0.010 * sin(uTime * 1.1 - aExtra.x * 5.0) * aExtra.x * b;
    }`,
  };
}
