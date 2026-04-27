/* ═══════════════════════════════════════════════════════════════════════════
   ORION — vitrina3d.js
   Three.js glass showcase viewer with drag-to-rotate
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('vitrina3d');
if (!container) throw new Error('vitrina3d container not found');

/* ─── SCENE ────────────────────────────────────────────────────────────── */
const scene = new THREE.Scene();

/* ─── CAMERA ───────────────────────────────────────────────────────────── */
const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
camera.position.set(0, 0.6, 6); // Alejar la cámara para que la vitrina sea completamente visible

/* ─── RENDERER ──────────────────────────────────────────────────────────── */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled  = false;
renderer.shadowMap.type     = THREE.PCFSoftShadowMap;
renderer.toneMapping        = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
container.appendChild(renderer.domElement);

/* ─── ORBIT CONTROLS ────────────────────────────────────────────────────── */
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping    = true;
controls.dampingFactor    = 0.06;
controls.rotateSpeed      = 0.7;
controls.enablePan        = false;
controls.minDistance      = 2.5;
controls.maxDistance      = 7;
controls.minPolarAngle    = Math.PI * 0.2;
controls.maxPolarAngle    = Math.PI * 0.78;
controls.autoRotate       = true;
controls.autoRotateSpeed  = 0.5;

/* stop auto-rotate on interaction, resume after 3s */
container.addEventListener('pointerdown', () => {
  controls.autoRotate = false;
  clearTimeout(container._resumeTimer);
  container._resumeTimer = setTimeout(() => { controls.autoRotate = true; }, 3000);
});

/* ─── LIGHTS ────────────────────────────────────────────────────────────── */
// ambient
scene.add(new THREE.AmbientLight(0x1a1f4a, 2.0));

// main directional (top-front)
const dirLight = new THREE.DirectionalLight(0x8899ff, 3.0);
dirLight.position.set(3, 6, 4);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(512, 512);
scene.add(dirLight);

// fill (back-right)
const fillLight = new THREE.DirectionalLight(0xa78bfa, 1.2);
fillLight.position.set(-3, 2, -3);
scene.add(fillLight);

// interior LED strip
const ledLight = new THREE.PointLight(0x88aaff, 4, 3.5);
ledLight.position.set(0, 0.85, 0);
scene.add(ledLight);

// floor bounce (warm)
const bounceLight = new THREE.PointLight(0x6655dd, 2.5, 4);
bounceLight.position.set(0, -1.8, 0.5);
scene.add(bounceLight);

// rim light (accent glow)
const rimLight = new THREE.PointLight(0x38bdf8, 2.0, 5);
rimLight.position.set(-2.5, 1, -1.5);
scene.add(rimLight);

/* ─── MATERIALS ─────────────────────────────────────────────────────────── */
const glassMat = new THREE.MeshPhysicalMaterial({
  color:            0xaabbff,
  metalness:        0.05,
  roughness:        0.02,
  transmission:     0.92,
  thickness:        0.04,
  transparent:      true,
  opacity:          0.18,
  side:             THREE.DoubleSide,
  envMapIntensity:  1.5,
  reflectivity:     0.8,
});

const frameMat = new THREE.MeshStandardMaterial({
  color:             0x334488,
  metalness:         0.95,
  roughness:         0.08,
  emissive:          new THREE.Color(0x1a2266),
  emissiveIntensity: 0.4,
});

const edgeMat = new THREE.LineBasicMaterial({
  color:   0x6688ff,
  opacity: 0.9,
  transparent: true,
});

const shelfMat = new THREE.MeshStandardMaterial({
  color:     0x1a2255,
  metalness: 0.8,
  roughness: 0.15,
  emissive:  new THREE.Color(0x0a1133),
  emissiveIntensity: 0.5,
});

const baseMat = new THREE.MeshStandardMaterial({
  color:     0x0d1133,
  metalness: 0.9,
  roughness: 0.1,
  emissive:  new THREE.Color(0x3344aa),
  emissiveIntensity: 0.3,
});

/* ─── VITRINA GROUP ──────────────────────────────────────────────────────── */
const vitrina = new THREE.Group();
scene.add(vitrina);

// dimensions
const W_ = 1.1, H_ = 2.0, D_ = 0.6;
const FRAME = 0.04;

/* ── glass body ── */
const bodyGeo  = new THREE.BoxGeometry(W_, H_, D_);
const bodyMesh = new THREE.Mesh(bodyGeo, glassMat);
vitrina.add(bodyMesh);

/* ── glowing edge lines ── */
const edgesGeo  = new THREE.EdgesGeometry(bodyGeo);
const edgeLines = new THREE.LineSegments(edgesGeo, edgeMat);
vitrina.add(edgeLines);

/* ── frame bars (8 corner columns) ── */
function addColumn(x, y, z, h) {
  const geo  = new THREE.BoxGeometry(FRAME, h, FRAME);
  const mesh = new THREE.Mesh(geo, frameMat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  vitrina.add(mesh);
}
function addBeam(x, y, z, axis, len) {
  const geo  = axis === 'x'
    ? new THREE.BoxGeometry(len, FRAME, FRAME)
    : new THREE.BoxGeometry(FRAME, FRAME, len);
  const mesh = new THREE.Mesh(geo, frameMat);
  mesh.position.set(x, y, z);
  vitrina.add(mesh);
}

const hw = W_ / 2 - FRAME / 2, hd = D_ / 2 - FRAME / 2;
// vertical columns
addColumn(-hw,  0,  hd, H_);
addColumn( hw,  0,  hd, H_);
addColumn(-hw,  0, -hd, H_);
addColumn( hw,  0, -hd, H_);

// horizontal beams — top & bottom
const beamY = [H_ / 2, -H_ / 2];
beamY.forEach(y => {
  addBeam(0,  y,  hd, 'x', W_ - FRAME);
  addBeam(0,  y, -hd, 'x', W_ - FRAME);
  addBeam(-hw, y, 0, 'z', D_ - FRAME);
  addBeam( hw, y, 0, 'z', D_ - FRAME);
});

/* ── solid base ── */
const baseGeo  = new THREE.BoxGeometry(W_ + 0.06, 0.08, D_ + 0.06);
const baseMesh = new THREE.Mesh(baseGeo, baseMat);
baseMesh.position.y = -H_ / 2 - 0.04;
baseMesh.castShadow = true;
baseMesh.receiveShadow = true;
vitrina.add(baseMesh);

// base LED strip glow (emissive plane)
const ledStripGeo = new THREE.PlaneGeometry(W_ - 0.1, D_ - 0.08);
const ledStripMat = new THREE.MeshBasicMaterial({
  color: 0x7799ff,
  transparent: true,
  opacity: 0.6,
  side: THREE.DoubleSide,
});
const ledStrip = new THREE.Mesh(ledStripGeo, ledStripMat);
ledStrip.rotation.x = -Math.PI / 2;
ledStrip.position.y = H_ / 2 - 0.01;
vitrina.add(ledStrip);

/* ── shelves ── */
function addShelf(y) {
  const geo  = new THREE.BoxGeometry(W_ - FRAME * 2.5, 0.025, D_ - FRAME * 2.5);
  const mesh = new THREE.Mesh(geo, shelfMat);
  mesh.position.y = y;
  mesh.castShadow    = true;
  mesh.receiveShadow = true;
  vitrina.add(mesh);

  // shelf edge glow
  const edgeG = new THREE.EdgesGeometry(geo);
  const el    = new THREE.LineSegments(edgeG, new THREE.LineBasicMaterial({ color: 0x5566cc, opacity: 0.7, transparent: true }));
  el.position.y = y;
  vitrina.add(el);
}
addShelf( 0.35);
addShelf(-0.55);

/* ─── PRODUCTS ───────────────────────────────────────────────────────────── */
const productColors = [
  { body: 0x1a3a6a, top: 0x4488ff },
  { body: 0x2d1a5a, top: 0xa855f7 },
  { body: 0x0a3a3a, top: 0x22d3a5 },
  { body: 0x3a2800, top: 0xfbbf24 },
  { body: 0x1a0a30, top: 0xf472b6 },
  { body: 0x001a33, top: 0x38bdf8 },
];

function addProduct(x, y, z, colIdx, scale = 1) {
  const c   = productColors[colIdx % productColors.length];
  const bH  = (0.14 + Math.random() * 0.1) * scale;
  const bW  = (0.10 + Math.random() * 0.06) * scale;
  const bD  = (0.10 + Math.random() * 0.06) * scale;

  const bodyG = new THREE.BoxGeometry(bW, bH, bD);
  const bodyM = new THREE.MeshStandardMaterial({ color: c.body, metalness: 0.4, roughness: 0.5 });
  const bodyMesh = new THREE.Mesh(bodyG, bodyM);
  bodyMesh.castShadow = true;

  const capG = new THREE.BoxGeometry(bW, 0.02, bD);
  const capM = new THREE.MeshStandardMaterial({
    color: c.top, metalness: 0.6, roughness: 0.3,
    emissive: new THREE.Color(c.top), emissiveIntensity: 0.2,
  });
  const cap = new THREE.Mesh(capG, capM);
  cap.position.y = bH / 2 + 0.01;

  const group = new THREE.Group();
  group.add(bodyMesh);
  group.add(cap);
  group.position.set(x, y + bH / 2 + 0.015, z);
  group.rotation.y = Math.random() * 0.4 - 0.2;
  vitrina.add(group);
}

// top shelf products (y = 0.35)
const sy1 = 0.35 + 0.013;
addProduct(-0.30, sy1, 0,     0);
addProduct(-0.13, sy1, 0.08,  1);
addProduct( 0.00, sy1, -0.05, 2);
addProduct( 0.14, sy1, 0.06,  3);
addProduct( 0.30, sy1, -0.02, 4);
addProduct(-0.14, sy1,-0.10,  5);
addProduct( 0.10, sy1,-0.12,  0, 0.8);

// middle shelf (y = -0.55)
const sy2 = -0.55 + 0.013;
addProduct(-0.28, sy2, 0.05,  2);
addProduct(-0.10, sy2,-0.06,  5);
addProduct( 0.04, sy2, 0.08,  1);
addProduct( 0.20, sy2,-0.02,  3);
addProduct( 0.32, sy2, 0.06,  4);
addProduct(-0.20, sy2,-0.10,  0, 0.9);

// bottom floor products (y = -1.0)
const sy3 = -H_ / 2 + 0.013;
addProduct(-0.22, sy3, 0,     3, 1.2);
addProduct( 0.00, sy3, 0.02,  1, 1.3);
addProduct( 0.22, sy3,-0.02,  2, 1.1);

/* ─── FLOOR REFLECTION ───────────────────────────────────────────────────── */
const floorGeo = new THREE.CircleGeometry(3, 64);
const floorMat = new THREE.MeshStandardMaterial({
  color:     0x080c22,
  metalness: 0.8,
  roughness: 0.3,
  transparent: true,
  opacity: 0.6,
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x   = -Math.PI / 2;
floor.position.y   = -H_ / 2 - 0.08;
floor.receiveShadow = true;
scene.add(floor);

/* floor glow ring */
const ringGeo = new THREE.RingGeometry(0.6, 0.65, 64);
const ringMat = new THREE.MeshBasicMaterial({
  color: 0x4466ff, side: THREE.DoubleSide, transparent: true, opacity: 0.35,
});
const ring = new THREE.Mesh(ringGeo, ringMat);
ring.rotation.x = -Math.PI / 2;
ring.position.y = floor.position.y + 0.001;
scene.add(ring);

/* ─── FLOATING PARTICLES ─────────────────────────────────────────────────── */
const PARTICLE_COUNT = 60;
const pPositions = new Float32Array(PARTICLE_COUNT * 3);
const pVelocities = [];

for (let i = 0; i < PARTICLE_COUNT; i++) {
  pPositions[i * 3 + 0] = (Math.random() - 0.5) * 2.2;
  pPositions[i * 3 + 1] = (Math.random() - 0.5) * H_ * 0.9;
  pPositions[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
  pVelocities.push({
    vy:    0.001 + Math.random() * 0.002,
    phase: Math.random() * Math.PI * 2,
  });
}

const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));

const pMat = new THREE.PointsMaterial({
  color: 0x8899ff, size: 0.015, transparent: true, opacity: 0.6,
  sizeAttenuation: true,
});
const particles = new THREE.Points(pGeo, pMat);
scene.add(particles);

/* ─── RESIZE ────────────────────────────────────────────────────────────── */
const ro = new ResizeObserver(() => {
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
});
ro.observe(container);

/* ─── ANIMATE ───────────────────────────────────────────────────────────── */
let t = 0;
function animate() {
  controls.update();

  // LED strip pulse
  ledLight.intensity = 3.5 + 1.5 * Math.sin(t * 1.2);
  ledStripMat.opacity = 0.45 + 0.2 * Math.sin(t * 1.2);

  // bounce light pulse
  bounceLight.intensity = 2.0 + 1.0 * Math.sin(t * 0.7 + 1.0);

  // particle float
  const pos = pGeo.attributes.position;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const v = pVelocities[i];
    pos.array[i * 3 + 1] += v.vy;
    pos.array[i * 3 + 0] += Math.sin(t + v.phase) * 0.0003;
    // wrap
    if (pos.array[i * 3 + 1] > H_ / 2 + 0.2) {
      pos.array[i * 3 + 1] = -H_ / 2 - 0.2;
    }
  }
  pos.needsUpdate = true;

  // ring glow pulse
  ringMat.opacity = 0.25 + 0.15 * Math.sin(t * 0.8);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
