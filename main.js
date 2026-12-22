import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------- deterministic RNG + value noise (all self-written) ----------
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNoise(seed) {
  const rand = mulberry32(seed);
  const perm = new Uint8Array(512);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const fade = t => t * t * (3 - 2 * t);
  const grad = (h, x, y) => ((h & 1) ? -x : x) + ((h & 2) ? -y : y);
  return function noise2(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y);
    const a = perm[X] + Y, b = perm[X + 1] + Y;
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(grad(perm[a], x, y), grad(perm[b], x - 1, y), u),
      THREE.MathUtils.lerp(grad(perm[a + 1], x, y - 1), grad(perm[b + 1], x - 1, y - 1), u), v);
  };
}

function fbm(noise, x, y, octaves = 5) {
  let sum = 0, amp = 1, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x * freq, y * freq);
    norm += amp; amp *= 0.5; freq *= 2.03;
  }
  return sum / norm; // ~[-1, 1]
}

// ---------- renderer / scene / camera ----------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87a8d8);
scene.fog = new THREE.Fog(0x87a8d8, 90, 260);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 600);
camera.position.set(46, 34, 46);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 12;
controls.maxDistance = 180;
controls.target.set(0, 4, 0);

// ---------- lights ----------
const sun = new THREE.DirectionalLight(0xfff2dd, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -70; sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
sun.shadow.camera.far = 260;
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xbcd6ff, 0x3d5a3a, 0.85));

// ---------- terrain ----------
const SIZE = 140, SEG = 160;
const BIOMES = [
  { max: -0.28, color: new THREE.Color(0x2e5f8a) }, // deep water floor
  { max: -0.10, color: new THREE.Color(0xd9c28a) }, // sand
  { max:  0.22, color: new THREE.Color(0x5d9c4e) }, // grass
  { max:  0.45, color: new THREE.Color(0x3e7a3c) }, // forest floor
  { max:  0.68, color: new THREE.Color(0x8a8578) }, // rock
  { max:  9.99, color: new THREE.Color(0xf4f7fa) }, // snow
];

let terrain = null, trees = null, water = null;

function buildWorld(seed) {
  const noise = makeNoise(seed);
  const rand = mulberry32(seed ^ 0x9e3779b9);
  const heightAt = (x, z) => {
    const n = fbm(noise, x * 0.016 + 10, z * 0.016 + 10);
    const ridge = 1 - Math.abs(fbm(noise, x * 0.008 + 40, z * 0.008 + 40, 4));
    return n * 9 + Math.pow(Math.max(ridge, 0), 3) * 16 - 3.2;
  };

  if (terrain) { scene.remove(terrain, trees, water); terrain.geometry.dispose(); }

  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const t = h / 14;
    const biome = BIOMES.find(b => t <= b.max) || BIOMES[BIOMES.length - 1];
    c.copy(biome.color).offsetHSL(0, 0, (rand() - 0.5) * 0.03);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0,
  }));
  terrain.receiveShadow = true;
  scene.add(terrain);

  // water plane
  water = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE, SIZE),
    new THREE.MeshStandardMaterial({
      color: 0x2f6fb4, transparent: true, opacity: 0.72, roughness: 0.15, metalness: 0.1,
    }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1.55;
  scene.add(water);

  // instanced low-poly pine trees on grass/forest band
  const trunkGeo = new THREE.CylinderGeometry(0.09, 0.14, 0.7, 5);
  const crownGeo = new THREE.ConeGeometry(0.85, 2.4, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, flatShading: true });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x2f6e35, flatShading: true });
  const COUNT = 900;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, COUNT);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, COUNT);
  trunks.castShadow = crowns.castShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(),
        e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3();
  let placed = 0, guard = 0;
  while (placed < COUNT && guard++ < COUNT * 30) {
    const x = (rand() - 0.5) * (SIZE - 8), z = (rand() - 0.5) * (SIZE - 8);
    const h = heightAt(x, z);
    if (h < -0.6 || h > 6.2) continue;              // only grass/forest band
    const slope = Math.abs(heightAt(x + 1.2, z) - h) + Math.abs(heightAt(x, z + 1.2) - h);
    if (slope > 1.5) continue;                       // not on cliffs
    const scale = 0.8 + rand() * 1.1;
    e.set(0, rand() * Math.PI * 2, 0); q.setFromEuler(e); s.setScalar(scale);
    v.set(x, h + 0.35 * scale, z); m.compose(v, q, s); trunks.setMatrixAt(placed, m);
    v.set(x, h + (0.7 + 1.2) * scale, z); m.compose(v, q, s); crowns.setMatrixAt(placed, m);
    placed++;
  }
  trunks.count = crowns.count = placed;
  trees = new THREE.Group(); trees.add(trunks, crowns);
  scene.add(trees);
  return { seed, trees: placed, vertices: pos.count };
}

// ---------- run ----------
let seed = 1337;
let info = buildWorld(seed);
const stats = document.getElementById('stats');
document.getElementById('regen').addEventListener('click', () => {
  seed = (Math.random() * 1e9) | 0;
  info = buildWorld(seed);
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const clock = new THREE.Clock();
let frames = 0;
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  const az = t * 0.03;                                   // slow sun orbit
  sun.position.set(Math.cos(az) * 90, 62, Math.sin(az) * 90);
  if (water) water.position.y = -1.55 + Math.sin(t * 0.8) * 0.05;
  controls.update();
  renderer.render(scene, camera);
  frames++;
  if (frames === 1 || frames % 30 === 0) {
    stats.textContent =
      `seed ${info.seed} · terrain ${SEG}×${SEG} (${info.vertices.toLocaleString()} verts) · ` +
      `${info.trees} instanced trees · draw calls ${renderer.info.render.calls} · ` +
      `triangles ${renderer.info.render.triangles.toLocaleString()}`;
  }
});

// exposed for automated verification (headless render check)
window.__proof = { renderer, scene, camera, get info() { return info; } };
