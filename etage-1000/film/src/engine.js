// Moteur commun : rendu, matériaux "blocs", ciel, utilitaires d'animation.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };
export const W = 1080, H = 1920;

export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// Étalonnage final : saturation, contraste, vignette légère
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.18 }, contrast: { value: 1.06 }, vig: { value: 0.28 }, tint: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, contrast, vig; uniform vec3 tint; varying vec2 vUv;
  void main(){ vec4 c=texture2D(tDiffuse,vUv); vec3 col=c.rgb;
    float l=dot(col,vec3(0.2126,0.7152,0.0722)); col=mix(vec3(l),col,sat);
    col=(col-0.5)*contrast+0.5; col*=tint;
    vec2 d=vUv-0.5; d.x*=0.5625; col*=1.0-vig*smoothstep(0.25,0.75,length(d)*1.6);
    gl_FragColor=vec4(clamp(col,0.0,1.0),c.a);}`
};

let envTex = null;
export function makeComposer(scene, camera, o = {}) {
  if (!envTex) envTex = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  if (o.env !== false && !scene.environment) { scene.environment = envTex; scene.environmentIntensity = o.envIntensity ?? 0.45; }
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
  const comp = new EffectComposer(renderer, rt);
  comp.addPass(new RenderPass(scene, camera));
  if (o.ao !== false) {
    const ao = new GTAOPass(scene, camera, W, H);
    ao.updateGtaoMaterial({ radius: o.aoRadius ?? 0.6, distanceExponent: 1, thickness: 1, scale: 1 });
    ao.blendIntensity = o.aoIntensity ?? 0.9;
    comp.addPass(ao);
  }
  const b = o.bloom ?? {};
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), b.strength ?? 0.35, b.radius ?? 0.5, b.threshold ?? 0.85);
  comp.addPass(bloom);
  comp.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader);
  if (o.sat) grade.uniforms.sat.value = o.sat;
  if (o.vig !== undefined) grade.uniforms.vig.value = o.vig;
  if (o.tint) grade.uniforms.tint.value.set(...o.tint);
  comp.addPass(grade);
  comp.bloom = bloom; comp.grade = grade;
  return comp;
}

// ---------- Textures procédurales ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function makeBlockTexture(kind = 'block', seed = 1) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'); const R = rng(seed);
  const cells = 8, cs = S / cells;
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
    let v = kind === 'smooth' ? 246 + R() * 6 : 236 + R() * 16;
    x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * cs, j * cs, cs, cs);
  }
  if (kind !== 'smooth') {
    // biseau : bord haut-gauche clair, bas-droite sombre => chaque bloc se lit
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(0, 0, S, 5); x.fillRect(0, 0, 5, S);
    x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(0, S - 6, S, 6); x.fillRect(S - 6, 0, 6, S);
  } else {
    x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, 0, S, 3); x.fillRect(0, 0, 3, S);
    x.fillStyle = 'rgba(0,0,0,0.10)'; x.fillRect(0, S - 4, S, 4); x.fillRect(S - 4, 0, 4, S);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export const TEX = { block: makeBlockTexture('block', 7), smooth: makeBlockTexture('smooth', 3) };

// ---------- Matériaux & blocs ----------
const matCache = new Map();
export function mat(color, o = {}) {
  const key = JSON.stringify([color, o]);
  if (matCache.has(key) && !o.unique) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    map: o.map === null ? null : (o.map ?? (o.smooth ? TEX.smooth : TEX.block)),
    roughness: o.rough ?? 0.75, metalness: o.metal ?? 0,
    emissive: new THREE.Color(o.emissive ?? 0x000000), emissiveIntensity: o.ei ?? 1,
    transparent: !!o.opacity && o.opacity < 1, opacity: o.opacity ?? 1,
  });
  if (o.opacity && o.opacity < 1) m.depthWrite = false;
  matCache.set(key, m); return m;
}

// Boîte dont les UV sont en coordonnées monde (tile = taille d'un bloc)
export function boxGeo(w, h, d, tile = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (tile) {
    const uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
      const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile);
    }
  }
  return g;
}

export function box(parent, w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(boxGeo(w, h, d, o.tile ?? 0), o.material ?? mat(color, o));
  m.position.set(x, y, z);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
  if (parent) parent.add(m);
  return m;
}

// Plusieurs petits cubes identiques (feuillages, confettis, étoiles…)
export function instanced(parent, count, size, color, setter, o = {}) {
  const geo = Array.isArray(size) ? boxGeo(...size) : boxGeo(size, size, size);
  const im = new THREE.InstancedMesh(geo, o.material ?? mat(color, o), count);
  const d = new THREE.Object3D();
  for (let i = 0; i < count; i++) { setter(i, d, im); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
  im.castShadow = o.cast ?? true; im.receiveShadow = o.receive ?? true;
  if (parent) parent.add(im);
  return im;
}

// ---------- Ciel ----------
export function makeSky(scene, o = {}) {
  const top = new THREE.Color(o.top ?? 0x1e74d8), hor = new THREE.Color(o.horizon ?? 0xa9dcff), bot = new THREE.Color(o.bottom ?? 0xdff1ff);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: top }, hor: { value: hor }, bot: { value: bot }, sunDir: { value: new THREE.Vector3(...(o.sunDir ?? [0.3, 0.6, -0.7])).normalize() }, sunCol: { value: new THREE.Color(o.sunColor ?? 0xfff4d6) }, sunSize: { value: o.sunSize ?? 0.9 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }`,
    fragmentShader: `uniform vec3 top,hor,bot,sunCol,sunDir; uniform float sunSize; varying vec3 vDir;
      void main(){ float h=vDir.y; vec3 c = h>0.0 ? mix(hor,top,pow(clamp(h,0.0,1.0),0.55)) : mix(hor,bot,clamp(-h*3.0,0.0,1.0));
        float s=max(dot(normalize(vDir),sunDir),0.0); c+=sunCol*(pow(s,600.0)*sunSize*2.0+pow(s,12.0)*0.25*sunSize);
        gl_FragColor=vec4(c,1.0);} `
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), m);
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  return sky;
}

export function cloud(parent, x, y, z, s = 1, seed = 1, o = {}) {
  const g = new THREE.Group(); const R = rng(seed);
  const m = mat(o.color ?? 0xffffff, { smooth: true, rough: 1, emissive: o.emissive ?? 0xd6e6f5, ei: o.ei ?? 0.8 });
  const n = 5 + Math.floor(R() * 5);
  for (let i = 0; i < n; i++) {
    const w = (3 + R() * 5) * s, h = (1.5 + R() * 2) * s, d = (3 + R() * 4) * s;
    box(g, w, h, d, 0, (R() - 0.5) * 8 * s, (R() * 1.5) * s, (R() - 0.5) * 5 * s, { material: m, cast: o.cast ?? false, receive: false });
  }
  g.position.set(x, y, z); parent.add(g); return g;
}

// ---------- Lumières standard ----------
export function daylight(scene, o = {}) {
  const hemi = new THREE.HemisphereLight(o.skyColor ?? 0xcfe8ff, o.groundColor ?? 0x7a8a5a, o.hemi ?? 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.sunColor ?? 0xfff0d8, o.sun ?? 3.2);
  sun.position.set(...(o.sunPos ?? [25, 45, 18]));
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const e = o.shadowExtent ?? 30; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: o.shadowFar ?? 200 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  scene.add(sun); scene.add(sun.target);
  if (o.target) sun.target.position.set(...o.target);
  return { hemi, sun };
}

// ---------- Animation ----------
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = t => t * t * (3 - 2 * t);
export const ease = {
  linear: t => t, smooth, inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t,
  back: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  elastic: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1,
};
// keys: [[t, valeur(nombre|tableau), easeName?], ...]
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i];
      const k = (ease[e ?? 'inOut'])(clamp((t - t0) / (t1 - t0)));
      return Array.isArray(v0) ? v0.map((a, j) => lerp(a, v1[j], k)) : lerp(v0, v1, k);
    }
  }
  return keys[keys.length - 1][1];
}
// caméra : pos & cible keyframées, + léger tremblé "caméra à l'épaule"
export function camAt(camera, t, posKeys, tgtKeys, o = {}) {
  const p = track(posKeys, t), q = track(tgtKeys, t);
  const sh = o.shake ?? 0.015;
  camera.position.set(p[0] + Math.sin(t * 1.3) * sh, p[1] + Math.sin(t * 1.7 + 1) * sh, p[2] + Math.cos(t * 1.1) * sh);
  camera.lookAt(q[0], q[1], q[2]);
  if (o.fov) { camera.fov = typeof o.fov === 'number' ? o.fov : track(o.fov, t); camera.updateProjectionMatrix(); }
  if (o.roll) camera.rotateZ(typeof o.roll === 'number' ? o.roll : track(o.roll, t));
}
export function rand(seed) { return rng(seed); }

// Lumière d'appoint attachée à la caméra (éclaire les visages sans ombre)
export function camFill(scene, camera, intensity = 0.9, color = '#fff4e8') {
  scene.add(camera);
  const l = new THREE.DirectionalLight(color, intensity); l.position.set(0.6, 0.8, 1); camera.add(l);
  const tg = new THREE.Object3D(); tg.position.set(0, 0, -5); camera.add(tg); l.target = tg;
  return l;
}

// Cadre la caméra sur une tête (dist devant le visage, décalages dx/dy, cible légèrement décalée)
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
export function frameHead(camera, head, o = {}) {
  head.getWorldPosition(_v1); head.getWorldDirection(_v2);
  _v3.set(0, 1, 0).cross(_v2).normalize(); // vecteur "côté"
  camera.position.copy(_v1).addScaledVector(_v2, o.dist ?? 2).addScaledVector(_v3, o.side ?? 0).add(new THREE.Vector3(0, o.dy ?? 0, 0));
  camera.lookAt(_v1.x, _v1.y + (o.ty ?? 0), _v1.z);
  if (o.fov) { camera.fov = o.fov; camera.updateProjectionMatrix(); }
  if (o.shake) { camera.position.x += Math.sin(o.t * 60) * o.shake; camera.position.y += Math.cos(o.t * 53) * o.shake; }
}
