// C5 : montage express — désert, fête foraine, bibliothèque infinie
import { THREE, camFill, makeComposer, makeSky, cloud, daylight, box, mat, instanced, camAt, seg, ease, lerp, rand, W, H } from '../engine.js';
import { makeNino, makeBag, lookAtBlend, blinkAt } from '../characters.js';

function ninoRig(scene, age) { const n = makeNino(age); scene.add(n.root); const b = makeBag(0.4); n.P.spine.add(b); b.position.set(0, 0.55, -0.52); return n; }

export async function build() {
  const R = rand(55);
  // --- A : désert ---
  const A = new THREE.Scene(); A.fog = new THREE.Fog('#ffe2b0', 40, 200);
  makeSky(A, { top: 0x2f8ae0, horizon: 0xffe6b8, sunDir: [0.5, 0.35, 0.5], sunSize: 1.4 });
  daylight(A, { sunPos: [30, 30, 25], sunColor: 0xffe2b0, sun: 3.6, groundColor: 0xc8a060, shadowExtent: 20 });
  const camA = new THREE.PerspectiveCamera(50, W / H, 0.1, 800); camFill(A, camA, 0.5);
  const dune = (x, z) => 2.2 * Math.sin(x * 0.18 + z * 0.1) + 1.4 * Math.cos(z * 0.23 - x * 0.07);
  const sand = ['#f2c879', '#eebd68', '#f5d08c'];
  for (let k = 0; k < 3; k++) instanced(A, 1800, 1, sand[k], (i, d) => { const n = i * 3 + k, x = (n % 60) - 30, z = -Math.floor(n / 60) * 1 + 6; d.position.set(x, Math.round(dune(x, z)) - 4, z); d.scale.set(1, 8, 1); }, { tile: 1 });
  for (let i = 0; i < 10; i++) { const x = -24 + i * 5 + R() * 2, z = -6 - R() * 40, y = Math.round(dune(x, z)) - 4 + 4; const g = '#4f9a3a'; box(A, 0.8, 3.5, 0.8, g, x, y + 1.75, z, { smooth: true }); box(A, 1.4, 0.6, 0.6, g, x + 0.8, y + 2, z, { smooth: true }); box(A, 0.6, 1.2, 0.6, g, x + 1.3, y + 2.7, z, { smooth: true }); }
  for (let k = 0; k < 6; k++) cloud(A, -80 + k * 35, 60, -160, 2.2, 900 + k);
  const nA = ninoRig(A, 0.28);
  const cA = makeComposer(A, camA, { bloom: { strength: 0.3, threshold: 0.88 }, tint: [1.04, 1.0, 0.94] });
  // --- B : fête foraine au crépuscule ---
  const B = new THREE.Scene(); B.fog = new THREE.Fog('#5a3a7a', 30, 160);
  makeSky(B, { top: 0x241a5a, horizon: 0xff8a6a, bottom: 0x3a2a5a, sunDir: [0, 0.05, -1], sunColor: 0xffa060, sunSize: 1.5 });
  B.add(new THREE.HemisphereLight('#8a7aff', '#3a2a3a', 1.0));
  const kB = new THREE.DirectionalLight('#ffb080', 1.5); kB.position.set(-10, 15, 10); kB.castShadow = true; Object.assign(kB.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 }); B.add(kB);
  const camB = new THREE.PerspectiveCamera(50, W / H, 0.1, 800); camFill(B, camB, 0.6);
  box(B, 200, 0.4, 80, '#3a3550', 0, -0.2, -10, { tile: 1 });
  const wheel = new THREE.Group(); wheel.position.set(-3, 14, -18); B.add(wheel);
  const steel = mat('#e8e8f0', { metal: 0.6, rough: 0.3, smooth: true });
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const s = box(wheel, 0.3, 11, 0.3, 0, Math.cos(a) * 5.5, Math.sin(a) * 5.5, 0, { material: steel }); s.rotation.z = a + Math.PI / 2; s.position.set(Math.cos(a) * 5.5, Math.sin(a) * 5.5, 0); }
  const bulbCols = ['#ff4f8b', '#ffd23f', '#3fd2ff', '#7bff6a'];
  for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; box(wheel, 0.35, 0.35, 0.35, bulbCols[k % 4], Math.cos(a) * 11, Math.sin(a) * 11, 0.3, { map: null, emissive: bulbCols[k % 4], ei: 3, cast: false }); }
  const cabins = [];
  for (let k = 0; k < 10; k++) { const c = new THREE.Group(); wheel.add(c); box(c, 1.8, 1.6, 1.6, bulbCols[k % 4], 0, -1.2, 0, { smooth: true }); box(c, 2.0, 0.2, 1.8, '#ffffff', 0, -0.3, 0, { smooth: true }); cabins.push({ c, a: k / 10 * Math.PI * 2 }); }
  for (const s of [-1, 1]) { const l = box(B, 0.5, 16, 0.5, 0, -3 + s * 4, 7, -18.5, { material: steel }); l.rotation.z = s * 0.28; }
  const carousel = new THREE.Group(); carousel.position.set(9, 0, -9); B.add(carousel);
  box(carousel, 8, 0.6, 8, '#ff6f91', 0, 0.3, 0, { smooth: true }); box(carousel, 8.4, 1, 8.4, '#ffd23f', 0, 5, 0, { smooth: true }); box(carousel, 4, 1.4, 4, '#ff6f91', 0, 6, 0, { smooth: true });
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; box(carousel, 0.15, 4.4, 0.15, '#f4f4f4', Math.cos(a) * 3, 2.7, Math.sin(a) * 3, { map: null, metal: 0.6 }); box(carousel, 0.5, 0.9, 1.4, bulbCols[k % 4], Math.cos(a) * 3, 1.8, Math.sin(a) * 3, { smooth: true }); box(carousel, 0.3, 0.3, 0.3, '#fff2b0', Math.cos(a) * 4.2, 4.5, Math.sin(a) * 4.2, { map: null, emissive: '#ffd27a', ei: 3, cast: false }); }
  for (let i = 0; i < 30; i++) box(B, 0.3, 0.3, 0.3, bulbCols[i % 4], -20 + i * 1.4, 4 + Math.sin(i * 0.7) * 0.5, -4, { map: null, emissive: bulbCols[i % 4], ei: 3, cast: false });
  const nB = ninoRig(B, 0.31);
  const cB = makeComposer(B, camB, { bloom: { strength: 0.7, radius: 0.6, threshold: 0.7 }, sat: 1.25 });
  // --- C : bibliothèque infinie ---
  const Cs = new THREE.Scene(); Cs.background = new THREE.Color('#2a1a10'); Cs.fog = new THREE.Fog('#3a2414', 15, 70);
  Cs.add(new THREE.HemisphereLight('#ffdcae', '#2a1a10', 1.4));
  const kC = new THREE.DirectionalLight('#ffd9a0', 1.8); kC.position.set(5, 20, 8); kC.castShadow = true; Object.assign(kC.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15 }); Cs.add(kC);
  const camC = new THREE.PerspectiveCamera(50, W / H, 0.1, 400); camFill(Cs, camC, 0.6);
  const bookCols = ['#c0392b', '#2e86de', '#27ae60', '#f39c12', '#8e44ad', '#16a085', '#d35400', '#f1c40f'];
  for (const sx of [-1, 1]) for (let row = 0; row < 12; row++) {
    const z = -row * 6, x = sx * 6;
    box(Cs, 1.2, 30, 5, '#6b3e1e', x, 10, z, { tile: 1 });
    for (let sh = 0; sh < 12; sh++) { box(Cs, 1.4, 0.2, 5, '#8a5228', x - sx * 0.1, -4 + sh * 2.4, z, { smooth: true }); let bz = z - 2.3; while (bz < z + 2.3) { const w = 0.25 + R() * 0.25, h = 1.4 + R() * 0.7; box(Cs, 0.9, h, w, bookCols[Math.floor(R() * 8)], x - sx * 0.9, -4 + sh * 2.4 + 0.1 + h / 2, bz + w / 2, { smooth: true, cast: false }); bz += w + 0.02; } }
  }
  const lamps = []; for (let i = 0; i < 6; i++) { const l = box(Cs, 0.6, 0.6, 0.6, '#fff0c0', 0, 9, -i * 10, { map: null, emissive: '#ffcf7a', ei: 3, cast: false }); lamps.push(l); const pl = new THREE.PointLight('#ffc070', 12, 14, 1.6); pl.position.set(0, 8.5, -i * 10); Cs.add(pl); }
  const stones = []; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); Cs.add(g); box(g, 2.2, 0.5, 1.6, bookCols[i % 8], 0, 0, 0, { smooth: true }); box(g, 2.25, 0.4, 1.5, '#f6efe0', 0.02, 0, 0, { smooth: true }); stones.push(g); }
  const nC = ninoRig(Cs, 0.34);
  const cC = makeComposer(Cs, camC, { bloom: { strength: 0.4, threshold: 0.85 } });

  let active = cA;
  const flash = (t) => { const d = Math.min(Math.abs(t - 1.33), Math.abs(t - 2.66)); return d < 0.07 ? 1.8 * (1 - d / 0.07) : 0; };
  function update(t) {
    const fl = flash(t);
    if (t < 1.33) {
      active = cA; const lt = t;
      const x = lerp(-6, 6, lt / 1.33), z = 0; const y = Math.round(dune(Math.round(x), 0)) - 4 + 4;
      nA.reset(); nA.walk(t * 13, 0.85, 1); nA.root.position.set(x, dune(x, 0) - 0, z); nA.root.rotation.y = Math.PI / 2;
      nA.face.set({ mouth: 'wavy', brow: 0.7, sweat: 1, eyeSize: 0.9, blink: 0, stubble: 1, lookX: 0.3 });
      camAt(camA, lt, [[0, [x - 6, dune(x, 0) + 1.6, 7]], [1.33, [x - 5, dune(x, 0) + 1.8, 6]]], [[0, [x, dune(x, 0) + 2.2, 0]], [1.33, [x, dune(x, 0) + 2.2, 0]]], { fov: 48, shake: 0.03 });
    } else if (t < 2.66) {
      active = cB; const lt = t - 1.33;
      wheel.rotation.z = t * 0.3; cabins.forEach(({ c, a }) => { c.position.set(Math.cos(a + t * 0.3) * 11, Math.sin(a + t * 0.3) * 11, 1.2); c.rotation.z = -t * 0.3; });
      carousel.rotation.y = t * 1.2;
      const x = lerp(-5, 4, lt / 1.33);
      nB.reset(); nB.walk(t * 13, 0.85, 1); nB.root.position.set(x, 0, 2); nB.root.rotation.y = Math.PI / 2;
      nB.face.set({ mouth: 'smile', open: 0.5, brow: 0.3, eyeSize: 1.05, stubble: 1, lookX: -0.5, lookY: -0.4, blink: 0 });
      lookAtBlend(nB.P.neck, [-3, 14, -18], 0.45);
      camAt(camB, lt, [[0, [x + 3, 1.2, 8]], [1.33, [x + 2, 1.4, 7.5]]], [[0, [x - 1, 4.5, -3]], [1.33, [x - 1, 5, -3]]], { fov: 55, shake: 0.03 });
    } else {
      active = cC; const lt = t - 2.66;
      stones.forEach((g, i) => { g.position.set(Math.sin(i * 1.7) * 1.5, 2 + i * 0.9 + Math.sin(t * 2 + i) * 0.15, -i * 3.2); g.rotation.y = Math.sin(i) * 0.3; });
      const hop = lt / 1.34 * 3.2, i0 = Math.floor(hop), k = hop - i0;
      const s0 = stones[i0].position, s1 = stones[Math.min(i0 + 1, 6)].position;
      nC.reset(); nC.root.position.set(lerp(s0.x, s1.x, k), lerp(s0.y, s1.y, k) + 0.25 + Math.sin(k * Math.PI) * 1.4, lerp(s0.z, s1.z, k)); nC.root.rotation.y = Math.PI;
      nC.P.armL.rotation.x = nC.P.armR.rotation.x = -2.2 * Math.sin(k * Math.PI); nC.P.legL.rotation.x = -0.8 * Math.sin(k * Math.PI); nC.P.legR.rotation.x = 0.5 * Math.sin(k * Math.PI);
      nC.face.set({ mouth: 'grin', brow: 0.2, stubble: 1, blink: 0 });
      const p = nC.root.position;
      camC.position.set(p.x + 2.2, p.y + 2.4, p.z + 6); camC.lookAt(p.x, p.y + 1.2, p.z - 2); camC.fov = 52; camC.updateProjectionMatrix();
    }
    active.grade.uniforms.tint.value.setScalar(1 + fl);
  }
  return { get composer() { return active; }, update };
}
