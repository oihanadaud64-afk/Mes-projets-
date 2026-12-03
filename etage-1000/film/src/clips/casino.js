// C7 : étage 777, le casino où tout le monde est Nino
import { THREE, camFill, frameHead, makeComposer, box, mat, track, camAt, seg, ease, lerp, rand, W, H } from '../engine.js';
import { makeNino, makeBag, lookAtBlend, talk, blinkAt, rbox } from '../characters.js';

export async function build() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#120a1e'); scene.fog = new THREE.Fog('#1a0e2a', 14, 45);
  scene.add(new THREE.HemisphereLight('#b08aff', '#2a1030', 1.1));
  const key = new THREE.SpotLight('#ffd9a8', 22, 40, 0.7, 0.6, 1.2); key.position.set(0, 14, 2); key.target.position.set(0, 0, -4); key.castShadow = true; scene.add(key, key.target);
  const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 200); camFill(scene, camera, 0.7);
  const R = rand(777);
  // moquette à motifs
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = '#4a1450'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#6a2070'; x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64); x.fillStyle = '#d4a23a'; for (const [a, b] of [[28, 28], [92, 92], [92, 28], [28, 92]]) x.fillRect(a, b, 8, 8);
  const ct = new THREE.CanvasTexture(cv); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(20, 20); ct.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.position.z = -6; floor.receiveShadow = true; scene.add(floor);
  box(scene, 40, 10, 0.4, '#1e0f2e', 0, 5, -20, { smooth: true }); box(scene, 0.4, 10, 40, '#1e0f2e', -10, 5, -6, { smooth: true }); box(scene, 0.4, 10, 40, '#1e0f2e', 10, 5, -6, { smooth: true });
  const neon = [['#ff2bd6', 3.2], ['#2bf0ff', 6.4], ['#ff2bd6', 8.6]];
  for (const [c, y] of neon) { box(scene, 40, 0.12, 0.12, c, 0, y, -19.7, { map: null, emissive: c, ei: 4, cast: false }); for (const s of [-1, 1]) box(scene, 0.12, 0.12, 40, c, s * 9.7, y, -6, { map: null, emissive: c, ei: 4, cast: false }); }
  for (let k = 0; k < 6; k++) { const l = new THREE.PointLight(k % 2 ? '#ff4ad8' : '#3ae0ff', 10, 14, 1.6); l.position.set(k % 2 ? -8 : 8, 4, -2 - k * 3); scene.add(l); }
  // machines à sous (deux rangées)
  const slots = [], symCols = ['#ff3b3b', '#ffd23f', '#3fd2ff', '#7bff6a'];
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const g = new THREE.Group(); g.position.set(s * 5.2, 0, -2 - k * 2.4); g.rotation.y = -s * Math.PI / 2; scene.add(g);
    rbox(g, 1.6, 2.8, 1.2, k % 2 ? '#c0392b' : '#8e44ad', 0, 1.4, 0, 0.08); rbox(g, 1.7, 0.5, 1.3, '#d4a23a', 0, 3.0, 0, 0.08);
    const screen = []; for (let i = 0; i < 3; i++) screen.push(box(g, 0.38, 0.5, 0.05, symCols[(i + k) % 4], -0.45 + i * 0.45, 2.0, 0.62, { map: null, emissive: symCols[(i + k) % 4], ei: 1.6, cast: false }));
    box(g, 1.3, 0.12, 0.05, '#ffffff', 0, 2.55, 0.62, { map: null, emissive: '#ffffff', ei: 1.5, cast: false });
    const lever = new THREE.Group(); lever.position.set(0.9, 1.6, 0); g.add(lever); rbox(lever, 0.08, 0.9, 0.08, '#cccccc', 0, 0.45, 0, 0.03); rbox(lever, 0.22, 0.22, 0.22, '#ff3b3b', 0, 0.95, 0, 0.1);
    slots.push({ g, screen, lever });
  }
  // roulette
  const table = new THREE.Group(); table.position.set(0, 0, -15); scene.add(table);
  const tab = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.3, 24), new THREE.MeshStandardMaterial({ color: '#1e7a3e', roughness: 0.8 })); tab.position.y = 1.3; tab.receiveShadow = true; table.add(tab);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.15, 8, 32), mat('#6b3e1e', { smooth: true })); rim.rotation.x = Math.PI / 2; rim.position.y = 1.45; table.add(rim);
  rbox(table, 1, 1.2, 1, '#3a2010', 0, 0.6, 0, 0.1);
  const wheel = new THREE.Group(); wheel.position.y = 1.5; table.add(wheel);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; box(wheel, 0.35, 0.1, 0.2, k % 2 ? '#c0392b' : '#111111', Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8, { map: null }).rotation.y = -a; }
  // bar au fond
  rbox(scene, 8, 1.6, 1.2, '#3a1e10', -2, 0.8, -18, 0.1); rbox(scene, 8.2, 0.15, 1.4, '#d4a23a', -2, 1.65, -18, 0.05);
  for (let i = 0; i < 12; i++) box(scene, 0.25, 0.7, 0.25, ['#2ecc71', '#e67e22', '#9b59b6', '#3498db'][i % 4], -5.5 + i * 0.6, 3.4, -19.6, { map: null, emissive: ['#2ecc71', '#e67e22', '#9b59b6', '#3498db'][i % 4], ei: 0.8, cast: false });
  box(scene, 8, 0.12, 0.6, '#6b3e1e', -2, 3.0, -19.6, { smooth: true });
  // les clones de Nino
  const clones = [];
  const place = (age, x, z, ry, pose) => { const n = makeNino(age); n.root.position.set(x, 0, z); n.root.rotation.y = ry; scene.add(n.root); clones.push({ n, pose, ry }); return n; };
  place(0.0, -3.6, -2.0, Math.PI / 2, 'slot'); place(0.65, -3.6, -6.8, Math.PI / 2, 'slot'); place(0.3, 3.6, -4.4, -Math.PI / 2, 'slot'); place(0.85, 3.6, -9.2, -Math.PI / 2, 'slot');
  place(0.15, -1.8, -13.6, 2.2, 'table'); place(0.5, 1.9, -13.8, -2.2, 'table'); place(0.95, 0, -12.3, Math.PI, 'croupier');
  const old = place(1.0, 1.0, -16.7, 0, 'bar');
  const glass = new THREE.Group(); old.P.handR.add(glass); glass.position.set(0, -0.15, 0.25); rbox(glass, 0.14, 0.24, 0.14, '#bfefff', 0, 0, 0, 0.03).material = new THREE.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: 0.6, roughness: 0.05 }); box(glass, 0.12, 0.1, 0.12, '#ff6a9a', 0, -0.04, 0, { map: null, emissive: '#ff3a7a', ei: 0.6, cast: false });
  const nino = makeNino(0.59); scene.add(nino.root);
  const bag = makeBag(0.3); nino.P.spine.add(bag); bag.position.set(0, 0.55, -0.52);
  const composer = makeComposer(scene, camera, { bloom: { strength: 0.45, radius: 0.55, threshold: 0.85 }, sat: 1.2 });
  const v = new THREE.Vector3();

  function update(t) {
    wheel.rotation.y = t * 4;
    slots.forEach((s, k) => { s.screen.forEach((m, i) => { const c = symCols[(Math.floor(t * 12 + i * 3 + k) % 4)]; m.material.color.set(c); m.material.emissive.set(c); }); s.lever.rotation.x = k % 3 === 0 ? -Math.max(0, Math.sin(t * 3 + k)) * 0.8 : 0; });
    nino.reset();
    const walking = t < 2.9;
    nino.root.position.set(0, 0, track([[0, -11], [2.9, -3.2, 'linear']], t)); nino.root.rotation.y = 0;
    if (walking) nino.walk(t * 7, 0.4); else nino.idle(t);
    nino.P.head.getWorldPosition(v);
    const look = Math.sin(t * 2.4);
    if (walking) lookAtBlend(nino.P.neck, [look > 0 ? -4 : 4, 2.3, v.z], 0.55);
    nino.face.set({ blink: blinkAt(t, 2.0), mouth: 'flat', brow: 0.8, mustache: 1, lookX: look > 0 ? -0.7 : 0.7, eyeSize: 1.1, sweat: 0.6 });
    clones.forEach(({ n, pose, ry }, i) => {
      n.reset(); n.idle(t + i);
      if (pose === 'slot') { n.P.armR.rotation.x = -1.0 - Math.max(0, Math.sin(t * 3 + i)) * 0.6; n.P.armL.rotation.x = -0.4; }
      if (pose === 'table') { n.P.armL.rotation.x = n.P.armR.rotation.x = -0.9; }
      if (pose === 'croupier') { n.P.armL.rotation.x = -0.9; n.P.armR.rotation.x = -1.2 + Math.sin(t * 4) * 0.2; }
      if (pose === 'bar') { n.P.armR.rotation.x = -1.3; n.P.armR.rotation.z = 0.2; n.P.armL.rotation.x = -0.7; }
      // tous tournent la tête vers notre Nino
      if (pose !== 'bar') lookAtBlend(n.P.neck, [v.x, v.y, v.z], 0.75);
      n.face.set({ blink: blinkAt(t, 2.4 + i * 0.3, i), mouth: i % 2 ? 'smirk' : 'smile', lookX: 0, brow: -0.2 });
    });
    // le vieux Nino au bar : « On se reverra. » + clin d'œil
    const f = { blink: 0, mouth: 'smirk', brow: -0.3, lookX: 0, lookY: 0, winkL: 0 };
    const o = talk(t, [[3.4, 4.25]]); if (o) Object.assign(f, { mouth: 'smile', open: o * 0.7 });
    f.winkL = Math.sin(seg(t, 4.35, 4.85) * Math.PI);
    old.face.set(f);
    old.P.neck.rotation.set(0, 0, 0);
    if (t < 2.95) camAt(camera, t, [[0, [0.6, 2.6, 0.5]], [2.9, [0.4, 2.7, 1.2]]], [[0, [0, 2.2, -10]], [2.9, [0, 2.4, -6]]], { fov: 46, shake: 0.012 });
    else frameHead(camera, old.P.head, { dist: lerp(1.75, 1.45, seg(t, 2.95, 5)), side: 0.25, dy: -0.15, ty: -0.05, fov: 44, t, shake: 0.006 });
  }
  return { composer, update };
}
