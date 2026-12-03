// Accessoires et éléments de décor réutilisables
import { THREE, box, mat, boxGeo, instanced, rand } from './engine.js';
import { makeBlocky } from './characters.js';

const facadeCache = new Map();
// Façade : 1 fenêtre tous les 2 blocs, cadre de la couleur du bâtiment
export function facadeTex(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (facadeCache.has(key)) return facadeCache.get(key);
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, S, S);
  const R = rand(color.length * 31 + 7);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '0,0,0'},${R() * 0.05})`; x.fillRect(i * 8, j * 8, 8, 8); }
  x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, 0, S, 4); x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(0, S - 5, S, 5);
  const glass = o.glass ?? '#7ec8f0', lit = o.lit;
  x.fillStyle = o.frame ?? '#f4f1ea'; x.fillRect(26, 30, 76, 72);
  const g = x.createLinearGradient(30, 34, 98, 98); g.addColorStop(0, lit ? '#ffe7a8' : '#cdeeff'); g.addColorStop(0.5, lit ? '#ffc76a' : glass); g.addColorStop(1, lit ? '#e09a3a' : '#3d7fb0');
  x.fillStyle = g; x.fillRect(32, 36, 64, 60);
  x.fillStyle = o.frame ?? '#f4f1ea'; x.fillRect(62, 36, 4, 60); x.fillRect(32, 64, 64, 4);
  x.fillStyle = 'rgba(255,255,255,0.55)'; x.fillRect(36, 40, 10, 22);
  x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(26, 100, 76, 6);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  facadeCache.set(key, t); return t;
}

export function building(parent, x, z, w, d, h, color, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ map: facadeTex(color, o), roughness: 0.6, metalness: 0.05 });
  if (o.lit) { m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = facadeTex(color, { ...o, lit: true }); m.emissiveIntensity = 0.25; }
  const b = new THREE.Mesh(boxGeo(w, h, d, 2), m); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
  // corniche + toit
  box(g, w + 0.3, 0.4, d + 0.3, o.trim ?? '#f4f1ea', 0, h + 0.2, 0, { smooth: true });
  box(g, w * 0.3, 1, d * 0.3, '#9aa3ad', w * 0.2, h + 0.9, 0, { tile: 1 });
  // rez-de-chaussée : vitrine + store rayé
  if (o.shop !== false) {
    box(g, w * 0.9, 2.6, 0.2, '#2b3440', 0, 1.3, d / 2 + 0.05, { smooth: true, rough: 0.2, metal: 0.3 });
    box(g, w * 0.8, 2.0, 0.22, '#9fdcff', 0, 1.3, d / 2 + 0.07, { map: null, rough: 0.1, metal: 0.2, emissive: '#5a90b0', ei: 0.25 });
    const aw = o.awning ?? ['#e63b2e', '#ffffff'];
    const n = Math.max(2, Math.round(w / 0.8));
    for (let i = 0; i < n; i++) { const a = box(g, w / n, 0.12, 1.4, aw[i % 2], -w / 2 + (i + 0.5) * w / n, 3.0, d / 2 + 0.7, { smooth: true }); a.rotation.x = 0.25; }
  }
  return g;
}

export function tree(parent, x, z, s = 1, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  box(g, 0.5 * s, 3 * s, 0.5 * s, '#7a5230', 0, 1.5 * s, 0, { tile: 0.5 });
  const R = rand(seed); const greens = ['#4caf50', '#5cc35a', '#3f9c45', '#6fd46a'];
  for (let i = 0; i < 9; i++) box(g, (1.2 + R()) * s, (1 + R() * 0.6) * s, (1.2 + R()) * s, greens[i % 4], (R() - 0.5) * 1.6 * s, (3.2 + R() * 1.8) * s, (R() - 0.5) * 1.6 * s, { tile: 0.5 });
  return g;
}

export function lamp(parent, x, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const m = mat('#2f3a44', { metal: 0.6, rough: 0.4, smooth: true });
  box(g, 0.2, 4.5, 0.2, 0, 0, 2.25, 0, { material: m });
  box(g, 1.2, 0.15, 0.15, 0, 0.5, 4.5, 0, { material: m });
  box(g, 0.45, 0.25, 0.45, '#fff6d8', 1.0, 4.35, 0, { map: null, emissive: '#ffd88a', ei: o.on ? 2.5 : 0.4 });
  return g;
}

export function car(parent, x, z, color, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  box(g, 3.6, 0.9, 1.7, color, 0, 0.75, 0, { smooth: true, rough: 0.3, metal: 0.3 });
  box(g, 2.0, 0.75, 1.5, color, -0.2, 1.55, 0, { smooth: true, rough: 0.3, metal: 0.3 });
  box(g, 2.04, 0.5, 1.4, '#a8d8f0', -0.2, 1.55, 0, { map: null, rough: 0.05, metal: 0.4 });
  for (const [a, b] of [[1.1, 0.8], [-1.1, 0.8], [1.1, -0.8], [-1.1, -0.8]]) box(g, 0.7, 0.7, 0.3, '#1d1d1d', a, 0.35, b, { smooth: true });
  box(g, 0.1, 0.2, 0.4, '#fff8d0', 1.81, 0.85, 0.5, { map: null, emissive: '#fff0b0', ei: 1 }); box(g, 0.1, 0.2, 0.4, '#fff8d0', 1.81, 0.85, -0.5, { map: null, emissive: '#fff0b0', ei: 1 });
  return g;
}

// Scooter de livraison (orienté vers +x)
export function scooter() {
  const g = new THREE.Group();
  const red = mat('#e63b2e', { smooth: true, rough: 0.35, metal: 0.2 });
  box(g, 1.6, 0.35, 0.6, 0, 0, 0.75, 0, { material: red });
  box(g, 0.5, 1.1, 0.6, 0, 0.75, 1.15, 0, { material: red });
  box(g, 0.9, 0.2, 0.55, '#f5f0e6', -0.35, 1.05, 0, { smooth: true });
  box(g, 0.8, 0.55, 0.6, 0, -0.35, 0.75, 0, { material: red });
  box(g, 0.12, 0.12, 1.3, '#333', 0.95, 1.75, 0, { metal: 0.6, rough: 0.3 });
  box(g, 0.1, 0.9, 0.1, '#333', 0.92, 1.3, 0, { metal: 0.6, rough: 0.3 });
  box(g, 0.12, 0.25, 0.3, '#fffbe0', 1.02, 1.5, 0, { map: null, emissive: '#fff2b0', ei: 2 });
  const wheels = [];
  for (const wx of [0.85, -0.7]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 8), mat('#1e1e1e', { smooth: true, rough: 0.9 }));
    w.rotation.x = Math.PI / 2; w.position.set(wx, 0.4, 0); w.castShadow = true; g.add(w); wheels.push(w);
    box(g, 0.3, 0.3, 0.32, '#cfd3d6', wx, 0.4, 0, { map: null, metal: 0.8, rough: 0.2 });
  }
  // caisse arrière
  box(g, 0.8, 0.7, 0.8, '#ffffff', -0.75, 1.5, 0, { smooth: true });
  box(g, 0.5, 0.5, 0.02, '#e63b2e', -0.75, 1.5, 0.41, { map: null });
  box(g, 0.3, 0.3, 0.025, '#ffb84a', -0.75, 1.5, 0.415, { map: null });
  g.userData.wheels = wheels;
  return g;
}

// Ticket de commande : seulement le nombre "1000" (élément du décor, pas de sous-titre)
export function ticket(num = '1000') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384; const x = c.getContext('2d');
  x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 256; i += 16) { x.fillStyle = '#e6e0d0'; x.fillRect(i, 376, 8, 8); }
  x.fillStyle = '#e63b2e'; x.fillRect(0, 0, 256, 70);
  x.fillStyle = '#ffb84a'; x.fillRect(100, 12, 56, 46); x.fillStyle = '#c0392b'; x.fillRect(112, 22, 12, 12); x.fillRect(134, 36, 12, 12);
  x.fillStyle = '#c9c2b0'; for (let i = 0; i < 4; i++) x.fillRect(30, 96 + i * 22, 196 - i * 30, 8);
  x.fillStyle = '#e63b2e'; x.font = 'bold 118px Arial Black, Arial, sans-serif'; x.textAlign = 'center'; x.fillText(num, 128, 300);
  x.fillStyle = '#c9c2b0'; x.fillRect(30, 330, 196, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.01), [mat('#fffdf6', { map: null }), mat('#fffdf6', { map: null }), mat('#fffdf6', { map: null }), mat('#fffdf6', { map: null }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), mat('#fffdf6', { map: null })]);
  m.castShadow = true; g.add(m); return g;
}

// Passant
const looks = [
  { shirt: '#5b8def', pants: '#2d3a4a', hair: '#2a1a10', skin: '#e8b48a' },
  { shirt: '#ef6fa0', pants: '#f2f2f2', hair: '#c9862f', skin: '#f6d1b0', hairStyle: 'long' },
  { shirt: '#4fc08d', pants: '#6b4a2b', hair: '#111', skin: '#8d5a3b' },
  { shirt: '#f29f3d', pants: '#334', hair: '#7a3b1b', skin: '#f0c29a', hairStyle: 'bun' },
  { shirt: '#9b6fe0', pants: '#22303c', hair: '#3a2416', skin: '#c88d64', hairStyle: 'fringe' },
];
export function passerby(i) { return makeBlocky({ ...looks[i % looks.length], shoes: '#333' }); }

export function stdLights() { }

// ---------- Cabine d'ascenseur art déco ----------
// Intérieur : x ∈ [-2,2], z ∈ [-3,0], portes en z=0 qui s'ouvrent vers +z
import { Reflector } from 'three/addons/objects/Reflector.js';
export function elevator(parent, o = {}) {
  const g = new THREE.Group(); parent.add(g);
  const gold = mat('#d4a23a', { metal: 0.9, rough: 0.28, smooth: true });
  const wood = mat('#8a4f2a', { rough: 0.5, smooth: true });
  const marble = mat('#f1ece2', { rough: 0.25, tile: 1 });
  // sol damier
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) box(g, 1, 0.1, 1, (i + j) % 2 ? '#20232b' : '#f1ece2', -1.5 + i, -0.05, -2.5 + j, { smooth: true, rough: 0.2 });
  box(g, 4.2, 0.1, 3.2, '#d4a23a', 0, 3.65, -1.5, { material: gold });
  const ceil = box(g, 3, 0.05, 2, '#fff4d6', 0, 3.58, -1.5, { map: null, emissive: '#ffe2a8', ei: 1.0, cast: false });
  const light = new THREE.PointLight('#ffe0b0', o.light ?? 9, 9, 1.6); light.position.set(0, 3.2, -1.4); g.add(light);
  // murs : bois en bas, laiton en haut
  for (const sx of [-1, 1]) {
    box(g, 0.1, 1.2, 3, 0, sx * 2.05, 0.6, -1.5, { material: wood });
    box(g, 0.1, 2.4, 3, 0, sx * 2.05, 2.4, -1.5, { material: gold });
    box(g, 0.14, 0.08, 3, 0, sx * 2.0, 1.2, -1.5, { material: gold });
    box(g, 0.1, 0.1, 2.8, 0, sx * 1.92, 1.0, -1.5, { material: gold }); // main courante
  }
  box(g, 4.2, 1.0, 0.1, 0, 0, 0.5, -3.05, { material: wood });
  box(g, 4.2, 0.6, 0.1, 0, 0, 3.3, -3.05, { material: gold });
  box(g, 4.2, 2.0, 0.1, 0, 0, 2.0, -3.1, { material: gold });
  // miroir au fond
  let mirror = null;
  if (o.mirror !== false) {
    mirror = new Reflector(new THREE.PlaneGeometry(3.4, 1.9), { textureWidth: 768, textureHeight: 430, color: 0xc8ccd2 });
    mirror.position.set(0, 2.0, -2.99); g.add(mirror);
    for (const [w, h, x, y] of [[3.6, 0.1, 0, 2.98], [3.6, 0.1, 0, 1.02], [0.1, 2.0, -1.75, 2.0], [0.1, 2.0, 1.75, 2.0]]) box(g, w, h, 0.08, 0, x, y, -2.97, { material: gold });
  }
  // façade + portes
  box(g, 0.8, 3.7, 0.2, 0, -2.0, 1.85, 0.05, { material: gold }); box(g, 0.8, 3.7, 0.2, 0, 2.0, 1.85, 0.05, { material: gold });
  box(g, 4.8, 0.5, 0.2, 0, 0, 3.6, 0.05, { material: gold });
  const doorM = mat('#c99a3a', { metal: 0.85, rough: 0.35, smooth: true });
  const doors = [-1, 1].map(s => { const d = new THREE.Group(); g.add(d); box(d, 1.6, 3.3, 0.08, 0, 0, 1.65, 0, { material: doorM }); for (let k = 0; k < 3; k++) box(d, 1.2, 0.05, 0.1, 0, 0, 0.8 + k * 0.9, 0, { material: gold }); d.userData.s = s; return d; });
  // panneau de boutons
  box(g, 0.35, 0.8, 0.06, '#2b2b2b', 1.6, 1.5, -0.08, { metal: 0.5, rough: 0.3 });
  for (let i = 0; i < 6; i++) box(g, 0.08, 0.08, 0.04, '#ffe9a8', 1.55 + (i % 2) * 0.1, 1.25 + Math.floor(i / 2) * 0.2, -0.12, { map: null, emissive: '#ffcc66', ei: 1.2 });
  // affichage d'étage (à l'intérieur, au-dessus des portes)
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const dispM = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.4 });
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), dispM); disp.position.set(0, 3.35, -0.08); disp.rotation.y = Math.PI; g.add(disp);
  box(g, 1.0, 0.42, 0.05, '#1a1a1a', 0, 3.35, -0.04, { map: null });
  const setFloor = (txt, col = '#ffb347') => { x.fillStyle = '#120c06'; x.fillRect(0, 0, 256, 96); x.fillStyle = col; x.font = 'bold 78px Arial Black, Arial'; x.textAlign = 'center'; x.fillText(txt, 128, 78); tex.needsUpdate = true; };
  setFloor(o.floor ?? '0');
  const setDoors = (k) => doors.forEach(d => d.position.set(d.userData.s * (0.8 + k * 1.55), 0, 0.12));
  setDoors(0);
  return { g, doors, setDoors, setFloor, light, ceil, mirror };
}
