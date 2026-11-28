import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ================= basics ================= */
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let seed = 7; const srnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const CHAPTER = (() => { const m = location.hash.match(/ch(\d)/); return m ? +m[1] : 1; })();

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const FOG = new THREE.Color(CHAPTER === 2 ? 0x241430 : 0x0a1128);
scene.background = FOG;
scene.fog = new THREE.FogExp2(FOG, CHAPTER === 2 ? 0.026 : 0.024);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 600);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.75, 0.55, 0.82));
composer.addPass(new OutputPass());
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); });

/* ================= procedural textures ================= */
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
function star8(g, cx, cy, r, ri) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, rr = i % 2 ? ri : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); }
function zelligeDraw(cols) {
  return (g, s) => {
    g.fillStyle = cols[0]; g.fillRect(0, 0, s, s); g.lineWidth = s / 64; g.strokeStyle = cols[4];
    for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) { star8(g, x, y, s * .36, s * .27); g.fillStyle = cols[1]; g.fill(); g.stroke(); star8(g, x, y, s * .15, s * .11); g.fillStyle = cols[3]; g.fill(); g.stroke(); }
    star8(g, s / 2, s / 2, s * .36, s * .27); g.fillStyle = cols[2]; g.fill(); g.stroke(); star8(g, s / 2, s / 2, s * .15, s * .11); g.fillStyle = cols[3]; g.fill(); g.stroke();
    for (const [x, y] of [[s / 2, 0], [0, s / 2], [s, s / 2], [s / 2, s]]) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = cols[4]; g.fillRect(-s * .06, -s * .06, s * .12, s * .12); g.restore(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .06})`; g.fillRect(Math.random() * s, Math.random() * s, 2, 2); }
  };
}
const ZELLIGE = canvasTex(256, 256, zelligeDraw(['#0d3a40', '#1f7a5a', '#1d4e89', '#e8c15a', '#efe6d2']));
const ZELLIGE_BLUE = canvasTex(256, 256, zelligeDraw(['#0b2350', '#1d4e89', '#3a7bd5', '#e8c15a', '#f2efe6']));
const ZELLIGE_FLOOR = canvasTex(256, 256, zelligeDraw(['#e9e2d0', '#1f7a5a', '#b8452e', '#e8c15a', '#2a2a2a']), [20, 20]);
function plasterTex(base, dark) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const r = rnd(10, 70); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(${Math.random() < .5 ? '255,240,210' : dark},${rnd(.05, .14)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(rnd(0, w), rnd(0, h)); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${dark},${rnd(.08, .2)})`; g.lineWidth = rnd(1, 3); g.beginPath(); let x = rnd(0, w), y = rnd(0, h * .6); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += rnd(-6, 6); y += rnd(6, 20); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .08})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  });
}
const PLASTER = [plasterTex('#a8825a', '60,35,15'), plasterTex('#c2a37a', '70,45,20'), plasterTex('#8e5a3c', '50,20,10'), plasterTex('#d6c6a8', '90,70,40')];
const COBBLE = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#1b1612'; g.fillRect(0, 0, w, h); const n = 10;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const x = (c + (r % 2) * .5) * w / n, y = r * h / n, sw = w / n - 5, sh = h / n - 5, v = 70 + Math.random() * 50;
    g.fillStyle = `rgb(${v + 10},${v},${v - 12})`; g.beginPath(); g.ellipse(x + sw / 2 + rnd(-2, 2), y + sh / 2 + rnd(-2, 2), sw / 2, sh / 2, rnd(-.3, .3), 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.ellipse(x + sw / 2 - 6, y + sh / 2 - 6, sw / 4, sh / 5, 0, 0, 7); g.fill();
  }
}, [22, 100]);
const WOOD = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#3e2414'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 32) { g.fillStyle = `rgb(${60 + rnd(0, 25)},${36 + rnd(0, 15)},20)`; g.fillRect(x + 1, 0, 30, h); for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(x + rnd(2, 30), 0); g.lineTo(x + rnd(2, 30), h); g.stroke(); } }
  g.fillStyle = '#c9a24a'; for (let y = 30; y < h; y += 46) for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  g.strokeStyle = '#1a0e06'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
});
const LATTICE = canvasTex(256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * .7); gr.addColorStop(0, '#ffb35a'); gr.addColorStop(1, '#6a2a08'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1a0e06'; g.lineWidth = 9; for (let y = 0; y <= h; y += 64) for (let x = 0; x <= w; x += 64) { star8(g, x, y, 30, 22); g.stroke(); }
  g.lineWidth = 14; g.strokeRect(0, 0, w, h);
});
const DOT = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const STARTEX = canvasTex(512, 512, (g, w) => {
  g.translate(w / 2, w / 2); g.strokeStyle = '#ffd36b'; g.shadowColor = '#ffcf4a'; g.shadowBlur = 25;
  g.lineWidth = 14; star8(g, 0, 0, 240, 180); g.stroke(); g.lineWidth = 8; star8(g, 0, 0, 150, 112); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 245, 0, 7); g.stroke(); g.lineWidth = 4; star8(g, 0, 0, 60, 45); g.stroke();
});
const CURSETEX = canvasTex(256, 256, (g, w) => {
  g.translate(w / 2, w / 2); g.strokeStyle = '#c04aff'; g.shadowColor = '#a020ff'; g.shadowBlur = 18; g.lineWidth = 7;
  g.beginPath(); g.arc(0, 0, 118, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.moveTo(Math.cos(a) * 110, Math.sin(a) * 110); g.lineTo(Math.cos(a + 2.1) * 110, Math.sin(a + 2.1) * 110); } g.stroke();
  g.font = 'bold 34px serif'; g.fillStyle = '#d070ff'; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.fillText('ꕥ', -12, -78); g.restore(); }
});
const SIGIL = canvasTex(128, 192, (g, w, h) => {
  g.fillStyle = '#d9c9a0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a1a7a'; g.lineWidth = 3;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(14, 30 + i * 24); for (let x = 14; x < w - 14; x += 10) g.lineTo(x, 30 + i * 24 + rnd(-6, 6)); g.stroke(); }
  g.strokeRect(20, 60, w - 40, 70); g.beginPath(); g.moveTo(20, 60); g.lineTo(w - 20, 130); g.moveTo(w - 20, 60); g.lineTo(20, 130); g.stroke();
});
const carpetTex = (c1, c2, c3) => canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = c1; g.fillRect(0, 0, w, h); g.strokeStyle = c2; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = c3; for (let y = 40; y < h - 30; y += 44) { g.beginPath(); g.moveTo(w / 2, y - 18); g.lineTo(w / 2 + 24, y); g.lineTo(w / 2, y + 18); g.lineTo(w / 2 - 24, y); g.fill(); }
  g.fillStyle = c2; for (let x = 10; x < w; x += 8) { g.fillRect(x, 0, 3, 6); g.fillRect(x, h - 6, 3, 6); }
});
const CARPETS = [carpetTex('#8a1f1f', '#e8c15a', '#1d3a6a'), carpetTex('#1d3a6a', '#e9e2d0', '#b8452e'), carpetTex('#5a2a6a', '#e8c15a', '#1f7a5a'), carpetTex('#b8452e', '#2a1a10', '#e8c15a')];

/* ================= materials ================= */
const M = {
  plaster: PLASTER.map(t => new THREE.MeshStandardMaterial({ map: t, roughness: .95 })),
  zellige: new THREE.MeshStandardMaterial({ map: ZELLIGE, roughness: .25, metalness: .05 }),
  zblue: new THREE.MeshStandardMaterial({ map: ZELLIGE_BLUE, roughness: .25, metalness: .05 }),
  cobble: new THREE.MeshStandardMaterial({ map: COBBLE, roughness: .85 }),
  wood: new THREE.MeshStandardMaterial({ map: WOOD, roughness: .8 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x0c0806, roughness: 1 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb08a3a, metalness: .8, roughness: .35 }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xffb35a, emissive: 0xff9a3a, emissiveIntensity: 3.2 }),
  lattice: new THREE.MeshStandardMaterial({ map: LATTICE, emissive: 0xffffff, emissiveMap: LATTICE, emissiveIntensity: .55, roughness: .9 }),
  green: new THREE.MeshStandardMaterial({ color: 0x1f6a4a, roughness: .4 }),
  sigil: new THREE.MeshStandardMaterial({ map: SIGIL, emissive: 0x9030ff, emissiveIntensity: 1.6, side: THREE.DoubleSide }),
};

/* ================= sky & lights ================= */
{
  const n = 1800, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * .45; p[i * 3] = Math.cos(th) * Math.sin(ph) * 400; p[i * 3 + 1] = Math.cos(ph) * 400; p[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * 400; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: 0xdfe6ff, fog: false, transparent: true, opacity: CHAPTER === 2 ? .5 : .9 })));
  const moonTex = canvasTex(256, 256, (g, w) => { const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(.38, '#f4ecd0'); gr.addColorStop(.42, 'rgba(200,210,255,.35)'); gr.addColorStop(1, 'rgba(120,140,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false, color: CHAPTER === 2 ? 0xffc8d8 : 0xffffff }));
  moon.position.set(-120, 170, -330); moon.scale.set(70, 70, 1); scene.add(moon);
}
scene.add(new THREE.HemisphereLight(CHAPTER === 2 ? 0x8a5a9a : 0x5a6aaa, 0x3a2410, .9));
const moonLight = new THREE.DirectionalLight(CHAPTER === 2 ? 0xd8a0ff : 0x9db4ff, .75);
moonLight.castShadow = true; moonLight.shadow.mapSize.set(1024, 1024);
Object.assign(moonLight.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 150 }); moonLight.shadow.bias = -0.0006;
scene.add(moonLight, moonLight.target);
const heroLight = new THREE.PointLight(0xffd2a0, 7, 11, 1.4); scene.add(heroLight);

/* ================= level ================= */
const colliders = [];
const lanternSpots = [];
let LEVEL_END = -236, ZONES = [];
function widthAt(z) {
  for (const zn of ZONES) if (z <= zn.z && z >= zn.z - zn.len) return zn.w;
  if (z < LEVEL_END + 30) return 14;
  return 6.5 + Math.sin(z * .13) * .8 + (Math.abs(z % 37) < 4 ? 1.5 : 0);
}
function box(w, h, d, mat, x, y, z, cast = true, recv = true) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; scene.add(m); return m; }
function archShape(w, h) { const R = w * .55, cy = h - R, s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, cy - .2287 * w); s.absarc(0, cy, R, 3.57, -0.43, true); s.lineTo(w / 2, 0); s.closePath(); return s; }
function uvNormalize(geo) { geo.computeBoundingBox(); const b = geo.boundingBox, uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - b.min.x) / (b.max.x - b.min.x), (pos.getY(i) - b.min.y) / (b.max.y - b.min.y)); uv.needsUpdate = true; return geo; }
function addDoor(x, z, side, w = 1.7, h = 2.8) {
  const g = new THREE.Group();
  const door = new THREE.Mesh(uvNormalize(new THREE.ShapeGeometry(archShape(w, h))), M.wood); door.receiveShadow = true;
  const outer = archShape(w + .6, h + .45); outer.holes.push(archShape(w, h));
  const tex = ZELLIGE.clone(); tex.repeat.set(2.5, 2.5); tex.needsUpdate = true;
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: .12, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: tex, roughness: .3 }));
  frame.position.z = -.06; g.add(door, frame); g.position.set(x, 0, z); g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(g); return g;
}
function addWindow(x, y, z, side) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.3), M.lattice); m.position.set(x, y, z); m.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(m); box(.25, .1, 1.2, M.brass, x - side * .1, y - .7, z, false); }
function addLantern(x, y, z, side, colorHex) {
  const g = new THREE.Group();
  const mat = colorHex ? new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 3 }) : M.lamp;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(.7, .05, .05), M.brass); arm.position.set(-side * .35, .3, 0);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.16, .12, .42, 8), mat); body.position.set(-side * .7, 0, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(.2, .22, 8), M.brass); cap.position.set(-side * .7, .32, 0);
  g.add(arm, body, cap); g.position.set(x, y, z); scene.add(g);
  lanternSpots.push({ p: new THREE.Vector3(x - side * .7, y - .1, z), ph: Math.random() * 10, c: colorHex || 0xff9a45 });
}
const LPOOL = Array.from({ length: 8 }, () => { const L = new THREE.PointLight(0xff9a45, 0, 14, 1.7); scene.add(L); return L; });
let lpT = 0;
function updLanternPool(dt, t) {
  lpT -= dt;
  if (lpT <= 0) { lpT = .3; const pp = P.pos; const near = lanternSpots.slice().sort((a, b) => a.p.distanceToSquared(pp) - b.p.distanceToSquared(pp)).slice(0, LPOOL.length); LPOOL.forEach((L, i) => { L.userData.s = near[i]; if (near[i]) { L.position.copy(near[i].p); L.color.setHex(near[i].c); } }); }
  for (const L of LPOOL) { const s = L.userData.s; L.intensity = s ? 11 * (.82 + .18 * Math.sin(t * 9 + s.ph) * Math.sin(t * 3.3 + s.ph)) : 0; }
}
function buildAlley(decorate) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 290), M.cobble); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -125); ground.receiveShadow = true; scene.add(ground);
  const CH = 4;
  for (let z = 12; z > LEVEL_END; z -= CH) {
    const zc = z - CH / 2, w = widthAt(zc), ci = Math.round((12 - z) / CH);
    for (const side of [-1, 1]) {
      const h = 6 + srnd() * 7, inner = side * w / 2, mat = M.plaster[Math.floor(srnd() * 4)], depth = 18;
      box(depth, h, CH + .02, mat, inner + side * depth / 2, h / 2, zc);
      colliders.push({ minX: Math.min(inner, inner + side * depth), maxX: Math.max(inner, inner + side * depth), minZ: z - CH, maxZ: z });
      const zb = new THREE.Mesh(new THREE.PlaneGeometry(CH, 1.15), M.zellige); zb.position.set(inner - side * .02, .58, zc); zb.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; zb.receiveShadow = true; scene.add(zb);
      zb.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? v * 1.15 : v * CH; });
      box(.35, .25, CH, M.dark, inner - side * .1, h - .1, zc, false);
      decorate(inner, zc, side, ci, w);
    }
  }
  box(40, 14, 2, M.plaster[2], 0, 7, 13); colliders.push({ minX: -20, maxX: 20, minZ: 12, maxZ: 14 });
}
function fesDecor(inner, zc, side, ci, w) {
  const r = srnd();
  if (r < .28 && Math.abs(zc) > 4) addDoor(inner - side * .01, zc, side); else if (r < .55) addWindow(inner - side * .015, 3.4 + srnd() * 1.5, zc, side);
  if (ci % 2 === 0 && side === (ci % 4 === 0 ? 1 : -1)) addLantern(inner - side * .05, 3.1, zc, side);
  if (side === 1 && Math.abs(zc % 44) < 2.1 && w < 9 && zc < -8) box(w + .2, 2.2, 4, M.plaster[1], 0, 6.2, zc);
}
const SPICE = [0xd9561a, 0xb8241a, 0xe8b31a, 0x6a8a1a, 0x8a4a1a, 0xc8a070];
function soukDecor(inner, zc, side, ci, w) {
  const r = srnd();
  const inZone = ZONES.some(zn => zc <= zn.z && zc >= zn.z - zn.len);
  if (!inZone && r < .55) { // market stall
    const sx = inner - side * .55;
    box(1.1, .9, 3.2, M.wood, sx, .45, zc);
    for (let k = 0; k < 4; k++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(.2, .42, 10), new THREE.MeshStandardMaterial({ color: SPICE[Math.floor(srnd() * SPICE.length)], roughness: 1 })); cone.position.set(sx + rnd(-.25, .25), 1.11, zc - 1.2 + k * .8); cone.castShadow = true; scene.add(cone); }
    colliders.push({ minX: Math.min(sx - .55, sx + .55), maxX: Math.max(sx - .55, sx + .55), minZ: zc - 1.6, maxZ: zc + 1.6 });
  } else if (r < .8) {
    const cp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), new THREE.MeshStandardMaterial({ map: CARPETS[Math.floor(srnd() * 4)], roughness: 1, side: THREE.DoubleSide }));
    cp.position.set(inner - side * .03, 2.6, zc); cp.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(cp);
  } else if (Math.abs(zc) > 4) addDoor(inner - side * .01, zc, side);
  if (side === 1 && ci % 3 === 0 && w < 10) { // cloth awning
    const col = [0x8a1f1f, 0x1d3a6a, 0x1f6a4a, 0xb8452e, 0x5a2a6a][ci % 5];
    const g = new THREE.PlaneGeometry(w, 3.6, 8, 1); const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, -Math.cos(pos.getX(i) / w * Math.PI) * .45);
    const aw = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: .93 }));
    aw.rotation.x = Math.PI / 2; aw.position.set(0, 4.4, zc); aw.castShadow = true; scene.add(aw);
  }
  if (ci % 2 === 0 && side === (ci % 4 === 0 ? 1 : -1)) addLantern(inner - side * .05, 3.3, zc, side, [0xff9a45, 0x40a0ff, 0x40ff90, 0xff4060, 0xffd040][ci % 5]);
}
function minaret(x, z) {
  box(7, 44, 7, M.plaster[3], x, 22, z, false, false);
  const zt = ZELLIGE.clone(); zt.repeat.set(4, 1); zt.needsUpdate = true;
  box(7.2, 3, 7.2, new THREE.MeshStandardMaterial({ map: zt, emissive: 0x0a2a1a, roughness: .3 }), x, 40, z, false, false);
  box(3, 7, 3, M.plaster[3], x, 47.5, z, false, false); box(3.4, .6, 3.4, M.green, x, 51.3, z, false, false);
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.7 - i * .15, 12, 8), new THREE.MeshStandardMaterial({ color: 0xe8c15a, emissive: 0x6a4a10, metalness: .9, roughness: .3 })); s.position.set(x, 52.5 + i * 1.3, z); scene.add(s); }
}
function fountain(x, z) {
  const tex = ZELLIGE.clone(); tex.repeat.set(3, .5); tex.needsUpdate = true;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, .7, 8), new THREE.MeshStandardMaterial({ map: tex, roughness: .3 })); base.position.set(x, .35, z); base.castShadow = base.receiveShadow = true; scene.add(base);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, .05, 8), new THREE.MeshStandardMaterial({ color: 0x163a5a, roughness: .05, metalness: .3, emissive: 0x081830 })); water.position.set(x, .66, z); scene.add(water);
  colliders.push({ minX: x - 2.3, maxX: x + 2.3, minZ: z - 2.3, maxZ: z + 2.3 });
}
function orangeTree(x, z) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(.12, .18, 2, 6), M.wood); t.position.set(x, 1, z); t.castShadow = true; scene.add(t);
  const c = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1f4a26, roughness: .9 })); c.position.set(x, 2.6, z); c.castShadow = true; scene.add(c);
  for (let i = 0; i < 8; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(.09, 6, 6), new THREE.MeshStandardMaterial({ color: 0xff8a1a, emissive: 0x401800 })); const a = Math.random() * 7, b = Math.random() * 3; o.position.set(x + Math.cos(a) * Math.sin(b) * 1.05, 2.6 + Math.cos(b) * 1.05, z + Math.sin(a) * Math.sin(b) * 1.05); scene.add(o); }
  colliders.push({ minX: x - .35, maxX: x + .35, minZ: z - .35, maxZ: z + .35 });
}
let gateGlow;
function buildGate() {
  const z = LEVEL_END + 2, W = 14, H = 15, outer = new THREE.Shape();
  outer.moveTo(-W / 2, 0); outer.lineTo(W / 2, 0); outer.lineTo(W / 2, H); outer.lineTo(-W / 2, H); outer.closePath();
  for (const ox of [-4.2, 0, 4.2]) outer.holes.push(new THREE.Path(archShape(ox === 0 ? 4 : 2.2, ox === 0 ? 7.5 : 4.8).getPoints().map(v => new THREE.Vector2(v.x + ox, v.y))));
  const tex = ZELLIGE_BLUE.clone(); tex.repeat.set(.6, .6); tex.needsUpdate = true;
  const facade = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 1.2, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: tex, roughness: .25, emissive: 0x061a3a, emissiveIntensity: .6 }));
  facade.position.set(0, 0, z); facade.castShadow = facade.receiveShadow = true; scene.add(facade);
  for (let i = -6; i <= 6; i += 1.5) box(.9, 1, 1.4, M.zblue, i, H + .5, z + .6);
  gateGlow = new THREE.Mesh(uvNormalize(new THREE.ShapeGeometry(archShape(4, 7.5))), new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: .55 }));
  gateGlow.position.set(0, 0, z + .2); scene.add(gateGlow);
  colliders.push({ minX: -20, maxX: 20, minZ: z - 3, maxZ: z + .2 });
  addLantern(-2.6, 6, z + 1.4, -1); addLantern(2.6, 6, z + 1.4, 1);
}
function buildRiad(z0) { // boss courtyard
  const L = 30, W = 22, zc = z0 - L / 2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshStandardMaterial({ map: ZELLIGE_FLOOR, roughness: .3 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, .02, zc); floor.receiveShadow = true;
  ZELLIGE_FLOOR.repeat.set(W / 1.2, L / 1.2); scene.add(floor);
  for (const side of [-1, 1]) for (let k = 0; k < 6; k++) {
    const z = z0 - 2.5 - k * 5, x = side * (W / 2 - 1.5);
    box(.6, 5, .6, M.plaster[3], x, 2.5, z); colliders.push({ minX: x - .3, maxX: x + .3, minZ: z - .3, maxZ: z + .3 });
    if (k < 5) { const a = new THREE.Mesh(new THREE.TorusGeometry(2.2, .18, 6, 16, Math.PI), M.plaster[3]); a.rotation.y = Math.PI / 2; a.position.set(x, 4.6, z - 2.5); scene.add(a); }
  }
  fountain(0, zc); orangeTree(-5, zc + 7); orangeTree(5, zc + 7); orangeTree(-5, zc - 7); orangeTree(5, zc - 7);
  const back = box(W + 4, 16, 2, M.plaster[2], 0, 8, z0 - L - 1); colliders.push({ minX: -20, maxX: 20, minZ: z0 - L - 2, maxZ: z0 - L });
  const dr = addDoor(0, z0 - L + .02, 1, 3, 4.6); dr.rotation.y = 0;
  addLantern(-3, 4.5, z0 - L + .5, -1, 0xb040ff); addLantern(3, 4.5, z0 - L + .5, 1, 0xb040ff);
}

/* ================= particles & fx ================= */
const PN = 1800, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN), pMax = new Float32Array(PN), pBase = new Float32Array(PN * 3), pGrav = new Float32Array(PN);
let pIdx = 0; const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pMesh = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .16, map: DOT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pMesh.frustumCulled = false; scene.add(pMesh);
for (let i = 0; i < PN; i++) pPos[i * 3 + 1] = -999;
function burst(pos, n, color, spd = 4, up = 1, life = .8, grav = -6) {
  const c = new THREE.Color(color);
  for (let k = 0; k < n; k++) { const i = pIdx = (pIdx + 1) % PN, a = Math.random() * Math.PI * 2, e = rnd(-.3, 1), v = rnd(.3, 1) * spd; pPos.set([pos.x, pos.y, pos.z], i * 3); pVel.set([Math.cos(a) * v * Math.cos(e), Math.sin(e) * v + up, Math.sin(a) * v * Math.cos(e)], i * 3); pBase.set([c.r, c.g, c.b], i * 3); pLife[i] = pMax[i] = rnd(life * .5, life); pGrav[i] = grav; }
}
function updParticles(dt) {
  for (let i = 0; i < PN; i++) { if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue; } pLife[i] -= dt; pVel[i * 3 + 1] += pGrav[i] * dt; pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; const f = Math.max(0, pLife[i] / pMax[i]); pCol[i * 3] = pBase[i * 3] * f; pCol[i * 3 + 1] = pBase[i * 3 + 1] * f; pCol[i * 3 + 2] = pBase[i * 3 + 2] * f; }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}
const novas = [];
function nova(pos, big = 1, color = 0xffd36b, tex = STARTEX) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color })); m.rotation.x = -Math.PI / 2; m.position.set(pos.x, .08, pos.z); scene.add(m);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.6, 1.2, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); col.position.set(pos.x, 4.5, pos.z); scene.add(col);
  const L = new THREE.PointLight(color, 40, 22, 1.5); L.position.set(pos.x, 2, pos.z); scene.add(L); novas.push({ m, col, L, t: 0, big });
}
function updNovas(dt) {
  for (const n of novas) { n.t += dt; const k = n.t / 1.1, s = 1 + k * 13 * n.big; n.m.scale.set(s, s, 1); n.m.rotation.z += dt * 1.5; n.m.material.opacity = 1 - k; n.col.material.opacity = .5 * (1 - k); n.col.scale.set(1 + k * 2, 1, 1 + k * 2); n.L.intensity = 40 * (1 - k); if (k >= 1) { scene.remove(n.m, n.col, n.L); n.dead = true; } }
  for (let i = novas.length - 1; i >= 0; i--) if (novas[i].dead) novas.splice(i, 1);
}
// witch projectiles & curse circles
const orbs = [], curses = [];
const orbGeo = new THREE.SphereGeometry(.28, 12, 10), orbMat = new THREE.MeshBasicMaterial({ color: 0xc060ff });
function spawnOrb(from, dir) { const m = new THREE.Mesh(orbGeo, orbMat); m.position.copy(from); scene.add(m); const L = new THREE.PointLight(0xa040ff, 4, 5, 2); m.add(L); orbs.push({ m, v: dir.clone().multiplyScalar(7.5), t: 0 }); }
function spawnCurse(x, z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: CURSETEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xd080ff })); m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); scene.add(m); curses.push({ m, t: 0 }); }
function updWitchFx(dt) {
  for (const o of orbs) {
    o.t += dt; const to = P.pos.clone().setY(1.2).sub(o.m.position).normalize(); o.v.lerp(to.multiplyScalar(7.5), dt * .9); o.m.position.addScaledVector(o.v, dt);
    if (Math.random() < .5) burst(o.m.position, 1, 0x9030ff, .3, 0, .5, 0);
    if (o.m.position.distanceTo(P.pos.clone().setY(1.2)) < .8) { hurtPlayer(13, o.m.position); o.dead = true; burst(o.m.position, 20, 0xc060ff, 3, 1, .6); }
    if (P.act && P.act.name === 'slash' && P.act.t > P.act.hitAt * .7 && P.act.t < P.act.hitAt * 1.5 && o.m.position.distanceTo(P.pos) < 2.6) { o.dead = true; burst(o.m.position, 20, 0xffd36b, 4, 1, .5); SFX.hit(); }
    if (o.t > 6) o.dead = true;
  }
  for (const c of curses) { c.t += dt; c.m.rotation.z += dt * 2; c.m.material.opacity = c.t < 1.2 ? .35 + .3 * Math.sin(c.t * 20) : 1 - (c.t - 1.2) * 3; if (!c.hit && c.t >= 1.2) { c.hit = true; burst(c.m.position.clone().setY(.3), 30, 0xb040ff, 4, 3, .8); SFX.boom(); if (P.pos.distanceTo(c.m.position) < 2.2) hurtPlayer(18, c.m.position); } if (c.t > 1.55) c.dead = true; }
  for (const a of [orbs, curses]) for (let i = a.length - 1; i >= 0; i--) if (a[i].dead) { scene.remove(a[i].m); a.splice(i, 1); }
}

/* ================= audio ================= */
let AC = null, master, nbuf, mood = 'calm', musOn = true;
function initAudio() {
  if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = .5; master.connect(AC.destination);
  nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const o = AC.createOscillator(), lp = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 73.4; lp.type = 'lowpass'; lp.frequency.value = 220; g.gain.value = .045; o.connect(lp); lp.connect(g); g.connect(master); o.start();
  let next = AC.currentTime + .1, step = 0;
  setInterval(() => { while (next < AC.currentTime + .25) { if (musOn) playStep(step, next); next += mood === 'fight' ? .17 : mood === 'hal' || mood === 'boss' ? .13 : .3; step++; } }, 40);
}
function env(g, T, a, v, d) { g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v, T + a); g.gain.exponentialRampToValueAtTime(.0001, T + a + d); }
function tone(f, d, type = 'triangle', v = .15, T = 0, f2) { if (!AC) return; T = T || AC.currentTime; const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + d); env(g, T, .005, v, d); o.connect(g); g.connect(master); o.start(T); o.stop(T + d + .05); }
function noise(d, v = .2, f = 1200, type = 'bandpass', T = 0) { if (!AC) return; T = T || AC.currentTime; const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = nbuf; fl.type = type; fl.frequency.value = f; env(g, T, .003, v, d); s.connect(fl); fl.connect(g); g.connect(master); s.start(T); s.stop(T + d + .05); }
function ney(f, T, d, v = .055) { const o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(); o.type = 'sine'; o.frequency.value = f; l.frequency.value = 5; lg.gain.value = f * .012; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v, T + .12); g.gain.exponentialRampToValueAtTime(.0001, T + d); o.connect(g); g.connect(master); o.start(T); l.start(T); o.stop(T + d + .1); l.stop(T + d + .1); }
function pluck(f, T, v) { const o = AC.createOscillator(), fl = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.setValueAtTime(1800, T); fl.frequency.exponentialRampToValueAtTime(180, T + .3); env(g, T, .004, v, .35); o.connect(fl); fl.connect(g); g.connect(master); o.start(T); o.stop(T + .45); }
const HJ = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16]; let mel = 3;
function playStep(s, T) {
  const b = s % 8;
  if (mood === 'calm') { if (s % 3 === 0 && Math.random() < .55) { mel = clamp(mel + Math.floor(rnd(-2, 3)), 0, 9); ney(293.7 * Math.pow(2, HJ[mel] / 12), T, rnd(.9, 1.8)); } if (b === 0) pluck(73.4, T, .07); return; }
  if (b === 0 || b === 4) tone(105, .25, 'sine', .3, T, 45);
  if (b === 1 || b === 3 || b === 6) noise(.06, .12, 3200, 'highpass', T);
  if (b % 2 === 1) { noise(.03, .09, 6000, 'highpass', T); noise(.03, .07, 6000, 'highpass', T + .05); }
  if (b % 2 === 0) pluck(73.4 * Math.pow(2, HJ[[0, 0, 4, 0, 5, 4, 1, 0][b]] / 12), T, .12);
  if (mood === 'boss' && b === 7) tone(55, .4, 'sawtooth', .08, T, 52);
  if (s % 4 === 0 && Math.random() < .5) { mel = clamp(mel + Math.floor(rnd(-2, 3)), 0, 9); ney(293.7 * Math.pow(2, HJ[mel] / 12), T, .5, .04); }
}
const SFX = {
  swing: () => noise(.14, .22, 1800), hit: () => { tone(160, .14, 'square', .1, 0, 60); noise(.1, .3, 700); }, hurt: () => tone(140, .3, 'sawtooth', .14, 0, 55),
  spell: () => { [0, 4, 7, 12, 16].forEach((n, i) => tone(293.7 * Math.pow(2, n / 12), .6, 'triangle', .1, AC && AC.currentTime + i * .06)); noise(.8, .2, 400, 'lowpass'); },
  boom: () => { noise(.5, .45, 160, 'lowpass'); tone(55, .5, 'sine', .35, 0, 30); }, heal: () => [0, 5, 7, 12].forEach((n, i) => tone(392 * Math.pow(2, n / 12), .8, 'sine', .08, AC && AC.currentTime + i * .1)),
  rise: () => { tone(80, 1.2, 'sawtooth', .06, 0, 200); noise(1, .1, 300, 'lowpass'); }, dash: () => noise(.25, .2, 600),
  free: () => [0, 4, 7, 11, 14].forEach((n, i) => tone(523 * Math.pow(2, n / 12), .9, 'sine', .07, AC && AC.currentTime + i * .08)),
  witch: () => { tone(600, 1, 'sawtooth', .05, 0, 150); tone(900, .8, 'sine', .04, 0, 220); }, burn: () => { noise(1.2, .25, 900); tone(220, .8, 'triangle', .06, 0, 440); },
};

/* ================= characters ================= */
const loader = new GLTFLoader();
const ANIM = { idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', slash: 'slash', kick: 'front_kick', spell: 'cast_a_spell', hit: 'hit_to_body', dive: 'dive', bow: 'bow', defeat: 'defeat', cry: 'cry', hug: 'hug', greet: 'greet', frightened: 'frightened', clap: 'clap', angry: 'angry' };
const MODELS = { hero: 'models/web/lbohali.json', merc: 'models/web/merc.json', witch: 'models/web/witch.json', woman: 'models/web/woman.json', man: 'models/web/man.json' };
const LIB = {};
let loadErr = '';
const xhrText = url => new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open('GET', url); x.onload = () => x.status >= 200 && x.status < 300 ? res(x.responseText) : rej(new Error(url + ' ' + x.status)); x.onerror = () => rej(new Error(url + ' (xhr)')); x.send(); });
async function getText(url) {
  let last;
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, { cache: i ? 'reload' : 'default' }); if (!r.ok) throw new Error(url + ' ' + r.status); return await r.text(); }
    catch (e) { last = e; await new Promise(r => setTimeout(r, 600 * (i + 1))); }
  }
  try { return await xhrText(url); } catch (e) { throw new Error(url.split('/').pop() + ': ' + (last && last.message) + ' / ' + e.message); }
}
async function fetchGlb(url) {
  const base = url.slice(0, url.lastIndexOf('/') + 1);
  const json = JSON.parse(await getText(url));
  const s = atob((await getText(url.replace('.json', '.b64.txt'))).trim());
  const bin = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bin[i] = s.charCodeAt(i);
  json.buffers = [{ byteLength: bin.length }];
  let js = new TextEncoder().encode(JSON.stringify(json)); const jp = (4 - js.length % 4) % 4, bp = (4 - bin.length % 4) % 4;
  const total = 12 + 8 + js.length + jp + 8 + bin.length + bp, out = new ArrayBuffer(total), dv = new DataView(out), u8 = new Uint8Array(out);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, js.length + jp, true); dv.setUint32(16, 0x4E4F534A, true); u8.set(js, 20); u8.fill(0x20, 20 + js.length, 20 + js.length + jp);
  let o = 20 + js.length + jp; dv.setUint32(o, bin.length + bp, true); dv.setUint32(o + 4, 0x004E4942, true); u8.set(bin, o + 8);
  return { buf: out, base };
}
function shrinkTextures(root, max) {
  const done = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const k of ['map', 'normalMap', 'metalnessMap', 'roughnessMap', 'emissiveMap']) {
      const t = o.material[k]; const img = t && t.image; if (!img || !img.width || img.width <= max) continue;
      if (!done.has(img)) { const c = document.createElement('canvas'); c.width = c.height = max; c.getContext('2d').drawImage(img, 0, 0, max, max); done.set(img, c); }
      t.image = done.get(img); t.needsUpdate = true;
    }
  });
}
function loadModel(key) {
  return new Promise(res => fetchGlb(MODELS[key]).then(({ buf, base }) => loader.parse(buf, base, g => {
    const clips = {}; for (const c of g.animations) for (const k in ANIM) if (c.name.toLowerCase().startsWith(ANIM[k]) && !clips[k]) clips[k] = c;
    g.scene.updateMatrixWorld(true); const hb = g.scene.getObjectByName('mixamorigHead') || g.scene.getObjectByName('mixamorig:Head');
    let scale = 1; if (hb) { const hp = new THREE.Vector3(); hb.getWorldPosition(hp); scale = 1.66 / hp.y; } else { const b = new THREE.Box3().setFromObject(g.scene); scale = 1.82 / (b.max.y - b.min.y); }
    if (('ontouchstart' in window) || navigator.maxTouchPoints > 0) shrinkTextures(g.scene, 1024);
    LIB[key] = { scene: g.scene, clips, scale }; res(true);
  }, e => { loadErr = key + ': ' + (e && e.message || e); res(false); })).catch(e => { loadErr = key + ': ' + (e && e.message || e); res(false); }));
}
function makeChar(key, opts = {}) {
  const lib = LIB[key] || LIB.hero; const root = SkeletonUtils.clone(lib.scene);
  const holder = new THREE.Group(); root.scale.setScalar(lib.scale * (opts.scale || 1)); holder.add(root); scene.add(holder);
  const mixer = new THREE.AnimationMixer(root), acts = {}; for (const k in lib.clips) acts[k] = mixer.clipAction(lib.clips[k]);
  const mats = [];
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (opts.shadow) o.material = opts.shadow; else { o.material = o.material.clone(); mats.push(o.material); } } });
  const ch = { key, root, holder, mixer, acts, mats, cur: null, head: root.getObjectByName('mixamorigHead') || root.getObjectByName('mixamorig:Head'), mat: opts.shadow };
  ch.play = (name, { once = false, fade = .18, ts = 1 } = {}) => {
    let a = acts[name]; if (!a) a = acts[name === 'cry' || name === 'frightened' ? 'defeat' : name === 'hug' || name === 'greet' || name === 'clap' ? 'bow' : 'idle']; if (!a) return 0;
    if (ch.cur === a && !once) return a.getClip().duration / ts;
    a.reset(); a.setEffectiveTimeScale(ts); a.setEffectiveWeight(1); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once;
    if (ch.cur && ch.cur !== a) ch.cur.crossFadeTo(a, fade, false); a.play(); ch.cur = a; return a.getClip().duration / ts;
  };
  ch.remove = () => scene.remove(holder);
  return ch;
}

/* ================= player ================= */
const P = { pos: new THREE.Vector3(0, 0, 6), vel: new THREE.Vector3(), rot: Math.PI, vy: 0, onGround: true, hp: 100, maxHp: 100, baraka: 60, hal: 0, halT: 0, inv: 0, act: null, ch: null, duaUsed: false, checkpoint: new THREE.Vector3(0, 0, 6) };
let yaw = 0, pitch = .26, camDist = 4.4;

/* ================= enemies & npcs ================= */
const enemies = [], npcs = [];
const eyeGeo = new THREE.SphereGeometry(.022, 6, 6);
function spawnEnemy(x, z, type = 'shadow', big = false) {
  let ch;
  if (type === 'shadow') ch = makeChar('hero', { shadow: new THREE.MeshStandardMaterial({ color: big ? 0x0a0408 : 0x06060a, roughness: .85, metalness: .1, emissive: 0x16030a, transparent: true }) });
  else ch = makeChar(type === 'witch' ? 'witch' : 'merc', { scale: type === 'witch' ? 1.08 : 1 });
  const e = { ch, type, pos: new THREE.Vector3(x, 0, z), rot: Math.atan2(P.pos.x - x, P.pos.z - z), big, state: 'rise', t: 0, cd: rnd(.6, 1.6), flash: 0, dead: false,
    hp: type === 'witch' ? 650 : type === 'possessed' ? 90 : big ? 160 : 70, dmg: big ? 18 : type === 'possessed' ? 12 : 10, speed: big ? 2.3 : type === 'possessed' ? 3.3 : 3.1 };
  e.maxHp = e.hp;
  if (big) ch.holder.scale.setScalar(1.35);
  if (type === 'shadow') {
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xff2030 }); e.eyes = [0, 1].map(() => { const m = new THREE.Mesh(eyeGeo, eyeM); scene.add(m); return m; });
    e.eyeL = new THREE.PointLight(0xff2030, .5, 1.2, 2); scene.add(e.eyeL);
  }
  if (type === 'possessed' || type === 'witch') { e.aura = new THREE.PointLight(type === 'witch' ? 0xb040ff : 0x8a30ff, 3, 4, 2); scene.add(e.aura); }
  ch.holder.position.copy(e.pos); ch.holder.position.y = type === 'shadow' ? -2 : 0; ch.play('idle');
  if (type === 'shadow') { burst(new THREE.Vector3(x, .3, z), 40, 0x5a1a7a, 2.5, 2, 1.2, 1); SFX.rise(); } else e.state = type === 'witch' ? 'idle' : 'chase';
  enemies.push(e); return e;
}
function removeEnemy(e) { e.ch.remove(); if (e.eyeL) scene.remove(e.eyeL); if (e.eyes) scene.remove(...e.eyes); if (e.aura) scene.remove(e.aura); }
function spawnNpc(key, x, z, rot, anim = 'idle', scale = 1) {
  const ch = makeChar(key, { scale }); const n = { ch, pos: new THREE.Vector3(x, 0, z), rot, anim, say: null };
  ch.play(anim); ch.holder.position.copy(n.pos); ch.holder.rotation.y = rot; npcs.push(n); return n;
}
function freePossessed(e) {
  e.gone = true; SFX.free(); nova(e.pos, .35, 0xfff1b0); burst(e.pos.clone().setY(1.2), 70, 0xfff1b0, 3, 2.5, 1.4, -1); burst(e.pos.clone().setY(1.2), 50, 0x6a2a8a, 2, 3, 1.6, 2);
  const n = spawnNpc('man', e.pos.x, e.pos.z, e.rot, 'defeat'); n.ch.play('defeat', { once: true, ts: 1.6 }); n.freed = true; e.freedNpc = n; freedList.push(n);
}
const freedList = [];

/* ================= input ================= */
const keys = {}; let pressed = {}, mouseL = false, mouseR = false;
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (!keys[k]) pressed[k] = true; keys[k] = true; if ([' ', 'tab'].includes(k)) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
renderer.domElement.addEventListener('mousedown', e => { if (state === 'play' && document.pointerLockElement !== renderer.domElement) lockPtr(); if (e.button === 0) mouseL = true; if (e.button === 2) mouseR = true; pressed.__click = true; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if (document.pointerLockElement === renderer.domElement) { yaw -= e.movementX * .0026; pitch = clamp(pitch + e.movementY * .002, -.15, .9); } });
addEventListener('wheel', e => { camDist = clamp(camDist + e.deltaY * .003, 2.6, 8); });
const pr = (...k) => k.some(x => pressed[x]);
function lockPtr() { try { const p = renderer.domElement.requestPointerLock?.(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }

/* ================= dialog & script engine ================= */
let state = 'loading', talkQ = null, talkCb = null, talkChars = 0, talkFocus = null;
function say(lines, focus) { return new Promise(r => { talkQ = lines.slice(); talkCb = r; talkFocus = focus || null; state = 'talk'; P.act = null; P.ch.play('idle'); nextLine(); }); }
function nextLine() {
  if (!talkQ.length) { $('sub').style.display = 'none'; $('hint').style.display = 'none'; state = 'play'; const c = talkCb; talkCb = null; c && c(); return; }
  const [who, t, ar, hik, fn] = talkQ.shift(); $('sub').style.display = 'block'; $('hint').style.display = 'block';
  $('sub').querySelector('.who').textContent = who; const el = $('sub').querySelector('.t'); el.dataset.full = t; el.textContent = ''; el.classList.toggle('hik', !!hik);
  $('sub').querySelector('.ar').textContent = ar || ''; talkChars = 0;
  if (hik) P.ch.play('bow', { once: true, ts: .9 });
  if (fn) fn();
}
const timers = [], conds = [];
const wait = s => new Promise(r => timers.push({ t: s, r }));
const until = fn => new Promise(r => conds.push({ fn, r }));
const reachZ = z => until(() => state === 'play' && P.pos.z < z);
function tickScript(dt) {
  for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const r = timers[i].r; timers.splice(i, 1); r(); } }
  for (let i = conds.length - 1; i >= 0; i--) if (conds[i].fn()) { const r = conds[i].r; conds.splice(i, 1); r(); }
}
const hostiles = () => enemies.filter(e => !e.dead && !e.gone).length;
let barriers = [];
function makeBarrier(z, w) {
  const tex = ZELLIGE.clone(); tex.repeat.set(w / 2, 2); tex.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: 0xffd36b })); m.position.set(0, 2.5, z); scene.add(m);
  const c = { minX: -w, maxX: w, minZ: z - .3, maxZ: z + .3 }; colliders.push(c); barriers.push({ m, c });
}
function clearBarriers() { for (const b of barriers) { scene.remove(b.m); colliders.splice(colliders.indexOf(b.c), 1); } barriers = []; }
function lockArena(zn) { makeBarrier(zn.z + 3, 30); makeBarrier(zn.z - zn.len, 30); P.checkpoint.set(0, 0, zn.z + 1); P.duaUsed = false; }
let promptT = 0; function setPrompt(t, d = 2) { $('prompt').textContent = t; $('prompt').style.display = 'block'; promptT = d; }
let objective = ''; function setObjective(t) { objective = t; $('obj').textContent = t; $('obj').style.display = t ? 'block' : 'none'; }
async function fight(list, music = 'fight') {
  mood = music; for (const [x, z, type, big] of list) spawnEnemy(x, z, type || 'shadow', big);
  await until(() => hostiles() === 0 && state === 'play');
  await wait(.8); mood = 'calm'; P.baraka = Math.min(100, P.baraka + 30);
}
let retryToken = 0;

/* ================= chapter 1 ================= */
function setupCh1() {
  ZONES = [{ z: -46, len: 22, w: 16, id: 'w1' }, { z: -104, len: 24, w: 18, id: 'w2' }, { z: -164, len: 24, w: 16, id: 'w3' }];
  LEVEL_END = -236; buildAlley(fesDecor); buildGate(); minaret(-34, -150); minaret(42, -60); minaret(-25, -260); fountain(0, -116);
  $('chap').textContent = 'Lfasl 1 — Droub Fes';
}
const STORY1 = [
  ['Fes. Lil.', 'Smiti Idriss. Kont jondi... daba nas kaygoulou 3liya "Lbohali". Kanmchi f droub bo7di, w kantkellem b l7ikam li jdoudna khellawhom lina.'],
  ['', 'Mlli mchat mmo dyal Yassine 3and llah, b9a weldi howa dnya dyali kamla.'],
  ['', 'Lbar7, f sa3a jouj d lil, khtafouh. Khellaw wra9a: "Ila bghiti weldek 7ay... sket."'],
  ['', 'Walakin Lbohali 3emrou ma skt 3la l7e9. F droub Fes, kaytsennawni jnoun dyal dlam... khddama dyal chi nas mkhebbiyin.'],
];
async function scriptCh1() {
  await reachZ(-10);
  await say([['Lbohali', 'Goulou 3liya bohali... walakin lbohali kaychouf dakchi li ma kaychoufouch l39al.', 'يقولون عني بوهالي... لكن البوهالي يرى ما لا يراه العقلاء'], ['Lbohali', 'Yassine... ghadi nl9ak, wakha nmchi l akher dnya.']]);
  setObjective('Tbe3 ttri9 l Bab Boujloud');
  const W = {
    w1: { talk: [['Lbohali', 'Lli bgha l3sel... ysber l9ris n7el.', 'اللي بغا العسل يصبر لقريص النحل', true], ['Lbohali', 'Rje3ou mn fin jitou. Ma zal 3ndkom lwe9t... ma tkhelliwnich nkhtar ana.']], en: [[0, -3], [-3, -6], [3, -7]] },
    w2: { talk: [['Lbohali', 'L3oud li t7egro... howa li y3mik.', 'العود اللي تحقرو هو اللي يعميك', true], ['Lbohali', 'Kat7sbouni bohali ghir 7it kanbtasem f lwejh dyal lmout.']], en: [[-4, -4], [4, -5], [0, -9, 'shadow', true], [-5, -12], [5, -13]] },
    w3: { talk: [['Lbohali', 'Lklam lmzyan kaykhrrej l7ench mn jo7ro.', 'الكلام المزيان كيخرج الحنش من جحرو', true], ['Lbohali', 'W ana khrjtkom... daba wriwni chkoun li kayn mor dlam.']], en: [[-4, -3], [4, -3], [0, -8, 'shadow', true], [-5, -10], [5, -11], [0, -15, 'shadow', true]] },
  };
  for (const zn of ZONES) {
    await reachZ(zn.z - 2); lockArena(zn); await say(W[zn.id].talk);
    await fight(W[zn.id].en.map(([x, z, t, b]) => [x, zn.z + z, t, b])); clearBarriers(); setPrompt('Lmo3araka salat... kmmel 9eddam', 2.5);
  }
  await reachZ(LEVEL_END + 14);
  await say([['Lbohali', 'Sber mfta7 lfaraj... w ana sbert bzaf.', 'الصبر مفتاح الفرج', true], ['Hamid (f tilifoun)', 'Idriss! Sme3ni... chafouhom kayhezzo Yassine. Walakin 9bel... rah l9alb dyal lmdina mrid. Sou9 l3attarin wella fih ghir sse7r w lkhraab.'], ['Lbohali', 'Hamid... kifach 3refti hadchi kamel 9bel ma ngoulha lik?']]);
  endChapter(1);
}

/* ================= chapter 2 ================= */
const talismans = [];
function setupCh2() {
  ZONES = [{ z: -30, len: 20, w: 15, id: 'thief' }, { z: -80, len: 22, w: 16, id: 'gossip' }, { z: -130, len: 26, w: 18, id: 'couple' }];
  LEVEL_END = -180; buildAlley(soukDecor); buildRiad(LEVEL_END + 4);
  minaret(-34, -120); minaret(40, -40);
  $('chap').textContent = 'Lfasl 2 — Sou9 l3attarin';
}
const STORY2 = [
  ['Lfasl 2', 'Sou9 l3attarin, Fes. M3a lmghreb.'],
  ['', 'Hna kaytbaa3 l3atr w l3achba... w kayn li kaybi3 7ta sse7r.'],
  ['', 'Lbohali fhem chi 7aja: dok jnoun dyal dlam ma jawch mn walou. Kayakelou mn ccharr li dakhel nas: ttma3, l7assad, w lkhiyana.'],
  ['', 'Bach yl9a Yassine, khassou ydawi lmdina 9bel... w yfekk nas mn ccharr li fihom, machi y9tel nas.'],
];
function addTalisman(x, y, z, rotY) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .62), M.sigil); m.position.set(x, y, z); m.rotation.y = rotY; scene.add(m);
  const L = new THREE.PointLight(0xa040ff, 3, 4, 2); L.position.set(x, y, z); scene.add(L); talismans.push({ m, L, burned: false }); return talismans[talismans.length - 1];
}
async function scriptCh2() {
  await reachZ(-6);
  await say([['Lbohali', 'Sou9 l3attarin... lri7a dyal l9erfa w lmeska. Walakin lyoum kayn ri7a khra... ri7a dyal ccharr.'], ['Lbohali', 'Lmdina mrida. Machi b lwba... b dlam li dkhel l9loub nas.'], ['Lbohali', 'Ana ma ghadich n9tel nas. Ghadi n9tel dak dlam li fihom.', 'لن أقتل الناس... سأقتل الظلام الذي فيهم', true]]);
  setObjective('Dawi l9loub dyal sou9');
  // --- event 1: theft
  let zn = ZONES[0];
  const fatna = spawnNpc('woman', -4, zn.z - 6, Math.PI / 2, 'cry', .92);
  const thief = spawnEnemy(4, zn.z - 12, 'possessed'); thief.state = 'hold';
  await reachZ(zn.z - 1); lockArena(zn);
  await say([['Mi Fatna', 'Wlidi! Sre9 liya sseb7a dyal rajli lmerhoum w flous ddwa dyal 3la ch7al mn chhar!'], ['Sser9 (mmloubes)', 'Kolchi dyali! Kolchi khasso ykoun dyali!', '', false, () => thief.ch.play('angry')],
    ['Lbohali', 'Rrzq lharam... b7al lma f lghorbal.', 'رزق الحرام بحال الما فالغربال', true], ['Lbohali', 'A wlidi, dakchi li sre9ti ma ghadich ychb3ek. Ttma3 dkhel fik... w ana ghadi nkhrjou.']], thief);
  thief.state = 'chase';
  await fight([[-5, zn.z - 14], [5, zn.z - 16]]);
  const t1 = thief.freedNpc;
  if (t1) { t1.ch.play('bow', { once: true }); }
  await say([['Rajel (mfekk)', 'Fin ana...? Ya lhajja, smhi li! Kan chi 7aja kat7kem fiya... kantma3 f kolchi, w ma kanchb3ch.'], ['Mi Fatna', 'Llah ysame7 lik a wlidi. Ghir rje3 l rbbi... w rje3 lia sseb7a dyal rajli.', '', false, () => fatna.ch.play('hug', { once: true })],
    ['Lbohali', 'Ttma3 howa lbab li kaydkhel mnno chitan. Sedd lbab... w ghadi tertah.', 'الطمع هو الباب اللي كيدخل منو الشيطان', true], ['Rajel (mfekk)', 'Chaft ch7al d nas b7ali lyoum... kolhom kaymchiw l riyad dyal "L3eyyafa", f akher sou9.']]);
  clearBarriers(); setObjective('Kmmel f sou9... w 7di mn "L3eyyafa"');
  // --- event 2: gossip
  zn = ZONES[1];
  const salma = spawnNpc('woman', 0, zn.z - 11, 0, 'cry', .88);
  const gos = [[-3, zn.z - 8], [3, zn.z - 9], [0, zn.z - 15]].map(([x, z]) => { const e = spawnEnemy(x, z, 'possessed'); e.state = 'hold'; e.rot = Math.atan2(-x, zn.z - 11 - z); return e; });
  await reachZ(zn.z - 1); lockArena(zn);
  await say([['Salma', 'Goulou 3liya kdoub f sou9 kaml... w mmi sddat f wejhi lbab. Wallah ma dert walou!'], ['Mnemma (mmloubin)', 'Sme3ti chno dart? Kolchi kay3ref... hhhh... kolchi kayhder!'],
    ['Lbohali', 'Llsan ma fih 3dam... walakin kayhres l3dam.', 'اللسان ما فيه عظم ولكن كيهرس العظم', true], ['Lbohali', 'Klma wa7da katbni dar... w klma wa7da katkhrrebha.']], gos[0]);
  gos.forEach(e => e.state = 'chase');
  await fight([[-6, zn.z - 18]]);
  freedList.slice(-3).forEach(n => n.ch.play('bow', { once: true }));
  await say([['Rajel (mfekk)', 'Ma 3reftch 3lach kont kanhder fiha... kan l7assad kayakoul fiya mn ldakhel.'], ['Salma', 'Ana smeht likom... ghir goulou l7e9 l nas.', '', false, () => salma.ch.play('idle')],
    ['Lbohali', 'Lli kayhder m3ak f nas... ghadi yhder fik m3a nas.', 'اللي يهضر معاك فالناس، يهضر فيك مع الناس', true]]);
  clearBarriers();
  // --- event 3: sorcery couple
  zn = ZONES[2];
  const karim = spawnNpc('man', -6, zn.z - 13, Math.PI / 2 + Math.PI, 'angry'), nadia = spawnNpc('woman', 6, zn.z - 13, -Math.PI / 2 + Math.PI, 'cry', .9);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 12, 6), new THREE.MeshBasicMaterial({ color: 0xb040ff })); chain.rotation.z = Math.PI / 2; chain.position.set(0, 1.3, zn.z - 13); scene.add(chain);
  await reachZ(zn.z - 1); lockArena(zn);
  await say([['Karim', 'Ma b9itch n9der nchoufha! Kolla mra kanchoufha... kay9bt 3liya l3dab!'], ['Nadia', 'W ana ma b9itch n3ref rajli. 3achra snin d lm7abba... mchat f lila wa7da.'],
    ['Lbohali', 'Hadchi machi 9albkom... hadchi 7jab mdfoun. Chi wa7ed m3ammer bl7sed fera9kom.'], ['Lbohali', 'Sse7r b7al dduxan... kayban kbir, walakin ri7 wa7da katfrrqo.', 'السحر بحال الدخان، كيبان كبير ولكن ريح وحدة كتفرقو', true]]);
  const zc = zn.z - 13;
  addTalisman(-8.95, 1.6, zc - 6, Math.PI / 2); addTalisman(8.95, 2.2, zc + 4, -Math.PI / 2); addTalisman(0, .5, zc - 10.5, 0);
  setObjective('L9a 3 dyal l7jabat w 7r9hom (E) — 0/3'); mood = 'fight';
  let spawnT = 0;
  await until(() => {
    if (state === 'play') { spawnT -= 1 / 60; if (spawnT <= 0 && hostiles() < 3) { spawnT = 4; const a = Math.random() * 7; spawnEnemy(Math.cos(a) * 6, zc + Math.sin(a) * 8); } }
    return talismans.every(t => t.burned);
  });
  for (const e of enemies) if (!e.dead) { e.hp = 0; e.dead = true; e.state = 'dead'; e.t = 0; e.ch.play('defeat', { once: true }); }
  mood = 'calm'; scene.remove(chain); setObjective('');
  burst(new THREE.Vector3(0, 1.3, zc), 120, 0xfff1b0, 4, 2, 1.6, -1); SFX.free();
  karim.rot = Math.PI / 2; nadia.rot = -Math.PI / 2; karim.walkTo = new THREE.Vector3(-.6, 0, zc); nadia.walkTo = new THREE.Vector3(.6, 0, zc);
  await wait(3.2); karim.ch.play('hug'); nadia.ch.play('hug');
  await say([['Nadia', 'Karim...? Ana hna.'], ['Karim', 'Smhi li a Nadia... ma kontch ana. Kan chi 7aja f 3iniya.'], ['Lbohali', 'Dar bla m7abba... b7al jnan bla ma.', 'الدار بلا محبة بحال الجنان بلا ما', true], ['Nadia', 'Lmra li dart lina hadchi... "L3eyyafa". Kat9eed f riyad f akher sou9. Llah y7ffdek a sidi.']]);
  clearBarriers(); setObjective('Dkhel l riyad dyal L3eyyafa');
  // --- boss
  await reachZ(LEVEL_END + 26);
  const arena = { z: LEVEL_END + 30, len: 30 }; makeBarrier(arena.z + 1, 30); P.checkpoint.set(0, 0, arena.z - 2); P.duaUsed = false;
  const witch = spawnEnemy(0, LEVEL_END - 17, 'witch'); witch.state = 'hold'; SFX.witch();
  await say([['L3eyyafa', 'Lbohali... kont kantsennak. Zaim galli ghadi tji b rjlik.', '', false, () => witch.ch.play('spell', { once: true })], ['Lbohali', '3lach a lalla? Chno kay3tik lkhraab dyal nas?'],
    ['L3eyyafa', 'Lflous w ssolta. Nas 3amrin b l7sed... ana ghir kanche3l l3afya li kayna deja f 9loubhom.'], ['Lbohali', 'Lli 7fer chi 7efra l khouh... tay7 fiha.', 'اللي حفر شي حفرة لخوه طاح فيها', true]], witch);
  setObjective('Hres l9owa dyal L3eyyafa'); witch.state = 'idle'; bossBar(witch);
  await until(() => witch.dead && state === 'play'); bossBar(null);
  await wait(1.5);
  await say([['L3eyyafa', 'Kfa... kfa! Hrsti l7jab dyali... ma b9a 3ndi walou.'], ['Lbohali', 'B9at 3ndek ttawba. W hadi ma kaytbaa3ch f sou9.', 'التوبة ما كتباعش فالسوق', true], ['L3eyyafa', 'Weldek... ddawh l Atlas, l zawiya l9dima. Zaim kaytsennak tma... w kayn chi wa7ed 9rib lik howa li 3tahom smitek.'], ['Lbohali', 'Ya Yassine... jayk.']], witch);
  endChapter(2);
}

/* ================= flow ================= */
function startPlay() { $('story').style.display = 'none'; $('hud').style.display = 'block'; $('chap').style.display = 'block'; state = 'play'; lockPtr(); (CHAPTER === 2 ? scriptCh2 : scriptCh1)(); }
let STORY = [], storyI = 0;
function showStory() { state = 'story'; $('story').style.display = 'flex'; $('story').classList.add('on'); setStory(); }
function setStory() { const [h, t] = STORY[storyI]; $('story').querySelector('.hd').textContent = h; $('story').querySelector('.txt').textContent = t; }
function endChapter(n) {
  state = 'end'; document.exitPointerLock?.(); mood = 'calm'; setObjective('');
  $('endtxt').textContent = n === 1 ? 'Lbohali kharej mn Bab Boujloud... w f 9albou su2al: chkoun li ba3ou? Daba khass ydawi 9alb lmdina.' : 'Lbohali fekk Sou9 l3attarin mn ccharr li kan dakhel nas. Walakin lharb l7a9i9iya ba9a... Lfasl 3 — Jbal l Atlas, ghadi yji.';
  $('end').querySelector('h2').textContent = n === 1 ? 'Lfasl 1 sala' : 'Lfasl 2 sala';
  $('nextBtn').style.display = n === 1 ? 'inline-block' : 'none';
  $('end').style.display = 'flex'; $('end').classList.add('on');
}

/* ================= combat ================= */
const fwd = new THREE.Vector3();
function playerForward() { return fwd.set(Math.sin(P.rot), 0, Math.cos(P.rot)); }
function startAct(name, ts, hitAt, onHit, extra = {}) { const dur = P.ch.play(name, { once: true, ts, fade: .1 }); P.act = { name, t: 0, dur, hitAt: hitAt * dur, onHit, done: false, ...extra }; return dur; }
function damageEnemies(range, cone, dmg, knock, center) {
  const f = playerForward();
  for (const e of enemies) {
    if (e.dead || e.state === 'rise' || e.state === 'hold' || e.gone || e.vanished) continue;
    const d = e.pos.clone().sub(center || P.pos); d.y = 0; const dist = d.length();
    if (dist > range * (e.big || e.type === 'witch' ? 1.2 : 1)) continue;
    if (cone < Math.PI && dist > .3 && f.angleTo(d.normalize()) > cone) continue;
    hitEnemy(e, dmg * (P.halT > 0 ? 2 : 1), d.normalize(), knock);
  }
}
function hitEnemy(e, dmg, dir, knock) {
  e.hp -= dmg; e.flash = .15; SFX.hit();
  burst(e.pos.clone().setY(1.3), 18, P.halT > 0 ? 0x6fc0ff : 0xffd36b, 4.5, 1.5, .5);
  e.knock = dir.clone().multiplyScalar(knock * (e.big || e.type === 'witch' ? .3 : 1));
  P.hal = Math.min(100, P.hal + 7); P.baraka = Math.min(100, P.baraka + 2); hitstop = .05; shake = Math.max(shake, .12);
  if (e.hp <= 0) {
    e.dead = true; e.t = 0;
    if (e.type === 'possessed') { freePossessed(e); return; }
    e.state = 'dead'; e.ch.play('defeat', { once: true, ts: 1.1 });
    if (e.type === 'witch') { burst(e.pos.clone().setY(1.5), 160, 0xb040ff, 5, 2, 2, -1); nova(e.pos, .8, 0xb040ff, CURSETEX); SFX.boom(); e.stay = true; }
    else burst(e.pos.clone().setY(1), 50, 0x6a2a8a, 3, 2, 1.4, .5);
  } else if ((e.type === 'shadow' && !e.big) || dmg > 30) { if (e.type !== 'witch') { e.state = 'hit'; e.t = 0; e.ch.play('hit', { once: true, ts: 1.4, fade: .08 }); } }
}
function hurtPlayer(dmg, from) {
  if (P.inv > 0 || state !== 'play' || P.hp <= 0) return;
  P.hp -= dmg; P.inv = .6; SFX.hurt(); shake = .25; $('flash').style.opacity = 1; setTimeout(() => $('flash').style.opacity = 0, 160);
  const d = P.pos.clone().sub(from); d.y = 0; d.normalize(); P.vel.addScaledVector(d, 5);
  if (!P.act || P.act.name !== 'spell') { P.act = null; P.ch.play('hit', { once: true, ts: 1.5, fade: .08 }); P.stun = .35; }
  if (P.hp <= 0) { P.hp = 0; die(); }
}
function die() { state = 'dying'; P.ch.play('defeat', { once: true }); document.exitPointerLock?.(); setTimeout(() => { $('dead').style.display = 'flex'; $('dead').classList.add('on'); state = 'dead'; }, 2600); }
function respawn() {
  $('dead').style.display = 'none'; $('dead').classList.remove('on');
  for (const e of enemies) { if (e.type === 'shadow' || e.type === 'witch' && !e.dead) { } }
  // restore: shadows vanish, possessed/witch heal
  for (let i = enemies.length - 1; i >= 0; i--) { const e = enemies[i]; if (e.type === 'shadow') { removeEnemy(e); enemies.splice(i, 1); } else if (!e.dead) { e.hp = e.maxHp; } }
  for (const o of orbs) o.dead = true; for (const c of curses) c.dead = true;
  P.hp = P.maxHp; P.baraka = 60; P.hal = 0; P.halT = 0; P.pos.copy(P.checkpoint); P.vel.set(0, 0, 0); P.act = null; P.ch.play('idle'); P.duaUsed = false;
  state = 'play'; lockPtr();
}
function bossBar(e) { bossRef = e; $('boss').style.display = e ? 'block' : 'none'; }
let bossRef = null;

/* ================= update ================= */
let hitstop = 0, shake = 0;
const tmp = new THREE.Vector3(), camTarget = new THREE.Vector3(), camPos = new THREE.Vector3();
function collide(pos, r) {
  for (const c of colliders) if (pos.x + r > c.minX && pos.x - r < c.maxX && pos.z + r > c.minZ && pos.z - r < c.maxZ) {
    const ox1 = pos.x + r - c.minX, ox2 = c.maxX - (pos.x - r), oz1 = pos.z + r - c.minZ, oz2 = c.maxZ - (pos.z - r), m = Math.min(ox1, ox2, oz1, oz2);
    if (m === ox1) pos.x -= ox1; else if (m === ox2) pos.x += ox2; else if (m === oz1) pos.z -= oz1; else pos.z += oz2;
  }
}
function updPlayer(dt) {
  const ch = P.ch; if (P.inv > 0) P.inv -= dt; if (P.stun > 0) P.stun -= dt;
  P.baraka = Math.min(100, P.baraka + dt * 2.2);
  if (P.halT > 0) { P.halT -= dt; burst(P.pos.clone().setY(rnd(.2, 1.8)), 2, 0x5fb6ff, 1, 1.5, .6, 0); if (P.halT <= 0) setPrompt('Lhal sala', 1.2); }
  const spd = P.halT > 0 ? 1.45 : 1;
  let ix = 0, iz = 0;
  if (state === 'play') { if (keys.w || keys.z || keys.arrowup) iz += 1; if (keys.s || keys.arrowdown) iz -= 1; if (keys.a || keys.arrowleft) ix -= 1; if (keys.d || keys.arrowright) ix += 1; }
  const camF = tmp.set(-Math.sin(yaw), 0, -Math.cos(yaw)), camR = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const move = new THREE.Vector3().addScaledVector(camF, iz).addScaledVector(camR, ix); const moving = move.lengthSq() > .01; if (moving) move.normalize();
  const act = P.act;
  if (state === 'play' && P.hp > 0 && !(P.stun > 0)) {
    const busy = act && act.t < act.dur * (act.cancel || .8);
    // talisman interaction
    let nearT = null; for (const t of talismans) if (!t.burned && t.m.position.distanceTo(P.pos.clone().setY(t.m.position.y)) < 2.2) nearT = t;
    if (nearT && !busy) $('prompt').textContent = 'E: 7r9 l7jab', $('prompt').style.display = 'block', promptT = .2;
    if (!busy) {
      if (nearT && pr('e')) { startAct('bow', 1.1, .6, () => { nearT.burned = true; SFX.burn(); burst(nearT.m.position, 60, 0xff8a2a, 2, 2, 1.2, -1); burst(nearT.m.position, 40, 0xb040ff, 1.5, 3, 1.5, 2); scene.remove(nearT.m, nearT.L); const n = talismans.filter(t => t.burned).length; setObjective(n < 3 ? `L9a 3 dyal l7jabat w 7r9hom (E) — ${n}/3` : ''); setPrompt('Bismillah... t7r9 l7jab', 1.5); }); }
      else if (pr('j') || mouseL) { if (moving) P.rot = Math.atan2(move.x, move.z); autoFace(); SFX.swing(); startAct('slash', 1.55 * spd, .38, () => damageEnemies(2.6, 1.1, 26, 6)); }
      else if (pr('k') || mouseR) { autoFace(); SFX.swing(); startAct('kick', 1.5 * spd, .42, () => damageEnemies(2.2, .9, 16, 13)); }
      else if (pr('q')) { if (P.baraka >= 40) { P.baraka -= 40; autoFace(); startAct('spell', 1.25, .55, () => { nova(P.pos, 1); SFX.spell(); SFX.boom(); shake = .5; damageEnemies(7.5, Math.PI, 45, 16, P.pos); }); } else setPrompt('Baraka ma kafiyach', 1); }
      else if (pr('r')) { if (P.hal >= 100) { P.hal = 0; P.halT = 9; setPrompt('LHAL — ya Gnawa!', 1.6); SFX.spell(); nova(P.pos, .5, 0x5fb6ff); } else setPrompt('Lhal ma zal ma t3emmer', 1); }
      else if (pr('h')) { if (!P.duaUsed && P.baraka >= 25) { P.duaUsed = true; P.baraka -= 25; startAct('bow', 1.3, .5, () => { P.hp = Math.min(P.maxHp, P.hp + 45); SFX.heal(); burst(P.pos.clone().setY(1.2), 80, 0xfff1b0, 2.5, 2, 1.5, -1); setPrompt('Ya Rabb... ghir nta li m3aya', 2); }); } else setPrompt(P.duaUsed ? 'Du3a katrje3 f lmo3araka jaya' : 'Baraka ma kafiyach', 1.2); }
      else if (pr('shift') && moving) { P.rot = Math.atan2(move.x, move.z); SFX.dash(); P.inv = .55; startAct('dive', 1.7, 2, null, { dash: true, dir: move.clone(), cancel: .55 }); }
      else if (pr(' ') && P.onGround) { P.vy = 6.2; P.onGround = false; ch.play('jump', { once: true, ts: 1.3 }); P.jumping = true; }
    }
  }
  mouseL = mouseR = false;
  if (act) { act.t += dt; if (!act.done && act.t >= act.hitAt) { act.done = true; act.onHit && act.onHit(); } if (act.dash && act.t < act.dur * .5) P.pos.addScaledVector(act.dir, 9 * dt); if (act.t >= act.dur * (act.cancel || .8)) P.act = null; }
  const locked = (P.act && !P.act.dash) || P.stun > 0 || state !== 'play' || P.hp <= 0;
  if (!locked && moving) { P.pos.addScaledVector(move, 5.2 * spd * dt); const target = Math.atan2(move.x, move.z); let d = target - P.rot; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; P.rot += d * Math.min(1, dt * 12); }
  P.pos.addScaledVector(P.vel, dt); P.vel.multiplyScalar(Math.pow(.02, dt));
  if (!P.onGround) { P.vy -= 18 * dt; P.pos.y += P.vy * dt; if (P.pos.y <= 0) { P.pos.y = 0; P.vy = 0; P.onGround = true; P.jumping = false; } }
  collide(P.pos, .45);
  if (!P.act && !(P.stun > 0) && P.hp > 0 && state === 'play') { if (!P.jumping) { if (moving) ch.play('run', { ts: spd * 1.05 }); else ch.play('idle'); } }
  ch.holder.position.copy(P.pos); ch.holder.rotation.y = P.rot;
}
function autoFace() { let best = null, bd = 6; for (const e of enemies) { if (e.dead || e.gone || e.state === 'rise' || e.vanished) continue; const d = e.pos.distanceTo(P.pos); if (d < bd) { bd = d; best = e; } } if (best) P.rot = Math.atan2(best.pos.x - P.pos.x, best.pos.z - P.pos.z); }
function witchAI(e, dt, dist, to) {
  const ph = e.hp > e.maxHp * .66 ? 1 : e.hp > e.maxHp * .33 ? 2 : 3;
  if (ph !== e.ph) { if (e.ph) { setPrompt(ph === 2 ? 'L3eyyafa: "Ya khddami... jiw!"' : 'L3eyyafa t3essbat!', 2); for (let i = 0; i < ph; i++) spawnEnemy(rnd(-7, 7), e.pos.z + rnd(-4, 6)); } e.ph = ph; }
  e.face = to;
  if (e.state === 'idle') {
    e.ch.play('idle'); if (e.t > (ph === 3 ? .7 : 1.3)) {
      const r = Math.random(); e.t = 0;
      if (dist < 2.4) { e.state = 'melee'; e.hitAt = .4; e.atkDur = e.ch.play('slash', { once: true, ts: 1.4 }) * .85; e.hitDone = false; }
      else if (r < .45) { e.state = 'cast'; e.atkDur = e.ch.play('spell', { once: true, ts: 1.5 }) * .8; e.hitDone = false; SFX.witch(); }
      else if (r < .75) { e.state = 'curse'; e.atkDur = e.ch.play('spell', { once: true, ts: 1.8 }) * .8; e.hitDone = false; }
      else { e.state = 'vanish'; burst(e.pos.clone().setY(1), 80, 0x3a0a5a, 3, 2, 1.2, 1); e.vanished = true; e.ch.holder.visible = false; }
    }
  } else if (e.state === 'cast') {
    if (!e.hitDone && e.t > e.atkDur * .55) { e.hitDone = true; const n = ph === 1 ? 2 : 3; for (let i = 0; i < n; i++) { const d = to.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (i - (n - 1) / 2) * .45); spawnOrb(e.pos.clone().setY(1.5).addScaledVector(d, .6), d); } }
    if (e.t > e.atkDur) { e.state = 'idle'; e.t = 0; }
  } else if (e.state === 'curse') {
    if (!e.hitDone && e.t > e.atkDur * .5) { e.hitDone = true; spawnCurse(P.pos.x, P.pos.z); if (ph >= 2) { spawnCurse(P.pos.x + rnd(-4, 4), P.pos.z + rnd(-4, 4)); } if (ph === 3) spawnCurse(P.pos.x + rnd(-4, 4), P.pos.z + rnd(-4, 4)); }
    if (e.t > e.atkDur) { e.state = 'idle'; e.t = 0; }
  } else if (e.state === 'melee') {
    if (!e.hitDone && e.t > e.atkDur * .45) { e.hitDone = true; if (dist < 2.8) hurtPlayer(16, e.pos); }
    if (e.t > e.atkDur) { e.state = 'idle'; e.t = 0; }
  } else if (e.state === 'vanish') {
    if (e.t > 1.1) { const zc = LEVEL_END - 15; e.pos.set(rnd(-7, 7), 0, zc + rnd(-10, 10)); e.vanished = false; e.ch.holder.visible = true; burst(e.pos.clone().setY(1), 80, 0xb040ff, 3, 2, 1, 1); SFX.witch(); e.state = 'idle'; e.t = 0; }
  }
}
function updEnemies(dt) {
  for (const e of enemies) {
    const ch = e.ch; e.t += dt; if (e.cd > 0) e.cd -= dt;
    if (e.flash > 0) { e.flash -= dt; const hex = e.flash > 0 ? 0xffe0a0 : 0x16030a; if (e.ch.mat) e.ch.mat.emissive.setHex(hex); else for (const m of ch.mats) m.emissive && m.emissive.setHex(e.flash > 0 ? 0x806040 : 0x000000); }
    const to = P.pos.clone().sub(e.pos); to.y = 0; const dist = to.length(); to.normalize();
    if (e.type === 'possessed' && !e.dead) { const k = .5 + .5 * Math.sin(clock.elapsedTime * 5 + e.pos.x); if (e.flash <= 0) for (const m of ch.mats) m.emissive && (m.emissive.setRGB(.25 * k, .05 * k, .45 * k)); if (Math.random() < .4) burst(e.pos.clone().add(new THREE.Vector3(rnd(-.3, .3), rnd(.3, 1.8), rnd(-.3, .3))), 1, 0x6a1a9a, .4, 1, 1, 0); }
    if (e.aura) { e.aura.position.copy(e.pos).setY(1.4); e.aura.intensity = e.dead ? 0 : 3; }
    if (e.state === 'rise') { ch.holder.position.y = Math.min(0, -2 + e.t * 1.6); if (e.t > 1.3) { e.state = 'chase'; ch.holder.position.y = 0; } }
    else if (e.state === 'hold') { ch.play(e.type === 'possessed' ? 'angry' : 'idle'); }
    else if (e.state === 'dead') { if (!e.stay) { if (e.t > 1.8 && e.ch.mat) { e.ch.mat.opacity = Math.max(0, 1 - (e.t - 1.8)); if (Math.random() < .5) burst(e.pos.clone().setY(rnd(.1, 1)), 2, 0x4a1a6a, 1, 1, .8, 1); } if (e.t > 2.9) e.gone = true; } }
    else if (e.type === 'witch') { if (state === 'play') witchAI(e, dt, dist, to); }
    else if (e.state === 'hit') { if (e.t > .45) e.state = 'chase'; }
    else if (e.state === 'attack') { if (!e.hitDone && e.t >= e.hitAt) { e.hitDone = true; SFX.swing(); if (dist < (e.big ? 2.8 : 2.2) && P.hp > 0) hurtPlayer(e.dmg, e.pos); } if (e.t >= e.atkDur) { e.state = 'chase'; e.cd = rnd(1, 2.2); } }
    else if (e.state === 'chase' && state === 'play') {
      const reach = e.big ? 2.2 : 1.7;
      if (dist > reach) { const sep = new THREE.Vector3(); for (const o of enemies) if (o !== e && !o.dead) { const d = e.pos.clone().sub(o.pos); d.y = 0; const l = d.length(); if (l < 1.4 && l > .01) sep.addScaledVector(d.normalize(), 1.4 - l); } e.pos.addScaledVector(to, e.speed * dt).addScaledVector(sep, dt * 3); ch.play(dist > 5 ? 'run' : 'walk', { ts: e.big ? .85 : 1 }); }
      else if (e.cd <= 0) { e.state = 'attack'; e.t = 0; e.hitDone = false; const dur = ch.play(Math.random() < .7 ? 'slash' : 'kick', { once: true, ts: e.big ? 1.05 : 1.3 }); e.atkDur = dur * .85; e.hitAt = dur * .4; }
      else ch.play('idle');
    } else if (state !== 'play' && !e.dead) ch.play(e.state === 'hold' ? 'angry' : 'idle');
    if (e.knock) { e.pos.addScaledVector(e.knock, dt); e.knock.multiplyScalar(Math.pow(.01, dt)); if (e.knock.lengthSq() < .01) e.knock = null; }
    if (!e.dead && e.state !== 'rise' && e.state !== 'hold') { const tr = Math.atan2(to.x, to.z); let d = tr - e.rot; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; e.rot += d * Math.min(1, dt * 8); }
    collide(e.pos, .45);
    ch.holder.position.x = e.pos.x; ch.holder.position.z = e.pos.z; ch.holder.rotation.y = e.rot; ch.mixer.update(dt);
    if (e.eyes && ch.head) {
      ch.head.getWorldPosition(tmp); const f = new THREE.Vector3(Math.sin(e.rot), 0, Math.cos(e.rot)), r = new THREE.Vector3(f.z, 0, -f.x), s = e.big ? 1.35 : 1;
      e.eyes[0].position.copy(tmp).addScaledVector(f, .11 * s).addScaledVector(r, .035 * s).add(new THREE.Vector3(0, .045 * s, 0));
      e.eyes[1].position.copy(tmp).addScaledVector(f, .11 * s).addScaledVector(r, -.035 * s).add(new THREE.Vector3(0, .045 * s, 0));
      e.eyeL.position.copy(e.eyes[0].position); e.eyes.forEach(m => m.visible = !e.ch.mat || e.ch.mat.opacity > .3); e.eyeL.intensity = e.dead ? 0 : .5;
    }
  }
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].gone) { removeEnemy(enemies[i]); enemies.splice(i, 1); }
}
function updNpcs(dt) {
  for (const n of npcs) {
    if (n.walkTo) { const d = n.walkTo.clone().sub(n.pos); d.y = 0; if (d.length() > .15) { n.pos.addScaledVector(d.normalize(), 1.6 * dt); n.rot = Math.atan2(d.x, d.z); n.ch.play('walk'); } else { n.walkTo = null; n.ch.play('idle'); } }
    n.ch.holder.position.copy(n.pos); n.ch.holder.rotation.y = n.rot; n.ch.mixer.update(dt);
  }
}
function updCamera(dt) {
  const pp = P.pos;
  if (state === 'talk' || state === 'story' || state === 'title' || state === 'loading') {
    const f = playerForward(), side = new THREE.Vector3(f.z, 0, -f.x);
    let want, look;
    if (state === 'talk' && talkFocus && !talkFocus.dead) { const fp = talkFocus.pos || talkFocus; const mid = pp.clone().lerp(fp, .5); const dir = fp.clone().sub(pp); dir.y = 0; const n = new THREE.Vector3(dir.z, 0, -dir.x).normalize(); want = mid.clone().addScaledVector(n, Math.max(3.2, dir.length() * .9)).setY(2); look = mid.clone().setY(1.4); }
    else if (state === 'talk') { want = pp.clone().addScaledVector(f, 2.3).addScaledVector(side, .9).setY(1.65); look = pp.clone().setY(1.55); }
    else { want = pp.clone().add(new THREE.Vector3(Math.sin(clock.elapsedTime * .15) * 4.5, 2.2, -3.5 + Math.cos(clock.elapsedTime * .15) * 2)); look = pp.clone().setY(1.3); }
    const w = widthAt(want.z) / 2 - .3; want.x = clamp(want.x, -w, w);
    camPos.lerp(want, Math.min(1, dt * 2.5)); camTarget.lerp(look, Math.min(1, dt * 3));
  } else {
    const tgt = pp.clone().setY(pp.y + 1.55);
    const want = tgt.clone().add(new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch) * camDist, Math.sin(pitch) * camDist, Math.cos(yaw) * Math.cos(pitch) * camDist));
    const w = widthAt(want.z) / 2 - .3; want.x = clamp(want.x, -w, w); want.y = Math.max(.4, want.y);
    camPos.lerp(want, Math.min(1, dt * 10)); camTarget.lerp(tgt, Math.min(1, dt * 14));
  }
  camera.position.copy(camPos);
  if (shake > 0) { camera.position.x += rnd(-shake, shake) * .3; camera.position.y += rnd(-shake, shake) * .3; shake = Math.max(0, shake - dt * 1.5); }
  camera.lookAt(camTarget);
  moonLight.position.set(pp.x - 20, 50, pp.z - 10); moonLight.target.position.set(pp.x, 0, pp.z);
  heroLight.position.set(camera.position.x * .5 + pp.x * .5, 2.6, camera.position.z * .5 + pp.z * .5);
}
function updHUD() {
  $('hp').firstElementChild.style.transform = `scaleX(${P.hp / P.maxHp})`; $('hpn').textContent = Math.ceil(P.hp);
  $('bk').firstElementChild.style.transform = `scaleX(${P.baraka / 100})`;
  $('hl').firstElementChild.style.transform = `scaleX(${P.halT > 0 ? P.halT / 9 : P.hal / 100})`;
  $('hlk').textContent = P.halT > 0 ? 'f lhal!' : P.hal >= 100 ? 'R — wajed!' : 'R';
  if (bossRef) $('boss').querySelector('i').style.transform = `scaleX(${Math.max(0, bossRef.hp) / bossRef.maxHp})`;
}

/* ================= main loop ================= */
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  let dt = Math.min(clock.getDelta(), 1 / 20);
  if (state === 'loading') { composer.render(); return; }
  if (pr('m')) musOn = !musOn;
  const adv = pr('enter', ' ', 'e') || pressed.__click;
  if (state === 'story' && adv) { storyI++; if (storyI >= STORY.length) startPlay(); else setStory(); }
  else if (state === 'talk') { const el = $('sub').querySelector('.t'), full = el.dataset.full || ''; talkChars = Math.min(full.length, talkChars + dt * 42); el.textContent = full.slice(0, Math.floor(talkChars)); if (adv) { if (talkChars < full.length) talkChars = full.length; else nextLine(); } }
  if (hitstop > 0) { hitstop -= dt; dt *= .08; }
  if (state === 'play' || state === 'talk' || state === 'dying') { updPlayer(dt); updEnemies(dt); updWitchFx(state === 'play' ? dt : 0); tickScript(dt); }
  updNpcs(dt); P.ch.mixer.update(dt * (P.halT > 0 ? 1.25 : 1));
  updParticles(dt); updNovas(dt); updLanternPool(dt, clock.elapsedTime);
  if (gateGlow) gateGlow.material.opacity = .45 + .15 * Math.sin(clock.elapsedTime * 2);
  for (const b of barriers) { const near = clamp(1 - (Math.abs(P.pos.z - b.m.position.z) - 1) / 3, 0, 1); b.m.material.opacity = near * (.3 + .12 * Math.sin(clock.elapsedTime * 4)); }
  for (const t of talismans) if (!t.burned) { t.L.intensity = 2 + Math.sin(clock.elapsedTime * 6) * 1.2; if (Math.random() < .2) burst(t.m.position, 1, 0xb040ff, .3, .5, .8, 0); }
  if (Math.random() < .3) burst(P.pos.clone().add(new THREE.Vector3(rnd(-6, 6), rnd(.3, 4), rnd(-10, 4))), 1, CHAPTER === 2 ? 0xff70c0 : 0xffa050, .2, .2, 3, .05);
  if (promptT > 0) { promptT -= dt; if (promptT <= 0) $('prompt').style.display = 'none'; }
  updCamera(dt); updHUD(); composer.render(); pressed = {};
}

/* ================= boot ================= */
(async () => {
  const need = CHAPTER === 2 ? ['hero', 'merc', 'witch', 'woman', 'man'] : ['hero'];
  let done = 0; $('load').textContent = 'Kayt7emmel Lbohali...';
  const ok = await Promise.all(need.map(k => loadModel(k).then(r => { done++; $('load').textContent = `Kayt7emmlou lchakhsiyat... ${done}/${need.length}`; return r; })));
  if (!LIB.hero) { $('load').textContent = 'Mochkil f t7mil Lbohali. ' + loadErr; return; }
  for (const k of need) if (!LIB[k]) LIB[k] = LIB.hero; // fallback
  if (CHAPTER === 2) { setupCh2(); STORY = STORY2; } else { setupCh1(); STORY = STORY1; }
  P.ch = makeChar('hero'); P.ch.play('idle'); P.ch.holder.position.copy(P.pos);
  camPos.set(3, 2.5, 1); camTarget.copy(P.pos).setY(1.3);
  $('load').style.display = 'none'; state = 'title';
  if (CHAPTER === 2) { $('title').querySelector('p').textContent = 'Lfasl 2 — Sou9 l3attarin. Ccharr dkhel l9loub nas... w Lbohali ghadi ykhrjou.'; }
  window.G = { P, enemies, npcs, scene, camera, LIB, spawnEnemy, talismans, hitEnemy, get state() { return state; }, set state(v) { state = v; } };
})();
$('startBtn').onclick = () => { initAudio(); $('title').style.display = 'none'; $('title').classList.remove('on'); storyI = 0; showStory(); };
$('story').addEventListener('click', () => { pressed.__click = true; });
$('retryBtn').onclick = () => respawn();
$('againBtn').onclick = () => { location.hash = ''; location.reload(); };
$('nextBtn').onclick = () => { location.hash = 'ch2'; location.reload(); };
frame();

/* ================= mobile / touch ================= */
const IS_TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || /touch/.test(location.search);
if (IS_TOUCH) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.shadowMap.enabled = false; moonLight.castShadow = false;
  if (composer.passes[1]) composer.passes[1].strength = .5;
  for (const L of LPOOL.splice(4)) scene.remove(L);
  const css = document.createElement('style');
  css.textContent = `
  #tc{position:fixed;inset:0;pointer-events:none;z-index:5;display:none;-webkit-user-select:none;user-select:none}
  #tc.on{display:block}
  #joy{position:absolute;left:calc(22px + env(safe-area-inset-left,0px));bottom:calc(22px + env(safe-area-inset-bottom,0px));width:132px;height:132px;border-radius:50%;background:rgba(232,193,90,.10);border:2px solid rgba(232,193,90,.45);pointer-events:auto;touch-action:none}
  #knob{position:absolute;left:41px;top:41px;width:50px;height:50px;border-radius:50%;background:rgba(232,193,90,.55)}
  #tbtn{position:absolute;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:repeat(4,58px);gap:9px;pointer-events:auto}
  #tbtn button{width:58px;height:58px;border-radius:50%;border:2px solid rgba(232,193,90,.6);background:rgba(10,12,20,.45);color:#efe6d2;font:700 11px "Noto Sans",sans-serif;touch-action:none;padding:0}
  #tbtn button.big{background:rgba(232,193,90,.25)}
  #tbtn button:active{background:rgba(232,193,90,.5)}
  #rot{position:fixed;inset:0;background:#05070d;color:#e8c15a;display:none;align-items:center;justify-content:center;text-align:center;font:600 20px "Cinzel",serif;z-index:20;padding:24px}
  @media (orientation:portrait){#rot.need{display:flex}}
  .keys{display:none}`;
  document.head.appendChild(css);
  const tc = document.createElement('div'); tc.id = 'tc';
  tc.innerHTML = `<div id="joy"><div id="knob"></div></div><div id="tbtn">
   <button data-k="q">Najma</button><button data-k="r">Lhal</button><button data-k="h">Du3a</button><button data-k="e">E</button>
   <button data-k="shift">Tzra9</button><button data-k=" ">Nod</button><button data-k="k">Rkla</button><button data-k="j" class="big">Nimcha</button></div>`;
  document.body.appendChild(tc);
  const rot = document.createElement('div'); rot.id = 'rot'; rot.className = 'need'; rot.textContent = 'Dawwer tilifoun l lard (landscape) bach tl3eb ↻'; document.body.appendChild(rot);
  // buttons
  tc.querySelectorAll('#tbtn button').forEach(b => {
    const k = b.dataset.k;
    b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); initAudio(); if (!keys[k]) pressed[k] = true; keys[k] = true; if (k === 'shift') keys.__dashHeld = true; if (state === 'talk' || state === 'story') pressed.__click = true; }, { passive: false });
    const up = e => { e.preventDefault(); keys[k] = false; };
    b.addEventListener('touchend', up); b.addEventListener('touchcancel', up);
  });
  // joystick
  const joy = document.getElementById('joy'), knob = document.getElementById('knob'); let jid = null;
  const setDir = (dx, dy) => {
    const l = Math.hypot(dx, dy), m = Math.min(1, l / 50), a = Math.atan2(dy, dx);
    knob.style.transform = `translate(${Math.cos(a) * m * 42}px,${Math.sin(a) * m * 42}px)`;
    const on = m > .25; keys.w = on && dy < -l * .38; keys.s = on && dy > l * .38; keys.a = on && dx < -l * .38; keys.d = on && dx > l * .38;
  };
  joy.addEventListener('touchstart', e => { e.preventDefault(); initAudio(); const t = e.changedTouches[0]; jid = t.identifier; const r = joy.getBoundingClientRect(); joy._c = [r.left + r.width / 2, r.top + r.height / 2]; setDir(t.clientX - joy._c[0], t.clientY - joy._c[1]); }, { passive: false });
  joy.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) setDir(t.clientX - joy._c[0], t.clientY - joy._c[1]); }, { passive: false });
  const jend = e => { for (const t of e.changedTouches) if (t.identifier === jid) { jid = null; knob.style.transform = ''; keys.w = keys.s = keys.a = keys.d = false; } };
  joy.addEventListener('touchend', jend); joy.addEventListener('touchcancel', jend);
  // camera drag + tap to advance dialog
  const cv = renderer.domElement; let cid = null, lx = 0, ly = 0;
  cv.style.touchAction = 'none';
  cv.addEventListener('touchstart', e => { initAudio(); const t = e.changedTouches[0]; if (state === 'talk' || state === 'story') pressed.__click = true; if (cid === null) { cid = t.identifier; lx = t.clientX; ly = t.clientY; } e.preventDefault(); }, { passive: false });
  cv.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === cid) { yaw -= (t.clientX - lx) * .006; pitch = clamp(pitch + (t.clientY - ly) * .004, -.15, .9); lx = t.clientX; ly = t.clientY; } e.preventDefault(); }, { passive: false });
  const cend = e => { for (const t of e.changedTouches) if (t.identifier === cid) cid = null; };
  cv.addEventListener('touchend', cend); cv.addEventListener('touchcancel', cend);
  $('sub').addEventListener('touchstart', () => { pressed.__click = true; });
  // show controls only while playing
  setInterval(() => { tc.classList.toggle('on', state === 'play'); }, 200);
}
if (IS_TOUCH) {
  const s2 = document.createElement('style');
  s2.textContent = `@media (max-height:520px){
   #hud{width:170px;left:calc(10px + env(safe-area-inset-left,0px));top:8px}
   #name{font-size:13px} .lbl{font-size:9px} .bar{height:7px;margin-top:2px}
   #chap{font-size:11px;top:8px} #obj{top:26px;font-size:11px;max-width:240px}
   #tbtn{grid-template-columns:repeat(4,48px);gap:7px}
   #tbtn button{width:48px;height:48px;font-size:9.5px}
   #joy{width:112px;height:112px} #knob{left:33px;top:33px;width:44px;height:44px}
   #sub{bottom:8px;padding:10px 16px 8px} #sub .t{font-size:15px} #sub .ar{font-size:16px} #sub .who{font-size:12px}
   #story .txt{font-size:16px} #title h1{font-size:54px} #title .ar{font-size:30px} #title p{font-size:13px;padding:0 20px}
   #boss{bottom:8px;width:44vw} #prompt{font-size:14px;top:16%} #hint{display:none!important}
  }`;
  document.head.appendChild(s2);
}
