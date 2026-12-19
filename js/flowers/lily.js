import * as THREE from '../../vendor/three/build/three.module.js';
import { Cloud, V, clamp, lerp, smooth, mix3 } from '../cloud.js';

const DEEP = [0.26, 0.014, 0.085], PINK = [0.98, 0.11, 0.37], LILAC = [0.95, 0.32, 0.72];
const RIM = [1.5, 1.08, 1.36], THROAT = [1.5, 1.45, 1.1], VEIN = [1.25, 0.42, 0.78];
const STEPS = 40;

// Gulbarg o'qining qiyaligi (gul o'qiga nisbatan burchak)
const closedAngle = s => lerp(0.40, -0.44, s);
const openAngle = s => 0.28 + 0.95 * smooth(0.02, 0.5, s) + 1.15 * Math.pow(s, 2.6);

// Profil: r - o'qdan uzoqlik, h - balandlik, th - burchak
function profile(open) {
  const out = [{ r: 0.035, h: 0, th: lerp(closedAngle(0), openAngle(0), open) }];
  for (let i = 1; i <= STEPS; i++) {
    const s = i / STEPS, th = lerp(closedAngle(s), openAngle(s), open), q = out[i - 1];
    out.push({ r: Math.max(0.004, q.r + Math.sin(th) / STEPS), h: q.h + Math.cos(th) / STEPS, th });
  }
  return out;
}
const sample = (prof, s) => {
  const x = clamp(s) * STEPS, i = Math.min(STEPS - 1, Math.floor(x)), f = x - i, a = prof[i], b = prof[i + 1];
  return { r: lerp(a.r, b.r, f), h: lerp(a.h, b.h, f), th: lerp(a.th, b.th, f) };
};

function petalPoint(prof, open, s, v, phi, wide, seed) {
  const { r, h, th } = sample(prof, s);
  const w = wide * Math.pow(s * 0.94 + 0.06, 0.75) * Math.pow(1 - s, 0.74) * 2.2;
  const across = v * w;
  const rho = lerp(Math.max(r, 0.05) * 1.04, 0.62, open);          // ko'ndalang egrilik
  const a = across / rho;
  let lift = rho * (1 - Math.cos(a));
  lift += open * Math.pow(Math.abs(v), 3) * 0.045 * Math.sin(s * 17 + seed * 9 + v * 2);  // to'lqinli chet
  lift -= open * 0.035 * Math.exp(-((v / 0.13) ** 2)) * Math.sin(Math.PI * s);           // o'rta tomir
  const t = rho * Math.sin(a);
  const R = r - Math.cos(th) * lift, H = h + Math.sin(th) * lift;
  const c = Math.cos(phi), k = Math.sin(phi);
  return V(R * c - t * k, H, R * k + t * c);
}

function petalColor(s, v, inner, rnd) {
  const av = Math.abs(v);
  let c = mix3(DEEP, PINK, clamp(0.12 + 0.88 * smooth(0.12, 0.95, av) * (0.55 + 0.45 * smooth(0.95, 0.4, s)) + 0.7 * (rnd - 0.5)));
  c = mix3(c, LILAC, 0.55 * smooth(0.45, 0.05, s) + 0.15 * smooth(0.75, 1, s));
  const vein = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * 7 * v + 2.2 * s * Math.sign(v)), 9);
  c = mix3(c, VEIN, vein * 0.75 * smooth(0.06, 0.3, s) * smooth(0.98, 0.7, s));
  c = mix3(c, RIM, 0.5 * Math.exp(-((v / 0.04) ** 2)) * smooth(0.95, 0.35, s));         // markaziy chiziq
  // bo'g'zidagi to'q xollar
  const dots = Math.sin(s * 70 + Math.sin(v * 13) * 2) * Math.sin(v * 24 + s * 9);
  if (inner && dots > 0.72 && s > 0.2 && s < 0.55 && av < 0.7) c = [0.42, 0.01, 0.08];
  c = mix3(c, THROAT, smooth(0.36, 0.1, s + av * 0.06));
  const rim = Math.max(smooth(0.93, 1, av), smooth(0.965, 1, s));
  return mix3(c, RIM, rim);
}

function bloom(cloud, { at, axis, size, t0, dur, open = 1, density = 1, turn = 0 }) {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.clone().normalize());
  const place = p => p.multiplyScalar(size).applyQuaternion(q).add(at);
  const scale = [0.16, 0.55, 0.88, 1];
  const opens = [0, 0.1, 0.62, 1].map(o => o * open);
  const profs = opens.map(profile);
  const R = cloud.rand;

  for (let i = 0; i < 6; i++) {
    const inner = i % 2 === 0, phi = turn + i * Math.PI / 3, seed = R();
    const wide = inner ? 0.285 : 0.205, len = inner ? 1 : 1.03;
    const pt = (j, s, v) => {
      const p = petalPoint(profs[j], opens[j], s, v, phi, wide, seed).multiplyScalar(scale[j] * len);
      if (!inner) p.y -= 0.012;
      return p;
    };
    const n = Math.round((inner ? 8200 : 6200) * density);
    for (let m = 0; m < n; m++) {
      const edge = R() < 0.13;
      const s = edge ? Math.pow(R(), 0.8) : Math.pow(R(), 0.85), v = edge ? (R() < 0.5 ? -1 : 1) : R() * 2 - 1;
      const keys = [0, 1, 2, 3].map(j => place(pt(j, s, v)));
      const e = 0.015, s0 = Math.min(s, 0.98), v0 = clamp(v, -0.97, 0.97);
      const ds = pt(3, s0 + e, v0).sub(pt(3, s0 - e, v0)), dv = pt(3, s0, v0 + e).sub(pt(3, s0, v0 - e));
      const N = ds.cross(dv).normalize().applyQuaternion(q);
      cloud.add(keys, petalColor(s, v, inner, R()), N, t0, dur);
    }
  }

  if (open < 0.5) return;
  // Changchilar (6 ta) va urug'chi
  for (let i = 0; i < 7; i++) {
    const pistil = i === 6, phi = turn + 0.5 + i * Math.PI / 3, L = pistil ? 0.70 : 0.56 + 0.05 * Math.sin(i * 5);
    const fil = (o, s) => {
      const bend = pistil ? 0.10 : 0.16 + 0.42 * s * s, r = 0.02 + s * L * bend * o;
      return V(Math.cos(phi) * r, s * L * lerp(0.72, 0.96, o), Math.sin(phi) * r);
    };
    for (let m = 0; m < 620 * density; m++) {
      const s = R(), j = V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(pistil ? 0.018 : 0.009);
      const keys = scale.map((k, n) => place(fil(opens[n], s).add(j).multiplyScalar(k)));
      cloud.add(keys, mix3([0.95, 1.05, 0.72], [0.62, 0.92, 0.66], s), V(0, 0, 0), t0 + 0.2, dur);
    }
    for (let m = 0; m < 420 * density; m++) {                          // chang xaltasi
      const u = R() * 2 - 1, a = R() * 6.283, rr = 0.013 * Math.sqrt(1 - u * u);
      const local = pistil ? V(Math.cos(a) * rr * 1.5, u * 0.02, Math.sin(a) * rr * 1.5)
        : V(-Math.sin(phi) * u * 0.06 + Math.cos(a) * rr, Math.sin(a) * rr, Math.cos(phi) * u * 0.06 + Math.cos(a) * rr);
      const keys = scale.map((k, n) => place(fil(opens[n], 1).add(local).multiplyScalar(k)));
      cloud.add(keys, pistil ? [0.85, 0.5, 0.62] : mix3([0.95, 0.30, 0.03], [1.2, 0.62, 0.10], R()), V(0, 0, 0), t0 + 0.2, dur);
    }
  }
}

export default function lily() {
  const c = new Cloud(7), R = c.rand, base = V(0, -1.78, 0);
  const green = (s, phi) => mix3([0.95, 0.98, 0.62], mix3([0.13, 0.34, 0.11], [0.32, 0.60, 0.24], 0.5 + 0.5 * Math.sin(phi * 3)), smooth(0, 0.42, s));
  const stemTo = (at, axis, off, o) => c.stem(
    new THREE.CubicBezierCurve3(base.clone().add(off), V(off.x * 1.4, lerp(base.y, at.y, 0.45), off.z * 1.4), at.clone().addScaledVector(axis.clone().normalize(), -0.42), at),
    { r0: 0.036, r1: 0.022, color: green, ...o });

  const flowers = [
    { at: V(0.04, 0.52, 0.02), axis: V(0.12, 0.72, 0.62), size: 0.98, t0: 1.75, dur: 2.5, turn: 0.3, off: V(0, 0, 0), n: 9000, grow: [0.15, 1.8] },
    { at: V(-0.52, -0.28, 0.34), axis: V(-0.62, 0.34, 0.66), size: 0.90, t0: 1.15, dur: 2.3, turn: 0.9, off: V(-0.05, 0, 0.04), n: 6000, grow: [0.2, 1.2] },
    { at: V(0.26, -0.22, -0.52), axis: V(0.40, 0.42, -0.80), size: 0.86, t0: 1.45, dur: 2.4, turn: 0.1, off: V(0.04, 0, -0.05), n: 6000, grow: [0.25, 1.5] },
    { at: V(0.66, -0.42, 0.22), axis: V(0.30, 0.94, 0.10), size: 0.84, t0: 1.35, dur: 1.9, turn: 0.2, open: 0.05, off: V(0.05, 0, 0.03), n: 5000, grow: [0.3, 1.4] },
    { at: V(-0.62, -0.46, -0.42), axis: V(-0.42, 0.90, -0.28), size: 0.62, t0: 1.6, dur: 1.9, turn: 0.6, open: 0.02, off: V(-0.04, 0, -0.04), n: 4000, grow: [0.4, 1.6] },
  ];
  for (const f of flowers) {
    stemTo(f.at, f.axis, f.off, { n: f.n, t0: f.grow[0], t1: f.grow[1] });
    bloom(c, { ...f, density: f.open === undefined ? 1 : 0.6 });
  }

  // Barglar: [burchak, boshlanish balandligi, uzunlik, ko'tarilish, vaqt]
  const leaves = [[0.35, -0.25, 0.95, 0.42, 1.2], [2.75, -1.15, 0.95, 0.42, 0.8], [0.0, -1.2, 0.9, 0.5, 0.9],
    [4.3, -1.0, 1.0, 0.45, 0.9], [1.5, -1.3, 0.8, 0.35, 0.8], [3.5, -0.7, 0.8, 0.5, 1.1], [5.4, -1.25, 0.9, 0.5, 0.95]];
  for (const [a, y, L, rise, t0] of leaves) {
    const d = V(Math.cos(a), 0, Math.sin(a)), p = V(0, y, 0);
    const curve = new THREE.QuadraticBezierCurve3(p, p.clone().addScaledVector(d, L * 0.45).add(V(0, rise * 1.05, 0)), p.clone().addScaledVector(d, L).add(V(0, rise, 0)));
    c.leaf(curve, {
      n: 3600, width: 0.085, t0, dur: 1.3,
      color: (s, v) => {
        const line = Math.pow(0.5 + 0.5 * Math.cos(v * 16), 5);
        let k = mix3([0.05, 0.17, 0.07], [0.20, 0.50, 0.22], 0.75 * line + 0.25 * R());
        k = mix3(k, [0.55, 0.95, 0.50], smooth(0.9, 1, Math.abs(v)) * 0.8);
        return mix3(k, [0.8, 0.92, 0.55], smooth(0.2, 0, s) * 0.7);
      },
    });
  }

  // Ingichka maysalar
  for (let i = 0; i < 64; i++) {
    const a = R() * 6.283, L = 0.5 + R() * 1.25, out = 0.12 + R() * 0.75, pinkish = R() < 0.4;
    const tip = V(Math.cos(a) * out, base.y + L, Math.sin(a) * out);
    const curve = new THREE.QuadraticBezierCurve3(base.clone().add(V(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05)), V(tip.x * 0.25, lerp(base.y, tip.y, 0.65), tip.z * 0.25), tip);
    const t0 = 0.2 + R() * 0.5, speed = 0.9 + R() * 0.5;
    for (let m = 0; m < 190 * L; m++) {
      const s = R(), p = curve.getPoint(s).add(V(R() - 0.5, 0, R() - 0.5).multiplyScalar(0.006));
      const col = mix3([0.75, 0.80, 0.45], pinkish ? [0.42, 0.20, 0.20] : [0.20, 0.36, 0.15], smooth(0, 0.45, s));
      c.add([p, p, p, p], col, V(0, 0, 0), t0 + s * speed, 0.5);
    }
  }
  return { cloud: c, grown: 4.6,
    air: { smoke: [0.15, 0.032, 0.068], crest: [0.56, 0.21, 0.34], spark: [1.2, 1.05, 1.15] } };
}
