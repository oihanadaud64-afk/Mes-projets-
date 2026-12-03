// Personnages cubiques : Nino (avec vieillissement), passants, Bip, animaux.
import { THREE, box, mat, lerp, clamp, boxGeo } from './engine.js';

const C = THREE.Color;
const mix = (a, b, t) => '#' + new C(a).lerp(new C(b), clamp(t)).getHexString();

// ---------------- Visage dessiné (texture animée) ----------------
export class Face {
  constructor(o = {}) {
    this.c = document.createElement('canvas'); this.c.width = this.c.height = 256;
    this.x = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.o = Object.assign({ skin: '#f2c49b', iris: '#4a2a14', hair: '#5a3a22', freckles: true, lash: false, lips: '#b5524a' }, o);
    this.s = { lookX: 0, lookY: 0, blink: 0, winkL: 0, brow: 0, browY: 0, mouth: 'smile', open: 0, age: 0, stubble: 0, mustache: 0, wrinkles: 0, blush: 0, sweat: 0, pupil: 1 };
    this.draw();
  }
  set(p) { Object.assign(this.s, p); this.draw(); }
  draw() {
    const x = this.x, s = this.s, o = this.o;
    x.fillStyle = o.skin; x.fillRect(0, 0, 256, 256);
    // ombrage doux bas du visage
    const g = x.createLinearGradient(0, 140, 0, 256); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,40,20,0.10)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    if (o.freckles && s.age < 0.5) { x.fillStyle = 'rgba(170,95,60,0.55)'; for (const [a, b] of [[62, 150], [74, 158], [86, 149], [170, 150], [182, 158], [194, 149]]) x.fillRect(a, b, 7, 7); }
    if (s.blush > 0) { x.fillStyle = `rgba(240,90,90,${0.35 * s.blush})`; x.fillRect(46, 150, 40, 18); x.fillRect(170, 150, 40, 18); }
    // barbe de 3 jours
    if (s.stubble > 0) {
      x.fillStyle = `rgba(80,60,50,${0.28 * s.stubble})`; x.fillRect(40, 172, 176, 84); x.fillRect(20, 140, 24, 116); x.fillRect(212, 140, 24, 116);
      x.fillStyle = `rgba(60,40,30,${0.25 * s.stubble})`; for (let i = 0; i < 60; i++) { const a = 30 + ((i * 53) % 196), b = 176 + ((i * 37) % 76); x.fillRect(a, b, 5, 5); }
    }
    // rides
    if (s.wrinkles > 0) {
      x.fillStyle = `rgba(120,70,50,${0.45 * s.wrinkles})`;
      x.fillRect(70, 38, 116, 5); x.fillRect(84, 54, 88, 5);
      x.fillRect(26, 104, 16, 4); x.fillRect(24, 116, 18, 4); x.fillRect(214, 104, 16, 4); x.fillRect(214, 116, 18, 4);
      x.fillRect(66, 176, 6, 26); x.fillRect(184, 176, 6, 26);
    }
    // yeux
    const eyeY = 98 + s.browY * 0, eh = 46, ew = 52;
    const drawEye = (cx, blink) => {
      const h = Math.max(4, eh * (1 - clamp(blink)));
      x.fillStyle = '#ffffff'; x.fillRect(cx - ew / 2, eyeY + (eh - h) / 2, ew, h);
      if (h > 10) {
        const iw = 26 * s.pupil, ih = Math.min(h, 34 * s.pupil);
        const ix = cx - iw / 2 + s.lookX * 12, iy = eyeY + eh / 2 - ih / 2 + s.lookY * 7;
        x.fillStyle = o.iris; x.fillRect(ix, iy, iw, ih);
        x.fillStyle = '#120804'; x.fillRect(ix + iw * 0.25, iy + ih * 0.22, iw * 0.5, ih * 0.56);
        x.fillStyle = '#ffffff'; x.fillRect(ix + 3, iy + 3, 9, 9);
      } else { x.fillStyle = '#3a2216'; x.fillRect(cx - ew / 2, eyeY + eh / 2 - 3, ew, 6); }
      if (s.age > 0.45) { x.fillStyle = 'rgba(150,90,70,0.35)'; x.fillRect(cx - ew / 2, eyeY + eh + 2, ew, 5); }
    };
    drawEye(78, Math.max(s.blink, s.winkL)); drawEye(178, s.blink);
    // sourcils (brow: -1 fâché, 0 neutre, 1 surpris/inquiet)
    const hair = s.hairColor ?? o.hair;
    x.save(); x.fillStyle = hair;
    const by = eyeY - 22 - s.brow * 12;
    x.translate(78, by); x.rotate(s.brow < 0 ? -s.brow * 0.35 : -s.brow * 0.18); x.fillRect(-32, -8, 64, 16); x.restore();
    x.save(); x.fillStyle = hair; x.translate(178, by); x.rotate(s.brow < 0 ? s.brow * 0.35 : s.brow * 0.18); x.fillRect(-32, -8, 64, 16); x.restore();
    // nez
    x.fillStyle = 'rgba(160,80,50,0.35)'; x.fillRect(116, 140, 24, 22); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(116, 140, 8, 10);
    // moustache
    if (s.mustache > 0) { x.fillStyle = hair; x.globalAlpha = clamp(s.mustache); x.fillRect(78, 166, 100, 20); x.fillRect(70, 180, 20, 14); x.fillRect(166, 180, 20, 14); x.globalAlpha = 1; }
    // bouche
    const my = 198, open = clamp(s.open);
    x.fillStyle = '#5a1a14';
    switch (s.mouth) {
      case 'smile': if (open > 0.05) { this.openMouth(128, my, 64, 10 + open * 34); } else { x.fillRect(92, my, 72, 9); x.fillRect(82, my - 9, 12, 9); x.fillRect(162, my - 9, 12, 9); } break;
      case 'grin': x.fillRect(84, my - 6, 88, 26); x.fillStyle = '#ffffff'; x.fillRect(90, my - 4, 76, 9); x.fillStyle = '#d65a5a'; x.fillRect(100, my + 10, 56, 8); break;
      case 'smirk': x.fillRect(110, my, 54, 9); x.fillRect(162, my - 10, 12, 10); break;
      case 'flat': x.fillRect(100, my + 2, 56, 8); break;
      case 'frown': x.fillRect(96, my, 64, 9); x.fillRect(86, my + 9, 12, 9); x.fillRect(158, my + 9, 12, 9); break;
      case 'o': this.openMouth(128, my + 4, 30 + open * 6, 24 + open * 20); break;
      case 'scream': this.openMouth(128, my + 2, 76, 46); break;
      case 'wavy': for (let i = 0; i < 6; i++) x.fillRect(90 + i * 13, my + (i % 2 ? 6 : 0), 14, 8); break;
      default: x.fillRect(92, my, 72, 9);
    }
    if (s.sweat > 0) { x.fillStyle = `rgba(140,200,255,${s.sweat})`; x.fillRect(222, 60, 14, 22); x.fillRect(226, 82, 8, 8); }
    this.tex.needsUpdate = true;
  }
  openMouth(cx, cy, w, h) {
    const x = this.x;
    x.fillStyle = '#4a0f0c'; x.fillRect(cx - w / 2, cy - h / 2, w, h);
    x.fillStyle = '#ffffff'; if (h > 18) x.fillRect(cx - w / 2 + 4, cy - h / 2, w - 8, 7);
    x.fillStyle = '#d65a5a'; if (h > 24) x.fillRect(cx - w / 3, cy + h / 2 - 10, (w * 2) / 3, 10);
  }
}

// ---------------- Personnage cubique générique ----------------
// Unités : hauteur ≈ 2.6 (jambes .85, torse .95, tête .8)
export function makeBlocky(cfg = {}) {
  const c = Object.assign({
    skin: '#f2c49b', hair: '#5a3a22', shirt: '#ffc928', sleeve: null, pants: '#3c6fb4', shoes: '#f4f4f4',
    cap: null, capBack: true, hairStyle: 'short', iris: '#4a2a14', freckles: false, badge: false, logo: false, scale: 1,
    belly: 0, skirt: null, hat: null, apron: null,
  }, cfg);
  const root = new THREE.Group();
  const P = {}; // parties
  const hips = new THREE.Group(); hips.position.y = 0.85; root.add(hips); P.hips = hips;
  const spine = new THREE.Group(); hips.add(spine); P.spine = spine;
  P.torso = box(spine, 0.8 + c.belly, 0.95, 0.45 + c.belly, c.shirt, 0, 0.475, 0, { smooth: true });
  if (c.badge) { P.badge = box(spine, 0.2, 0.1, 0.03, '#ffffff', 0.2, 0.72, 0.235 + c.belly / 2, { smooth: true, map: null }); box(spine, 0.14, 0.03, 0.035, '#e63b2e', 0.2, 0.72, 0.24 + c.belly / 2, { map: null }); }
  if (c.logo) { // pizza-fusée dans le dos
    box(spine, 0.34, 0.34, 0.02, '#e63b2e', 0, 0.55, -0.235, { map: null });
    box(spine, 0.22, 0.22, 0.025, '#ffb84a', 0, 0.55, -0.24, { map: null });
    box(spine, 0.06, 0.06, 0.03, '#c0392b', -0.05, 0.58, -0.25, { map: null }); box(spine, 0.06, 0.06, 0.03, '#c0392b', 0.05, 0.5, -0.25, { map: null });
  }
  if (c.apron) box(spine, 0.66, 0.8, 0.03, c.apron, 0, 0.4, 0.24 + c.belly / 2, { smooth: true });
  if (c.collar) box(spine, 0.82, 0.12, 0.47, c.collar, 0, 0.92, 0, { smooth: true });
  // cou + tête
  const neck = new THREE.Group(); neck.position.y = 0.95; spine.add(neck); P.neck = neck;
  const face = new Face({ skin: c.skin, iris: c.iris, hair: c.hair, freckles: c.freckles });
  const skinM = mat(c.skin, { smooth: true, unique: true });
  const faceM = new THREE.MeshStandardMaterial({ map: face.tex, roughness: 0.7 });
  const head = new THREE.Mesh(boxGeo(0.8, 0.8, 0.8), [skinM, skinM, skinM, skinM, faceM, skinM]);
  head.position.y = 0.4; head.castShadow = head.receiveShadow = true; neck.add(head);
  P.head = head; P.face = face; P.skinM = skinM;
  // cheveux
  const hairM = mat(c.hair, { unique: true });
  P.hairM = hairM; P.hairParts = [];
  if (c.hairStyle !== 'none') {
    P.hairParts.push(box(head, 0.84, 0.16, 0.84, 0, 0, 0.36, -0.01, { material: hairM }));
    P.hairParts.push(box(head, 0.84, 0.5, 0.12, 0, 0, 0.12, -0.38, { material: hairM }));
    P.hairParts.push(box(head, 0.06, 0.3, 0.6, 0, -0.42, 0.22, -0.1, { material: hairM }));
    P.hairParts.push(box(head, 0.06, 0.3, 0.6, 0, 0.42, 0.22, -0.1, { material: hairM }));
    if (c.hairStyle === 'long') { P.hairParts.push(box(head, 0.86, 0.9, 0.16, 0, 0, -0.2, -0.38, { material: hairM })); }
    if (c.hairStyle === 'bun') P.hairParts.push(box(head, 0.34, 0.3, 0.34, 0, 0, 0.55, -0.15, { material: hairM }));
    if (c.hairStyle === 'fringe') P.hairParts.push(box(head, 0.84, 0.12, 0.1, 0, 0, 0.32, 0.39, { material: hairM }));
  }
  if (c.cap) {
    P.capM = mat(c.cap, { unique: true, smooth: true });
    P.cap = new THREE.Group(); head.add(P.cap);
    box(P.cap, 0.88, 0.22, 0.88, 0, 0, 0.47, 0, { material: P.capM });
    box(P.cap, 0.7, 0.06, 0.36, 0, 0, 0.38, c.capBack ? -0.6 : 0.6, { material: P.capM });
    box(P.cap, 0.2, 0.08, 0.2, 0, 0, 0.6, 0, { material: P.capM });
  }
  if (c.hat === 'bellhop') { box(head, 0.5, 0.25, 0.5, '#d63a2e', 0, 0.52, 0); }
  if (c.hat === 'chef') { box(head, 0.84, 0.1, 0.84, '#ffffff', 0, 0.45, 0, { smooth: true }); box(head, 0.7, 0.45, 0.7, '#ffffff', 0, 0.72, 0, { smooth: true }); }
  if (c.hat === 'beanie') box(head, 0.86, 0.3, 0.86, c.hatColor ?? '#c0392b', 0, 0.42, 0);
  // lunettes (3D)
  P.glasses = new THREE.Group(); head.add(P.glasses); P.glasses.visible = false;
  const gm = mat('#2b2b2b', { map: null, metal: 0.6, rough: 0.3 });
  for (const sx of [-1, 1]) {
    const gx = sx * 0.19;
    box(P.glasses, 0.26, 0.04, 0.03, 0, gx, 0.17, 0.42, { material: gm, cast: false }); box(P.glasses, 0.26, 0.04, 0.03, 0, gx, -0.05, 0.42, { material: gm, cast: false });
    box(P.glasses, 0.04, 0.22, 0.03, 0, gx - 0.12, 0.06, 0.42, { material: gm, cast: false }); box(P.glasses, 0.04, 0.22, 0.03, 0, gx + 0.12, 0.06, 0.42, { material: gm, cast: false });
  }
  box(P.glasses, 0.12, 0.03, 0.03, 0, 0, 0.1, 0.42, { material: gm, cast: false });
  // bras
  const shirtM = mat(c.shirt, { smooth: true, unique: true });
  const sleeveM = c.sleeve ? mat(c.sleeve, { smooth: true, unique: true }) : shirtM;
  P.torso.material = shirtM; P.shirtM = shirtM; P.sleeveM = sleeveM;
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? 1 : -1;
    const sh = new THREE.Group(); sh.position.set(sx * (0.56 + c.belly / 2), 0.86, 0); spine.add(sh);
    box(sh, 0.3, 0.72, 0.32, 0, 0, -0.33, 0, { material: sleeveM });
    const hand = box(sh, 0.28, 0.22, 0.3, 0, 0, -0.8, 0, { material: skinM });
    P['arm' + side] = sh; P['hand' + side] = hand;
  }
  // jambes
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? 1 : -1;
    const hp = new THREE.Group(); hp.position.set(sx * 0.2, 0, 0); hips.add(hp);
    box(hp, 0.38, 0.72, 0.42, c.pants, 0, -0.36, 0, { smooth: true });
    box(hp, 0.4, 0.15, 0.5, c.shoes, 0, -0.78, 0.04, { smooth: true });
    P['leg' + side] = hp;
  }
  if (c.skirt) box(hips, 0.9, 0.45, 0.55, c.skirt, 0, -0.18, 0, { smooth: true });
  root.scale.setScalar(c.scale);

  const api = {
    root, P, face, cfg: c,
    reset() {
      for (const k of ['armL', 'armR', 'legL', 'legR', 'neck', 'spine', 'hips']) P[k].rotation.set(0, 0, 0);
      P.hips.position.set(0, 0.85, 0);
    },
    // cycle de marche / course
    walk(phase, amp = 0.6, run = 0) {
      const a = amp * (1 + run * 0.6);
      P.legL.rotation.x = Math.sin(phase) * a; P.legR.rotation.x = -Math.sin(phase) * a;
      P.armL.rotation.x = -Math.sin(phase) * a * 0.9; P.armR.rotation.x = Math.sin(phase) * a * 0.9;
      P.hips.position.y = 0.85 + Math.abs(Math.cos(phase)) * 0.06 * (1 + run * 1.5);
      P.spine.rotation.x = run * 0.28 + (this.hunch ?? 0);
      P.spine.rotation.y = Math.sin(phase) * 0.08;
    },
    idle(t, amt = 1) {
      P.spine.rotation.x = (this.hunch ?? 0) + Math.sin(t * 2.2) * 0.015 * amt;
      P.armL.rotation.z = 0.06 + Math.sin(t * 2.2) * 0.02 * amt; P.armR.rotation.z = -0.06 - Math.sin(t * 2.2) * 0.02 * amt;
      P.hips.position.y = 0.85 + Math.sin(t * 2.2) * 0.01 * amt;
    },
    hunch: 0,
  };
  return api;
}

// ---------------- NINO ----------------
// age : 0 (19 ans) → 1 (80 ans)
export function makeNino(age = 0, o = {}) {
  const n = makeBlocky({ shirt: '#ffc928', pants: '#3c6fb4', shoes: '#f4f4f4', cap: '#e63b2e', hair: '#5a3a22', freckles: true, badge: true, logo: true, ...o });
  n.setAge = (a) => {
    n.age = a;
    const hair = a < 0.55 ? mix('#5a3a22', '#8c8478', a / 0.55) : mix('#8c8478', '#f1f1ee', (a - 0.55) / 0.35);
    n.P.hairM.color.set(hair);
    n.P.shirtM.color.set(mix('#ffc928', '#efe0a6', a));
    if (n.P.capM) n.P.capM.color.set(mix('#e63b2e', '#c98a80', a));
    n.P.glasses.visible = a >= 0.7;
    n.hunch = a > 0.75 ? (a - 0.75) * 1.4 : 0;
    n.face.o.freckles = a < 0.3;
    n.face.set({
      hairColor: hair, age: a,
      stubble: a > 0.12 && a < 0.4 ? 1 : (a >= 0.4 ? 0.35 : 0),
      mustache: a >= 0.38 ? 1 : 0,
      wrinkles: clamp((a - 0.45) / 0.4),
    });
  };
  n.setAge(age);
  return n;
}

// Sac isotherme lumineux
export function makeBag(glow = 1) {
  const g = new THREE.Group();
  box(g, 0.9, 0.75, 0.55, '#e63b2e', 0, 0, 0, { smooth: true });
  box(g, 0.92, 0.08, 0.57, '#b82a20', 0, 0.2, 0, { smooth: true });
  box(g, 0.4, 0.4, 0.02, '#ffffff', 0, -0.05, 0.28, { smooth: true, map: null });
  box(g, 0.28, 0.28, 0.025, '#ffb84a', 0, -0.05, 0.285, { map: null });
  const strip = box(g, 0.94, 0.05, 0.59, '#ff9a3c', 0, -0.2, 0, { map: null, emissive: '#ff8a2a', ei: 2.2 * glow, cast: false });
  const light = new THREE.PointLight('#ffa04a', 2.5 * glow, 4, 2); light.position.set(0, 0, 0.5); g.add(light);
  g.userData = { strip, light };
  g.setGlow = (v) => { strip.material.emissiveIntensity = 2.2 * v; light.intensity = 2.5 * v; };
  return g;
}

export function makePizza() {
  const g = new THREE.Group();
  const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 8), mat('#e0a458', { smooth: true }));
  crust.castShadow = true; g.add(crust);
  const cheese = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.09, 8), mat('#ffd35a', { smooth: true, emissive: '#ff9a3c', ei: 0.15 }));
  cheese.position.y = 0.01; g.add(cheese);
  for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.32 : 0; box(g, 0.14, 0.04, 0.14, '#c0392b', Math.cos(a) * r, 0.065, Math.sin(a) * r, { map: null }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; box(g, 0.08, 0.04, 0.08, '#3c8d3c', Math.cos(a) * 0.2, 0.07, Math.sin(a) * 0.2, { map: null }); }
  return g;
}

// ---------------- BIP le robot ----------------
export function makeBip() {
  const root = new THREE.Group();
  const gold = mat('#d4a23a', { metal: 0.85, rough: 0.28, smooth: true });
  const body = box(root, 0.6, 0.55, 0.45, 0, 0, 0.3, 0, { material: gold });
  box(root, 0.22, 0.12, 0.05, '#d63a2e', 0, 0.5, 0.24, { map: null }); // nœud pap
  box(root, 0.08, 0.08, 0.06, '#a82a20', 0, 0.5, 0.26, { map: null });
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const screenM = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new C('#ffffff'), emissiveIntensity: 1.3, roughness: 0.3 });
  const head = new THREE.Group(); head.position.y = 0.88; root.add(head);
  const hb = box(head, 0.78, 0.6, 0.5, 0, 0, 0, 0, { material: gold });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.46), screenM); screen.position.z = 0.252; head.add(screen);
  box(head, 0.42, 0.18, 0.42, '#d63a2e', 0, 0.39, 0, { smooth: true }); box(head, 0.44, 0.04, 0.44, '#f2c94c', 0, 0.31, 0, { map: null, metal: 0.8, rough: 0.3 });
  box(head, 0.05, 0.2, 0.05, 0, 0.36, 0.0, 0, { material: gold }); // antenne
  const tip = box(head, 0.1, 0.1, 0.1, '#ff5a4a', 0.36, 0.13, 0, { map: null, emissive: '#ff3a2a', ei: 2, cast: false });
  const arms = {};
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.34, 0.45, 0); root.add(sh);
    box(sh, 0.08, 0.38, 0.08, 0, 0, -0.19, 0, { material: gold }); box(sh, 0.14, 0.12, 0.14, '#f4f4f4', 0, -0.42, 0, { smooth: true });
    arms[s] = sh;
  }
  // petit propulseur
  box(root, 0.3, 0.1, 0.3, '#555', 0, -0.02, 0, { metal: 0.6, rough: 0.4 });
  const flame = box(root, 0.18, 0.18, 0.18, '#7fdcff', 0, -0.14, 0, { map: null, emissive: '#5fd0ff', ei: 2.5, cast: false });
  let mode = 'happy';
  const draw = (m, t = 0) => {
    x.fillStyle = m === 'off' ? '#050608' : '#0b1a2a'; x.fillRect(0, 0, 128, 128);
    if (m === 'off') { tex.needsUpdate = true; return; }
    const col = m === 'sad' ? '#7fb8ff' : (m === 'hearts' ? '#ff5f8f' : '#5ff2ff');
    x.fillStyle = col;
    const px = (a, b, w = 8, h = 8) => x.fillRect(a, b, w, h);
    const eye = (cx, cy) => {
      if (m === 'happy' || m === 'excited') { px(cx - 16, cy + 4, 8, 8); px(cx - 8, cy - 4, 16, 8); px(cx + 8, cy + 4, 8, 8); }
      else if (m === 'spiral') { const a = t * 8; for (let i = 0; i < 14; i++) { const r = i * 1.6, an = a + i * 0.7; px(cx + Math.cos(an) * r - 3, cy + Math.sin(an) * r - 3, 6, 6); } }
      else if (m === 'hearts') { px(cx - 12, cy - 8, 8, 8); px(cx + 4, cy - 8, 8, 8); px(cx - 16, cy, 32, 8); px(cx - 12, cy + 8, 24, 8); px(cx - 4, cy + 16, 8, 6); }
      else if (m === 'sad') { px(cx - 12, cy, 24, 8); px(cx - 16, cy - 6, 8, 6); }
      else if (m === 'wow') { px(cx - 10, cy - 14, 20, 28); x.fillStyle = '#0b1a2a'; px(cx - 4, cy - 6, 8, 12); x.fillStyle = col; }
      else if (m === 'sleepy') { px(cx - 14, cy + 2, 28, 6); }
      else { px(cx - 8, cy - 10, 16, 20); }
    };
    eye(38, 52); eye(90, 52);
    if (m === 'happy' || m === 'excited' || m === 'hearts') { px(46, 86, 36, 8); px(38, 78, 8, 8); px(82, 78, 8, 8); }
    else if (m === 'wow') { px(56, 82, 16, 18); }
    else if (m === 'sad') { px(46, 90, 36, 8); px(38, 98, 8, 8); px(82, 98, 8, 8); x.fillStyle = '#7fb8ff'; px(30, 66 + (t * 40) % 30, 6, 10); }
    else if (m === 'spiral') { for (let i = 0; i < 6; i++) px(36 + i * 10, 88 + (i % 2) * 6, 8, 6); }
    else px(50, 88, 28, 6);
    // lignes de balayage
    x.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i < 128; i += 4) x.fillRect(0, i, 128, 1);
    tex.needsUpdate = true;
  };
  draw('happy');
  return {
    root, head, arms, flame, tip, screenM,
    setMode(m, t) { mode = m; draw(m, t); },
    update(t, o = {}) {
      root.position.y = (o.baseY ?? 0) + Math.sin(t * 3) * 0.05;
      flame.scale.setScalar(0.8 + Math.sin(t * 40) * 0.2);
      if (mode === 'spiral' || mode === 'sad') draw(mode, t);
    },
    power(v) { screenM.emissiveIntensity = 1.3 * v; flame.visible = v > 0.1; tip.material.emissiveIntensity = 2 * v; },
  };
}

// ---------------- Animaux ----------------
export function makeFish(color, s = 1) {
  const g = new THREE.Group();
  box(g, 0.5 * s, 0.32 * s, 0.16 * s, color, 0, 0, 0, { smooth: true, cast: false });
  const tail = box(g, 0.16 * s, 0.28 * s, 0.05 * s, color, -0.32 * s, 0, 0, { smooth: true, cast: false });
  box(g, 0.06 * s, 0.06 * s, 0.17 * s, '#111', 0.17 * s, 0.05 * s, 0, { map: null, cast: false });
  g.userData.tail = tail; return g;
}

export function makeShark() {
  const g = new THREE.Group(), gray = '#6f8796', belly = '#e8eef2';
  box(g, 3.2, 1.0, 1.0, gray, 0, 0, 0, { smooth: true });
  box(g, 2.6, 0.35, 0.9, belly, 0.1, -0.4, 0, { smooth: true });
  const head = new THREE.Group(); head.position.x = 1.6; g.add(head);
  box(head, 1.0, 0.8, 0.9, gray, 0.4, 0.05, 0, { smooth: true });
  const jaw = new THREE.Group(); jaw.position.set(0.1, -0.3, 0); head.add(jaw);
  box(jaw, 0.9, 0.18, 0.82, belly, 0.35, -0.05, 0, { smooth: true });
  for (let i = 0; i < 4; i++) box(head, 0.1, 0.12, 0.84, '#ffffff', 0.15 + i * 0.2, -0.3, 0, { map: null });
  for (const z of [-0.46, 0.46]) { box(head, 0.14, 0.14, 0.02, '#111', 0.6, 0.2, z, { map: null }); box(head, 0.05, 0.05, 0.025, '#fff', 0.63, 0.23, z * 1.01, { map: null }); }
  box(g, 0.8, 0.9, 0.18, gray, 0.1, 0.8, 0, { smooth: true }); // aileron
  const tail = new THREE.Group(); tail.position.x = -1.6; g.add(tail);
  box(tail, 0.8, 0.5, 0.5, gray, -0.4, 0, 0, { smooth: true }); box(tail, 0.3, 1.4, 0.15, gray, -0.9, 0.2, 0, { smooth: true });
  for (const z of [-0.6, 0.6]) box(g, 0.7, 0.12, 0.5, gray, 0.6, -0.4, z, { smooth: true });
  g.userData = { head, jaw, tail };
  return g;
}

export function makeTrex() {
  const g = new THREE.Group(), G = '#4f9a3a', D = '#3a7a2a', B = '#c9d98a';
  const body = new THREE.Group(); body.position.y = 3.2; g.add(body);
  box(body, 3.0, 2.0, 1.8, G, 0, 0, 0, { smooth: true });
  box(body, 2.4, 0.6, 1.6, B, 0.2, -0.75, 0, { smooth: true });
  for (let i = 0; i < 5; i++) box(body, 0.3, 0.3, 0.3, D, -1.2 + i * 0.6, 1.1, 0, { smooth: true });
  const neck = new THREE.Group(); neck.position.set(1.4, 0.7, 0); body.add(neck);
  box(neck, 1.0, 1.2, 1.2, G, 0.3, 0.4, 0, { smooth: true });
  const head = new THREE.Group(); head.position.set(0.9, 1.0, 0); neck.add(head);
  box(head, 1.9, 0.9, 1.3, G, 0.6, 0.2, 0, { smooth: true });
  const jaw = new THREE.Group(); jaw.position.set(0, -0.25, 0); head.add(jaw);
  box(jaw, 1.7, 0.35, 1.2, B, 0.55, -0.15, 0, { smooth: true });
  for (let i = 0; i < 6; i++) { box(head, 0.12, 0.2, 1.24, '#ffffff', 0.1 + i * 0.28, -0.3, 0, { map: null }); box(jaw, 0.12, 0.16, 1.16, '#ffffff', 0.15 + i * 0.27, 0.06, 0, { map: null }); }
  box(head, 0.6, 0.45, 1.32, '#4a1a10', 0.6, -0.15, 0, { map: null, cast: false }); // intérieur bouche
  for (const z of [-0.66, 0.66]) { box(head, 0.28, 0.28, 0.02, '#fff7c0', 0.2, 0.45, z, { map: null }); box(head, 0.12, 0.2, 0.03, '#111', 0.25, 0.45, z * 1.01, { map: null }); box(head, 0.4, 0.1, 0.03, D, 0.15, 0.68, z * 1.01, { map: null }); }
  for (const z of [-0.7, 0.7]) { const a = new THREE.Group(); a.position.set(1.3, -0.3, z); body.add(a); box(a, 0.25, 0.7, 0.25, G, 0.1, -0.3, 0, { smooth: true }); a.rotation.z = 0.6; }
  const tail = []; let parent = body, px = -1.5;
  for (let i = 0; i < 5; i++) { const t = new THREE.Group(); t.position.set(px, i ? 0 : 0.2, 0); parent.add(t); const s = 1.4 - i * 0.22; box(t, 1.1, s, s, G, -0.55, 0, 0, { smooth: true }); tail.push(t); parent = t; px = -1.1; }
  const legs = {};
  for (const z of [-0.75, 0.75]) {
    const l = new THREE.Group(); l.position.set(-0.3, -0.3, z); body.add(l);
    box(l, 1.0, 1.4, 0.7, G, 0, -0.5, 0, { smooth: true });
    const shin = new THREE.Group(); shin.position.set(0, -1.1, 0); l.add(shin);
    box(shin, 0.55, 1.4, 0.55, G, 0, -0.6, 0, { smooth: true }); box(shin, 1.0, 0.3, 0.7, D, 0.3, -1.35, 0, { smooth: true });
    legs[z > 0 ? 'L' : 'R'] = { l, shin };
  }
  g.userData = { body, neck, head, jaw, tail, legs };
  g.walk = (ph, amp = 0.5) => {
    legs.L.l.rotation.z = Math.sin(ph) * amp; legs.R.l.rotation.z = -Math.sin(ph) * amp;
    legs.L.shin.rotation.z = Math.max(0, -Math.cos(ph)) * 0.5; legs.R.shin.rotation.z = Math.max(0, Math.cos(ph)) * 0.5;
    body.position.y = 3.2 + Math.abs(Math.sin(ph)) * 0.25; body.rotation.x = Math.sin(ph) * 0.05;
    tail.forEach((t, i) => t.rotation.y = Math.sin(ph - i * 0.6) * 0.12);
  };
  return g;
}

// Oriente un objet (+z) vers un point du monde, mélangé à sa rotation actuelle (k = 0..1)
const _q = new THREE.Quaternion();
export function lookAtBlend(obj, target, k = 1) {
  _q.copy(obj.quaternion);
  obj.parent.updateWorldMatrix(true, false);
  obj.lookAt(target[0], target[1], target[2]);
  obj.quaternion.slerpQuaternions(_q, obj.quaternion.clone(), clamp(k));
}
// Bouche qui parle : renvoie l'ouverture (0..1) pendant les fenêtres [début, fin]
export function talk(t, windows) {
  for (const [a, b] of windows) if (t >= a && t <= b) return 0.25 + 0.75 * Math.abs(Math.sin((t - a) * 17)) * Math.abs(Math.sin((t - a) * 5.3 + 1));
  return 0;
}
export function blinkAt(t, period = 3.1, off = 0) { const p = ((t + off) % period + period) % period; return p < 0.12 ? Math.sin(p / 0.12 * Math.PI) : 0; }
