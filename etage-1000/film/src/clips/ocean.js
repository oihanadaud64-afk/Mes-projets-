// C3 : étage 12, le mur d'océan et le requin
import { THREE, camFill, frameHead, makeComposer, box, mat, track, camAt, seg, ease, lerp, rand, W, H } from '../engine.js';
import { makeNino, makeBag, makeBip, makeFish, makeShark, lookAtBlend, talk, blinkAt } from '../characters.js';
import { elevator } from '../props.js';

export async function build() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a3d66');
  scene.add(new THREE.HemisphereLight('#bfe6ff', '#1a4a6a', 1.3));
  const sea = new THREE.DirectionalLight('#9fe0ff', 2.0); sea.position.set(2, 20, 8); sea.castShadow = true; sea.shadow.mapSize.set(1024, 1024);
  Object.assign(sea.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); scene.add(sea);
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 200); camFill(scene, camera, 0.5);
  const el = elevator(scene, { floor: '12', light: 7 });
  const bip = makeBip(); el.g.add(bip.root); bip.root.position.set(1.15, 0, -1.6); bip.root.scale.setScalar(0.75);
  const nino = makeNino(0.03); scene.add(nino.root); nino.root.position.set(-0.75, 0, -1.3);
  const bag = makeBag(0.35); nino.P.spine.add(bag); bag.position.set(0, 0.55, -0.52);

  // L'océan derrière les portes
  const ocean = new THREE.Group(); scene.add(ocean);
  const bg = document.createElement('canvas'); bg.width = 4; bg.height = 256; const bx = bg.getContext('2d');
  const gr = bx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#6fd6ff'); gr.addColorStop(0.45, '#1a8fd0'); gr.addColorStop(1, '#063a66'); bx.fillStyle = gr; bx.fillRect(0, 0, 4, 256);
  const bgt = new THREE.CanvasTexture(bg); bgt.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshBasicMaterial({ map: bgt, fog: false })); back.position.set(0, 8, 26); back.rotation.y = Math.PI; ocean.add(back);
  box(ocean, 40, 0.6, 30, '#e8d6a0', 0, -0.4, 14, { tile: 1 });
  const R = rand(12), coralCols = ['#ff6f91', '#ff9671', '#ffc75f', '#c34a9b', '#f9f871', '#00c9a7'];
  for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 22, z = 3 + R() * 18, h = 0.6 + R() * 2.2, c = coralCols[i % 6]; box(ocean, 0.5, h, 0.5, c, x, h / 2, z, { smooth: true }); box(ocean, 0.9, 0.3, 0.3, c, x + 0.3, h * 0.7, z, { smooth: true }); box(ocean, 0.3, 0.6, 0.3, c, x + 0.65, h * 0.7 + 0.4, z, { smooth: true }); }
  const weeds = [];
  for (let i = 0; i < 18; i++) { const g = new THREE.Group(); g.position.set((R() - 0.5) * 24, 0, 2 + R() * 18); ocean.add(g); for (let k = 0; k < 6; k++) box(g, 0.25, 0.5, 0.25, k % 2 ? '#3fae5a' : '#2f9a4a', 0, 0.25 + k * 0.5, 0, { smooth: true }); weeds.push(g); }
  for (let i = 0; i < 10; i++) { const s = 0.6 + R() * 1.2; box(ocean, s * 1.6, s, s * 1.3, '#7d8a96', (R() - 0.5) * 24, s / 2, 4 + R() * 16, { tile: 0.5 }); }
  // rayons de lumière
  const rayM = new THREE.MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.8 + R(), 30, 0.8), rayM); r.position.set(-10 + i * 2.6, 10, 5 + R() * 12); r.rotation.z = 0.25; ocean.add(r); }
  // poissons
  const fishCols = ['#ffb703', '#fb8500', '#8ecae6', '#ff5d8f', '#f1fa8c', '#7bdff2'];
  const fish = [];
  for (let i = 0; i < 34; i++) { const f = makeFish(fishCols[i % 6], 0.8 + R() * 0.8); ocean.add(f); fish.push({ f, y: 0.8 + R() * 5, z: 1.5 + R() * 14, sp: (0.8 + R() * 1.4) * (R() > 0.5 ? 1 : -1), ph: R() * 40 }); }
  // bulles
  const bubM = new THREE.MeshStandardMaterial({ color: '#e8fbff', transparent: true, opacity: 0.55, roughness: 0.1, emissive: '#bfefff', emissiveIntensity: 0.4 });
  const bubbles = []; for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), bubM); ocean.add(b); bubbles.push({ b, x: (R() - 0.5) * 6, z: 0.8 + R() * 6, ph: R() * 8 }); }
  // surface d'eau (mur vertical qui ne coule pas)
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.4), new THREE.MeshStandardMaterial({ color: '#56c8f0', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.3, emissive: '#0d5a80', emissiveIntensity: 0.3, depthWrite: false }));
  wall.position.set(0, 1.7, 0.35); scene.add(wall);
  const shark = makeShark(); ocean.add(shark);
  const composer = makeComposer(scene, camera, { bloom: { strength: 0.25, threshold: 0.9 }, tint: [0.97, 1.0, 1.04] });
  const v = new THREE.Vector3();

  function update(t) {
    el.setDoors(ease.inOut(seg(t, 0.35, 0.95)) * (1 - ease.inOut(seg(t, 2.95, 3.45))));
    bip.update(t, { baseY: 2.0 }); bip.setMode(t > 3.5 ? 'happy' : (t > 1.6 ? 'wow' : 'happy'), t);
    bip.head.scale.y = 1 + talk(t, [[0.15, 0.75]]) * 0.06;
    fish.forEach(({ f, y, z, sp, ph }, i) => { const x = ((ph + t * sp) % 24 + 24) % 24 - 12; f.position.set(x, y + Math.sin(t * 2 + ph) * 0.2, z); f.rotation.y = sp > 0 ? 0 : Math.PI; f.userData.tail.rotation.y = Math.sin(t * 14 + i) * 0.5; });
    weeds.forEach((w, i) => w.children.forEach((c, k) => { c.position.x = Math.sin(t * 1.5 + i + k * 0.5) * k * 0.06; }));
    bubbles.forEach(({ b, x, z, ph }) => b.position.set(x + Math.sin(t * 3 + ph) * 0.1, ((t * 0.9 + ph) % 6), z));
    // requin : arrive, renifle l'ouverture, se cogne aux portes
    const sx = track([[0, -14], [1.7, -1.6, 'out'], [2.9, -0.6], [4, -2.5]], t);
    const sz = track([[0, 6], [1.7, 3.0, 'out'], [2.9, 2.4], [4, 4.5]], t);
    shark.position.set(sx, 1.9 + Math.sin(t * 2) * 0.1, sz);
    shark.rotation.y = track([[0, 0], [1.4, -0.9], [2.6, -1.35]], t);
    shark.userData.tail.rotation.y = Math.sin(t * 9) * 0.35;
    shark.userData.jaw.rotation.z = -Math.max(0, Math.sin(seg(t, 1.9, 2.9) * Math.PI * 2)) * 0.45;
    // Nino
    nino.reset(); nino.idle(t);
    const press = Math.sin(seg(t, 2.55, 3.15) * Math.PI);
    if (t > 1.9) { nino.P.spine.rotation.x = -0.12; nino.root.position.z = lerp(-1.3, -1.9, ease.out(seg(t, 1.9, 2.3))); }
    if (press > 0) { nino.P.armL.rotation.x = -1.4 * press; nino.P.armL.rotation.z = 0.9 * press; nino.root.rotation.y = -0.35 * press; }
    if (t > 3.45) { nino.root.rotation.y = 0; nino.P.spine.rotation.x = 0.15 * Math.sin(seg(t, 3.45, 4) * Math.PI); }
    const f = { blink: blinkAt(t, 2.6), mouth: 'smile', open: 0, brow: 0, lookX: 0, lookY: 0, pupil: 1, eyeSize: 1, sweat: 0 };
    if (t > 1.0) Object.assign(f, { mouth: 'o', open: 0.4, brow: 0.8, eyeSize: 1.1 });
    if (t > 2.0) Object.assign(f, { mouth: 'scream', brow: 1, eyeSize: 1.3, pupil: 0.55, blink: 0, sweat: 1 });
    if (t > 3.5) Object.assign(f, { mouth: 'wavy', brow: 0.6, eyeSize: 1.05, pupil: 0.9, sweat: 0.8, lookX: -0.4 });
    nino.face.set(f);
    // caméra
    if (t < 2.05 || t >= 3.15) camAt(camera, t, [[0, [0.75, 2.05, -2.85]], [2.05, [0.6, 2.0, -2.55]], [3.15, [0.75, 2.05, -2.85]], [4, [0.6, 2.0, -2.6]]], [[0, [-0.2, 2.0, 3]], [4, [-0.2, 2.0, 3]]], { fov: 50, shake: t > 3.3 && t < 3.6 ? 0.05 : 0.012 });
    else frameHead(camera, nino.P.head, { dist: 1.5, dy: -0.1, side: 0.2, fov: 48, t, shake: 0.02 });
  }
  return { composer, update };
}
