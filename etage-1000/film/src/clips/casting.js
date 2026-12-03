import { THREE, camFill, makeComposer, makeSky, daylight, box, W, H } from '../engine.js';
import { makeNino, makeBip, makeBag, rbox } from '../characters.js';
import { passerby } from '../props.js';
export async function build() {
  const scene = new THREE.Scene();
  makeSky(scene, {});
  daylight(scene, { sunPos: [10, 25, 30], shadowExtent: 12 });
  const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 500); camFill(scene, camera, 0.7);
  box(scene, 40, 0.2, 40, '#e9dcc6', 0, -0.1, 0, { tile: 1 });
  box(scene, 40, 12, 0.5, '#c9643c', 0, 6, -3, { tile: 0.5 });
  const a = makeNino(0), b = makeNino(0.45), c = makeNino(1);
  const bag = makeBag(0.6); a.P.spine.add(bag); bag.position.set(0, 0.55, -0.52);
  [[a, -1.45], [b, 0], [c, 1.45]].forEach(([n, x], i) => { scene.add(n.root); n.root.position.x = x; n.root.rotation.y = [0.35, 0, -0.35][i]; n.idle(1); n.P.armR.rotation.z = -0.15; n.P.armL.rotation.z = 0.15; });
  a.face.set({ mouth: 'smile', open: 0.6, lookX: 0.2 }); b.face.set({ mouth: 'smirk', brow: -0.3 }); c.face.set({ mouth: 'smile', lookX: -0.2, brow: 0.3 });
  const bip = makeBip(); scene.add(bip.root); bip.root.position.set(0.75, 2.9, 0.6); bip.root.scale.setScalar(0.7);
  const composer = makeComposer(scene, camera, {});
  return { composer, update(t) {
    bip.update(t, { baseY: 2.6 });
    if (t < 1) { camera.position.set(0, 2.0, 13.5); camera.lookAt(0, 1.5, 0); }
    else { camera.position.set(-1.05, 2.4, 2.6); camera.lookAt(-1.4, 2.25, 0); }
  } };
}
