// C10 : panne de l'ascenseur, Bip s'éteint, l'escalier en spirale vertigineux
import { THREE, camFill, frameHead, makeComposer, box, mat, track, camAt, seg, ease, lerp, rand, W, H } from '../engine.js';
import { makeNino, makeBag, makeBip, lookAtBlend, talk, blinkAt, rbox } from '../characters.js';
import { elevator } from '../props.js';

export async function build() {
  // --- cabine en panne ---
  const A = new THREE.Scene(); A.background = new THREE.Color('#120a06');
  const hA = new THREE.HemisphereLight('#fff0dc', '#4a3020', 0.9); A.add(hA);
  const camA = new THREE.PerspectiveCamera(55, W / H, 0.1, 100); camFill(A, camA, 0.5);
  const el = elevator(A, { floor: '999', light: 5 });
  const bip = makeBip(); el.g.add(bip.root); bip.root.position.set(1.0, 0, -1.3); bip.root.scale.setScalar(0.75); bip.root.rotation.y = -0.5;
  const nA = makeNino(0.86); A.add(nA.root); nA.root.position.set(-1.0, 0, -1.75); nA.root.rotation.y = 0.25;
  const bagA = makeBag(0.5); nA.P.spine.add(bagA); bagA.position.set(0, 0.55, -0.52);
  const cA = makeComposer(A, camA, { bloom: { strength: 0.3, threshold: 0.88 }, envIntensity: 0.25 });
  // --- escalier en spirale ---
  const B = new THREE.Scene(); B.background = new THREE.Color('#1a0f08'); B.fog = new THREE.Fog('#24150b', 10, 46);
  B.add(new THREE.HemisphereLight('#ffe2b8', '#3a2414', 1.2));
  const camB = new THREE.PerspectiveCamera(55, W / H, 0.1, 300); camFill(B, camB, 0.6);
  const gold = mat('#d4a23a', { metal: 0.9, rough: 0.3, smooth: true });
  const STEPS = 24, RISE = 0.28, TURNS = 9, RAD = 3.0;
  const stepM = new THREE.MeshStandardMaterial({ color: '#b07040', roughness: 0.5 });
  const stepEdge = new THREE.MeshStandardMaterial({ color: '#e8d2a8', roughness: 0.4 });
  const N = STEPS * TURNS, d = new THREE.Object3D();
  const steps = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.22, 0.9), stepM, N), edges = new THREE.InstancedMesh(new THREE.BoxGeometry(2.62, 0.06, 0.12), stepEdge, N);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 1.1, 0.08), gold, N);
  for (let i = 0; i < N; i++) {
    const a = i / STEPS * Math.PI * 2, y = i * RISE;
    d.position.set(Math.cos(a) * RAD, y, Math.sin(a) * RAD); d.rotation.set(0, -a, 0); d.updateMatrix(); steps.setMatrixAt(i, d.matrix);
    d.position.set(Math.cos(a) * RAD, y + 0.12, Math.sin(a) * RAD); d.translateZ(0.42); d.updateMatrix(); edges.setMatrixAt(i, d.matrix);
    d.position.set(Math.cos(a) * (RAD - 1.25), y + 0.65, Math.sin(a) * (RAD - 1.25)); d.rotation.set(0, -a, 0); d.updateMatrix(); posts.setMatrixAt(i, d.matrix);
  }
  for (const m of [steps, edges, posts]) { m.castShadow = m.receiveShadow = true; B.add(m); }
  const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: N + 1 }, (_, i) => { const a = i / STEPS * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * (RAD - 1.25), i * RISE + 1.2, Math.sin(a) * (RAD - 1.25)); })), N * 2, 0.06, 6), gold);
  B.add(rail);
  // mur cylindrique avec fenêtres dorées
  const wallM = new THREE.MeshStandardMaterial({ color: '#7a4a2c', roughness: 0.6, side: THREE.BackSide });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, TURNS * STEPS * RISE + 10, 24, 1, true), wallM); wall.position.y = (TURNS * STEPS * RISE) / 2; B.add(wall);
  const winM = mat('#ffd890', { map: null, emissive: '#ffb850', ei: 2.2 });
  for (let k = 0; k < TURNS * 3; k++) { const a = k * 2.1, y = k * 2.2 + 1.5; const w = box(B, 0.2, 1.6, 0.9, 0, Math.cos(a) * 4.5, y, Math.sin(a) * 4.5, { material: winM, cast: false }); w.rotation.y = -a; if (k % 3 === 0) { const pl = new THREE.PointLight('#ffb860', 10, 10, 1.6); pl.position.set(Math.cos(a) * 3.6, y, Math.sin(a) * 3.6); B.add(pl); } }
  const key = new THREE.DirectionalLight('#ffd8a8', 1.2); key.position.set(3, 80, 2); key.castShadow = true; Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, far: 200 }); B.add(key);
  const nB = makeNino(0.86); B.add(nB.root);
  const bagB = makeBag(0.5); nB.P.spine.add(bagB); bagB.position.set(0, 0.55, -0.52);
  const cB = makeComposer(B, camB, { bloom: { strength: 0.35, threshold: 0.85 } });
  let active = cA;

  function update(t) {
    if (t < 1.45) {
      active = cA;
      const off = ease.inOut(seg(t, 0.7, 1.2));
      el.setFloor(t < 0.35 ? '999' : 'X', t < 0.35 ? '#ffb347' : (Math.floor(t * 6) % 2 ? '#ff3030' : '#661010'));
      el.light.intensity = 5 * (1 - off * 0.75); el.ceil.material.emissiveIntensity = 1 - off * 0.8; hA.intensity = 0.9 - off * 0.35;
      bip.update(t, { baseY: lerp(1.7, 0.6, ease.in(seg(t, 0.8, 1.3))) }); bip.setMode(t < 0.8 ? 'sad' : 'off', t); bip.power(1 - seg(t, 0.8, 1.0));
      bip.head.scale.y = 1 + talk(t, [[0.15, 0.85]]) * 0.06;
      nA.reset(); nA.idle(t); nA.hunch = 0.2; nA.P.spine.rotation.x = 0.2;
      lookAtBlend(nA.P.neck, [0, 3.3, -0.1], t < 0.6 ? 0.6 : 0.2);
      nA.face.set({ blink: blinkAt(t, 2.0), mouth: t > 0.9 ? 'frown' : 'flat', brow: 0.6, mustache: 1, lookY: t < 0.6 ? -0.6 : 0.2, lookX: t > 0.6 ? 0.6 : 0, eyeSize: 0.9 });
      camAt(camA, t, [[0, [0.75, 2.15, -0.1]], [1.45, [0.65, 2.15, -0.3]]], [[0, [-0.1, 2.0, -1.7]], [1.45, [-0.1, 2.0, -1.7]]], { fov: 62, shake: 0.006 });
    } else {
      active = cB;
      const lt = t - 1.45;
      // montée : de plus en plus lent, de plus en plus vieux
      const prog = lerp(150, 168, ease.out(seg(lt, 0, 3.55)));
      const a = prog / STEPS * Math.PI * 2, y = prog * RISE + 0.12;
      nB.setAge(lerp(0.86, 1.0, seg(lt, 0, 2.6)));
      nB.reset(); nB.walk(lt * 4.5, 0.4); nB.P.spine.rotation.x = 0.45 + nB.hunch * 0.3;
      nB.root.position.set(Math.cos(a) * (RAD + 0.2), y, Math.sin(a) * (RAD + 0.2)); nB.root.rotation.y = -a;
      if (lt > 2.5) { nB.P.legL.rotation.x = 0; nB.P.legR.rotation.x = 0; nB.P.armL.rotation.x = -0.4; nB.P.armR.rotation.x = -0.3; nB.P.spine.rotation.x = 0.55 + Math.sin(lt * 7) * 0.05; }
      const f = { blink: blinkAt(lt, 1.6), mouth: 'smile', open: 0.3 + Math.abs(Math.sin(lt * 8)) * 0.3, brow: 0.7, mustache: 1, sweat: 1, eyeSize: 0.8, lookY: -0.4 };
      const o = talk(t, [[3.85, 4.15], [4.35, 4.85]]); if (o) Object.assign(f, { open: o * 0.6 });
      nB.face.set(f);
      if (lt < 1.95) {
        camB.up.set(Math.cos(a), 0, Math.sin(a));
        camB.position.set(0.05, y + 13 - lt * 1.2, 0); camB.lookAt(0, y - 25, 0); camB.rotateZ(lt * 0.25); camB.fov = 62; camB.updateProjectionMatrix();
      } else { camB.up.set(0, 1, 0); frameHead(camB, nB.P.head, { dist: 1.9, side: -0.5, dy: 0.35, ty: -0.1, fov: 48, t, shake: 0.008 }); }
    }
  }
  return { get composer() { return active; }, update };
}
