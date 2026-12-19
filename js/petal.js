// Har qanday gulbarg: o'q chizig'i (qiyalik funksiyasi) + eni + ko'ndalang egrilik.
import * as THREE from '../vendor/three/build/three.module.js';
import { V, clamp, lerp, smooth, mix3 } from './cloud.js';

const STEPS = 32;
export const SCALE = [0.16, 0.55, 0.88, 1];
export const OPEN = [0, 0.1, 0.62, 1];

// Gulni kerakli joyga qo'yib, o'qini axis tomonga buradi
export function placer(at, axis, size = 1) {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.clone().normalize());
  const f = p => p.multiplyScalar(size).applyQuaternion(q).add(at);
  f.q = q;
  return f;
}

export const rimAt = (s, v, side = 0.93) => Math.max(smooth(side, 1, Math.abs(v)), smooth(0.965, 1, s));

export function petal(cloud, o) {
  const { place, angle, width, color, n, t0, dur, len = 1, r0 = 0.03, h0 = 0, edge = 0.13, extra } = o;
  const scale = o.scale ?? SCALE, opens = (o.opens ?? OPEN), R = cloud.rand;
  const phi = typeof o.phi === 'function' ? o.phi : () => o.phi;
  const rho = o.rho ?? ((op, r) => lerp(Math.max(r, 0.05) * 1.05, 0.6, op));
  const lift = o.lift ?? (() => 0), tip = o.tip ?? (() => 1);
  const profs = opens.map(op => {
    const out = [{ r: r0, h: h0, th: angle(0, op) }];
    for (let i = 1; i <= STEPS; i++) {
      const th = angle(i / STEPS, op), q = out[i - 1];
      out.push({ r: Math.max(0.004, q.r + Math.sin(th) * len / STEPS), h: q.h + Math.cos(th) * len / STEPS, th });
    }
    return out;
  });
  const point = (j, s, v) => {
    s *= tip(v);
    const x = clamp(s) * STEPS, i = Math.min(STEPS - 1, Math.floor(x)), f = x - i, a = profs[j][i], b = profs[j][i + 1];
    const r = lerp(a.r, b.r, f), h = lerp(a.h, b.h, f), th = lerp(a.th, b.th, f), op = opens[j];
    const bend = rho(op, r, s), ang = v * width(s) / bend;
    const up = bend * (1 - Math.cos(ang)) + lift(s, v, op), t = bend * Math.sin(ang);
    const Rr = r - Math.cos(th) * up, c = Math.cos(phi(op)), k = Math.sin(phi(op));
    return V(Rr * c - t * k, h + Math.sin(th) * up, Rr * k + t * c).multiplyScalar(scale[j]);
  };
  for (let m = 0; m < n; m++) {
    const onEdge = R() < edge, s = onEdge && R() < 0.25 ? 1 - R() * 0.02 : Math.pow(R(), 0.8);
    const v = onEdge && s < 0.98 ? (R() < 0.5 ? -1 : 1) : R() * 2 - 1;
    const s0 = clamp(s, 0.02, 0.97), v0 = clamp(v, -0.96, 0.96), e = 0.015;
    const N = point(3, s0 + e, v0).sub(point(3, s0 - e, v0)).cross(point(3, s0, v0 + e).sub(point(3, s0, v0 - e)));
    cloud.add([0, 1, 2, 3].map(j => place(point(j, s, v))), color(s, v, R()), N.normalize().applyQuaternion(place.q), t0, dur, extra, o.size);
  }
}

// Ingichka ip: a nuqtadan b nuqtaga (changchi, popuk, maysa)
export function thread(cloud, keysAt, { n, color, t0, dur, extra, jitter = 0.005 }) {
  const R = cloud.rand;
  for (let m = 0; m < n; m++) {
    const s = R(), j = V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(jitter * 2);
    cloud.add([0, 1, 2, 3].map(k => keysAt(s, k).add(j)), color(s), V(0, 0, 0), t0, dur, extra);
  }
}

// Gul tagidan poyagacha egri chiziq
export function stemCurve(base, at, axis, off = V(0, 0, 0), bend = 0.42) {
  return new THREE.CubicBezierCurve3(base.clone().add(off), V(off.x * 1.4, lerp(base.y, at.y, 0.45), off.z * 1.4),
    at.clone().addScaledVector(axis.clone().normalize(), -bend), at.clone());
}
export const stemGreen = (dark = [0.13, 0.34, 0.11], light = [0.32, 0.60, 0.24]) => (s, phi) =>
  mix3([0.95, 0.98, 0.62], mix3(dark, light, 0.5 + 0.5 * Math.sin(phi * 3)), smooth(0, 0.42, s));

// Tagidan chiqqan barg chizig'i
export function leafCurve(p, azimuth, length, rise) {
  const d = V(Math.cos(azimuth), 0, Math.sin(azimuth));
  return new THREE.QuadraticBezierCurve3(p, p.clone().addScaledVector(d, length * 0.45).add(V(0, rise * 1.05, 0)), p.clone().addScaledVector(d, length).add(V(0, rise, 0)));
}
export const leafColor = (R, { dark = [0.05, 0.17, 0.07], light = [0.20, 0.50, 0.22], rim = [0.55, 0.95, 0.50], ribs = 9 } = {}) => (s, v) => {
  const side = Math.pow(0.5 + 0.5 * Math.cos((s * ribs - Math.abs(v) * 1.6) * 6.283), 8), mid = Math.exp(-((v / 0.07) ** 2));
  const k = mix3(dark, light, clamp(0.65 * Math.max(side, mid) + 0.35 * R()));
  return mix3(k, rim, smooth(0.9, 1, Math.abs(v)) * 0.8);
};

export function grass(cloud, base, { count = 50, height = [0.5, 1.25], spread = 0.75, tint = [0.42, 0.20, 0.20], t0 = 0.2 }) {
  const R = cloud.rand;
  for (let i = 0; i < count; i++) {
    const a = R() * 6.283, L = height[0] + R() * height[1], out = 0.12 + R() * spread, other = R() < 0.4;
    const tip = V(Math.cos(a) * out, base.y + L, Math.sin(a) * out);
    const curve = new THREE.QuadraticBezierCurve3(base.clone().add(V(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05)), V(tip.x * 0.25, lerp(base.y, tip.y, 0.65), tip.z * 0.25), tip);
    const start = t0 + R() * 0.5, speed = 0.9 + R() * 0.5;
    for (let m = 0; m < 190 * L; m++) {
      const s = R(), p = curve.getPoint(s).add(V(R() - 0.5, 0, R() - 0.5).multiplyScalar(0.006));
      cloud.add([p, p, p, p], mix3([0.75, 0.80, 0.45], other ? tint : [0.20, 0.36, 0.15], smooth(0, 0.45, s)), V(0, 0, 0), start + s * speed, 0.5);
    }
  }
}
