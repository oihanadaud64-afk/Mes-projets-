// C11 (t 0..5) : la sonnette, la porte s'ouvre, face à lui-même
// C12 (t 5..10) : « Je l'ai commandée il y a soixante ans… », les mains ridées, « encore chaude »
import { THREE, camFill, frameHead, makeComposer, box, mat, track, camAt, seg, ease, lerp, rand, W, H } from '../engine.js';
import { makeNino, makeBag, makeClient, makeSlice, lookAtBlend, talk, blinkAt, rbox } from '../characters.js';

export async function build() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a120c');
  const hemi = new THREE.HemisphereLight('#ffe8cc', '#4a3020', 0.8); scene.add(hemi);
  const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 100); camFill(scene, camera, 0.55);
  // palier : parquet, papier peint, lambris
  for (let i = -5; i < 5; i++) box(scene, 0.9, 0.12, 8, i % 2 ? '#9a6236' : '#a86c3c', i * 0.9 + 0.45, -0.06, 1, { smooth: true, rough: 0.4 });
  const paper = mat('#d8c39a', { smooth: true, rough: 0.8 }), panel = mat('#7a4a2c', { smooth: true, rough: 0.5 });
  box(scene, 3.2, 4.6, 0.3, 0, -2.9, 2.3, -3.15, { material: paper }); box(scene, 3.2, 4.6, 0.3, 0, 2.9, 2.3, -3.15, { material: paper }); box(scene, 2.6, 1.0, 0.3, 0, 0, 4.1, -3.15, { material: paper });
  box(scene, 3.2, 1.1, 0.34, 0, -2.9, 0.55, -3.13, { material: panel }); box(scene, 3.2, 1.1, 0.34, 0, 2.9, 0.55, -3.13, { material: panel });
  for (const s of [-1, 1]) box(scene, 0.3, 4.6, 8, 0, s * 4.4, 2.3, 0.6, { material: paper });
  // encadrement + porte
  const frameM = mat('#5a321c', { smooth: true, rough: 0.45 });
  box(scene, 0.22, 3.7, 0.4, 0, -1.2, 1.85, -3.1, { material: frameM }); box(scene, 0.22, 3.7, 0.4, 0, 1.2, 1.85, -3.1, { material: frameM }); box(scene, 2.62, 0.25, 0.4, 0, 0, 3.6, -3.1, { material: frameM });
  const hinge = new THREE.Group(); hinge.position.set(-1.08, 0, -3.1); scene.add(hinge);
  const doorM = mat('#8a4f2a', { smooth: true, rough: 0.4 });
  box(hinge, 2.16, 3.48, 0.12, 0, 1.08, 1.74, 0, { material: doorM });
  for (const [y, h] of [[2.55, 1.3], [0.95, 1.3]]) box(hinge, 1.5, h, 0.05, '#7a4422', 1.08, y, 0.07, { smooth: true });
  rbox(hinge, 0.12, 0.12, 0.12, mat('#d4a23a', { metal: 0.9, rough: 0.25, smooth: true }), 1.9, 1.75, 0.12, 0.05);
  rbox(scene, 1.6, 0.04, 0.9, '#b04a3a', 0, 0.02, -2.4, 0.02); // paillasson (sans texte)
  // sonnette
  box(scene, 0.18, 0.26, 0.06, '#d4a23a', 1.25, 1.95, -2.97, { metal: 0.9, rough: 0.25, smooth: true });
  const bell = box(scene, 0.09, 0.09, 0.06, '#fff2c8', 1.25, 1.95, -2.92, { map: null, emissive: '#ffcc66', ei: 1.2 });
  // applique murale
  box(scene, 0.35, 0.5, 0.2, '#fff0c8', -2.3, 3.0, -2.95, { map: null, emissive: '#ffd890', ei: 2.4, cast: false });
  const wl = new THREE.PointLight('#ffcf8a', 6, 8, 1.6); wl.position.set(-2.2, 2.9, -2.4); scene.add(wl);
  // l'appartement derrière : lumière dorée du couchant
  box(scene, 6, 0.1, 5, '#a86c3c', 0, -0.05, -5.6, { smooth: true }); box(scene, 6, 4.6, 0.2, '#e8c890', 0, 2.3, -8.1, { smooth: true });
  box(scene, 3, 2.2, 0.1, '#ffd08a', 0.8, 2.4, -7.95, { map: null, emissive: '#ffb060', ei: 2.2, cast: false });
  rbox(scene, 1.4, 1.0, 1.2, '#9a2a2a', -1.6, 0.5, -7.2, 0.15); rbox(scene, 1.4, 1.4, 0.3, '#9a2a2a', -1.6, 1.4, -7.7, 0.12);
  const glow = new THREE.PointLight('#ffb060', 0, 12, 1.4); glow.position.set(0, 2.2, -5.0); scene.add(glow);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.4, 3.5), new THREE.MeshBasicMaterial({ color: '#ffc070', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.set(0, 1.75, -1.4); scene.add(beam);
  // personnages
  const nino = makeNino(1); scene.add(nino.root); nino.root.position.set(0.55, 0, -1.85); nino.root.rotation.y = Math.PI;
  const bag = makeBag(0.9); nino.P.spine.add(bag); bag.position.set(0, 0.55, -0.52);
  const client = makeClient(); scene.add(client.root); client.root.position.set(0.0, 0, -4.4);
  const slice = makeSlice(); scene.add(slice); slice.visible = false;
  const steam = []; for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 })); scene.add(s); steam.push(s); }
  const composer = makeComposer(scene, camera, { bloom: { strength: 0.4, threshold: 0.82 }, envIntensity: 0.3 });
  const v = new THREE.Vector3(), hp = new THREE.Vector3(), cv = new THREE.Vector3();

  function update(t) {
    // porte
    const open = ease.inOut(seg(t, 1.75, 3.1));
    hinge.rotation.y = open * 1.55;
    glow.intensity = open * 16; beam.material.opacity = t < 3.0 ? open * 0.08 : 0;
    bell.material.emissiveIntensity = t > 0.9 && t < 1.4 ? 3.5 : 1.2;
    // Nino (80 ans)
    nino.reset(); nino.idle(t); nino.P.spine.rotation.x = nino.hunch;
    const press = Math.sin(seg(t, 0.2, 1.55) * Math.PI);
    if (t < 1.6) { nino.P.armR.rotation.x = -1.62 * press; nino.P.armR.rotation.z = 0; nino.P.armR.rotation.y = Math.sin(t * 40) * 0.03 * press; }
    const hands = Math.sin(seg(t, 6.9, 8.0) * Math.PI) > 0 && t < 8.0 ? ease.inOut(Math.min(seg(t, 6.9, 7.2), 1 - seg(t, 7.7, 8.0))) : 0;
    if (hands > 0) { nino.P.armL.rotation.x = nino.P.armR.rotation.x = -1.5 * hands; nino.P.armL.rotation.z = -0.25 * hands; nino.P.armR.rotation.z = 0.25 * hands; nino.P.neck.rotation.x = -0.15 * hands; }
    // tend le sac
    const give = ease.inOut(seg(t, 8.0, 8.4)) * (1 - ease.inOut(seg(t, 9.6, 10)));
    if (give > 0) { nino.P.armL.rotation.x = nino.P.armR.rotation.x = -1.3 * give; bag.position.set(0, lerp(0.55, 0.55, give), lerp(-0.52, 0.65, give)); bag.rotation.x = -0.4 * give; } else { bag.position.set(0, 0.55, -0.52); bag.rotation.x = 0; }
    client.root.updateMatrixWorld(true); client.P.head.getWorldPosition(cv); nino.P.head.getWorldPosition(v);
    if (t > 3.0 && hands === 0) lookAtBlend(nino.P.neck, [cv.x, cv.y, cv.z], 0.8);
    const fN = { blink: blinkAt(t, 2.4), mouth: 'flat', brow: 0.3, mustache: 1, eyeSize: 1, pupil: 1, lookY: 0 };
    if (t < 1.6) Object.assign(fN, { lookX: 0.5, lookY: 0.2, mouth: 'smile', open: 0.3 });
    if (t > 3.1) Object.assign(fN, { mouth: 'o', open: 0.25, brow: 1, eyeSize: 1.2, pupil: 0.65, blink: 0 });
    if (t > 6.9 && t < 8.0) Object.assign(fN, { mouth: 'scream', brow: 1, eyeSize: 1.35, pupil: 0.5, lookY: 0.9 });
    if (t >= 8.0) Object.assign(fN, { mouth: 'frown', brow: 0.6, eyeSize: 1.05, pupil: 0.9, blink: blinkAt(t, 2) });
    nino.face.set(fN);
    // le client sort de la pénombre
    client.root.visible = !(t > 6.9 && t < 8.0);
    client.reset(); client.idle(t + 1); client.P.spine.rotation.x = client.hunch;
    client.root.position.z = lerp(-4.4, -3.2, ease.inOut(seg(t, 2.2, 3.4)));
    if (t > 3.4) lookAtBlend(client.P.neck, [v.x, v.y, v.z], 0.8);
    // prend une part, mord
    const take = ease.inOut(seg(t, 8.4, 8.9));
    if (t > 8.3) { client.P.armR.rotation.x = lerp(-1.0, -1.75, take) - Math.sin(seg(t, 9.0, 9.5) * Math.PI) * 0.4; client.P.armR.rotation.z = 0.35 * take; }
    slice.visible = t > 8.55;
    if (slice.visible) { client.P.handR.getWorldPosition(hp); slice.position.copy(hp).add(new THREE.Vector3(0.05, 0.12, 0.05)); slice.rotation.set(-1.2, 0.6, 0); steam.forEach((s, i) => { const k = ((t * 0.8 + i / 12) % 1); s.visible = true; s.position.set(hp.x + Math.sin(i * 2 + t * 3) * 0.1, hp.y + 0.2 + k * 0.7, hp.z + 0.05); s.material.opacity = 0.45 * (1 - k); }); } else steam.forEach(s => s.visible = false);
    const fC = { blink: blinkAt(t, 3.1, 1), mouth: 'smirk', brow: -0.1, mustache: 1, eyeSize: 1, lookY: 0 };
    const o = talk(t, [[5.2, 5.95], [6.3, 6.85]]); if (o) Object.assign(fC, { mouth: 'smile', open: o * 0.6 });
    if (t > 9.0 && t < 9.4) Object.assign(fC, { mouth: 'grin', blink: 1 });
    const o2 = talk(t, [[9.4, 9.95]]); if (o2) Object.assign(fC, { mouth: 'smile', open: o2 * 0.5, blink: 1, brow: 0.3 });
    client.face.set(fC);
    if (t > 9.0 && t < 9.4) client.P.neck.rotation.x = 0.15;
    // caméras
    if (t < 1.6) camAt(camera, t, [[0, [2.9, 2.45, -0.9]], [1.6, [2.7, 2.4, -1.1]]], [[0, [1.1, 1.95, -2.8]], [1.6, [1.1, 1.95, -2.85]]], { fov: 48, shake: 0.004 });
    else if (t < 3.0) camAt(camera, t, [[1.6, [-0.6, 3.2, 1.3]], [3.0, [-0.5, 3.1, 0.8]]], [[1.6, [0.1, 2.0, -4]], [3.0, [0.1, 2.05, -4]]], { fov: 46, shake: 0.004 });
    else if (t < 4.0) frameHead(camera, client.P.head, { dist: lerp(1.6, 1.35, seg(t, 3, 4)), side: -0.6, dy: -0.05, ty: -0.05, fov: 46, t, shake: 0.003 });
    else if (t < 5.0) frameHead(camera, nino.P.head, { dist: lerp(1.15, 1.0, seg(t, 4, 5)), side: -0.55, dy: -0.05, ty: -0.05, fov: 48, t, shake: 0.003 });
    else if (t < 6.9) frameHead(camera, client.P.head, { dist: 1.2, side: -0.55, dy: -0.05, ty: -0.05, fov: 46, t, shake: 0.004 });
    else if (t < 8.0) camAt(camera, t, [[6.9, [0.75, 2.45, -3.9]], [8.0, [0.7, 2.45, -3.75]]], [[6.9, [0.55, 2.05, -2.3]], [8.0, [0.55, 2.05, -2.3]]], { fov: 50, shake: 0.006 });
    else frameHead(camera, client.P.head, { dist: lerp(1.9, 1.5, seg(t, 8, 10)), side: -0.7, dy: -0.2, ty: -0.25, fov: 50, t, shake: 0.004 });
  }
  return { composer, update };
}
