// C6 : étage 450, tempête de neige dans un salon bourgeois
import { THREE, camFill, frameHead, makeComposer, box, mat, track, camAt, seg, ease, lerp, rand, W, H } from '../engine.js';
import { makeNino, makeBag, makeBlocky, lookAtBlend, talk, blinkAt, rbox } from '../characters.js';

export async function build() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bcd4ea'); scene.fog = new THREE.Fog('#d6e6f4', 6, 34);
  scene.add(new THREE.HemisphereLight('#e4f0ff', '#8a9ab0', 1.5));
  const key = new THREE.DirectionalLight('#dfeeff', 1.6); key.position.set(-8, 14, 10); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); scene.add(key);
  const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 200); camFill(scene, camera, 0.6, '#e8f2ff');
  const R = rand(450);
  // salon : parquet enneigé, murs à moulures, cheminée, lustre, canapés
  box(scene, 30, 0.2, 30, '#a0683a', 0, -0.1, -6, { tile: 1 });
  for (let i = 0; i < 160; i++) box(scene, 1 + R() * 1.5, 0.15 + R() * 0.25, 1 + R() * 1.5, '#ffffff', (R() - 0.5) * 26, 0.05, -6 + (R() - 0.5) * 26, { smooth: true, cast: false });
  const wallM = mat('#7a9fc0', { smooth: true, rough: 0.6 });
  box(scene, 30, 12, 0.4, 0, 0, 6, -16, { material: wallM }); box(scene, 0.4, 12, 30, 0, -12, 6, -6, { material: wallM }); box(scene, 0.4, 12, 30, 0, 12, 6, -6, { material: wallM });
  for (let k = -5; k <= 5; k++) box(scene, 1.6, 4, 0.1, '#9ab8d4', k * 2.6, 6, -15.75, { smooth: true });
  box(scene, 30, 0.4, 0.5, '#f4f4f4', 0, 3, -15.7, { smooth: true });
  // cheminée
  box(scene, 5, 4, 1.6, '#e8e0d0', 0, 2, -15.2, { tile: 0.5 }); box(scene, 6, 0.4, 2, '#f4efe6', 0, 4.2, -15.1, { smooth: true });
  box(scene, 2.8, 2.2, 0.4, '#1a1210', 0, 1.3, -14.4, { map: null });
  const fire = []; for (let i = 0; i < 6; i++) fire.push(box(scene, 0.4, 0.8, 0.3, i % 2 ? '#ffb030' : '#ff6a1a', -0.9 + i * 0.36, 0.7, -14.3, { map: null, emissive: i % 2 ? '#ffa020' : '#ff4a00', ei: 3, cast: false }));
  const fl = new THREE.PointLight('#ff9040', 14, 12, 1.5); fl.position.set(0, 1.2, -13.6); scene.add(fl);
  // lustre givré
  const gold = mat('#d4a23a', { metal: 0.9, rough: 0.3, smooth: true });
  box(scene, 0.12, 3, 0.12, 0, 0, 10.5, -6, { material: gold });
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; box(scene, 0.3, 0.45, 0.3, '#fff6dc', Math.cos(a) * 1.6, 8.8, -6 + Math.sin(a) * 1.6, { map: null, emissive: '#ffe0a0', ei: 2, cast: false }); box(scene, 0.25, 0.6, 0.25, '#e8f6ff', Math.cos(a) * 1.6, 8.3, -6 + Math.sin(a) * 1.6, { smooth: true, cast: false }); }
  // canapés et fauteuils enneigés
  const sofa = (x, z, ry, col) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); rbox(g, 3.6, 0.8, 1.4, col, 0, 0.6, 0, 0.12); rbox(g, 3.6, 1.2, 0.4, col, 0, 1.4, -0.55, 0.12); rbox(g, 0.4, 1.0, 1.4, col, -1.8, 1.0, 0, 0.12); rbox(g, 0.4, 1.0, 1.4, col, 1.8, 1.0, 0, 0.12); rbox(g, 3.4, 0.25, 1.2, '#ffffff', 0, 1.1, 0.05, 0.1); rbox(g, 3.4, 0.2, 0.4, '#ffffff', 0, 2.05, -0.55, 0.08); };
  sofa(-5, -9, 0.4, '#a83a4a'); sofa(5, -10, -0.3, '#a83a4a'); sofa(-6, -1, 1.2, '#7a3a8a'); sofa(6.5, -3, -1.3, '#7a3a8a');
  rbox(scene, 2.4, 0.15, 1.4, '#6b3e1e', 0.4, 1.0, -7, 0.04); rbox(scene, 2.5, 0.2, 1.5, '#ffffff', 0.4, 1.12, -7, 0.06);
  for (const [a, b] of [[-0.6, -0.5], [1.4, -0.5], [-0.6, 0.5], [1.4, 0.5]]) rbox(scene, 0.15, 1.0, 0.15, '#6b3e1e', 0.4 + a, 0.5, -7 + b, 0.03);
  // famille de skieurs
  const skiers = [
    makeBlocky({ shirt: '#e63946', pants: '#1d3557', hair: '#3a2416', skin: '#f0c29a', hat: 'beanie', hatColor: '#457b9d', scale: 1 }),
    makeBlocky({ shirt: '#2a9d8f', pants: '#264653', hair: '#c9862f', skin: '#f6d1b0', hairStyle: 'long', hat: 'beanie', hatColor: '#e9c46a', scale: 0.95 }),
    makeBlocky({ shirt: '#f4a261', pants: '#264653', hair: '#5a3a22', skin: '#e8b48a', hat: 'beanie', hatColor: '#e76f51', scale: 0.7 }),
  ];
  skiers.forEach(s => { scene.add(s.root); for (const side of ['L', 'R']) { rbox(s.P['leg' + side], 0.26, 0.06, 1.8, '#ff3b6b', 0, -1.0, 0.2, 0.03); } const pole = rbox(s.P.handL, 0.06, 1.4, 0.06, '#cccccc', 0, -0.5, 0.1, 0.02); });
  // neige
  const N = 1400, snowD = [];
  const snow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#c8dcff', emissiveIntensity: 0.6 }), N);
  for (let i = 0; i < N; i++) snowD.push([R() * 26 - 13, R() * 12, R() * 22 - 16, 0.6 + R() * 0.8]);
  scene.add(snow); const dm = new THREE.Object3D();
  const nino = makeNino(0.43); scene.add(nino.root);
  const bag = makeBag(1.6); nino.P.spine.add(bag); bag.position.set(0, 0.5, 0.48); // serré contre lui
  const frost = rbox(nino.P.cap, 0.5, 0.06, 0.5, '#ffffff', 0, 0.48, 0, 0.03);
  const composer = makeComposer(scene, camera, { bloom: { strength: 0.35, threshold: 0.85 }, tint: [0.98, 1.0, 1.05] });

  function update(t) {
    // neige poussée par le vent
    for (let i = 0; i < N; i++) { const [x, y, z, s] = snowD[i]; dm.position.set(((x + t * 9 * s + 13) % 26 + 26) % 26 - 13, ((y - t * 2.5 * s) % 12 + 12) % 12, z + Math.sin(t * 3 + i) * 0.2); dm.rotation.set(t * s, t, 0); dm.updateMatrix(); snow.setMatrixAt(i, dm.matrix); }
    snow.instanceMatrix.needsUpdate = true;
    fire.forEach((f, i) => f.scale.y = 0.7 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 0.6); fl.intensity = 12 + Math.sin(t * 13) * 3;
    // skieurs qui slaloment entre les canapés
    skiers.forEach((s, i) => { const ph = t * 1.4 + i * 0.9; s.reset(); s.root.position.set(Math.sin(ph) * 4.5, 0, -8 + Math.cos(ph * 0.5) * 2.5 + i * 1.6); s.root.rotation.y = Math.cos(ph) > 0 ? 1.2 : 1.9; s.P.spine.rotation.x = 0.3; s.P.legL.rotation.x = -0.3; s.P.legR.rotation.x = -0.3; s.P.armL.rotation.x = -0.6; s.P.armR.rotation.x = -0.6; s.P.hips.position.y = 0.85; s.face.set({ mouth: 'grin', blink: blinkAt(t, 2.5, i) }); });
    // Nino avance contre le vent en serrant le sac
    nino.reset();
    const walking = t < 2.6;
    nino.root.position.set(track([[0, -2.5], [2.6, 0.7, 'linear'], [5, 1.0]], t), 0, track([[0, -9], [2.6, -3.9, 'linear'], [5, -3.4]], t));
    nino.root.rotation.y = 0.56;
    if (walking) nino.walk(t * 6, 0.35); else nino.idle(t, 2);
    nino.P.spine.rotation.x = 0.35 + Math.sin(t * 20) * 0.015; nino.P.spine.rotation.z = Math.sin(t * 17) * 0.02;
    nino.P.armL.rotation.x = nino.P.armR.rotation.x = -1.25; nino.P.armL.rotation.z = -0.55; nino.P.armR.rotation.z = 0.55;
    nino.P.neck.rotation.x = walking ? -0.15 : 0.25;
    bag.setGlow(1.4 + Math.sin(t * 4) * 0.2);
    const f = { blink: blinkAt(t, 2.2), mouth: 'wavy', brow: 0.7, eyeSize: 0.8, mustache: 1, lookY: walking ? 0 : 0.7, lookX: 0, open: 0, blush: 0.6 };
    const o = talk(t, [[3.1, 4.6]]); if (o) Object.assign(f, { mouth: 'smile', open: o * 0.6 });
    nino.face.set(f);
    // caméra : plan large → gros plan
    if (t < 2.7) camAt(camera, t, [[0, [1.0, 5.5, 9.5]], [2.7, [0.0, 4.2, 6.5]]], [[0, [1.5, 2.0, -6]], [2.7, [1.3, 2.2, -4]]], { fov: 50, shake: 0.03 });
    else frameHead(camera, nino.P.head, { dist: lerp(1.9, 1.6, seg(t, 2.7, 5)), side: -0.35, dy: -0.25, ty: -0.12, fov: 46, t, shake: 0.02 });
  }
  return { composer, update };
}
