// C2 : le hall art déco, Bip, « Mille. », décollage
import { THREE, camFill, frameHead, makeComposer, box, mat, track, camAt, seg, ease, lerp, W, H } from '../engine.js';
import { makeNino, makeBag, makeBip, lookAtBlend, talk, blinkAt } from '../characters.js';
import { elevator } from '../props.js';

export async function build() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2a1c12');
  scene.add(new THREE.HemisphereLight('#fff0dc', '#6a4a30', 1.7));
  const key = new THREE.DirectionalLight('#ffe6c0', 2.2); key.position.set(6, 12, 10); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); key.shadow.bias = -0.0004; scene.add(key);
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 300); camFill(scene, camera, 0.6);
  const gold = mat('#d4a23a', { metal: 0.9, rough: 0.28, smooth: true });
  // hall : damier, colonnes, lustre
  for (let i = -8; i < 8; i++) for (let j = -2; j < 14; j++) box(scene, 2, 0.2, 2, (i + j) % 2 ? '#1d2027' : '#efe8da', i * 2 + 1, -0.1, j * 2 + 1, { smooth: true, rough: 0.15 });
  const wallM = mat('#7a4a2c', { smooth: true, rough: 0.45 });
  box(scene, 13.6, 14, 0.5, 0, -9.2, 7, -0.3, { material: wallM }); box(scene, 13.6, 14, 0.5, 0, 9.2, 7, -0.3, { material: wallM });
  box(scene, 4.8, 10, 0.5, 0, 0, 9, -0.3, { material: wallM });
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) box(scene, 2.2, 3.2, 0.1, 0, sx * (4.2 + k * 3), 2.2, 0, { material: mat('#9a6438', { smooth: true, rough: 0.4 }) });
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
    const cx = sx * (5 + k * 3.5);
    box(scene, 1.2, 12, 1.2, 0, cx, 6, 2.5, { material: mat('#2a2e38', { metal: 0.4, rough: 0.35, smooth: true }) });
    box(scene, 1.6, 0.5, 1.6, 0, cx, 0.25, 2.5, { material: gold }); box(scene, 1.6, 0.6, 1.6, 0, cx, 11.8, 2.5, { material: gold });
  }
  for (let y = 4.6; y < 14; y += 3) box(scene, 32, 0.25, 0.3, 0, 0, y, -0.05, { material: gold });
  // lustre
  const ch = new THREE.Group(); ch.position.set(0, 9.5, 8); scene.add(ch);
  box(ch, 0.1, 3, 0.1, 0, 0, 1.5, 0, { material: gold });
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; box(ch, 0.25, 0.4, 0.25, '#fff2c8', Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4, { map: null, emissive: '#ffd27a', ei: 3, cast: false }); box(ch, 1.4, 0.08, 0.08, 0, Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7, { material: gold }).rotation.y = -a; }
  const chl = new THREE.PointLight('#ffd590', 30, 30, 1.5); chl.position.set(0, 9, 8); scene.add(chl);
  // l'ascenseur encastré dans le mur du fond
  const el = elevator(scene, { floor: '0' }); el.g.position.set(0, 0, -0.2);
  const bip = makeBip(); el.g.add(bip.root); bip.root.position.set(1.15, 0, -1.2); bip.root.scale.setScalar(0.75);
  const nino = makeNino(0); scene.add(nino.root);
  const bag = makeBag(0.8); nino.P.spine.add(bag); bag.position.set(0, 0.55, -0.52);
  const composer = makeComposer(scene, camera, { bloom: { strength: 0.22, threshold: 0.92 } });
  const v = new THREE.Vector3();

  function update(t) {
    // portes
    el.setDoors(ease.inOut(seg(t, 0.15, 0.9)) * (1 - ease.inOut(seg(t, 2.85, 3.3))));
    // Nino marche vers la cabine puis entre
    nino.reset();
    const walkK = seg(t, 0, 2.0);
    const px = lerp(5, 0.3, ease.out(seg(t, 0, 1.1))), pz = track([[0, 7], [1.1, 4.0], [2.0, -1.4, 'out']], t);
    nino.root.position.set(t < 1.1 ? px : lerp(0.3, -0.3, seg(t, 1.1, 2.0)), 0, pz);
    if (t < 2.0) { nino.walk(t * 9, 0.55); nino.root.rotation.y = t < 1.0 ? -2.3 : track([[1.0, -2.6], [1.6, Math.PI]], t); }
    else { nino.root.rotation.y = track([[2.0, Math.PI], [2.4, Math.PI * 2 - 0.25]], t); nino.idle(t); }
    // décollage : écrasé
    const g = ease.out(seg(t, 3.35, 3.6));
    nino.root.scale.set(1 + g * 0.08, 1 - g * 0.12, 1 + g * 0.08);
    if (g > 0) { nino.P.armL.rotation.z = 0.5 * g; nino.P.armR.rotation.z = -0.5 * g; }
    // tête vers Bip pendant le dialogue
    bip.root.updateMatrixWorld(); bip.head.getWorldPosition(v);
    if (t > 2.2 && t < 3.3) lookAtBlend(nino.P.neck, [v.x, v.y - 0.4, v.z], 0.4);
    // visage
    const f = { blink: blinkAt(t, 2.5), mouth: 'smile', open: 0, brow: 0, lookX: 0, lookY: 0, pupil: 1, eyeSize: 1 };
    if (t > 2.2) Object.assign(f, { lookX: -0.6, lookY: -0.3 });
    const o = talk(t, [[2.35, 2.65]]); if (o) Object.assign(f, { mouth: 'smile', open: o });
    if (t > 2.95) Object.assign(f, { brow: 0.6, mouth: 'flat', lookX: -0.6 });
    if (t > 3.35) Object.assign(f, { mouth: 'scream', brow: 1, eyeSize: 1.25, pupil: 0.6, lookX: 0, lookY: 0.5, blink: 0 });
    nino.face.set(f);
    // Bip : salut, parole, yeux en spirale
    bip.update(t, { baseY: 2.0 });
    bip.arms[1].rotation.z = t > 0.5 && t < 1.8 ? 2.4 + Math.sin(t * 14) * 0.4 : 0.1;
    const bm = t > 3.35 ? 'wow' : (t > 2.7 ? 'spiral' : 'happy'); bip.setMode(bm, t);
    const bt = talk(t, [[0.9, 1.6], [3.0, 3.35]]); bip.head.scale.y = 1 + bt * 0.06;
    // affichage qui s'emballe
    if (t > 3.35) el.setFloor(String(Math.floor(Math.pow(seg(t, 3.35, 4), 2) * 11)).padStart(1, '0'));
    // caméra
    let sh = t > 3.35 ? 0.09 * (1 - seg(t, 3.6, 4)) + 0.03 : 0.01;
    if (t < 1.5) camAt(camera, t, [[0, [3, 2.0, 15]], [1.5, [1.6, 2.4, 11]]], [[0, [1.5, 2.6, 2]], [1.5, [0.6, 2.4, 0]]], { fov: 38, shake: 0.01 });
    else if (t < 3.35) camAt(camera, t, [[1.5, [0.2, 2.5, 5.2]], [3.3, [0.1, 2.4, 3.4]]], [[1.5, [0.2, 2.1, -1.2]], [3.3, [0.0, 2.3, -1.4]]], { fov: 40, shake: 0.01 });
    else frameHead(camera, nino.P.head, { dist: 1.35, dy: -0.05, fov: 50, t, shake: sh });
  }
  return { composer, update };
}
