export const flowerVert = /* glsl */`
attribute vec3 k0, k1, k2, aColor, aNormal;   // to'rtinchi holat - position
attribute vec4 aMeta;                       // t0, dur, seed, size
attribute vec4 aExtra;
uniform float uGrow, uTime, uAlive, uAngle, uPoint, uSway, uScatter;
uniform vec3 uDust; uniform float uIntro;
varying vec3 vColor;
bool hide = false;
// nuqta raqamidan tasodifiy son
float rnd(uint k) {
  uint x = (uint(gl_VertexID) * 5u + k) * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return float(((x >> 22u) ^ x) & 0xffffffu) / 16777216.0;
}
float h11(float x) { return fract(sin(x * 127.1) * 43758.5453); }
//MOTION
vec3 catmull(vec3 a, vec3 b, vec3 c, vec3 d, float t) {
  return 0.5 * (2.0*b + (c-a)*t + (2.0*a-5.0*b+4.0*c-d)*t*t + (3.0*b-a-3.0*c+d)*t*t*t);
}
void main() {
  float b = (uGrow - aMeta.x) / aMeta.y;
  if (b <= 0.0 && uScatter <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vColor = vec3(0.0); return; }
  b = openness(clamp(b, 0.0, 1.0));
  vec3 k3 = position;
  float e = b * b * (3.0 - 2.0 * b) * 3.0;
  vec3 p = e < 1.0 ? catmull(2.0*k0-k1, k0, k1, k2, e)
         : e < 2.0 ? catmull(k0, k1, k2, k3, e - 1.0)
                   : catmull(k1, k2, k3, 2.0*k3-k2, e - 2.0);
  vec3 base = aColor * 2.0;
  motion(p, base, b);
  // shabada: tepaga qarab kuchayadi
  float h = max(0.0, p.y + 1.78);
  p.x += uSway * h * h * 0.011 * sin(uTime * 0.9 + p.y * 0.8);
  p.z += uSway * h * h * 0.009 * sin(uTime * 0.7 + p.y * 1.1 + 1.7);
  // Yig'ilish va sochilish. Chang holati faqat nuqta raqamiga bog'liq, ya'ni barcha gullarda bir xil:
  // uScatter = 1 bo'lganda gullar o'rin almashadi va aynan o'sha nuqtalar yangi gulga uchadi.
  float loose = 0.0, size = aMeta.w, r1 = rnd(0u), r2 = rnd(1u), r3 = rnd(2u), r4 = rnd(3u), r5 = rnd(4u);
  vec4 mv;
  if (uScatter > 0.0) {
    float wait = 0.45 * mix(r1, 1.0 - clamp((p.y + 1.6) / 3.0, 0.0, 1.0), 0.6);      // tepasi birinchi sochiladi, oxirida yig'iladi
    loose = smoothstep(wait, wait + 0.55, uScatter);
    float spin = loose * loose * 2.2;
    p.xz = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * p.xz;
    mv = modelViewMatrix * vec4(p, 1.0);
    float arm = floor(r2 * 3.0), off = fract(r2 * 3.0) - 0.5;                        // uch qanotli keng girdob
    float a = arm * 2.0944 + r3 * 4.2 + off * abs(off) * 6.5 + uTime * (0.75 - 0.35 * r3);
    float r = 0.12 + 1.75 * pow(r3, 0.75), y = -0.05 + (r4 - 0.5) * (2.9 - 1.1 * r3) + 0.10 * sin(uTime * 1.3 + r1 * 40.0);
    mv = mix(mv, viewMatrix * vec4(cos(a) * r, y + 0.22 * sin(a) * r, sin(a) * r, 1.0), loose);
    if (gl_VertexID < 50000 && r5 < 0.30) { if (loose > 0.10) hide = false; }        // sayohatchi nuqtalar
    else if (r5 > 1.0 - smoothstep(0.02, 0.40, loose)) hide = true;                  // qolganlari gulda erib, gulda paydo bo'ladi
    size = mix(size, 1.0, loose);
  } else mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.0, uPoint * size / -mv.z);
  if (hide) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; }

  float light = 1.0;
  if (dot(aNormal, aNormal) > 0.1) {
    vec3 N = normalize(mat3(modelViewMatrix) * aNormal), E = normalize(-mv.xyz);
    float facing = dot(N, E);
    if (facing < 0.0) N = -N;
    light = 0.50 + 0.62 * max(0.0, dot(N, normalize(vec3(-0.35, 0.75, 0.6))));
    light += 0.35 * pow(1.0 - abs(facing), 3.0);
  }
  // sirt bo'ylab yuguruvchi nur va mayda yarqirash
  float wave = pow(0.5 + 0.5 * sin(p.x * 5.0 + p.y * 7.0 - p.z * 4.0 - uTime * 1.3), 10.0);
  float twinkle = step(0.965, aMeta.z) * pow(0.5 + 0.5 * sin(uTime * 2.2 + aMeta.z * 9000.0), 12.0);
  vec3 c = base * light * (0.92 + 0.35 * wave) + vec3(1.0, 0.85, 0.95) * twinkle * 0.8;
  float young = 1.0 - smoothstep(0.0, 0.55, b);
  vColor = mix(c, vec3(1.25, 1.2, 1.1), young * 0.75) * smoothstep(0.0, 0.3, h);
  vColor = mix(vColor, uDust * (0.12 + 1.9 * r1 * r1 * r1), smoothstep(0.15, 1.0, loose)) * uIntro;   // tagi qorong'ilikka singadi
}`;

export const flowerFrag = /* glsl */`
varying vec3 vColor;
void main() { gl_FragColor = vec4(vColor, 1.0); }`;

export const quadVert = /* glsl */`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const blurFrag = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uStep; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.227027;
  c += (texture2D(tSrc, vUv + uStep * 1.3846).rgb + texture2D(tSrc, vUv - uStep * 1.3846).rgb) * 0.316216;
  c += (texture2D(tSrc, vUv + uStep * 3.2308).rgb + texture2D(tSrc, vUv - uStep * 3.2308).rgb) * 0.070270;
  gl_FragColor = vec4(c, 1.0);
}`;

// Past o'lchamli rasmni nuqtalar to'riga aylantiradi: yorug' joyda nuqta yo'g'onlashib, qatorga qo'shiladi.
export const ditherFrag = /* glsl */`
uniform sampler2D tScene, tNear, tWide;
uniform vec2 uGrid; uniform float uCell;
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
vec3 tone(vec3 c) { return pow(1.0 - exp(-c * 1.35), vec3(0.4545)); }
void main() {
  vec2 g = gl_FragCoord.xy / uCell, id = floor(g), f = fract(g) - 0.5;
  vec2 uv = (id + 0.5) / uGrid;
  vec3 c = texture2D(tScene, uv).rgb;
  vec3 near = texture2D(tNear, g / uGrid).rgb, wide = texture2D(tWide, g / uGrid).rgb;
  vec3 lit = c + near * 0.30;
  float L = dot(tone(lit), vec3(0.30, 0.50, 0.20));
  float q = clamp(floor(L * 6.0 + bayer4(id)) / 6.0, 0.0, 1.0);
  vec2 r = vec2(mix(0.20, 0.62, q * q), mix(0.20, 0.40, q));
  float aa = 0.75 / uCell;
  vec2 d = smoothstep(r + aa, r - aa, abs(f));
  float dotMask = d.x * d.y * step(0.08, q);
  vec3 col = tone(lit * (0.55 + 1.15 * q)) * dotMask;
  col = max(col, tone(lit * 0.22 + wide * 0.13) * 0.85);
  gl_FragColor = vec4(max(vec3(0.0), col - 0.012), 1.0);
}`;

export const smokeVert = /* glsl */`
void main() { gl_Position = vec4(position.xy, 0.999, 1.0); }`;

// Tutun: egilgan shovqin ustidagi yupqa qirralar va yumshoq pardalar. Yuqoriga suzadi, gul bilan birga buriladi.
export const smokeFrag = /* glsl */`
uniform vec2 uRes; uniform float uTime, uRise, uAngle, uSpan, uMidY;
uniform vec3 uSmoke, uCrest;
float hash(vec2 p) { vec3 a = fract(vec3(p.xyx) * 0.1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// har qatlam burilgan: to'rning to'g'ri chiziqlari ko'rinmaydi
float fbm(vec2 p) {
  mat2 m = mat2(0.80, 0.60, -0.60, 0.80); p = m * p;
  return noise(p) * 0.55 + noise(m * p * 2.03 + 17.1) * 0.29 + noise(m * m * p * 4.1 + 41.7) * 0.16;
}
void main() {
  // sahna birligidagi koordinata: y = -1.78 gulning tagi
  vec2 w = (gl_FragCoord.xy / uRes - 0.5) * vec2(uRes.x / uRes.y, 1.0) * uSpan; w.y += uMidY;
  vec2 p = w * vec2(1.0, 0.72) + vec2(-uAngle * 0.42, -uTime * 0.07);
  vec2 warp = vec2(fbm(p * 1.25 + vec2(0.0, uTime * 0.05)), fbm(p * 1.25 + vec2(5.2, -uTime * 0.04)));
  vec2 q = p + (warp - 0.5) * 1.9;
  float n = fbm(q * 1.05 + 9.0);
  float patchy = smoothstep(0.45, 0.60, fbm(p * 0.95 + 31.0));
  float body = smoothstep(0.47, 0.56, n);
  float edge = exp(-pow((n - 0.485) / 0.010, 2.0));
  float folds = pow(0.5 + 0.5 * cos(n * 62.0 + warp.x * 9.0), 7.0) * body;
  float far = smoothstep(2.7, 1.2, length(w * vec2(0.95, 0.80) - vec2(0.0, -0.05)));
  float rise = smoothstep(0.0, 1.3, (uRise - 0.7) * 1.5 - (w.y + 1.78) * 0.75);
  float k = patchy * far * rise;
  gl_FragColor = vec4((uSmoke * body * (0.55 + 0.45 * warp.y) + uCrest * (edge * 0.75 + folds * 0.40)) * k, 1.0);
}`;

export const sparkVert = /* glsl */`
attribute vec4 aSpark;                      // faza, tezlik, o'lcham, turi (0 - yulduz, 1 - uchuvchi chang)
uniform float uGrow, uTime, uGrown, uScatter; uniform vec2 uRes;
varying float vLight, vSize;
void main() {
  vec3 p = position;
  float life = fract(uTime * aSpark.y + aSpark.x);
  if (aSpark.w > 0.5) {
    p.y += life * 0.9;
    p.x += 0.10 * sin(uTime * 0.6 + aSpark.x * 40.0); p.z += 0.10 * cos(uTime * 0.5 + aSpark.x * 60.0);
  }
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  // yulduzcha aniq katak markaziga tushsin
  vec2 cellPos = (clip.xy / clip.w * 0.5 + 0.5) * uRes;
  clip.xy = ((floor(cellPos) + 0.5) / uRes * 2.0 - 1.0) * clip.w;
  gl_Position = clip;
  float pulse = pow(sin(3.14159 * life), aSpark.w > 0.5 ? 1.5 : 7.0);
  vLight = pulse * smoothstep(uGrown - 1.6, uGrown, uGrow) * (1.0 - smoothstep(0.0, 0.5, uScatter));
  vSize = aSpark.w > 0.5 ? 1.0 : 1.0 + 2.0 * floor(aSpark.z * pulse + 0.5);
  gl_PointSize = vLight < 0.02 ? 0.0 : vSize;
}`;

export const sparkFrag = /* glsl */`
uniform vec3 uSpark; varying float vLight, vSize;
void main() {
  vec2 d = floor(abs(gl_PointCoord - 0.5) * vSize + 0.01);
  if (min(d.x, d.y) > 0.5) discard;         // "+" shakli
  gl_FragColor = vec4(uSpark * vLight * 1.7 / (1.0 + dot(d, d) * 0.9), 1.0);
}`;
