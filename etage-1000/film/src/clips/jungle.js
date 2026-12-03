// C4 : étage 207, jungle préhistorique, poursuite du T-rex, premier reflet vieilli
import { THREE, camFill, makeComposer, makeSky, cloud, daylight, box, mat, track, camAt, seg, ease, lerp, rand, W, H } from '../engine.js';
import { makeNino, makeBag, makeBip, makeTrex, lookAtBlend, talk, blinkAt } from '../characters.js';
import { elevator } from '../props.js';

export async function build() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#b9e3b0', 30, 150);
  makeSky(scene, { top: 0x3f9fe0, horizon: 0xd8f2c8, sunDir: [0.2, 0.5, 0.8] });
  const { sun } = daylight(scene, { sunPos: [15, 40, 25], shadowExtent: 26, groundColor: 0x4a7a3a });
  const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 1500); camFill(scene, camera, 0.6);
  const R = rand(207);
  box(scene, 300, 1, 120, '#5fb44e', 0, -0.5, -20, { tile: 1 });
  for (let i = 0; i < 80; i++) box(scene, 1, 0.3, 1, '#8a6a3a', Math.round((R() - 0.5) * 60), 0.0, Math.round(-R() * 4), { tile: 1, cast: false });
  // volcan au loin
  const vol = new THREE.Group(); vol.position.set(-25, 0, -90); scene.add(vol);
  for (let k = 0; k < 9; k++) box(vol, 60 - k * 6, 4, 50 - k * 5, k > 6 ? '#5a4036' : '#6d5446', 0, 2 + k * 4, 0, { tile: 2 });
  box(vol, 8, 1, 6, '#ff7a1a', 0, 37, 0, { map: null, emissive: '#ff5a00', ei: 2.5 });
  for (let k = 0; k < 8; k++) cloud(vol, (R() - 0.5) * 6, 40 + k * 4, (R() - 0.5) * 6, 0.5 + k * 0.12, 700 + k, { color: '#8a8580', emissive: '#55504a', ei: 0.4 });
  for (let k = 0; k < 8; k++) cloud(scene, -120 + k * 32, 50 + R() * 20, -150, 2.6, 800 + k);
  // arbres géants & fougères
  const greens = ['#3f9c45', '#4caf50', '#2e8b3e', '#5cc35a'];
  const addTree = (x, z, h) => { box(scene, 1.4, h, 1.4, '#6b4a2a', x, h / 2, z, { tile: 0.7 }); for (let i = 0; i < 8; i++) box(scene, 4 + R() * 3, 1.5 + R(), 4 + R() * 3, greens[i % 4], x + (R() - 0.5) * 5, h + (R() - 0.3) * 2.5, z + (R() - 0.5) * 5, { tile: 1 }); };
  for (let i = 0; i < 14; i++) addTree(-40 + i * 6.5 + R() * 3, -8 - R() * 14, 12 + R() * 8);
  for (let i = 0; i < 6; i++) addTree(-30 + i * 12, 12 + R() * 4, 14);
  const fern = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const l = box(g, 0.5 * s, 0.15 * s, 2.2 * s, greens[k % 4], Math.cos(a) * 0.9 * s, 0.6 * s, Math.sin(a) * 0.9 * s, { smooth: true }); l.rotation.y = -a + Math.PI / 2; l.rotation.x = -0.5; } return g; };
  for (let i = 0; i < 26; i++) fern(-30 + R() * 55, -2 - R() * 8, 0.8 + R() * 0.8);
  for (let i = 0; i < 12; i++) fern(-30 + R() * 55, 3 + R() * 5, 0.7 + R() * 0.5);
  // ascenseur de départ (cadre doré) et ascenseur d'arrivée
  const gold = mat('#d4a23a', { metal: 0.9, rough: 0.28, smooth: true });
  box(scene, 0.6, 4, 0.6, 0, -14.5, 2, -1.8, { material: gold }); box(scene, 0.6, 4, 0.6, 0, -14.5, 2, 1.8, { material: gold }); box(scene, 0.6, 0.6, 4.2, 0, -14.5, 4, 0, { material: gold });
  const el = elevator(scene, { floor: '207', light: 6 }); el.g.position.set(12, 0, 0); el.g.rotation.y = -Math.PI / 2;
  box(scene, 0.4, 4.2, 3.6, '#c9a050', 15.3, 2, 0, { material: gold }); // dos de la cabine
  for (const zz of [-2.15, 2.15]) box(scene, 3.4, 3.8, 0.2, 0, 13.6, 1.9, zz, { material: gold });
  box(scene, 3.6, 0.3, 4.6, 0, 13.6, 3.85, 0, { material: gold });
  const bip = makeBip(); el.g.add(bip.root); bip.root.position.set(1.2, 0, -1.9); bip.root.scale.setScalar(0.7);

  const nino = makeNino(0.2); scene.add(nino.root);
  const bag = makeBag(0.4); nino.P.spine.add(bag); bag.position.set(0, 0.55, -0.52);
  const rex = makeTrex(); scene.add(rex);
  const composer = makeComposer(scene, camera, { bloom: { strength: 0.25, threshold: 0.9 } });

  function update(t) {
    // Nino court, plonge dans la cabine
    nino.reset();
    const nx = track([[0, -12], [3.0, 9.2, 'linear'], [3.6, 13.4, 'out']], t);
    const ny = t > 3.0 && t < 3.6 ? Math.sin(seg(t, 3.0, 3.6) * Math.PI) * 0.9 : 0;
    const inside = t > 4.15;
    if (!inside) {
      nino.root.position.set(nx, ny, 0); nino.root.rotation.y = Math.PI / 2;
      if (t < 3.0) nino.walk(t * 13, 0.9, 1);
      else { nino.P.spine.rotation.x = 0.6 * Math.sin(seg(t, 3.0, 3.6) * Math.PI); nino.P.armL.rotation.x = nino.P.armR.rotation.x = -2.6 * Math.sin(seg(t, 3.0, 3.7) * Math.PI); nino.P.legL.rotation.x = nino.P.legR.rotation.x = 0.6; }
      if (t < 3.0) { const k = Math.sin(t * 2.3); lookAtBlend(nino.P.neck, [nx - 8, 2.5, 3], k > 0.3 ? 0.65 : 0); }
    } else {
      // dans la cabine : essoufflé, regarde le sac
      nino.root.position.set(13.7, 0, -0.3); nino.root.rotation.y = Math.PI / 2;
      nino.P.spine.rotation.x = 0.28 + Math.sin(t * 9) * 0.04;
      nino.P.armL.rotation.x = -0.5; nino.P.armR.rotation.x = -0.4; nino.P.armL.rotation.z = 0.3;
      nino.P.neck.rotation.x = 0.05;
    }
    const f = { blink: blinkAt(t, 2.3), mouth: 'smile', open: 0, brow: 0, lookX: 0, lookY: 0, pupil: 1, eyeSize: 1, sweat: 0, stubble: 1 };
    if (!inside) { Object.assign(f, { mouth: 'scream', brow: 1, eyeSize: 1.25, pupil: 0.6, sweat: 1 }); const o = talk(t, [[0.4, 1.9]]); if (o) Object.assign(f, { mouth: 'o', open: o }); }
    else Object.assign(f, { mouth: 'smile', open: 0.25 + Math.abs(Math.sin(t * 9)) * 0.35, brow: 0.4, lookY: 0.2, sweat: 0.8 });
    nino.face.set(f);
    // T-rex
    const rx = t < 3.6 ? nx - 7.5 : track([[3.6, 6.0], [4.05, 7.9, 'in'], [4.6, 7.3]], t);
    rex.position.set(rx, 0, -0.3);
    rex.walk(t * 7.5, t < 4.05 ? 0.5 : 0.1);
    const roar = Math.max(Math.sin(seg(t, 0.6, 1.7) * Math.PI), Math.sin(seg(t, 3.9, 4.5) * Math.PI));
    rex.userData.jaw.rotation.z = -roar * 0.6; rex.userData.head.rotation.z = roar * 0.2;
    // portes : se ferment juste à temps, puis le choc
    const bump = t > 4.05 ? Math.exp(-(t - 4.05) * 6) * Math.sin((t - 4.05) * 40) : 0;
    el.setDoors((t < 3.55 ? 1 : 1 - ease.in(seg(t, 3.55, 4.0))));
    el.doors.forEach(d => d.position.z = 0.12 - bump * 0.08);
    bip.update(t, { baseY: 2.0 }); bip.setMode(t > 4.2 ? 'sleepy' : 'wow', t);
    // caméra
    if (t < 3.0) {
      const cx = nx - 3.2;
      camAt(camera, t, [[0, [cx, 3.6, 15]], [3, [cx, 3.6, 15]]], [[0, [cx, 3.6, 0]], [3, [cx, 3.6, 0]]], { fov: 52, shake: 0.03 });
    } else if (!inside) {
      const sh = t > 4.05 ? 0.12 * Math.exp(-(t - 4.05) * 4) : 0.02;
      camAt(camera, t, [[3.0, [6.5, 3.2, 9]], [4.15, [7.5, 3.0, 7.5]]], [[3.0, [11.5, 2.3, 0]], [4.15, [11.5, 2.4, 0]]], { fov: 50, shake: sh });
    } else {
      const sh = 0.01 + (t < 4.6 ? 0.05 * (1 - seg(t, 4.15, 4.6)) : 0);
      camAt(camera, t, [[4.15, [12.25, 2.45, 0.95]], [6, [12.45, 2.4, 0.8]]], [[4.15, [15, 2.1, -0.55]], [6, [15, 2.1, -0.55]]], { fov: 50, shake: sh });
    }
  }
  return { composer, update };
}
