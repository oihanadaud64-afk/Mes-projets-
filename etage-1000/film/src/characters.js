// Personnages cubiques : Nino (avec vieillissement), passants, Bip, animaux.
import { THREE, box, mat, lerp, clamp, boxGeo } from './engine.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const C = THREE.Color;
const mix = (a, b, t) => '#' + new C(a).lerp(new C(b), clamp(t)).getHexString();

// ---------------- Visage dessiné (style décalque lisse) ----------------
const R2 = (x, a, b, c, d) => { x.beginPath(); x.ellipse(a, b, c, d, 0, 0, Math.PI * 2); x.fill(); };
export class Face {
  constructor(o = {}) {
    this.c = document.createElement('canvas'); this.c.width = this.c.height = 512;
    this.x = this.c.getContext('2d'); this.x.scale(2, 2);
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.o = Object.assign({ skin: '#f2c49b', iris: '#2a1a10', hair: '#5a3a22', freckles: false }, o);
    this.s = { lookX: 0, lookY: 0, blink: 0, winkL: 0, brow: 0, mouth: 'smile', open: 0, age: 0, stubble: 0, mustache: 0, wrinkles: 0, blush: 0, sweat: 0, pupil: 1, eyeSize: 1 };
    this.draw();
  }
  set(p) { Object.assign(this.s, p); this.draw(); }
  draw() {
    const x = this.x, s = this.s, o = this.o, ink = '#1b1410';
    x.fillStyle = o.skin; x.fillRect(0, 0, 256, 256);
    const hair = s.hairColor ?? o.hair;
    if (s.stubble > 0) { x.fillStyle = `rgba(70,50,40,${0.16 * s.stubble})`; R2(x, 128, 200, 70, 40); }
    if (o.freckles && s.age < 0.3) { x.fillStyle = 'rgba(175,100,65,0.55)'; for (const [a, b] of [[84, 146], [92, 152], [100, 145], [156, 146], [164, 152], [172, 145]]) R2(x, a, b, 2.6, 2.6); }
    if (s.blush > 0) { x.fillStyle = `rgba(240,100,100,${0.35 * s.blush})`; R2(x, 80, 150, 16, 8); R2(x, 176, 150, 16, 8); }
    // yeux
    const es = 17 * s.eyeSize, ey = 112;
    const eye = (cx, bl, side) => {
      const h = es * (1 - clamp(bl));
      if (h < 2.5) { x.strokeStyle = ink; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - es, ey + 2); x.quadraticCurveTo(cx, ey + 8, cx + es, ey + 2); x.stroke(); return; }
      x.fillStyle = ink; R2(x, cx, ey, es + 3.5, h + 3.5);
      x.fillStyle = '#ffffff'; R2(x, cx, ey, es, h);
      const pr = 8.5 * s.pupil;
      x.fillStyle = ink; R2(x, cx + s.lookX * es * 0.45, ey + s.lookY * h * 0.4, pr, Math.min(pr, h * 0.85));
      x.fillStyle = '#ffffff'; R2(x, cx + s.lookX * es * 0.45 - pr * 0.35, ey + s.lookY * h * 0.4 - pr * 0.4, pr * 0.3, pr * 0.3);
    };
    eye(96, Math.max(s.blink, s.winkL), -1); eye(160, s.blink, 1);
    if (s.age > 0.5) { x.strokeStyle = `rgba(120,70,50,${0.6 * s.wrinkles})`; x.lineWidth = 2; for (const cx of [96, 160]) { x.beginPath(); x.arc(cx, ey + 4, es + 8, 0.3 * Math.PI, 0.7 * Math.PI); x.stroke(); } }
    // sourcils
    x.strokeStyle = hair === '#f1f1ee' || s.age > 0.8 ? '#cfcac0' : ink; x.lineWidth = 4.5; x.lineCap = 'round';
    const by = ey - es - 12 - s.brow * 6;
    for (const [cx, sd] of [[96, -1], [160, 1]]) {
      const tilt = s.brow < 0 ? -s.brow * 7 : -s.brow * 3; // fâché : intérieur bas
      x.beginPath(); x.moveTo(cx - 13, by + (sd < 0 ? 0 : tilt)); x.quadraticCurveTo(cx, by - 6, cx + 13, by + (sd < 0 ? tilt : 0)); x.stroke();
    }
    // rides du front
    if (s.wrinkles > 0) { x.strokeStyle = `rgba(120,70,50,${0.5 * s.wrinkles})`; x.lineWidth = 2; for (const yy of [48, 58]) { x.beginPath(); x.moveTo(100, yy); x.quadraticCurveTo(128, yy - 4, 156, yy); x.stroke(); } }
    // moustache (deux boucles)
    const my = 172;
    if (s.mustache > 0) {
      x.fillStyle = hair; x.globalAlpha = clamp(s.mustache);
      x.beginPath(); x.moveTo(128, my - 10);
      x.bezierCurveTo(112, my - 18, 92, my - 10, 92, my + 2); x.bezierCurveTo(86, my - 2, 82, my - 6, 84, my - 10);
      x.bezierCurveTo(80, my + 6, 100, my + 10, 128, my - 2);
      x.bezierCurveTo(156, my + 10, 176, my + 6, 172, my - 10); x.bezierCurveTo(174, my - 6, 170, my - 2, 164, my + 2);
      x.bezierCurveTo(164, my - 10, 144, my - 18, 128, my - 10); x.fill(); x.globalAlpha = 1;
    }
    // bouche
    const mo = clamp(s.open), mY = s.mustache > 0 ? 186 : 180;
    x.fillStyle = '#3a0d0a'; x.strokeStyle = ink; x.lineWidth = 4; x.lineCap = 'round';
    const dMouth = (w, h) => { // bouche ouverte en "D" avec langue
      x.beginPath(); x.moveTo(128 - w, mY); x.lineTo(128 + w, mY); x.quadraticCurveTo(128 + w, mY + h * 1.3, 128, mY + h * 1.3); x.quadraticCurveTo(128 - w, mY + h * 1.3, 128 - w, mY); x.closePath(); x.fill();
      x.save(); x.clip(); x.fillStyle = '#e2585a'; R2(x, 128 + w * 0.15, mY + h * 1.3, w * 0.6, h * 0.55); x.fillStyle = '#ffffff'; x.fillRect(128 - w, mY, w * 2, Math.min(5, h * 0.3)); x.restore();
    };
    switch (s.mouth) {
      case 'smile': if (mo > 0.05) dMouth(14 + mo * 4, 6 + mo * 12); else { x.beginPath(); x.moveTo(112, mY); x.quadraticCurveTo(128, mY + 12, 144, mY); x.stroke(); } break;
      case 'grin': dMouth(18, 12); break;
      case 'smirk': x.beginPath(); x.moveTo(116, mY + 4); x.quadraticCurveTo(134, mY + 8, 146, mY - 4); x.stroke(); break;
      case 'flat': x.beginPath(); x.moveTo(116, mY + 4); x.lineTo(140, mY + 4); x.stroke(); break;
      case 'frown': x.beginPath(); x.moveTo(114, mY + 10); x.quadraticCurveTo(128, mY - 2, 142, mY + 10); x.stroke(); break;
      case 'o': x.fillStyle = ink; R2(x, 128, mY + 6, 8 + mo * 3, 9 + mo * 6); x.fillStyle = '#3a0d0a'; R2(x, 128, mY + 6, 5 + mo * 3, 6 + mo * 6); break;
      case 'scream': { x.fillStyle = ink; R2(x, 128, mY + 14, 19, 25); x.fillStyle = '#3a0d0a'; R2(x, 128, mY + 14, 15.5, 21.5); x.fillStyle = '#ffffff'; x.fillRect(116, mY - 6, 24, 6); x.fillStyle = '#e2585a'; R2(x, 128, mY + 28, 10, 6); } break;
      case 'wavy': x.beginPath(); x.moveTo(110, mY + 4); for (let i = 1; i <= 6; i++) x.lineTo(110 + i * 6, mY + 4 + (i % 2 ? -4 : 4)); x.stroke(); break;
      default: x.beginPath(); x.moveTo(112, mY); x.quadraticCurveTo(128, mY + 12, 144, mY); x.stroke();
    }
    if (s.sweat > 0) { x.fillStyle = `rgba(130,200,255,${s.sweat})`; x.beginPath(); x.moveTo(196, 70); x.quadraticCurveTo(206, 92, 196, 96); x.quadraticCurveTo(186, 92, 196, 70); x.fill(); }
    this.tex.needsUpdate = true;
  }
}

// ---------------- Personnage cubique générique (style avatar lisse) ----------------
// Hauteur ≈ 2.65 : jambes 1.0, torse 1.0, tête 0.62 (cube arrondi)
const HY = 1.0;
const plastic = (color, o = {}) => new THREE.MeshStandardMaterial({ color: new C(color), roughness: o.rough ?? 0.45, metalness: o.metal ?? 0, emissive: new C(o.emissive ?? '#000000'), emissiveIntensity: o.ei ?? 1 });
const rgeoCache = new Map();
export function rgeo(w, h, d, r = 0.05) { const k = [w, h, d, r].join(); if (!rgeoCache.has(k)) rgeoCache.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))); return rgeoCache.get(k); }
export function rbox(parent, w, h, d, material, x = 0, y = 0, z = 0, r = 0.05) {
  const m = new THREE.Mesh(rgeo(w, h, d, r), typeof material === 'string' ? plastic(material) : material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m;
}
export { plastic };

export function makeBlocky(cfg = {}) {
  const c = Object.assign({
    skin: '#f2c49b', hair: '#5a3a22', shirt: '#ffc928', sleeve: null, pants: '#3c6fb4', shoes: '#f4f4f4',
    cap: null, capBack: true, hairStyle: 'short', iris: '#2a1a10', freckles: false, badge: false, logo: false, scale: 1,
    belly: 0, skirt: null, hat: null, apron: null,
  }, cfg);
  const root = new THREE.Group();
  const P = {};
  const TW = 0.88 + c.belly, TD = 0.44 + c.belly * 0.6;
  const hips = new THREE.Group(); hips.position.y = HY; root.add(hips); P.hips = hips;
  const spine = new THREE.Group(); hips.add(spine); P.spine = spine;
  const shirtM = plastic(c.shirt), sleeveM = c.sleeve ? plastic(c.sleeve) : shirtM, skinM = plastic(c.skin, { rough: 0.55 });
  P.shirtM = shirtM; P.sleeveM = sleeveM; P.skinM = skinM;
  P.torso = rbox(spine, TW, 1.0, TD, shirtM, 0, 0.5, 0, 0.06);
  if (c.badge) { rbox(spine, 0.2, 0.1, 0.03, '#ffffff', 0.2, 0.78, TD / 2 + 0.005, 0.012); rbox(spine, 0.13, 0.03, 0.035, '#e63b2e', 0.2, 0.78, TD / 2 + 0.008, 0.01); }
  if (c.zip) rbox(spine, 0.04, 0.9, 0.03, c.zip, 0, 0.5, TD / 2 + 0.005, 0.01);
  if (c.logo) {
    rbox(spine, 0.36, 0.36, 0.03, '#e63b2e', 0, 0.58, -TD / 2 - 0.005, 0.03);
    rbox(spine, 0.24, 0.24, 0.035, '#ffb84a', 0, 0.58, -TD / 2 - 0.01, 0.03);
    rbox(spine, 0.06, 0.06, 0.04, '#c0392b', -0.05, 0.62, -TD / 2 - 0.02, 0.015); rbox(spine, 0.06, 0.06, 0.04, '#c0392b', 0.05, 0.53, -TD / 2 - 0.02, 0.015);
  }
  if (c.apron) rbox(spine, TW * 0.8, 0.85, 0.03, c.apron, 0, 0.42, TD / 2 + 0.005, 0.02);
  if (c.collar) rbox(spine, TW + 0.02, 0.12, TD + 0.02, c.collar, 0, 0.95, 0, 0.04);
  // cou + tête arrondie
  const neck = new THREE.Group(); neck.position.y = 1.0; spine.add(neck); P.neck = neck;
  const face = new Face({ skin: c.skin, iris: c.iris, hair: c.hair, freckles: c.freckles });
  const faceM = new THREE.MeshStandardMaterial({ map: face.tex, roughness: 0.55 });
  const HS = 0.62;
  const head = new THREE.Mesh(rgeo(HS, HS, HS, 0.11), [skinM, skinM, skinM, skinM, faceM, skinM]);
  head.position.y = HS / 2 + 0.02; head.castShadow = head.receiveShadow = true; neck.add(head);
  P.head = head; P.face = face;
  const hairM = plastic(c.hair, { rough: 0.7 }); P.hairM = hairM; P.hairParts = [];
  if (c.hairStyle !== 'none') {
    P.hairParts.push(rbox(head, HS + 0.04, 0.14, HS + 0.04, hairM, 0, HS / 2 - 0.03, -0.01, 0.05));
    P.hairParts.push(rbox(head, HS + 0.04, 0.42, 0.1, hairM, 0, 0.08, -HS / 2 - 0.01, 0.04));
    P.hairParts.push(rbox(head, 0.06, 0.24, 0.42, hairM, -HS / 2 - 0.01, 0.17, -0.1, 0.02));
    P.hairParts.push(rbox(head, 0.06, 0.24, 0.42, hairM, HS / 2 + 0.01, 0.17, -0.1, 0.02));
    if (c.hairStyle === 'long') P.hairParts.push(rbox(head, HS + 0.06, 0.75, 0.14, hairM, 0, -0.18, -HS / 2 - 0.02, 0.05));
    if (c.hairStyle === 'bun') P.hairParts.push(rbox(head, 0.28, 0.24, 0.28, hairM, 0, HS / 2 + 0.12, -0.12, 0.08));
    if (c.hairStyle === 'fringe') P.hairParts.push(rbox(head, HS + 0.04, 0.1, 0.08, hairM, 0, HS / 2 - 0.06, HS / 2 - 0.01, 0.03));
  }
  if (c.cap) { // casquette de baseball portée à l'envers : calotte bombée + visière derrière
    P.capM = plastic(c.cap, { rough: 0.5 });
    const band = plastic('#ffffff', { rough: 0.5 });
    P.cap = new THREE.Group(); head.add(P.cap);
    rbox(P.cap, HS + 0.03, 0.1, HS + 0.03, P.capM, 0, HS / 2 - 0.01, 0, 0.045);
    rbox(P.cap, HS - 0.06, 0.09, HS - 0.06, P.capM, 0, HS / 2 + 0.07, -0.005, 0.045);
    rbox(P.cap, HS - 0.2, 0.05, HS - 0.2, P.capM, 0, HS / 2 + 0.12, -0.01, 0.025);
    rbox(P.cap, 0.08, 0.04, 0.08, band, 0, HS / 2 + 0.155, -0.01, 0.015);
    const vis = rbox(P.cap, 0.46, 0.035, 0.3, P.capM, 0, HS / 2 - 0.04, c.capBack ? -HS / 2 - 0.12 : HS / 2 + 0.12, 0.015);
    vis.rotation.x = c.capBack ? -0.12 : 0.12;
    if (c.capBack) { rbox(P.cap, 0.2, 0.07, 0.02, '#f0e0d0', 0, HS / 2 + 0.0, HS / 2 + 0.012, 0.01); } // ouverture de réglage à l'avant
  }
  if (c.hat === 'chef') { const w = plastic('#fbfaf6', { rough: 0.8 }); rbox(head, HS + 0.08, 0.16, HS + 0.08, w, 0, HS / 2 + 0.06, 0, 0.06); for (const [a, b] of [[-0.15, -0.1], [0.15, -0.1], [0, 0.12], [-0.12, 0.13], [0.12, 0.13]]) rbox(head, 0.36, 0.42, 0.36, w, a, HS / 2 + 0.33, b, 0.16); }
  if (c.hat === 'beanie') rbox(head, HS + 0.06, 0.26, HS + 0.06, c.hatColor ?? '#c0392b', 0, HS / 2 + 0.02, 0, 0.1);
  // lunettes rondes
  P.glasses = new THREE.Group(); head.add(P.glasses); P.glasses.visible = false;
  const gm = plastic('#2b2b2b', { metal: 0.6, rough: 0.3 });
  for (const sx of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 24), gm); ring.position.set(sx * 0.125, 0.07, HS / 2 + 0.02); P.glasses.add(ring); }
  rbox(P.glasses, 0.08, 0.02, 0.02, gm, 0, 0.09, HS / 2 + 0.02, 0.005);
  // bras (pavés pleine hauteur, mains de couleur peau)
  const AW = 0.4;
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? 1 : -1;
    const sh = new THREE.Group(); sh.position.set(sx * (TW / 2 + AW / 2 + 0.01), 0.92, 0); spine.add(sh);
    rbox(sh, AW, 0.78, AW, sleeveM, 0, -0.33, 0, 0.05);
    const hand = rbox(sh, AW - 0.02, 0.22, AW - 0.02, skinM, 0, -0.82, 0, 0.05);
    P['arm' + side] = sh; P['hand' + side] = hand;
  }
  // jambes
  const pantsM = plastic(c.pants), shoeM = plastic(c.shoes, { rough: 0.5 });
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? 1 : -1;
    const hp = new THREE.Group(); hp.position.set(sx * (TW / 4 + 0.005), 0, 0); hips.add(hp);
    rbox(hp, TW / 2 - 0.02, 0.86, 0.42, pantsM, 0, -0.43, 0, 0.05);
    rbox(hp, TW / 2 - 0.01, 0.16, 0.48, shoeM, 0, -0.92, 0.03, 0.05);
    P['leg' + side] = hp;
  }
  if (c.skirt) rbox(hips, TW + 0.08, 0.5, TD + 0.1, c.skirt, 0, -0.2, 0, 0.05);
  root.scale.setScalar(c.scale);

  const api = {
    root, P, face, cfg: c, hunch: 0,
    reset() {
      for (const k of ['armL', 'armR', 'legL', 'legR', 'neck', 'spine', 'hips']) P[k].rotation.set(0, 0, 0);
      P.hips.position.set(0, HY, 0);
    },
    walk(phase, amp = 0.6, run = 0) {
      const a = amp * (1 + run * 0.6);
      P.legL.rotation.x = Math.sin(phase) * a; P.legR.rotation.x = -Math.sin(phase) * a;
      P.armL.rotation.x = -Math.sin(phase) * a * 0.9; P.armR.rotation.x = Math.sin(phase) * a * 0.9;
      P.hips.position.y = HY + Math.abs(Math.cos(phase)) * 0.06 * (1 + run * 1.5);
      P.spine.rotation.x = run * 0.28 + this.hunch;
      P.spine.rotation.y = Math.sin(phase) * 0.08;
    },
    idle(t, amt = 1) {
      P.spine.rotation.x = this.hunch + Math.sin(t * 2.2) * 0.015 * amt;
      P.armL.rotation.z = 0.05 + Math.sin(t * 2.2) * 0.02 * amt; P.armR.rotation.z = -0.05 - Math.sin(t * 2.2) * 0.02 * amt;
      P.hips.position.y = HY + Math.sin(t * 2.2) * 0.01 * amt;
    },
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
    n.P.shirtM.color.set(mix('#ffc928', '#efe0a6', a)); n.P.sleeveM.color.set(mix('#ffc928', '#efe0a6', a));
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
  const flame = box(root, 0.18, 0.18, 0.18, '#7fdcff', 0, -0.14, 0, { map: null, emissive: '#5fd0ff', ei: 1.1, cast: false });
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

// Le client : Nino à 80 ans, gilet beige ouvert et pantoufles
export function makeClient() {
  const c = makeNino(1, { shoes: '#8a5a9a' });
  c.P.sleeveM = plastic('#d8c8a8', { rough: 0.8 });
  c.P.spine.traverse(o => { if (o.isMesh && o.parent !== c.P.spine && o.material === c.P.shirtM && o.parent.parent === c.P.spine) o.material = c.P.sleeveM; });
  for (const s of [-1, 1]) rbox(c.P.spine, 0.26, 0.98, 0.47, c.P.sleeveM, s * 0.33, 0.5, 0, 0.05);
  rbox(c.P.spine, 0.9, 0.14, 0.47, c.P.sleeveM, 0, 0.07, 0, 0.05);
  return c;
}
// Part de pizza
export function makeSlice() {
  const g = new THREE.Group();
  const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 6, 1, false, 0, Math.PI / 4), plastic('#e0a458', { rough: 0.7 })); g.add(crust);
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.07, 6, 1, false, 0.04, Math.PI / 4 - 0.08), plastic('#ffd35a', { rough: 0.5, emissive: '#ff9a3c', ei: 0.15 })); ch.position.y = 0.01; g.add(ch);
  rbox(g, 0.09, 0.03, 0.09, '#c0392b', 0.12, 0.05, 0.25, 0.01); rbox(g, 0.08, 0.03, 0.08, '#c0392b', 0.22, 0.05, 0.12, 0.01);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
