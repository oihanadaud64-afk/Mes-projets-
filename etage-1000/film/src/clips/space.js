// C9 : étage 999, l'espace — apesanteur, la pizza s'envole, « Je te tiens ! »
import { THREE, camFill, makeComposer, box, mat, track, camAt, seg, ease, lerp, rand, W, H } from '../engine.js';
import { makeNino, makeBag, makePizza, lookAtBlend, talk, blinkAt, rbox } from '../characters.js';

export async function build() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#02030a');
  scene.add(new THREE.HemisphereLight('#8ab4ff', '#1a1a2a', 0.7));
  const sun = new THREE.DirectionalLight('#fff4e0', 3.2); sun.position.set(30, 18, 10); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 3000); camFill(scene, camera, 0.6, '#cfe0ff');
  const R = rand(999);
  // étoiles
  const st = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 1800); const d = new THREE.Object3D();
  for (let i = 0; i < 1800; i++) { const u = R() * 2 - 1, a = R() * Math.PI * 2, r = 900; d.position.set(Math.sqrt(1 - u * u) * Math.cos(a) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(a) * r); d.scale.setScalar(0.8 + R() * 2.2); d.updateMatrix(); st.setMatrixAt(i, d.matrix); }
  scene.add(st);
  // la Terre en cubes
  const earth = new THREE.Group(); earth.position.set(-14, -48, -125); scene.add(earth);
  const ER = 55, cols = { ocean: '#1f6fd1', ocean2: '#2a86e8', land: '#3fae4a', land2: '#6cc04a', desert: '#e0c070', ice: '#f4f8ff' };
  const noise = (x, y, z) => Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) + Math.sin(y * 0.13 + x * 0.05) + Math.cos(z * 0.09 - y * 0.04);
  const pts = { ocean: [], ocean2: [], land: [], land2: [], desert: [], ice: [] };
  const n = 9000;
  for (let i = 0; i < n; i++) { const yy = 1 - (i / (n - 1)) * 2, rad = Math.sqrt(1 - yy * yy), th = i * 2.399963; const x = Math.cos(th) * rad * ER, y = yy * ER, z = Math.sin(th) * rad * ER; const v = noise(x, y, z); let k = v > 0.9 ? (v > 1.9 ? 'desert' : (i % 3 ? 'land' : 'land2')) : (i % 2 ? 'ocean' : 'ocean2'); if (Math.abs(yy) > 0.86) k = 'ice'; pts[k].push([x, y, z]); }
  for (const k in pts) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), new THREE.MeshStandardMaterial({ color: cols[k], roughness: 0.7, emissive: cols[k], emissiveIntensity: 0.08 }), pts[k].length); pts[k].forEach(([x, y, z], i) => { d.position.set(x, y, z); d.lookAt(0, 0, 0); d.scale.setScalar(1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); earth.add(im); }
  const clouds = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 1, 3), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, emissive: '#ffffff', emissiveIntensity: 0.2 }), 500);
  for (let i = 0; i < 500; i++) { const u = R() * 2 - 1, a = R() * Math.PI * 2, r = ER + 3; d.position.set(Math.sqrt(1 - u * u) * Math.cos(a) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(a) * r); d.lookAt(0, 0, 0); d.scale.set(1 + R() * 2, 1, 1 + R() * 2); d.updateMatrix(); clouds.setMatrixAt(i, d.matrix); }
  earth.add(clouds);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(ER + 7, 48, 24), new THREE.MeshBasicMaterial({ color: '#5fb0ff', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide })); earth.add(atm);
  // soleil
  box(scene, 30, 30, 30, '#ffffff', 700, 420, 230, { map: null, emissive: '#fff2c0', ei: 6, cast: false });
  // couloir vitré
  const steel = mat('#e8ecf2', { metal: 0.7, rough: 0.3, smooth: true });
  for (let i = -6; i <= 6; i++) { box(scene, 4, 0.2, 2.8, i % 2 ? '#2a2f3a' : '#323846', 0, -0.1, i * 3, { metal: 0.6, rough: 0.35, smooth: true }); box(scene, 0.12, 0.06, 2.8, '#5fd0ff', -1.7, 0.02, i * 3, { map: null, emissive: '#4fc0ff', ei: 2.5, cast: false }); box(scene, 0.12, 0.06, 2.8, '#5fd0ff', 1.7, 0.02, i * 3, { map: null, emissive: '#4fc0ff', ei: 2.5, cast: false }); }
  for (let i = -6; i <= 6; i++) { const z = i * 3 + 1.5; box(scene, 0.25, 4.5, 0.25, 0, -2.1, 2.25, z, { material: steel }); box(scene, 0.25, 4.5, 0.25, 0, 2.1, 2.25, z, { material: steel }); box(scene, 4.45, 0.25, 0.25, 0, 0, 4.5, z, { material: steel }); }
  const glassM = new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.035, roughness: 0.02, metalness: 0.2, depthWrite: false });
  for (const sx of [-1, 1]) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(39, 4.5), glassM); gl.rotation.y = sx * Math.PI / 2; gl.position.set(sx * 2.1, 2.25, 0); scene.add(gl); }
  const nino = makeNino(0.84); scene.add(nino.root);
  const bag = makeBag(0.7); nino.P.spine.add(bag); bag.position.set(0, 0.55, -0.52);
  const pizza = makePizza(); scene.add(pizza);
  const composer = makeComposer(scene, camera, { bloom: { strength: 0.35, radius: 0.5, threshold: 0.88 }, env: true, envIntensity: 0.35, sat: 1.15 });
  const v = new THREE.Vector3(), hp = new THREE.Vector3();

  function update(t) {
    earth.rotation.y = t * 0.03;
    // Nino flotte (ralenti)
    nino.reset();
    const catchK = ease.inOut(seg(t, 1.6, 3.1));
    nino.root.position.set(lerp(0, 0.35, catchK), 1.0 + Math.sin(t * 1.3) * 0.15 + catchK * 0.3, lerp(0, -0.9, catchK));
    nino.root.rotation.set(Math.sin(t * 0.7) * 0.08 - catchK * 0.35, -0.5 + Math.sin(t * 0.5) * 0.1, Math.sin(t * 0.9) * 0.06);
    nino.P.legL.rotation.x = -0.35 + Math.sin(t * 1.1) * 0.15; nino.P.legR.rotation.x = 0.25 - Math.sin(t * 1.2) * 0.15;
    nino.P.armL.rotation.z = 0.7 - catchK * 0.3; nino.P.armR.rotation.z = -0.7;
    nino.P.armR.rotation.x = -catchK * 2.6; nino.P.armL.rotation.x = Math.sin(t) * 0.2;
    // la pizza s'échappe puis est rattrapée
    nino.root.updateMatrixWorld(true); nino.P.handR.getWorldPosition(hp);
    const esc = ease.out(seg(t, 0.3, 2.6));
    const pFree = new THREE.Vector3(lerp(0.2, 0.9, esc), lerp(2.6, 4.3, esc), lerp(-0.3, -2.3, esc));
    const held = t > 3.05;
    if (held) pizza.position.copy(hp).add(new THREE.Vector3(0, 0.15, 0)); else pizza.position.copy(pFree);
    pizza.rotation.set(held ? 0.2 : t * 0.9, t * (held ? 0.2 : 1.3), held ? 0 : t * 0.5);
    nino.P.head.getWorldPosition(v);
    lookAtBlend(nino.P.neck, [pizza.position.x, pizza.position.y, pizza.position.z], 0.7);
    const f = { blink: blinkAt(t, 2.3), mouth: 'o', open: 0.4, brow: 0.8, mustache: 1, eyeSize: 1.1, lookY: -0.5, lookX: 0.3 };
    if (t > 3.05) Object.assign(f, { mouth: 'grin', brow: 0.2, eyeSize: 1.0, lookY: -0.2 });
    const o = talk(t, [[3.4, 4.2]]); if (o) Object.assign(f, { mouth: 'smile', open: o });
    nino.face.set(f);
    // caméra : plan majestueux puis orbite lente
    const a = lerp(0.6, 1.15, seg(t, 0, 5));
    if (t < 2.2) camAt(camera, t, [[0, [2.0, 0.8, 7.0]], [2.2, [1.6, 1.4, 5.2]]], [[0, [-0.6, 1.0, -6]], [2.2, [0, 2.4, -1]]], { fov: 58, shake: 0.004 });
    else camAt(camera, t, [[2.2, [1.6, 1.4, 5.2]], [5, [Math.sin(a) * 3.2, 2.2, 1.0 + Math.cos(a) * 2.6]]], [[2.2, [0, 2.4, -1]], [5, [0.3, 2.7, -0.9]]], { fov: 52, shake: 0.004 });
  }
  return { composer, update };
}
