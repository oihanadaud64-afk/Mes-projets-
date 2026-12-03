// C13 : « À ton tour. » — le client se dissout en cubes dorés ; Nino s'assoit et commande la pizza
import { THREE, camFill, frameHead, makeComposer, makeSky, cloud, box, mat, track, camAt, seg, ease, lerp, rand, W, H } from '../engine.js';
import { makeNino, makeClient, lookAtBlend, talk, blinkAt, rbox, plastic } from '../characters.js';

export async function build() {
  const scene = new THREE.Scene();
  makeSky(scene, { top: 0x3a3a8a, horizon: 0xffa860, bottom: 0xffd0a0, sunDir: [0, 0.06, -1], sunColor: 0xffc070, sunSize: 2.2 });
  scene.add(new THREE.HemisphereLight('#ffd8b0', '#5a3420', 0.9));
  const sun = new THREE.DirectionalLight('#ffb070', 2.6); sun.position.set(-2, 6, -14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 2000); camFill(scene, camera, 0.5, '#ffe6cc');
  const R = rand(1000);
  // mer de nuages au couchant
  for (let i = 0; i < 40; i++) cloud(scene, (R() - 0.5) * 300, -25 - R() * 10, -40 - R() * 200, 2 + R() * 2, 1100 + i, { color: '#ffd9c0', emissive: '#ff9a70', ei: 0.45 });
  // la pièce
  box(scene, 10, 0.12, 10, '#a86c3c', 0, -0.06, -1, { tile: 0.9, rough: 0.45 });
  rbox(scene, 3.6, 0.03, 2.6, '#7a2a3a', 0, 0.02, -1.2, 0.02);
  const wallM = mat('#e8c8a0', { smooth: true, rough: 0.8 });
  // mur du fond avec grande fenêtre (ouverture 5 x 3)
  box(scene, 2.5, 4.6, 0.25, 0, -3.75, 2.3, -5, { material: wallM }); box(scene, 2.5, 4.6, 0.25, 0, 3.75, 2.3, -5, { material: wallM });
  box(scene, 5, 0.8, 0.25, 0, 0, 0.4, -5, { material: wallM }); box(scene, 5, 0.8, 0.25, 0, 0, 4.2, -5, { material: wallM });
  const wf = mat('#f4efe6', { smooth: true });
  box(scene, 5.1, 0.12, 0.3, 0, 0, 0.85, -5, { material: wf }); box(scene, 5.1, 0.12, 0.3, 0, 0, 3.8, -5, { material: wf }); box(scene, 0.12, 3, 0.3, 0, 0, 2.3, -5, { material: wf });
  for (const s of [-1, 1]) box(scene, 0.25, 4.6, 10, 0, s * 5, 2.3, -1, { material: wallM });
  // fauteuil, guéridon, téléphone, plantes, lampe
  const armchair = new THREE.Group(); armchair.position.set(1.2, 0, -2.4); armchair.rotation.y = -0.35; scene.add(armchair);
  const vel = plastic('#9a2a2a', { rough: 0.7 });
  rbox(armchair, 1.6, 0.6, 1.4, vel, 0, 0.55, 0, 0.15); rbox(armchair, 1.6, 1.5, 0.35, vel, 0, 1.4, -0.55, 0.15); rbox(armchair, 0.3, 0.9, 1.4, vel, -0.75, 0.9, 0, 0.12); rbox(armchair, 0.3, 0.9, 1.4, vel, 0.75, 0.9, 0, 0.12);
  for (const [a, b] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) rbox(armchair, 0.12, 0.3, 0.12, '#4a2a14', a, 0.15, b, 0.03);
  const table = new THREE.Group(); table.position.set(-0.4, 0, -2.6); scene.add(table);
  rbox(table, 0.9, 0.08, 0.9, '#6b3e1e', 0, 1.0, 0, 0.03); rbox(table, 0.12, 1.0, 0.12, '#6b3e1e', 0, 0.5, 0, 0.03); rbox(table, 0.6, 0.06, 0.6, '#6b3e1e', 0, 0.03, 0, 0.03);
  const phone = new THREE.Group(); phone.position.set(0, 1.12, 0); table.add(phone);
  rbox(phone, 0.45, 0.2, 0.36, '#c0392b', 0, 0.06, 0, 0.06); const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), plastic('#f4efe6')); dial.rotation.x = -0.35; dial.position.set(0, 0.17, 0.08); phone.add(dial);
  const handset = new THREE.Group();
  rbox(handset, 0.5, 0.08, 0.1, '#c0392b', 0, 0, 0, 0.04); rbox(handset, 0.13, 0.1, 0.14, '#c0392b', -0.22, -0.06, 0, 0.04); rbox(handset, 0.13, 0.1, 0.14, '#c0392b', 0.22, -0.06, 0, 0.04);
  const pot = (x, z, s) => { rbox(scene, 0.5 * s, 0.55 * s, 0.5 * s, '#c86a3a', x, 0.27 * s, z, 0.06); for (let k = 0; k < 6; k++) rbox(scene, 0.22 * s, (0.7 + R() * 0.6) * s, 0.22 * s, k % 2 ? '#3f9c45' : '#5cc35a', x + (R() - 0.5) * 0.4 * s, (0.8 + R() * 0.3) * s, z + (R() - 0.5) * 0.4 * s, 0.08); };
  pot(-3.6, -4.2, 1.4); pot(3.8, -4.1, 1.2); pot(-4.1, -0.5, 1);
  rbox(scene, 0.12, 2.2, 0.12, '#2b2b2b', 3.3, 1.1, -3.6, 0.03); rbox(scene, 0.6, 0.45, 0.6, '#fff0c8', 3.3, 2.35, -3.6, 0.1).material = plastic('#fff0c8', { emissive: '#ffcf8a', ei: 1.6 });
  const lampL = new THREE.PointLight('#ffcf8a', 5, 6, 1.6); lampL.position.set(3.3, 2.2, -3.3); scene.add(lampL);
  // personnages
  const nino = makeNino(1); scene.add(nino.root);
  nino.P.head.add(handset); handset.position.set(-0.43, -0.04, 0.08); handset.rotation.set(0, 0, Math.PI / 2 - 0.25); handset.visible = false;
  const client = makeClient(); scene.add(client.root);
  // cubes dorés de la dissolution
  const NC = 420, cd = [];
  const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), new THREE.MeshStandardMaterial({ color: '#ffd36a', emissive: '#ffb030', emissiveIntensity: 2.2, metalness: 0.5, roughness: 0.3 }), NC);
  for (let i = 0; i < NC; i++) cd.push([(R() - 0.5) * 0.9, R() * 2.7, (R() - 0.5) * 0.45, R(), R() * 6.28]);
  scene.add(cubes); const dm = new THREE.Object3D();
  const composer = makeComposer(scene, camera, { bloom: { strength: 0.55, radius: 0.6, threshold: 0.8 }, envIntensity: 0.3, sat: 1.15 });
  const v = new THREE.Vector3(), cv = new THREE.Vector3(), hp = new THREE.Vector3();
  const cBase = new THREE.Vector3(-0.9, 0, -0.6);

  function update(t) {
    // le client : pose la main, tend le combiné, puis se dissout
    const diss = seg(t, 1.25, 2.75);
    client.root.position.copy(cBase); client.root.rotation.y = 0.9;
    client.reset(); client.idle(t); client.P.spine.rotation.x = client.hunch;
    const hand = ease.inOut(seg(t, 0.1, 0.5));
    client.P.armL.rotation.x = -1.3 * hand; client.P.armL.rotation.z = -0.2 * hand;
    client.P.armR.rotation.x = -1.0 * hand;
    client.root.visible = diss < 0.98;
    client.root.scale.set(1 - diss * 0.6, 1 - diss * 0.6, 1 - diss * 0.6);
    client.root.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material)) { o.material.transparent = diss > 0; o.material.opacity = 1 - diss; } });
    const fC = { blink: blinkAt(t, 2.8), mouth: 'smile', brow: 0.2, mustache: 1, eyeSize: 0.95 };
    const o = talk(t, [[0.3, 0.9]]); if (o) Object.assign(fC, { open: o * 0.5 });
    if (t > 1.0) Object.assign(fC, { blink: 1, mouth: 'smile' });
    client.face.set(fC);
    for (let i = 0; i < NC; i++) {
      const [x, y, z, r, ph] = cd[i]; const k = Math.max(0, diss * 1.6 - r * 0.6); const kk = ease.in(Math.min(1, k));
      dm.position.set(cBase.x + x + Math.sin(ph + t * 2) * kk * 0.8 + kk * 1.5, y * (1 - diss * 0.4) + kk * 3.2, cBase.z + z - kk * 6);
      dm.rotation.set(t * 3 + ph, t * 2, 0); dm.scale.setScalar(diss > 0 && kk < 0.99 ? (1 - kk * 0.6) : 0); dm.updateMatrix(); cubes.setMatrixAt(i, dm.matrix);
    }
    cubes.instanceMatrix.needsUpdate = true;
    // Nino : reçoit le combiné, s'assoit, appelle
    nino.reset(); nino.idle(t); nino.P.spine.rotation.x = nino.hunch;
    const sit = ease.inOut(seg(t, 2.6, 3.5));
    const p0 = new THREE.Vector3(0.45, 0, -0.4), p1 = new THREE.Vector3(1.2, 0, -2.2);
    nino.root.position.lerpVectors(p0, p1, ease.inOut(seg(t, 2.3, 3.2)));
    nino.root.rotation.y = track([[0, -1.72], [2.3, -1.72], [2.6, 2.75], [3.05, 2.75], [3.45, 5.93]], t);
    if (t > 2.3 && t < 3.1) nino.walk(t * 6, 0.35);
    nino.P.hips.position.y = 1.0 - sit * 0.38; nino.P.legL.rotation.x = nino.P.legR.rotation.x = -1.4 * sit; nino.P.spine.rotation.x = nino.hunch * (1 - sit) - 0.1 * sit;
    const ear = ease.inOut(seg(t, 3.5, 3.85));
    nino.P.armR.rotation.x = t < 1.0 ? -0.9 * ease.inOut(seg(t, 0.5, 0.9)) : lerp(-0.9, -2.0, ear); nino.P.armR.rotation.z = lerp(0, -0.25, ear);
    nino.root.updateMatrixWorld(true); nino.P.handR.getWorldPosition(hp);
    handset.visible = t > 3.55; nino.P.head.getWorldPosition(v);
    client.P.head.getWorldPosition(cv);
    if (t < 1.4) lookAtBlend(nino.P.neck, [cv.x, cv.y, cv.z], 0.7);
    else if (t < 2.6) lookAtBlend(nino.P.neck, [cBase.x + 2, 4, -6], 0.6);
    const fN = { blink: blinkAt(t, 2.5), mouth: 'flat', brow: 0.4, mustache: 1, eyeSize: 1, lookY: 0 };
    if (t > 1.3 && t < 2.6) Object.assign(fN, { mouth: 'o', open: 0.2, brow: 0.9, eyeSize: 1.15, lookY: -0.5 });
    if (t > 3.0) Object.assign(fN, { mouth: 'smile', brow: 0.1, eyeSize: 0.95, lookX: -0.2 });
    const o2 = talk(t, [[3.75, 4.15], [4.35, 4.95]]); if (o2) Object.assign(fN, { open: o2 * 0.55 });
    nino.face.set(fN);
    // caméra
    if (t < 1.25) camAt(camera, t, [[0, [2.3, 2.5, 3.6]], [1.25, [2.0, 2.45, 3.2]]], [[0, [-0.25, 2.1, -0.5]], [1.25, [-0.25, 2.1, -0.6]]], { fov: 44, shake: 0.004 });
    else if (t < 3.3) camAt(camera, t, [[1.25, [1.6, 1.6, 3.6]], [3.3, [1.4, 1.7, 3.2]]], [[1.25, [-0.4, 2.2, -1.5]], [3.3, [0, 2.4, -3]]], { fov: 50, shake: 0.004 });
    else camAt(camera, t, [[3.3, [0.7, 2.0, 1.1]], [5, [0.95, 2.0, 0.0]]], [[3.3, [1.2, 1.8, -2.3]], [5, [1.25, 1.9, -2.3]]], { fov: 42, shake: 0.003 });
  }
  return { composer, update };
}
