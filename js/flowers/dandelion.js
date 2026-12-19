import { Cloud, V, clamp, lerp, smooth, mix3 } from '../cloud.js';
import { placer, stemCurve, stemGreen, leafCurve, leafColor, grass, SCALE } from '../petal.js';

const SILVER = [0.30, 0.37, 0.52], WHITE = [1.25, 1.35, 1.6];

// Momiq bosh: sharsimon joylashgan urug'lar, har birida soyabon
function puff(c, { at, size, t0, seeds, blow, hairs }) {
  const R = c.rand, up = V(0, 1, 0);
  for (let i = 0; i < seeds; i++) {
    const y = 1 - 2 * (i + 0.5) / seeds, a = i * 2.39996, q = Math.sqrt(1 - y * y);
    const d = V(Math.cos(a) * q, y, Math.sin(a) * q);
    if (d.y < -0.93) continue;                                   // poya joyi
    const centre = at.clone().addScaledVector(d, size * 0.6);
    const X = d.clone().cross(Math.abs(d.y) > 0.9 ? V(1, 0, 0) : up).normalize(), Y = d.clone().cross(X);
    const extra = [centre.x, centre.y, centre.z, (0.02 + 0.96 * R()) * (blow ? 1 : -1)], start = t0 + (1 - y) * 0.25;
    const put = (r, side, ang, col) => {
      const p = d.clone().multiplyScalar(r).addScaledVector(X, Math.cos(ang) * side).addScaledVector(Y, Math.sin(ang) * side);
      c.add(SCALE.map((k, j) => p.clone().multiplyScalar(size * (j === 3 ? 1 : lerp(0.12, 1, k * k))).add(at)), col, d.clone().multiplyScalar(0.2), start, 2.0, extra);
    };
    for (let m = 0; m < 10; m++) put(0.12 + R() * 0.10, 0.008, R() * 6.283, mix3([0.42, 0.24, 0.10], [0.75, 0.50, 0.25], R()));
    for (let m = 0; m < 22; m++) put(0.2 + R() * 0.5, 0.003, R() * 6.283, [0.26, 0.31, 0.36]);
    const L = 0.27 + R() * 0.05;
    for (let h = 0; h < hairs; h++) {
      const ang = (h + R() * 0.25) * 6.283 / hairs, lean = 1.12 + R() * 0.12;
      for (let m = 0; m < 20; m++) {
        const s = (m + R()) / 20;
        put(0.70 + s * L * Math.cos(lean), s * L * Math.sin(lean), ang, mix3(SILVER, WHITE, Math.pow(s, 5)));
      }
    }
  }
  for (let m = 0; m < 1600; m++) {                               // urug'lar o'rnashgan markaz
    const y = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - y * y), p = V(Math.cos(a) * q, y, Math.sin(a) * q).multiplyScalar(size * 0.115).add(at);
    c.add([p, p, p, p], Math.sin(a * 9) * Math.sin(y * 22) > 0.3 ? [0.25, 0.22, 0.12] : mix3([0.55, 0.62, 0.36], [0.95, 0.98, 0.70], R()), V(0, 0, 0), t0, 0.8);
  }
}

// Hali momiqqa aylanmagan sariq gul
function yellow(c, { at, axis, size, t0 }) {
  const R = c.rand, place = placer(at, axis, size);
  for (let i = 0; i < 150; i++) {
    const f = Math.sqrt((i + 0.5) / 150), a = i * 2.39996, len = lerp(0.45, 1, f) * (0.9 + R() * 0.2), opened = lerp(0.25, 1.45, f);
    for (let m = 0; m < 44; m++) {
      const s = R(), v = (R() - 0.5) * 0.085, keys = [0.05, 0.35, 0.8, 1].map((o, j) => {
        const th = opened * o + s * 0.25 * o, r = 0.05 + Math.sin(th) * s * len, h = Math.cos(th) * s * len * 0.9;
        return place(V(Math.cos(a) * r - Math.sin(a) * v, h, Math.sin(a) * r + Math.cos(a) * v).multiplyScalar(SCALE[j]));
      });
      c.add(keys, s > 0.9 ? [1.6, 1.35, 0.55] : mix3([0.65, 0.26, 0.01], [1.2, 0.80, 0.05], clamp(s + 0.3 * R())), V(0, 0, 0), t0 + (1 - f) * 0.5, 1.8);
    }
  }
}

export default function dandelion() {
  const c = new Cloud(91), R = c.rand, base = V(0, -1.78, 0), green = stemGreen([0.15, 0.30, 0.13], [0.40, 0.58, 0.30]);
  const stems = [
    { at: V(0.04, 0.62, 0.02), axis: V(0.10, 1, 0.05), off: V(0, 0, 0), n: 7000, grow: [0.15, 1.7] },
    { at: V(-0.72, -0.28, 0.30), axis: V(-0.35, 1, 0.15), off: V(-0.04, 0, 0.03), n: 4500, grow: [0.25, 1.3] },
    { at: V(0.66, -0.52, -0.18), axis: V(0.30, 0.92, 0.22), off: V(0.04, 0, -0.02), n: 4000, grow: [0.3, 1.1] },
    { at: V(0.16, -0.70, -0.66), axis: V(0.1, 0.85, -0.45), off: V(0.01, 0, -0.04), n: 3500, grow: [0.35, 1.0] },
  ];
  for (const s of stems) c.stem(stemCurve(base, s.at, s.axis, s.off, 0.35), { r0: 0.030, r1: 0.019, n: s.n, t0: s.grow[0], t1: s.grow[1], color: green });
  puff(c, { at: stems[0].at, size: 0.80, t0: 1.6, seeds: 82, hairs: 11, blow: true });
  puff(c, { at: stems[1].at, size: 0.42, t0: 1.2, seeds: 44, hairs: 9, blow: false });
  yellow(c, { at: stems[2].at, axis: stems[2].axis, size: 0.32, t0: 1.0 });
  yellow(c, { at: stems[3].at, axis: stems[3].axis, size: 0.27, t0: 0.9 });

  for (let i = 0; i < 9; i++) c.leaf(leafCurve(base.clone().add(V(0, 0.06 + R() * 0.12, 0)), i * 0.698 + R() * 0.3, 0.85 + R() * 0.3, 0.34 + R() * 0.42), {
    n: 3400, width: 0.125, fold: 0.3, t0: 0.3 + i * 0.06, dur: 1.4, color: leafColor(R, { ribs: 8 }),
    // arra tishli barg
    shape: s => (0.16 + 0.95 * Math.pow(s, 0.8) * Math.pow(1 - s, 0.45)) * (0.42 + 0.58 * Math.pow(1 - ((s * 7.5) % 1), 0.8)) * (s > 0.985 ? 0.3 : 1),
  });
  grass(c, base, { count: 46, spread: 0.7, tint: [0.30, 0.34, 0.30] });
  return {
    cloud: c, grown: 4.2, frame: { y: 0.02 },
    air: { smoke: [0.040, 0.052, 0.085], crest: [0.22, 0.28, 0.40], spark: [1.2, 1.3, 1.45] },
    // Shamol urug'larni uchirib ketadi, keyin ular aylanib qaytib yig'iladi (15 soniyalik davr)
    motion: /* glsl */`void motion(inout vec3 p, inout vec3 c, float b) {
      if (aExtra.w == 0.0) return;
      // sharning orqa tomoni xiraroq: momiq ichi ko'rinib turadi
      float facing = normalize(mat3(modelViewMatrix) * aNormal).z, lit = mix(0.10, 1.0, smoothstep(-0.2, 0.6, facing));
      bool rear = facing < 0.05 && aMeta.z > 0.35;
      if (aExtra.w < 0.0) { c *= lit; hide = rear; return; }
      float id = aExtra.w, id2 = h11(id * 7.0), id3 = h11(id * 13.0), ph = fract(uAlive / 15.0);
      vec3 world = vec3(cos(uAngle), 0.0, sin(uAngle));            // shamol doim ekranning o'ngiga esadi
      vec3 side = vec3(-world.z, 0.0, world.x);
      vec3 rel = p - aExtra.xyz;
      p += 0.010 * sin(uTime * 2.1 + dot(aExtra.xyz, vec3(5.0, 3.0, 4.0))) * world;
      if (id2 > 0.86) { c *= lit; hide = rear; return; }                                     // bir nechtasi joyida qoladi
      float wait = 0.10 + 0.20 * clamp(0.5 - dot(aExtra.xyz, world) * 0.55, 0.0, 1.0) + 0.08 * id3;
      float go = smoothstep(wait, wait + 0.34, ph), back = smoothstep(0.60 + 0.10 * id, 0.93, ph);
      float d = go * (1.0 - back);
      c *= mix(lit, 1.2, clamp(d * 2.5, 0.0, 1.0));
      hide = rear && d < 0.04;
      if (d <= 0.0) return;
      float a = d * (2.2 + 2.5 * id3) * (id > 0.5 ? 1.0 : -1.0), s = sin(a), k = cos(a);
      rel.xy = mat2(k, s, -s, k) * rel.xy;
      vec3 fly = world * d * (0.35 + 2.1 * id) + side * d * (id2 - 0.43) * 2.4;
      fly.y = d * (1.5 * id3 - 0.75) + 0.16 * sin(uTime * 0.9 + id * 30.0) * d;
      float w = back * 2.4; fly.xz = mat2(cos(w), sin(w), -sin(w), cos(w)) * fly.xz;
      p = aExtra.xyz + rel + fly;
    }`,
  };
}
