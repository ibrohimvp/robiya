// Gul atrofidagi havo: orqadagi tutun va uchqunlar. Ranglari har bir gulning o'zidan keladi.
import * as THREE from '../vendor/three/build/three.module.js';
import { smokeVert, smokeFrag, sparkVert, sparkFrag } from './shaders.js';
import { rng } from './cloud.js';

export function makeSmoke(uniforms) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: smokeVert, fragmentShader: smokeFrag, depthTest: false, depthWrite: false,
    uniforms,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = -1;
  return mesh;
}

export function makeSparks(shared, surface, { grown, air }) {
  const R = rng(99), pos = [], data = [], count = surface.length / 3;
  for (let i = 0; i < 150; i++) {
    if (i < 45) {                                       // gulning o'zida miltillaydi
      const j = Math.floor(R() * count) * 3, s = 1.02;
      pos.push(surface[j] * s, surface[j + 1] + 0.01, surface[j + 2] * s);
    } else {                                            // atrofidagi havoda
      const a = R() * 6.283, r = 0.5 + Math.sqrt(R()) * 1.25;
      pos.push(Math.cos(a) * r, -1.4 + R() * 2.9, Math.sin(a) * r);
    }
    const dust = i >= 95;
    data.push(R(), dust ? 0.06 + R() * 0.06 : 0.10 + R() * 0.16, 1 + R() * 2, dust ? 1 : 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSpark', new THREE.Float32BufferAttribute(data, 4));
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    vertexShader: sparkVert, fragmentShader: sparkFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uGrown: { value: grown }, uSpark: { value: new THREE.Vector3(...air.spark) } },
  }));
  points.frustumCulled = false;
  return points;
}
