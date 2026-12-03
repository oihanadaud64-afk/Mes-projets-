import { renderer } from './engine.js';
// Registre des clips : module de décor + intervalle de temps
export const CLIPS = {
  c1: { mod: 'street', t0: 0, dur: 6 },
  c2: { mod: 'hall', t0: 0, dur: 4 },
  c3: { mod: 'ocean', t0: 0, dur: 4 },
  c4: { mod: 'jungle', t0: 0, dur: 6 },
  c5: { mod: 'montage', t0: 0, dur: 4 },
  c6: { mod: 'blizzard', t0: 0, dur: 5 },
  c7: { mod: 'casino', t0: 0, dur: 5 },
  c8: { mod: 'birthday', t0: 0, dur: 4 },
  c9: { mod: 'space', t0: 0, dur: 5 },
  c10: { mod: 'stairs', t0: 0, dur: 5 },
  c11: { mod: 'door', t0: 0, dur: 5 },
  c12: { mod: 'apartment', t0: 0, dur: 5 },
  c13: { mod: 'apartment', t0: 5, dur: 5 },
  c14: { mod: 'street', t0: -3, dur: 3 },
  casting: { mod: 'casting', t0: 0, dur: 2 },
};
let cur = null;
window.CLIPS = CLIPS;
window.loadClip = async (name) => {
  const c = CLIPS[name];
  const m = await import(`./clips/${c.mod}.js`);
  if (cur && cur.dispose) cur.dispose();
  renderer.clear();
  cur = await m.build(name);
  return { t0: c.t0, dur: c.dur };
};
window.renderFrame = (t) => { cur.update(t); cur.composer.render(); };
window.ready = true;
