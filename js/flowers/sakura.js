import * as THREE from '../../vendor/three/build/three.module.js';
import { Cloud, V, clamp, lerp, smooth, mix3 } from '../cloud.js';
import { petal, placer, rimAt, thread, SCALE } from '../petal.js';

const ROSE = [0.85, 0.07, 0.26], BLUSH = [0.92, 0.27, 0.46], RIM = [1.5, 0.98, 1.2];
const notch = v => 1 - 0.17 * Math.exp(-((v / 0.22) ** 2));      // gulbarg uchidagi kertik

export default function sakura() {
  const c = new Cloud(77), R = c.rand;
  const bark = (s, phi) => {
    const band = Math.pow(0.5 + 0.5 * Math.sin(s * 90 + Math.sin(phi * 2) * 2), 6);
    return mix3(mix3([0.10, 0.045, 0.05], [0.34, 0.18, 0.18], 0.5 + 0.5 * Math.sin(phi * 4 + s * 12)), [0.62, 0.42, 0.40], band * 0.5);
  };
  const trunk = new THREE.CatmullRomCurve3([V(-0.10, -1.82, 0), V(0.10, -1.15, 0.05), V(-0.08, -0.50, -0.03), V(0.08, 0.18, 0.04), V(0.0, 0.80, 0)]);
  const T0 = 0.1, T1 = 1.7;
  c.stem(trunk, { n: 15000, r0: 0.085, r1: 0.022, t0: T0, t1: T1, color: bark });

  const spots = [];                                              // gullar o'tiradigan joylar
  for (let i = 0; i < 9; i++) {
    const s = lerp(0.36, 0.99, i / 8), a = i * 2.39996 + 0.4, L = lerp(0.98, 0.42, i / 8), p = trunk.getPoint(s);
    const d = V(Math.cos(a), 0, Math.sin(a)), t0 = lerp(T0, T1, s);
    const tip = p.clone().addScaledVector(d, L).add(V(0, 0.22 + 0.22 * R(), 0));
    const curve = new THREE.QuadraticBezierCurve3(p, p.clone().addScaledVector(d, L * 0.5).add(V(0, 0.02 + 0.10 * R(), 0)), tip);
    c.stem(curve, { n: 3200, r0: 0.030, r1: 0.010, t0, t1: t0 + 0.8, color: bark });
    for (const [k, off] of [[0.45, 0.8], [0.7, -0.9]]) {
      const q = curve.getPoint(k), e = V(Math.cos(a + off), 0.75, Math.sin(a + off)).normalize(), l = 0.22 + 0.14 * R();
      const end = q.clone().addScaledVector(e, l);
      c.stem(new THREE.QuadraticBezierCurve3(q, q.clone().addScaledVector(e, l * 0.5).add(V(0, -0.03, 0)), end), { n: 700, r0: 0.012, r1: 0.006, t0: t0 + k * 0.8, t1: t0 + k * 0.8 + 0.4, color: bark });
      spots.push([end, t0 + k * 0.8 + 0.4, 1]);
    }
    spots.push([tip, t0 + 0.8, 1.1], [curve.getPoint(0.80), t0 + 0.7, 0.9], [curve.getPoint(0.55), t0 + 0.5, 0.85], [curve.getPoint(0.28), t0 + 0.35, 0.8], [tip.clone().add(V(0.08, 0.13, -0.08)), t0 + 0.9, 0.95]);
  }
  spots.push([trunk.getPoint(1), T1, 1.15]);

  for (const [at, t0, k] of spots) {
    const out = V(at.x, 0, at.z).normalize().multiplyScalar(0.9).add(V((R() - 0.5) * 1.1, 0.15 + R() * 0.8, (R() - 0.5) * 1.1)).normalize();
    const bud = R() < 0.14, size = (bud ? 0.12 : 0.245) * k * (0.88 + R() * 0.24), start = t0 + 0.1 + R() * 0.7, turn = R() * 6;
    const place = placer(at.clone().addScaledVector(out, 0.035), out, size), tone = R();
    const opens = [0, 0.15, 0.65, 1].map(x => x * (bud ? 0.12 : 1));
    for (let i = 0; i < 5; i++) petal(c, {
      place, opens, len: 1, r0: 0.05, n: bud ? 110 : 400, phi: turn + i * 1.25664, t0: start, dur: 1.5, edge: 0.10, tip: notch,
      width: s => 0.47 * Math.pow(s * 0.96 + 0.04, 0.62) * Math.sqrt(Math.max(0, 1 - Math.pow(s, 5) * 0.86)),
      angle: (s, o) => lerp(lerp(0.75, -0.65, s), 1.12 + 0.28 * s, o), rho: (o, r) => lerp(Math.max(r, 0.08) * 1.05, 0.75, o),
      color: (s, v, r) => {
        let q = mix3(ROSE, mix3(BLUSH, [0.98, 0.44, 0.60], tone), clamp(smooth(0.05, 0.6, s) + 0.35 * (r - 0.5)));
        return mix3(q, RIM, rimAt(s, v, 0.94) * 0.9);
      },
    });
    if (!bud) for (let i = 0; i < 9; i++) {
      const a = turn + i * 0.698, l = 0.42 + R() * 0.12;
      thread(c, (s, j) => place(V(Math.cos(a) * s * l * 0.55, 0.05 + s * l * 0.75, Math.sin(a) * s * l * 0.55).multiplyScalar(SCALE[j])),
        { n: 9, t0: start + 0.3, dur: 1.2, jitter: 0.002, color: s => s > 0.72 ? [1.6, 1.05, 0.30] : [1.1, 0.35, 0.5] });
    }
  }

  // To'kiladigan gulbarglar: holati to'liq shaderda hisoblanadi
  for (let i = 0; i < 96; i++) {
    const [from] = spots[Math.floor(R() * spots.length)], phase = 0.001 + i / 97, size = 0.075 + R() * 0.03;
    const a = R() * 6.283, d = R() * 0.35, start = [from.x + Math.cos(a) * d, from.y, from.z + Math.sin(a) * d, phase];
    for (let m = 0; m < 85; m++) {
      const edge = R() < 0.3, s = R(), v = edge ? (R() < 0.5 ? -1 : 1) : R() * 2 - 1, t = s * notch(v);
      const w = 0.47 * Math.pow(t * 0.96 + 0.04, 0.62) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 5) * 0.86));
      const p = V((t - 0.5) * size, v * v * size * 0.10, v * w * size);
      c.add([p, p, p, p], edge ? RIM : mix3(ROSE, BLUSH, 0.4 + 0.6 * s), V(0, 0, 0), 3.4, 0.6, start);
    }
  }
  return {
    cloud: c, grown: 4.8, sway: 0.7, frame: { y: 0.04 },
    air: { smoke: [0.12, 0.034, 0.062], crest: [0.50, 0.24, 0.32], spark: [1.35, 1.1, 1.2] },
    // Gulbarglar aylanib-aylanib yerga tushadi
    motion: /* glsl */`
    mat2 turn(float a) { float s = sin(a), k = cos(a); return mat2(k, s, -s, k); }
    void motion(inout vec3 p, inout vec3 c, float b) {
      if (aExtra.w <= 0.0) return;
      float id = h11(aExtra.w), speed = 0.085 + 0.05 * id, life = fract(uTime * speed + aExtra.w), t = life / speed;
      p.xy = turn(t * (1.3 + id) + id * 9.0) * p.xy;
      p.yz = turn(t * (0.9 + id * 0.8)) * p.yz;
      p *= smoothstep(0.0, 0.06, life);
      p += aExtra.xyz;
      p.y -= life * (aExtra.y + 1.95);
      float drift = life * life;
      p.x += 0.16 * sin(t * 1.1 + id * 20.0) * smoothstep(0.0, 0.2, life) + drift * 0.55 * cos(uAngle + 0.4);
      p.z += 0.16 * cos(t * 0.9 + id * 30.0) * smoothstep(0.0, 0.2, life) + drift * 0.55 * sin(uAngle + 0.4);
    }`,
  };
}
