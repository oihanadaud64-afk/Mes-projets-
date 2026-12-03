// C8 : « Joyeux anniversaire ! » — Bip, gâteau, confettis ; Nino ~65 ans
import { THREE, camFill, frameHead, makeComposer, box, mat, track, camAt, seg, ease, lerp, rand, W, H } from '../engine.js';
import { makeNino, makeBag, makeBip, lookAtBlend, talk, blinkAt, rbox } from '../characters.js';
import { elevator } from '../props.js';

export async function build() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a1008');
  scene.add(new THREE.HemisphereLight('#fff0dc', '#5a3a20', 0.9));
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 100); camFill(scene, camera, 0.7);
  const el = elevator(scene, { floor: '800', light: 5 });
  const bip = makeBip(); el.g.add(bip.root); bip.root.position.set(0.95, 0, -1.3); bip.root.scale.setScalar(0.75); bip.root.rotation.y = -0.5;
  // gâteau
  const cake = new THREE.Group(); scene.add(cake);
  rbox(cake, 0.8, 0.32, 0.8, '#ff9ec7', 0, 0, 0, 0.08); rbox(cake, 0.84, 0.08, 0.84, '#ffffff', 0, 0.17, 0, 0.04); rbox(cake, 0.56, 0.26, 0.56, '#ffd1e3', 0, 0.32, 0, 0.07);
  for (let i = 0; i < 5; i++) rbox(cake, 0.1, 0.1, 0.1, '#e63946', Math.cos(i * 1.25) * 0.32, 0.2, Math.sin(i * 1.25) * 0.32, 0.03);
  const flames = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const cx = Math.cos(a) * 0.17, cz = Math.sin(a) * 0.17; rbox(cake, 0.04, 0.2, 0.04, ['#5bc0eb', '#fde74c', '#9bc53d'][i % 3], cx, 0.55, cz, 0.01); flames.push(box(cake, 0.05, 0.08, 0.05, '#ffcf5a', cx, 0.69, cz, { map: null, emissive: '#ffb020', ei: 3, cast: false })); }
  const cl = new THREE.PointLight('#ffb050', 4, 3, 1.6); cl.position.set(0, 0.9, 0); cake.add(cl);
  // confettis
  const R = rand(800), N = 260, cols = ['#ff4f8b', '#ffd23f', '#3fd2ff', '#7bff6a', '#ffffff', '#b47bff'];
  const conf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.015), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N);
  const cd = []; for (let i = 0; i < N; i++) { cd.push([(R() - 0.5) * 3.2, (R() - 0.5) * 2.2, R() * 6, R() * 1.5 + 1.0, R() * 10]); conf.setColorAt(i, new THREE.Color(cols[i % 6])); }
  scene.add(conf); const dm = new THREE.Object3D();
  const nino = makeNino(0.75); scene.add(nino.root); nino.root.position.set(-0.55, 0, -1.55); nino.root.rotation.y = 0.3;
  const bag = makeBag(0.6); nino.P.spine.add(bag); bag.position.set(0, 0.45, 0.48);
  const composer = makeComposer(scene, camera, { bloom: { strength: 0.3, threshold: 0.9 }, envIntensity: 0.25 });
  const v = new THREE.Vector3(), hp = new THREE.Vector3();

  function update(t) {
    bip.update(t, { baseY: 1.7 }); bip.setMode(t > 3.3 ? 'sad' : 'hearts', t);
    bip.head.scale.y = 1 + talk(t, [[0.2, 1.15]]) * 0.07;
    bip.arms[1].rotation.x = bip.arms[-1].rotation.x = -1.3;
    bip.root.updateMatrixWorld(); bip.arms[1].children[1].getWorldPosition(hp); bip.arms[-1].children[1].getWorldPosition(v);
    cake.position.set((hp.x + v.x) / 2, (hp.y + v.y) / 2 + 0.05, (hp.z + v.z) / 2 + 0.25);
    cake.position.y += Math.sin(seg(t, 0, 0.35) * Math.PI) * 0.15;
    const out = t > 3.35;
    flames.forEach((f, i) => { f.visible = !out; f.scale.y = 0.8 + Math.abs(Math.sin(t * 15 + i)) * 0.5; }); cl.intensity = out ? 0 : 4 + Math.sin(t * 20);
    // confettis qui retombent
    for (let i = 0; i < N; i++) { const [x, z, ph, sp, rr] = cd[i]; const lt = Math.max(0, t - 0.25); const y = 3.4 - lt * sp + (lt < 0.25 ? 0 : 0); dm.position.set(x + Math.sin(t * 3 + rr) * 0.15, Math.max(0.03, y - (ph % 1) * 0.6), -1.4 + z * 0.6); dm.rotation.set(t * 5 + rr, t * 3 + rr, rr); dm.scale.setScalar(t < 0.25 ? 0 : 1); dm.updateMatrix(); conf.setMatrixAt(i, dm.matrix); }
    conf.instanceMatrix.needsUpdate = true;
    // Nino : vérifie sa pizza, blasé, souffle les bougies
    nino.reset(); nino.idle(t); nino.hunch = 0;
    nino.P.spine.rotation.x = 0.12; nino.P.armL.rotation.x = nino.P.armR.rotation.x = -1.2; nino.P.armL.rotation.z = -0.5; nino.P.armR.rotation.z = 0.5;
    const blow = Math.sin(seg(t, 3.0, 3.5) * Math.PI);
    nino.P.neck.rotation.x = t < 1.4 ? 0.35 : (t < 3 ? 0.2 : 0);
    bip.head.getWorldPosition(v);
    if (t > 1.4 && t < 3.0) lookAtBlend(nino.P.neck, [v.x, v.y - 0.3, v.z], 0.45);
    if (t >= 3.0) lookAtBlend(nino.P.neck, [cake.position.x, cake.position.y + 0.4, cake.position.z], 0.8);
    const f = { blink: blinkAt(t, 2.1), mouth: 'flat', brow: -0.1, mustache: 1, lookY: t < 1.4 ? 0.8 : 0, lookX: t > 1.4 ? 0.5 : 0, eyeSize: 0.9, pupil: 1 };
    const o = talk(t, [[1.6, 2.8]]); if (o) Object.assign(f, { mouth: 'smile', open: o * 0.5, brow: 0.3 });
    if (blow > 0.1) Object.assign(f, { mouth: 'o', open: 0.2, blink: 0.6 });
    if (t > 3.55) Object.assign(f, { mouth: 'smirk', brow: -0.2 });
    nino.face.set(f);
    if (t < 1.35) camAt(camera, t, [[0, [0.35, 2.2, -0.05]], [1.35, [0.25, 2.2, -0.1]]], [[0, [0.15, 1.95, -1.6]], [1.35, [0.1, 2.0, -1.6]]], { fov: 64, shake: t < 0.5 ? 0.03 : 0.01 });
    else if (t < 3.0) frameHead(camera, nino.P.head, { dist: 1.3, side: 0.55, dy: 0.05, ty: -0.05, fov: 52, t, shake: 0.006 });
    else camAt(camera, t, [[3.0, [0.3, 2.2, -0.05]], [4, [0.2, 2.2, -0.25]]], [[3.0, [0.0, 2.0, -1.6]], [4, [0.0, 2.0, -1.6]]], { fov: 62, shake: 0.008 });
  }
  return { composer, update };
}
