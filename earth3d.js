/* ═══════════════════════════════════════════════════════════════════════════
   ORION — earth3d.js   (Three.js r160 ES module)
   Photorealistic Earth with NASA 4K textures, atmosphere shader,
   cloud layer, night-lights, mouse tilt, scroll parallax.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';

/* ─── TEXTURES via jsDelivr CDN (CORS-enabled, cached globally) ─────────── */
const CDN  = 'https://cdn.jsdelivr.net/gh/turban/webgl-earth@master/images/';
const TEX  = {
  day:      CDN + '2_no_clouds_4k.jpg',
  night:    CDN + '5_night_4k.jpg',
  clouds:   CDN + 'fair_clouds_4k.png',
  bump:     CDN + 'elev_bump_4k.jpg',
  specular: CDN + 'water_4k.png',
};

/* ─── SHADER: Fresnel atmosphere ─────────────────────────────────────────── */
const ATMO_VERT = `
  varying vec3 vNormal;
  void main(){
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
  }`;

const ATMO_FRAG = `
  varying vec3 vNormal;
  void main(){
    float rim = 1.0 - dot(vNormal, vec3(0.0,0.0,1.0));
    float i   = pow(clamp(rim,0.0,1.0), 3.6) * 1.8;
    gl_FragColor = vec4(mix(vec3(0.1,0.4,1.0), vec3(0.45,0.72,1.0), rim), i);
  }`;

/* ─── SETUP ──────────────────────────────────────────────────────────────── */
const wrap = document.getElementById('earth-wrap');
if (!wrap) { console.error('[earth3d] #earth-wrap not found'); }

/* Pixel size — derive from CSS vmin (150vmin) at current viewport */
function pxSize() {
  return Math.round(Math.min(window.innerWidth, window.innerHeight) * 1.5);
}

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping         = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
wrap.appendChild(renderer.domElement);

/* set initial size */
(function setSize() {
  const s = pxSize();
  renderer.setSize(s, s, false);   // false = don't overwrite canvas CSS
})();

window.addEventListener('resize', () => {
  const s = pxSize();
  renderer.setSize(s, s, false);
}, { passive: true });

/* ─── SCENE & CAMERA ─────────────────────────────────────────────────────── */
const scene  = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.z = 2.9;

/* ─── LIGHTS ─────────────────────────────────────────────────────────────── */
const sun = new THREE.DirectionalLight(0xfff5e8, 3.0);
sun.position.set(5, 2, 4);
scene.add(sun);
scene.add(new THREE.AmbientLight(0x0d1a36, 1.4));
const fill = new THREE.DirectionalLight(0x1a2d5a, 0.3);
fill.position.set(-5, -1, -3);
scene.add(fill);

/* ─── GEOMETRY (shared) ──────────────────────────────────────────────────── */
const GEO = new THREE.SphereGeometry(1, 80, 80);

/* ─── MATERIALS — start with placeholder colors, upgrade when tex loads ──── */
const earthMat = new THREE.MeshPhongMaterial({
  color:     new THREE.Color(0x1a5f8a),   // placeholder: ocean blue
  specular:  new THREE.Color(0x3a5580),
  shininess: 20,
});
const nightMat = new THREE.MeshPhongMaterial({
  color:       new THREE.Color(0x000000),
  blending:    THREE.AdditiveBlending,
  transparent: true,
  opacity:     0,
  depthWrite:  false,
});
const cloudMat = new THREE.MeshPhongMaterial({
  transparent: true,
  opacity:     0,
  depthWrite:  false,
});

/* ─── MESHES ─────────────────────────────────────────────────────────────── */
const earth     = new THREE.Mesh(GEO, earthMat);
const nightMesh = new THREE.Mesh(GEO, nightMat);
const clouds    = new THREE.Mesh(new THREE.SphereGeometry(1.012, 80, 80), cloudMat);
scene.add(earth, nightMesh, clouds);

/* ─── ATMOSPHERE ─────────────────────────────────────────────────────────── */
const atmo = new THREE.Mesh(
  new THREE.SphereGeometry(1.16, 80, 80),
  new THREE.ShaderMaterial({
    vertexShader:   ATMO_VERT,
    fragmentShader: ATMO_FRAG,
    blending:       THREE.AdditiveBlending,
    side:           THREE.BackSide,
    transparent:    true,
    depthWrite:     false,
  })
);
scene.add(atmo);

/* inner haze on FrontSide */
scene.add(new THREE.Mesh(
  new THREE.SphereGeometry(1.005, 80, 80),
  new THREE.ShaderMaterial({
    vertexShader: ATMO_VERT,
    fragmentShader: `
      varying vec3 vNormal;
      void main(){
        float rim = 1.0 - dot(vNormal, vec3(0.0,0.0,1.0));
        float i   = pow(clamp(rim,0.0,1.0), 7.0) * 0.9;
        gl_FragColor = vec4(0.3,0.6,1.0, i);
      }`,
    blending:    THREE.AdditiveBlending,
    side:        THREE.FrontSide,
    transparent: true,
    depthWrite:  false,
  })
));

/* ─── LOAD TEXTURES (async, upgrade materials when ready) ────────────────── */
const loader = new THREE.TextureLoader();

function loadTex(url, onLoad) {
  loader.load(url, onLoad,
    undefined,
    err => console.warn('[earth3d] texture failed:', url, err)
  );
}

/* day map */
loadTex(TEX.day, tex => {
  tex.colorSpace  = THREE.SRGBColorSpace;
  earthMat.map    = tex;
  earthMat.color.set(0xffffff);          // let texture take over color
  earthMat.needsUpdate = true;
});

/* bump */
loadTex(TEX.bump, tex => {
  earthMat.bumpMap   = tex;
  earthMat.bumpScale = 0.04;
  earthMat.needsUpdate = true;
});

/* specular */
loadTex(TEX.specular, tex => {
  earthMat.specularMap = tex;
  earthMat.specular.set(0x4466aa);
  earthMat.needsUpdate = true;
});

/* night lights */
loadTex(TEX.night, tex => {
  tex.colorSpace      = THREE.SRGBColorSpace;
  nightMat.map        = tex;
  nightMat.opacity    = 0.85;
  nightMat.needsUpdate = true;
});

/* clouds */
loadTex(TEX.clouds, tex => {
  cloudMat.alphaMap   = tex;
  cloudMat.map        = tex;
  cloudMat.opacity    = 0.6;
  cloudMat.needsUpdate = true;
});

/* ─── INTERACTION ────────────────────────────────────────────────────────── */
let tgtX = 0, tgtY = 0, curX = 0, curY = 0, rotY = 0;

window.addEventListener('mousemove', e => {
  tgtX = (e.clientY / window.innerHeight - 0.5) *  0.30;
  tgtY = (e.clientX / window.innerWidth  - 0.5) * -0.22;
}, { passive: true });

/* ─── RENDER LOOP ────────────────────────────────────────────────────────── */
(function tick() {
  requestAnimationFrame(tick);

  curX += (tgtX - curX) * 0.03;
  curY += (tgtY - curY) * 0.03;
  rotY += 0.0014;                        // full rotation ≈ 75 s

  const rx = curX, ry = rotY + curY;
  earth.rotation.set(rx, ry, 0);
  nightMesh.rotation.set(rx, ry, 0);
  clouds.rotation.set(rx, ry + rotY * 0.10, 0);
  atmo.rotation.set(rx, ry, 0);

  renderer.render(scene, camera);
})();
