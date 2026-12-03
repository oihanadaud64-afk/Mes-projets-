// C14 (t -3..0) + C1 (t 0..6) : la rue, le ticket, la tour infinie, « Facile. »
import { THREE, camFill, makeComposer, makeSky, cloud, daylight, box, mat, track, camAt, seg, ease, lerp, clamp, rand, W, H } from '../engine.js';
import { makeNino, makeBag, lookAtBlend, talk, blinkAt } from '../characters.js';
import { building, tree, lamp, car, scooter, ticket, passerby } from '../props.js';

export async function build() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#bfe4ff', 90, 520);
  makeSky(scene, { sunDir: [0.4, 0.5, 0.6] });
  const { sun } = daylight(scene, { sunPos: [30, 50, 25], shadowExtent: 34 });
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 2000);
  camFill(scene, camera, 0.8);

  // Sol : route, trottoirs, place
  box(scene, 240, 0.2, 7, '#50555e', 0, -0.1, 3.5, { tile: 1, rough: 0.9 });
  for (let x = -110; x < 110; x += 4) box(scene, 2, 0.04, 0.3, '#f4f1ea', x, 0.02, 3.5, { map: null });
  for (let i = 0; i < 6; i++) box(scene, 0.6, 0.04, 6.4, '#f4f1ea', -9 + i * 1.1, 0.02, 3.5, { map: null }); // passage piéton
  box(scene, 240, 0.4, 4, '#d9d3c7', 0, 0.0, -2, { tile: 1 });
  box(scene, 240, 0.4, 5, '#d9d3c7', 0, 0.0, 9.5, { tile: 1 });
  box(scene, 240, 0.2, 60, '#cfc8ba', 0, -0.05, -34, { tile: 2 });
  box(scene, 240, 0.2, 40, '#cfc8ba', 0, -0.05, 32, { tile: 2 });
  box(scene, 240, 0.4, 6, '#d9d3c7', 0, 0.0, 15, { tile: 1 });

  // LA TOUR : noire et or, jusqu'aux nuages
  const tower = new THREE.Group(); tower.position.set(0, 0, -16); scene.add(tower);
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2e38', roughness: 0.35, metalness: 0.5 });
  const gold = mat('#d4a23a', { metal: 0.9, rough: 0.25, smooth: true });
  const win = mat('#ffd98a', { map: null, emissive: '#ffbf5a', ei: 0.6 });
  const TH = 1400;
  const core = new THREE.Mesh(new THREE.BoxGeometry(14, TH, 14), dark); core.position.y = TH / 2; core.castShadow = core.receiveShadow = true; tower.add(core);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(tower, 1.2, TH, 1.2, 0, sx * 7, TH / 2, sz * 7, { material: gold });
  for (let y = 6; y < 420; y += 6) {
    box(tower, 14.6, 0.5, 14.6, 0, 0, y, 0, { material: gold, cast: y < 60 });
    if (y < 300) for (let i = -2; i <= 2; i++) box(tower, 1.4, 3.2, 0.2, 0, i * 2.6, y + 2.8, 7.05, { material: win, cast: false });
  }
  // entrée art déco
  box(tower, 8, 7, 1.2, 0, 0, 3.5, 7.6, { material: gold });
  box(tower, 5, 5, 0.3, '#3a2a10', 0, 2.5, 8.25, { map: null, metal: 0.6, rough: 0.3 });
  box(tower, 10, 0.5, 4, 0, 0, 7.2, 9, { material: gold });
  for (let i = 0; i < 3; i++) box(tower, 12 - i * 2, 0.3, 2 + i, '#e9e2d0', 0, 0.15 + i * 0.3, 9.5 - i * 0.6, { tile: 1 });
  // nuages autour de la tour (couches successives)
  const R = rand(5);
  for (let layer = 0; layer < 7; layer++) {
    const y = 70 + layer * 45;
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + layer; const r = 22 + R() * 30; cloud(scene, Math.cos(a) * r, y + R() * 10, -16 + Math.sin(a) * r, 1.6 + R() * 1.2, layer * 20 + k); }
  }
  for (let k = 0; k < 14; k++) cloud(scene, -160 + k * 25 + R() * 10, 55 + R() * 40, -140 - R() * 60, 2.5, 300 + k);

  // Bâtiments
  const cols = ['#f28b82', '#fbbc58', '#8ecae6', '#b5e48c', '#cdb4db', '#ffafcc', '#f6bd60', '#90dbf4'];
  let x = 11;
  for (let i = 0; i < 10; i++) { const w = 7 + (i * 3) % 4; building(scene, x + w / 2, -9, w, 10, 10 + (i * 7) % 13, cols[i % 8], { awning: [cols[(i + 3) % 8], '#ffffff'] }); x += w + 0.4; }
  x = -11;
  for (let i = 0; i < 10; i++) { const w = 7 + (i * 5) % 4; building(scene, x - w / 2, -9, w, 10, 12 + (i * 5) % 12, cols[(i + 4) % 8], { awning: [cols[(i + 1) % 8], '#ffffff'] }); x -= w + 0.4; }
  x = -70;
  for (let i = 0; i < 18; i++) { const w = 7 + (i * 3) % 3; const b = building(scene, x + w / 2, 23, w, 10, 9 + (i * 7) % 14, cols[(i + 2) % 8], { awning: [cols[(i + 5) % 8], '#ffffff'] }); b.rotation.y = Math.PI; x += w + 0.4; }
  for (let i = -5; i <= 5; i++) { if (Math.abs(i) < 1) continue; tree(scene, i * 9, -2.2, 0.9, i + 20); lamp(scene, i * 9 + 4.5, -0.6); }
  for (let i = -6; i <= 6; i++) if (Math.abs(i * 10 + 3) > 16) tree(scene, i * 10 + 3, 10.6, 0.9, i + 50);
  car(scene, -16, 6.0, '#5b8def'); car(scene, 19, 6.0, '#4fc08d', Math.PI); car(scene, 30, 6.0, '#f6bd60');
  const movingCar = car(scene, 0, 1.6, '#cdb4db', Math.PI);

  // Passants
  const walkers = [0, 1, 2, 3, 4].map(i => { const p = passerby(i); scene.add(p.root); return p; });

  // Scooter + Nino
  const sc = scooter(); scene.add(sc); sc.rotation.y = Math.PI;
  const nino = makeNino(0); sc.add(nino.root);
  nino.root.position.set(-0.25, 0.16, 0); nino.root.rotation.y = Math.PI / 2;
  const bag = makeBag(0.8); nino.P.spine.add(bag); bag.position.set(0, 0.55, -0.55);
  const tk = ticket('1000'); scene.add(tk);

  const composer = makeComposer(scene, camera, { bloom: { strength: 0.28, threshold: 0.9 } });
  const v = new THREE.Vector3(), hp = new THREE.Vector3();

  function update(t) {
    // scooter : arrive et freine
    const sx = track([[-3, 26], [-1.1, 1.5, 'out']], t);
    sc.position.set(sx, 0, 4.4);
    const speed = t < -1.1 ? (1 - seg(t, -2.2, -1.1)) : 0;
    sc.userData.wheels.forEach(w => w.rotation.y = sx * 2.5);
    sc.rotation.z = -Math.sin(seg(t, -1.5, -0.7) * Math.PI) * 0.06;
    // Nino assis
    nino.reset();
    const P = nino.P;
    P.legL.rotation.x = P.legR.rotation.x = -1.35; P.legL.rotation.z = 0.12; P.legR.rotation.z = -0.12;
    P.spine.rotation.x = 0.12 * speed + 0.05;
    P.armL.rotation.x = -1.05; P.armR.rotation.x = -1.05; P.armL.rotation.z = -0.15; P.armR.rotation.z = 0.15;
    // sortie du ticket (-0.9 → -0.2)
    const lift = ease.inOut(seg(t, -0.95, -0.25));
    const up = ease.inOut(seg(t, 1.45, 1.75)); // il lève les yeux vers la tour
    P.armR.rotation.x = lerp(-1.05, -1.55, lift) + up * 0.35; P.armR.rotation.z = lerp(0.15, 0.55, lift);
    P.handR.getWorldPosition(hp);
    // tête
    sc.updateMatrixWorld(true);
    P.head.getWorldPosition(v);
    const towerTop = [0, 300, -16];
    P.neck.rotation.set(0, 0, 0);
    if (t > -0.6) {
      lookAtBlend(P.neck, [hp.x, hp.y + 0.2, hp.z], ease.inOut(seg(t, -0.6, -0.2)) * (1 - up));
      if (up > 0) lookAtBlend(P.neck, [v.x - 2, v.y + 9, v.z - 12], up * 0.85);
    } else lookAtBlend(P.neck, [v.x - 5, v.y - 0.5, v.z + 1.5], 0.4);
    if (t > 1.6) P.spine.rotation.y = -0.25 * up;
    // ticket dans la main, orienté vers le visage
    tk.visible = t > -0.9 || false; tk.visible = lift > 0.05;
    tk.position.set(hp.x + 0.1, hp.y + 0.15, hp.z);
    tk.lookAt(v.x, tk.position.y + 0.25, v.z); tk.rotateZ(Math.sin(t * 3) * 0.03);
    tk.scale.setScalar(clamp(lift * 1.4));
    // casquette remise (t 5.0 → 5.6)
    const capK = Math.sin(seg(t, 4.95, 5.7) * Math.PI);
    if (capK > 0) { P.armL.rotation.x = lerp(-1.05, -2.6, capK); P.armL.rotation.z = lerp(-0.15, -0.5, capK); }
    if (nino.P.cap) nino.P.cap.rotation.y = capK * 0.12;
    // visage
    let f = { blink: blinkAt(t, 2.7), lookX: 0, lookY: 0, brow: 0, mouth: 'smile', open: 0, pupil: 1, sweat: 0 };
    if (t > -0.3 && t < 1.45) Object.assign(f, { lookY: 0.4, brow: 0.2, mouth: 'smile' });
    if (t > 1.5) Object.assign(f, { lookY: -0.8, brow: 1, mouth: 'o', open: 0.3, pupil: 0.75, blink: 0 });
    if (t > 4.45 && t < 4.75) Object.assign(f, { mouth: 'flat', brow: 0.6, sweat: 0.9, lookY: -0.4 });
    if (t >= 4.75) Object.assign(f, { mouth: 'smirk', brow: -0.25, lookY: -0.2, pupil: 1, sweat: 0, blink: blinkAt(t, 9, 4.2) });
    const o = talk(t, [[5.3, 5.75]]); if (o) Object.assign(f, { mouth: 'smile', open: o });
    nino.face.set(f);
    // gorge qui déglutit
    if (t > 4.45 && t < 4.75) P.neck.position.y = 0.95 - Math.sin(seg(t, 4.45, 4.75) * Math.PI) * 0.04; else P.neck.position.y = 0.95;

    // passants & voiture
    walkers.forEach((p, i) => {
      const dir = i % 2 ? 1 : -1, spd = 1.3 + i * 0.1, z = i < 3 ? -2.2 + i * 0.4 : 9 + (i - 3) * 0.8;
      const px = (-20 + i * 13) + dir * spd * (t + 3);
      p.root.position.set(px, 0.2, z); p.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      p.reset(); p.walk((t + i) * 7, 0.5);
      p.face.set({ blink: blinkAt(t, 3 + i * 0.4, i) });
    });
    movingCar.position.x = -30 + (t + 3) * 9;

    // Caméra : C14 plan d'ensemble → C1 insert ticket → tour → visage
    const dir = new THREE.Vector3();
    if (t < 1.5) {
      const base = [[-3, [-11, 3.2, 15.5]], [-1.2, [-4.5, 2.3, 12]], [0, [-1.4, 2.0, 10]]];
      const bt = [[-3, [8, 3, 2]], [-1.2, [2, 3.2, 3.5]], [0, [1.2, 3.4, 4.4]]];
      camAt(camera, Math.min(t, 0), base, bt, { fov: [[-3, 40], [0, 38]], shake: 0.01 });
      if (t > 0) {
        tk.getWorldDirection(dir); tk.getWorldPosition(hp);
        const k = ease.inOut(seg(t, 0, 1.2));
        const ins = hp.clone().addScaledVector(dir, 1.05).add(new THREE.Vector3(0, 0.05, 0));
        camera.position.lerp(ins, k);
        const tg = new THREE.Vector3(1.2, 3.4, 4.4).lerp(hp, k);
        camera.lookAt(tg); camera.fov = lerp(38, 30, k); camera.updateProjectionMatrix();
      }
    } else if (t < 4.0) {
      const k = ease.inOut(seg(t, 1.5, 4.0));
      camera.fov = lerp(50, 62, k); camera.updateProjectionMatrix();
      camera.position.set(lerp(3.6, 3.2, k), lerp(1.2, 2.2, k), lerp(8.4, 8.0, k));
      camera.lookAt(0, lerp(8, 420, ease.in(seg(t, 1.6, 4.0)) * 0.6 + k * 0.4), lerp(-6, -16, k));
    } else {
      P.head.getWorldPosition(v); P.head.getWorldDirection(dir);
      const d = lerp(2.3, 2.0, seg(t, 4, 6));
      camera.position.copy(v).addScaledVector(dir, d).add(new THREE.Vector3(0.35, -0.55, 0.2));
      camera.lookAt(v.x, v.y + 0.1, v.z); camera.fov = 34; camera.updateProjectionMatrix();
    }
    sun.target.position.copy(camera.position).add(new THREE.Vector3(0, 0, -8)); sun.position.copy(sun.target.position).add(new THREE.Vector3(30, 50, 25));
  }
  return { composer, update };
}
