import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { containsProfanity } from './chat-filter.js';
import './style.css';

const game = document.querySelector('#game');
const townName = document.querySelector('#town-name');
const loadingScreen = document.querySelector('#loading');
const toast = document.querySelector('#toast');
const healthValue = document.querySelector('#health-value');
const heartRow = document.querySelector('#heart-row');
const discoveryCount = document.querySelector('#discovery-count');
const relicCount = document.querySelector('#relic-count');
const moneyCount = document.querySelector('#money-count');
const barMoneyCount = document.querySelector('#bar-money-count');
const woodCount = document.querySelector('#wood-count');
const dirtCount = document.querySelector('#dirt-count');
const weaponStatus = document.querySelector('#weapon-status');
const interactionPrompt = document.querySelector('#interaction-prompt');
const sleepOverlay = document.querySelector('#sleep-overlay');
const toolSlots = [...document.querySelectorAll('.tool-slot')];
const houseCount = document.querySelector('#house-count');
const tableCount = document.querySelector('#table-count');
const woolCount = document.querySelector('#wool-count');
const bedCount = document.querySelector('#bed-count');
const lockedPointer = document.querySelector('#locked-pointer');
const foodCount = document.querySelector('#food-count');
const filterCount = document.querySelector('#filter-count');
const waterValue = document.querySelector('#water-value');
const waterFill = document.querySelector('#water-fill');
const manaValue = document.querySelector('#mana-value');
const manaFill = document.querySelector('#mana-fill');
const shopModal = document.querySelector('#shop-modal');
const shopMoney = document.querySelector('#shop-money');
const shopClose = document.querySelector('#shop-close');
const shopButtons = [...document.querySelectorAll('[data-buy]')];
const worldMapModal = document.querySelector('#world-map-modal');
const worldMapCanvas = document.querySelector('#world-map-canvas');
const worldMapClose = document.querySelector('#world-map-close');
const worldMapButton = document.querySelector('#world-map-button');
const worldMinimapCanvas = document.querySelector('#world-minimap-canvas');
const multiplayerStatus = document.querySelector('#multiplayer-status');
const chatPanel = document.querySelector('#chat-panel');
const chatToggle = document.querySelector('#chat-toggle');
const chatInput = document.querySelector('#chat-input');
const chatForm = document.querySelector('#chat-form');
const chatMessages = document.querySelector('#chat-messages');
const chatFeedback = document.querySelector('#chat-feedback');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x83bce4);
scene.fog = new THREE.Fog(0x83bce4, 225, 520);

const toonGradient = new THREE.DataTexture(
  new Uint8Array([72, 118, 166, 211, 255]),
  5,
  1,
  THREE.RedFormat,
);
toonGradient.minFilter = THREE.NearestFilter;
toonGradient.magFilter = THREE.NearestFilter;
toonGradient.generateMipmaps = false;
toonGradient.needsUpdate = true;

const materialCache = new Map();
const makeMaterial = (color, roughness = 0.84, metalness = 0.02, map = null) => {
  const isMetal = metalness >= 0.6;
  const key = `${color}:${isMetal ? roughness : 'toon'}:${isMetal ? metalness : ''}:${map?.uuid ?? ''}`;
  if (!materialCache.has(key)) {
    materialCache.set(key, isMetal
      ? new THREE.MeshStandardMaterial({
        color, roughness, metalness, map, bumpMap: map, bumpScale: map ? 0.012 : 0,
      })
      : new THREE.MeshToonMaterial({
        color, gradientMap: toonGradient, map, bumpMap: map, bumpScale: map ? 0.012 : 0,
      }));
  }
  return materialCache.get(key);
};

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(800, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDirection;
      void main() {
        float height = smoothstep(-0.12, 0.72, vDirection.y);
        vec3 horizon = vec3(0.69, 0.82, 0.94);
        vec3 zenith = vec3(0.1, 0.34, 0.67);
        vec3 skyColor = mix(horizon, zenith, height);
        float sun = max(dot(normalize(vDirection), normalize(vec3(-0.5, 0.48, 0.7))), 0.0);
        float glow = pow(sun, 36.0);
        float disk = smoothstep(0.99945, 0.99978, sun);
        skyColor += vec3(1.0, 0.68, 0.34) * glow * 0.42;
        skyColor += vec3(1.0, 0.94, 0.77) * disk;
        gl_FragColor = vec4(skyColor, 1.0);
      }
    `,
  }),
);
scene.add(sky);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 700);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.domElement.setAttribute('aria-label', '3D game world. Move the mouse to look and use the keyboard to explore.');
renderer.domElement.tabIndex = 0;
game.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdce9f2, 0x536443, 1.35));
const skyFill = new THREE.DirectionalLight(0xb9d8ff, 0.72);
skyFill.position.set(45, 28, -55);
scene.add(skyFill);
const sunlight = new THREE.DirectionalLight(0xffe6af, 3.6);
sunlight.position.set(-55, 85, 28);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(3072, 3072);
sunlight.shadow.camera.near = 1;
sunlight.shadow.camera.far = 320;
sunlight.shadow.camera.left = -150;
sunlight.shadow.camera.right = 150;
sunlight.shadow.camera.top = 150;
sunlight.shadow.camera.bottom = -150;
sunlight.shadow.normalBias = 0.035;
sunlight.shadow.bias = -0.00008;
scene.add(sunlight);
scene.add(sunlight.target);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.25,
  0.55,
  0.84,
));
composer.addPass(new OutputPass());

function createSurfaceTexture(baseColor, detailColor, seed, repeatX, repeatY, grainCount = 12000) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  context.fillStyle = baseColor;
  context.fillRect(0, 0, size, size);

  let state = seed;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < grainCount; i += 1) {
    const x = next() * size;
    const y = next() * size;
    const radius = 0.2 + next() * 1.5;
    context.globalAlpha = 0.08 + next() * 0.18;
    context.fillStyle = detailColor;
    context.beginPath();
    context.ellipse(x, y, radius * (0.55 + next()), radius, next() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;
  return texture;
}

const surfaceTextures = {
  grass: createSurfaceTexture('#f3f5ed', '#65744b', 1729, 74, 74, 18000),
  sand: createSurfaceTexture('#e4d2a4', '#927549', 2791, 1, 42, 14000),
  dirt: createSurfaceTexture('#c7ad7f', '#71583b', 3947, 2, 2, 15000),
  wood: createSurfaceTexture('#c2a17a', '#553923', 8111, 1, 1, 9000),
  stone: createSurfaceTexture('#c8c9c1', '#505954', 9721, 1, 1, 16000),
  foliage: createSurfaceTexture('#e3e7d9', '#62724e', 1249, 1, 1, 20000),
};

const materials = {
  grass: new THREE.MeshToonMaterial({
    color: 0xffffff,
    gradientMap: toonGradient,
    map: surfaceTextures.grass,
    bumpMap: surfaceTextures.grass,
    bumpScale: 0.025,
    vertexColors: true,
  }),
  path: makeMaterial(0xc9ae79, 0.98, 0, surfaceTextures.dirt),
  wood: makeMaterial(0x805536, 0.86, 0, surfaceTextures.wood),
  roof: makeMaterial(0xb56d48, 0.84, 0, surfaceTextures.wood),
  stone: makeMaterial(0x969b91, 0.94, 0, surfaceTextures.stone),
  leaf: makeMaterial(0x4f794d, 0.92, 0, surfaceTextures.foliage),
  sand: makeMaterial(0xd5b773, 0.98, 0, surfaceTextures.sand),
  water: new THREE.MeshToonMaterial({
    color: 0x5ca7ad,
    gradientMap: toonGradient,
  }),
};

const waterUniforms = { uTime: { value: 0 } };
const animatedWaterMaterial = new THREE.ShaderMaterial({
  uniforms: waterUniforms,
  vertexShader: `
    uniform float uTime;
    varying vec3 vWorldPosition;
    void main() {
      vec3 displaced = position;
      displaced.z += sin(position.x * 0.12 + uTime * 0.8) * 0.035
        + cos(position.y * 0.1 - uTime * 0.65) * 0.025;
      vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    varying vec3 vWorldPosition;
    void main() {
      float swell = sin(vWorldPosition.x * 0.055 + uTime * 0.55
        + sin(vWorldPosition.z * 0.04 - uTime * 0.3) * 1.4)
        * cos(vWorldPosition.z * 0.045 - uTime * 0.42);
      float ripples = sin(vWorldPosition.x * 0.17 + vWorldPosition.z * 0.11 + uTime * 1.1);
      float shallow = smoothstep(-0.65, 0.75, swell);
      float crest = smoothstep(0.58, 0.95, swell + ripples * 0.12);
      vec3 deepColor = vec3(0.025, 0.17, 0.39);
      vec3 shallowColor = vec3(0.08, 0.43, 0.66);
      vec3 crestColor = vec3(0.66, 0.87, 0.97);
      vec3 color = mix(deepColor, shallowColor, shallow);
      color = mix(color, crestColor, crest * 0.36);
      vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
      float fresnel = pow(1.0 - max(dot(viewDirection, vec3(0.0, 1.0, 0.0)), 0.0), 2.0);
      color = mix(color, vec3(0.5, 0.78, 0.72), fresnel * 0.24);
      float glintWave = sin(vWorldPosition.x * 0.31 + uTime * 0.72)
        * cos(vWorldPosition.z * 0.27 - uTime * 0.58);
      float glint = pow(max(glintWave, 0.0), 12.0) * (0.25 + fresnel * 0.75);
      float shoreFoam = exp(-abs(vWorldPosition.x - 180.0) * 0.42)
        * (0.55 + 0.45 * sin(vWorldPosition.z * 0.16 + uTime * 0.8));
      color += vec3(0.56, 0.76, 0.76) * glint * 0.38;
      color = mix(color, vec3(0.72, 0.83, 0.77), shoreFoam * 0.22);
      gl_FragColor = vec4(color, 1.0);
    }
  `,
});

function terrainSurfaceHeightAt(x, z) {
  return (
    Math.sin(x * 0.035) * Math.cos(z * 0.027)
    + Math.sin((x + z) * 0.018) * 0.55
  ) * 0.13 - 0.13;
}

const terrainGeometry = new THREE.PlaneGeometry(420, 420, 220, 220);
const terrainPositions = terrainGeometry.attributes.position;
const terrainColors = new Float32Array(terrainPositions.count * 3);
const terrainBase = new THREE.Color(0x83b85b);
const terrainBiomes = [
  { x: -140, z: -115, radius: 72, color: new THREE.Color(0x397d4e) },
  { x: 130, z: -100, radius: 76, color: new THREE.Color(0xe4b958) },
  { x: -140, z: 140, radius: 76, color: new THREE.Color(0x9ca7a0) },
  { x: 145, z: 125, radius: 68, color: new THREE.Color(0x55aaa0) },
];
for (let i = 0; i < terrainPositions.count; i += 1) {
  const x = terrainPositions.getX(i);
  const z = -terrainPositions.getY(i);
  terrainPositions.setZ(i, terrainSurfaceHeightAt(x, z) + 0.13);
  const color = terrainBase.clone();
  for (const biome of terrainBiomes) {
    const distance = Math.hypot(x - biome.x, z - biome.z);
    const blend = 1 - THREE.MathUtils.smoothstep(distance, biome.radius * 0.58, biome.radius);
    color.lerp(biome.color, blend);
  }
  color.toArray(terrainColors, i * 3);
}
terrainGeometry.setAttribute('color', new THREE.BufferAttribute(terrainColors, 3));
terrainGeometry.computeVertexNormals();

const ground = new THREE.Mesh(terrainGeometry, materials.grass);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.13;
ground.receiveShadow = true;
scene.add(ground);

const colliders = [];
const dungeonColliders = [];
const climbableHills = [];
const doors = [];
const beds = [];
const trees = [];
const ladders = [];
const npcs = [];
const craftingTables = [];
const sheep = [];
const placedHouses = [];
const placedCraftingTables = [];
const placedBeds = [];
const playerHouseScale = 1.9;
let respawnHouse = null;
let activeDungeon = false;
let dungeonReturnPosition = null;
let activeDungeonGate = null;
const grandDungeon = { x: 500, z: 0, halfWidth: 120, halfDepth: 95 };
const starterRespawn = { x: 0, z: 20 };
function addCollider(x, z, radius) {
  const collider = { x, z, radius };
  colliders.push(collider);
  return collider;
}
function addRectangleCollider(x, z, halfWidth, halfDepth) {
  colliders.push({ x, z, halfWidth, halfDepth });
}
function addOrientedCollider(x, z, halfWidth, halfDepth, rotation, offsetX = 0, offsetZ = 0) {
  const collider = {
    x: x + Math.cos(rotation) * offsetX + Math.sin(rotation) * offsetZ,
    z: z - Math.sin(rotation) * offsetX + Math.cos(rotation) * offsetZ,
    halfWidth,
    halfDepth,
    rotation,
    enabled: true,
  };
  colliders.push(collider);
  return collider;
}

const mapEdgeMaterial = makeMaterial(0x596f48);
for (const [x, z, width, depth] of [
  [145, -211, 712, 2], [145, 211, 712, 2], [-211, 0, 2, 422], [501, 0, 2, 422],
]) {
  const edge = new THREE.Mesh(new THREE.BoxGeometry(width, 1.2, depth), mapEdgeMaterial);
  edge.position.set(x, -0.55, z);
  edge.receiveShadow = true;
  scene.add(edge);
}

const water = new THREE.Mesh(new THREE.PlaneGeometry(322, 420, 64, 64), animatedWaterMaterial);
water.rotation.x = -Math.PI / 2;
water.position.set(340, -0.055, 0);
scene.add(water);
const beach = new THREE.Mesh(new THREE.PlaneGeometry(14, 420), materials.sand);
beach.rotation.x = -Math.PI / 2;
beach.position.set(172, -0.02, 0);
beach.receiveShadow = true;
scene.add(beach);

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
const houseSizeMultiplier = 1;

function addBox(parent, size, position, material, castShadow = true) {
  const mesh = new THREE.Mesh(boxGeometry, material);
  mesh.scale.set(...size);
  mesh.position.set(...position);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, radiusTop, radiusBottom, height, position, material, segments = 8) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    material,
  );
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addHill(x, z, width, height, depth, color) {
  const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), makeMaterial(color));
  hill.position.set(x, 0.1, z);
  hill.scale.set(width, height, depth);
  hill.castShadow = true;
  hill.receiveShadow = true;
  scene.add(hill);
  const collider = addCollider(x, z, Math.max(width, depth) * 0.92);
  collider.climbableHill = true;
  climbableHills.push({ x, z, width, height, depth });
  return hill;
}

function addClimbableMountain(x, z, radius, height, color, topRadius = 0) {
  const mountain = new THREE.Mesh(
    topRadius
      ? new THREE.CylinderGeometry(topRadius, radius, height, 22, 4, true)
      : new THREE.ConeGeometry(radius, height, 22, 5),
    makeMaterial(color),
  );
  mountain.position.set(x, height / 2, z);
  mountain.castShadow = true;
  mountain.receiveShadow = true;
  scene.add(mountain);
  const collider = addCollider(x, z, radius);
  collider.climbableHill = true;
  climbableHills.push({
    x,
    z,
    width: radius,
    height,
    depth: radius,
    linear: true,
    topRadius,
  });
  return mountain;
}

function addHouse(x, z, rotation, wallColor, roofColor, scale = 1, hasBed = false) {
  const house = new THREE.Group();
  house.position.set(x, 0, z);
  house.rotation.y = rotation;
  house.scale.setScalar(scale);
  const walls = makeMaterial(wallColor);
  const roof = makeMaterial(roofColor);
  addBox(house, [0.14, 3.2, 4.2], [-2.53, 1.6, 0], walls);
  addBox(house, [0.14, 3.2, 4.2], [2.53, 1.6, 0], walls);
  addBox(house, [5.2, 3.2, 0.14], [0, 1.6, -2.03], walls);
  addBox(house, [2.08, 3.2, 0.14], [-1.56, 1.6, 2.03], walls);
  addBox(house, [2.08, 3.2, 0.14], [1.56, 1.6, 2.03], walls);
  addBox(house, [5, 0.08, 4], [0, -0.07, 0], makeMaterial(0x91ad68));
  if (hasBed) {
    addBox(house, [2.4, 0.38, 3.2], [0, 0.46, -0.4], makeMaterial(0x624b38));
    addBox(house, [2.25, 0.28, 2.85], [0, 0.78, -0.4], makeMaterial(0xe4d8bd));
    addBox(house, [1.45, 0.24, 0.65], [0, 1.02, -1.35], makeMaterial(0xf2e9d8));
    addBox(house, [2.18, 0.06, 1.3], [0, 0, 1.05], makeMaterial(0x347bd1));
  }
  const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.7, 4), roof);
  roofMesh.position.set(0, 4.3, 0);
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.scale.set(1, 1, 0.78);
  roofMesh.castShadow = true;
  house.add(roofMesh);
  const doorHinge = new THREE.Group();
  doorHinge.position.set(-0.525, 0, 2.12);
  addBox(doorHinge, [1.05, 2.1, 0.14], [0.525, 1.05, 0], makeMaterial(0x49392e));
  house.add(doorHinge);
  addBox(house, [0.85, 0.75, 0.12], [-1.6, 2.1, 2.13], makeMaterial(0x83a6a0));
  scene.add(house);

  const wallThickness = 0.18 * scale;
  const sideHalfDepth = 2.1 * scale;
  addOrientedCollider(x, z, 2.6 * scale, wallThickness, rotation, 0, -2.02 * scale);
  for (const side of [-1, 1]) {
    addOrientedCollider(x, z, wallThickness, sideHalfDepth, rotation, side * 2.53 * scale);
    addOrientedCollider(x, z, 1.04 * scale, wallThickness, rotation, side * 1.56 * scale, 2.02 * scale);
  }
  const doorCollider = addOrientedCollider(
    x, z, 0.54 * scale, 0.14 * scale, rotation, 0, 2.12 * scale,
  );
  doors.push({
    name: 'house door',
    hinge: doorHinge,
    collider: doorCollider,
    x: x + Math.sin(rotation) * 2.12 * scale,
    z: z + Math.cos(rotation) * 2.12 * scale,
    open: false,
    targetAngle: 0,
    pendingCollision: false,
  });
  if (hasBed) {
    const bedLocalZ = -0.4 * scale;
    beds.push({
      name: 'Starter Village bed',
      x: x + Math.sin(rotation) * bedLocalZ,
      z: z + Math.cos(rotation) * bedLocalZ,
    });
    addOrientedCollider(x, z, 1.2 * scale, 1.6 * scale, rotation, 0, bedLocalZ);
  }
  return house;
}

function addPlacedHouse(x, z, rotation, scale = playerHouseScale) {
  const colliderStart = colliders.length;
  const doorStart = doors.length;
  const bedStart = beds.length;
  const model = addHouse(x, z, rotation, 0xc6b18b, 0x9b6244, scale);
  const house = {
    x,
    z,
    rotation,
    scale,
    scaleVersion: 3,
    model,
    label: addTownLabel('Wayfarer Home', x, z, '#f1d59d', 8),
    colliders: colliders.slice(colliderStart),
    doors: doors.slice(doorStart),
    beds: beds.slice(bedStart),
  };
  placedHouses.push(house);
  respawnHouse = house;
  return house;
}

function addCraftingTable(x, z) {
  const table = new THREE.Group();
  table.position.set(x, 0, z);
  const wood = makeMaterial(0x805536);
  const top = makeMaterial(0xa98250);
  addBox(table, [2.4, 0.3, 1.6], [0, 1.15, 0], top);
  for (const sideX of [-0.9, 0.9]) {
    for (const sideZ of [-0.5, 0.5]) {
      addBox(table, [0.2, 1.05, 0.2], [sideX, 0.55, sideZ], wood);
    }
  }
  addBox(table, [1.1, 0.08, 0.45], [0, 1.35, 0], makeMaterial(0x6f9068));
  scene.add(table);
  const record = {
    x,
    z,
    model: table,
    collider: addCollider(x, z, 1.2),
    placed: false,
  };
  craftingTables.push(record);
  return record;
}

function addPlaceableBed(x, z) {
  const bed = new THREE.Group();
  bed.position.set(x, 0, z);
  addBox(bed, [2.4, 0.38, 3.2], [0, 0.24, 0], makeMaterial(0x624b38));
  addBox(bed, [2.25, 0.28, 2.85], [0, 0.57, 0], makeMaterial(0xe4d8bd));
  addBox(bed, [2.18, 0.16, 1.7], [0, 0.78, 0.62], makeMaterial(0x8e5660));
  addBox(bed, [2.4, 0.85, 0.22], [0, 0.6, -1.5], makeMaterial(0x805536));
  scene.add(bed);
  const record = {
    name: 'crafted bed',
    x,
    z,
    model: bed,
    collider: addCollider(x, z, 1.8),
    placed: true,
  };
  beds.push(record);
  return record;
}

function addTree(x, z, size = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, terrainSurfaceHeightAt(x, z), z);
  tree.scale.setScalar(size);
  addCylinder(tree, 0.2, 0.38, 3.35, [0, 1.68, 0], materials.wood, 11);
  for (const side of [-1, 1]) {
    const branch = addCylinder(
      tree,
      0.07,
      0.15,
      1.9,
      [side * 0.52, 2.45, 0],
      materials.wood,
      8,
    );
    branch.rotation.z = side * -0.72;
  }
  const canopy = [
    { x: 0, y: 3.65, z: 0, scale: [1.05, 1.1, 1.04], material: materials.leaf },
    {
      x: -0.58,
      y: 3.5,
      z: 0.1,
      scale: [0.78, 0.84, 0.8],
      material: makeMaterial(0x527b48, 0.92, 0, surfaceTextures.foliage),
    },
    {
      x: 0.58,
      y: 3.52,
      z: -0.1,
      scale: [0.8, 0.86, 0.8],
      material: makeMaterial(0x456f43, 0.92, 0, surfaceTextures.foliage),
    },
    {
      x: 0.1,
      y: 4.15,
      z: 0.05,
      scale: [0.72, 0.74, 0.72],
      material: makeMaterial(0x5b814a, 0.92, 0, surfaceTextures.foliage),
    },
  ];
  for (const cluster of canopy) {
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 20, 16),
      cluster.material,
    );
    crown.position.set(cluster.x, cluster.y, cluster.z);
    crown.scale.set(...cluster.scale);
    crown.castShadow = true;
    crown.receiveShadow = true;
    tree.add(crown);
  }
  scene.add(tree);
  const collider = addCollider(x, z, 0.85 * size);
  trees.push({ mesh: tree, x, z, collider, chopped: false });
}

function addPalm(x, z, size = 1) {
  const palm = new THREE.Group();
  palm.position.set(x, terrainSurfaceHeightAt(x, z), z);
  palm.scale.setScalar(size);
  const trunk = addCylinder(palm, 0.12, 0.42, 7.5, [0, 3.75, 0], materials.wood, 7);
  trunk.rotation.z = -0.08;
  const frondMaterial = makeMaterial(0x39734f);
  for (let frond = 0; frond < 7; frond += 1) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 7, 5), frondMaterial);
    leaf.scale.set(2.8, 0.16, 0.62);
    leaf.position.set(1.2, 7.25, 0);
    leaf.rotation.y = (frond / 7) * Math.PI * 2;
    leaf.rotation.z = -0.22;
    leaf.castShadow = true;
    palm.add(leaf);
  }
  scene.add(palm);
  const collider = addCollider(x, z, 0.7 * size);
  trees.push({ mesh: palm, x, z, collider, chopped: false });
}

function addPine(x, z, size = 1, color = 0x355c48) {
  const pine = new THREE.Group();
  pine.position.set(x, terrainSurfaceHeightAt(x, z), z);
  pine.scale.setScalar(size);
  addCylinder(pine, 0.15, 0.28, 3.2, [0, 1.6, 0], materials.wood, 10);
  for (let tier = 0; tier < 4; tier += 1) {
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(1.85 - tier * 0.24, 2.65, 16, 3),
      makeMaterial(color, 0.93, 0, surfaceTextures.foliage),
    );
    crown.position.y = 2.6 + tier * 1.12;
    crown.castShadow = true;
    crown.receiveShadow = true;
    pine.add(crown);
  }
  scene.add(pine);
  const collider = addCollider(x, z, 0.8 * size);
  trees.push({ mesh: pine, x, z, collider, chopped: false });
}

function addCactus(x, z, size = 1) {
  const cactus = new THREE.Group();
  cactus.position.set(x, terrainSurfaceHeightAt(x, z), z);
  cactus.scale.setScalar(size);
  const green = makeMaterial(0x63814d);
  addCylinder(cactus, 0.38, 0.42, 2.6, [0, 1.3, 0], green, 14);
  addCylinder(cactus, 0.15, 0.15, 1.2, [0.45, 1.2, 0], green, 12).rotation.z = -0.7;
  addCylinder(cactus, 0.15, 0.15, 1.05, [0.68, 1.65, 0], green, 12).rotation.z = 0.25;
  scene.add(cactus);
  addCollider(x, z, 0.62 * size);
}

function addMountain(x, z, radius, height, color, exemptions = []) {
  const peak = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 20, 4),
    makeMaterial(color),
  );
  peak.position.set(x, height / 2 - 0.1, z);
  peak.rotation.y = 0.3;
  peak.castShadow = true;
  peak.receiveShadow = true;
  scene.add(peak);
  const collider = addCollider(x, z, radius * 0.94);
  collider.exemptions = exemptions;
}

function addMountainVillage(town) {
  const villageOpening = [{ x: town.x, z: town.z + 4, halfWidth: 48, halfDepth: 34 }];
  addMountain(town.x, town.z + 48, 47, 76, 0x737d78, villageOpening);
  addMountain(town.x - 39, town.z + 44, 31, 57, 0x7d8981, villageOpening);
  addMountain(town.x + 39, town.z + 46, 34, 62, 0x687771, villageOpening);

  const rock = makeMaterial(0x969b91);
  const shadow = new THREE.MeshBasicMaterial({ color: 0x26312f });
  for (const xOffset of [-23, 0, 23]) {
    const entranceX = town.x + xOffset;
    const entranceZ = town.z + 15;
    addBox(scene, [1.4, 6.5, 1.6], [entranceX - 3.1, 3.25, entranceZ], rock);
    addBox(scene, [1.4, 6.5, 1.6], [entranceX + 3.1, 3.25, entranceZ], rock);
    addBox(scene, [7.6, 1.4, 2], [entranceX, 6.2, entranceZ], rock);
    addBox(scene, [4.8, 5.3, 0.18], [entranceX, 2.65, entranceZ + 0.8], shadow, false);
    addCollider(entranceX - 3.1, entranceZ, 1);
    addCollider(entranceX + 3.1, entranceZ, 1);
  }
}

function addTownLabel(text, x, z, tint = '#f2d89d', height = 10) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  context.fillStyle = 'rgba(25, 39, 31, 0.82)';
  context.beginPath();
  context.roundRect(8, 8, 496, 80, 18);
  context.fill();
  context.strokeStyle = 'rgba(238, 216, 170, 0.65)';
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = tint;
  context.font = '600 34px Georgia, serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, 256, 49);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  label.position.set(x, height, z);
  label.scale.set(15, 2.8, 1);
  scene.add(label);
  return label;
}

const towns = [
  { name: 'Starter Village', x: 0, z: 0, wall: 0xc6b18b, roof: 0x9b6244, tint: '#f1d59d' },
  { name: 'Forest Town', x: -140, z: -115, wall: 0x9ca77d, roof: 0x557252, tint: '#c4e0ae' },
  { name: 'Desert Town', x: 130, z: -100, wall: 0xd5b87f, roof: 0xb77546, tint: '#f6d69a' },
  { name: 'Mountain Town', x: -140, z: 140, wall: 0xaaa99c, roof: 0x69757a, tint: '#d8e5e9' },
  { name: 'Coastal Town', x: 145, z: 125, wall: 0xc6c0a3, roof: 0x618f91, tint: '#b9e3e6' },
  { name: 'Tidewatch Isle', x: 258, z: -88, wall: 0xb9a77f, roof: 0x567c77, tint: '#c4e7dc', island: true, islandRadius: 50, grassRadius: 39 },
  { name: 'Shellrest Island', x: 258, z: 88, wall: 0xd0ba8e, roof: 0x557d86, tint: '#c4e5e9', island: true, islandRadius: 50, grassRadius: 39 },
  { name: 'Emberfall Reach', x: 380, z: -115, wall: 0xb77a58, roof: 0x654643, tint: '#f0bc91', island: true, islandRadius: 72, grassRadius: 57, peak: { x: 35, z: 0, radius: 22, height: 24, color: 0x76645a } },
  { name: 'Dawnspire Isle', x: 390, z: 115, wall: 0xc6c08c, roof: 0x617b53, tint: '#e5e9b5', island: true, islandRadius: 72, grassRadius: 57, peak: { x: -35, z: 0, radius: 22, height: 28, color: 0x74836b } },
];
addMountainVillage(towns[3]);

for (const town of towns.filter((place) => place.island)) {
  const shoreRadius = town.islandRadius ?? 37;
  const grassRadius = town.grassRadius ?? 30;
  const beachRing = new THREE.Mesh(new THREE.CircleGeometry(shoreRadius, 48), materials.sand);
  beachRing.rotation.x = -Math.PI / 2;
  beachRing.position.set(town.x, -0.015, town.z);
  scene.add(beachRing);
  const islandGrass = new THREE.Mesh(new THREE.CircleGeometry(grassRadius, 48), makeMaterial(0x91ad68));
  islandGrass.rotation.x = -Math.PI / 2;
  islandGrass.position.set(town.x, 0.005, town.z);
  scene.add(islandGrass);
  if (town.peak) {
    addClimbableMountain(
      town.x + town.peak.x,
      town.z + town.peak.z,
      town.peak.radius,
      town.peak.height,
      town.peak.color,
    );
  }
}

const dungeons = [
  { name: 'Hollowroot Shrine', x: -113, z: -35, tint: '#c4e0ae', stone: 0x667b56, glow: 0x9bdc91, trailTown: 'Forest Town' },
  { name: 'Cinderdeep Catacombs', x: 90, z: -170, tint: '#f4c18c', stone: 0x80614d, glow: 0xff9a62, trailTown: 'Desert Town' },
  { name: 'Crownstone Keep', x: -170, z: 65, tint: '#d8e5e9', stone: 0x778389, glow: 0xa6d7ef, trailTown: 'Mountain Town' },
  { name: 'Tideglass Archive', x: 90, z: 170, tint: '#b9e3e6', stone: 0x577d81, glow: 0x80e0d6, trailTown: 'Coastal Town' },
];

function addDungeon(dungeon) {
  const structure = new THREE.Group();
  structure.position.set(dungeon.x, 0, dungeon.z);
  const stone = makeMaterial(dungeon.stone);
  const trim = makeMaterial(0xd0bd8c);
  const rune = new THREE.MeshBasicMaterial({ color: dungeon.glow });

  addBox(structure, [22, 0.12, 18], [0, 0.06, 0], stone);
  addBox(structure, [18, 0.12, 38], [0, 0.06, -10], stone);
  addBox(structure, [8, 0.12, 8], [0, 0.06, 11], stone);
  addBox(structure, [18, 0.5, 38], [0, 7.75, -10], makeMaterial(0x383b3b));
  for (const side of [-1, 1]) {
    addBox(structure, [0.8, 7.5, 38], [side * 9.2, 3.75, -10], stone);
    addRectangleCollider(dungeon.x + side * 9.2, dungeon.z - 10, 0.4, 19);
  }
  addBox(structure, [18.4, 7.5, 0.8], [0, 3.75, -29.2], stone);
  addRectangleCollider(dungeon.x, dungeon.z - 29.2, 9.2, 0.4);
  const dungeonLight = new THREE.PointLight(dungeon.glow, 6, 32);
  dungeonLight.position.set(0, 5.2, -13);
  structure.add(dungeonLight);
  addBox(structure, [2.2, 1.1, 1.5], [0, 0.55, -23], makeMaterial(0x755133));
  addBox(structure, [2.3, 0.25, 1.6], [0, 1.2, -23], makeMaterial(0xb28a4c));
  const treasure = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshBasicMaterial({ color: dungeon.glow }),
  );
  treasure.position.set(0, 2.05, -23);
  structure.add(treasure);
  for (const side of [-1, 1]) {
    addBox(structure, [4.8, 10, 5.4], [side * 7.6, 6.4, 0], stone);
    addBox(structure, [5.5, 0.7, 6], [side * 7.6, 11.75, 0], trim);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(3.9, 4.5, 5), makeMaterial(dungeon.stone));
    cap.position.set(side * 7.6, 14.3, 0);
    cap.rotation.y = Math.PI / 5;
    cap.castShadow = true;
    structure.add(cap);
    addBox(structure, [1.35, 8.2, 1.5], [side * 3.45, 5.4, 2.4], trim);
    addCollider(dungeon.x + side * 7.6, dungeon.z, 3.1);
  }
  addBox(structure, [8.6, 2.2, 5.3], [0, 11.1, 0], stone);
  const portal = addBox(
    structure,
    [4.7, 5.8, 0.3],
    [0, 3.6, 2.8],
    new THREE.MeshBasicMaterial({ color: 0x1b2a2b }),
    false,
  );
  const gate = new THREE.Group();
  gate.position.set(-2.35, 0, 2.95);
  addBox(gate, [4.7, 5.8, 0.24], [2.35, 3.6, 0], makeMaterial(dungeon.stone));
  for (let bar = 0; bar < 5; bar += 1) {
    addBox(gate, [0.14, 5.5, 0.3], [bar * 0.9 + 0.55, 3.6, 0.02], rune, false);
  }
  structure.add(gate);
  const gateCollider = addOrientedCollider(
    dungeon.x, dungeon.z, 2.35, 0.22, 0, 0, 2.95,
  );
  doors.push({
    name: `${dungeon.name} gate`,
    hinge: gate,
    collider: gateCollider,
    x: dungeon.x,
    z: dungeon.z + 3.4,
    interactionRadius: 10,
    dungeonEntrance: { x: dungeon.x, z: dungeon.z },
    portal,
    open: false,
    targetAngle: 0,
    pendingCollision: false,
  });
  addBox(structure, [0.35, 6.8, 0.4], [-2.65, 3.8, 3.02], rune, false);
  addBox(structure, [0.35, 6.8, 0.4], [2.65, 3.8, 3.02], rune, false);
  addBox(structure, [5.7, 0.35, 0.4], [0, 7.2, 3.02], rune, false);
  addBox(structure, [0.45, 2.3, 0.5], [0, 4.4, 3.12], trim);
  scene.add(structure);
  addTownLabel(dungeon.name, dungeon.x, dungeon.z, dungeon.tint, 19);

  const originTown = towns.find((town) => town.name === dungeon.trailTown);
  const dx = dungeon.x - originTown.x;
  const dz = dungeon.z - originTown.z;
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(3.2, Math.hypot(dx, dz)), materials.path);
  trail.rotation.x = -Math.PI / 2;
  trail.rotation.z = -Math.atan2(dx, dz);
  trail.position.set((originTown.x + dungeon.x) / 2, 0.02, (originTown.z + dungeon.z) / 2);
  scene.add(trail);
}

const landmarks = [
  { name: 'Northwind Lookout', x: -12, z: -176, type: 'tower', color: 0xc3a36b },
  { name: 'Whispering Grove', x: -185, z: -185, type: 'grove', color: 0x8dbb75 },
  { name: 'Fallen Giant', x: 170, z: -145, type: 'colossus', color: 0xcba778 },
  { name: 'Starfall Crater', x: 170, z: 178, type: 'crater', color: 0xa8c6ce },
  { name: 'Emberfall Volcano', x: 70, z: 80, type: 'volcano', color: 0xff7950 },
  { name: 'Sunspire Observatory', x: 35, z: -178, type: 'observatory', color: 0xf0cd83 },
  { name: 'Old Stone Bridge', x: -174, z: 25, type: 'bridge', color: 0xc7c8b3 },
  { name: 'Mosslight Spring', x: -187, z: 186, type: 'spring', color: 0x9fe0c6 },
];
const boarBruteCamps = [
  { x: 120, z: -145 },
  { x: -60, z: 190 },
  { x: 150, z: 20 },
];

function addLandmark(site) {
  const place = new THREE.Group();
  place.position.set(site.x, 0, site.z);
  const stone = makeMaterial(site.color);
  const darkStone = makeMaterial(0x687569);
  const glow = new THREE.MeshBasicMaterial({ color: site.color });

  if (site.type === 'tower') {
    addCylinder(place, 3, 3.8, 1.2, [0, 0.6, 0], darkStone, 8);
    for (let side = 0; side < 4; side += 1) {
      const angle = side * Math.PI / 2;
      addBox(place, [0.8, 10, 0.8], [Math.sin(angle) * 3.4, 5.5, Math.cos(angle) * 3.4], stone);
    }
    addBox(place, [8, 0.8, 8], [0, 10.5, 0], stone);
    addBox(place, [5, 3.8, 5], [0, 12.8, 0], darkStone);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5, 5, 4), makeMaterial(0x9f6b49));
    roof.position.y = 17;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    place.add(roof);
    addCollider(site.x, site.z, 4.3);
  } else if (site.type === 'grove') {
    addCylinder(place, 7.5, 8, 0.7, [0, 0.35, 0], darkStone, 12);
    for (let pillar = 0; pillar < 9; pillar += 1) {
      const angle = (pillar / 9) * Math.PI * 2;
      const x = Math.cos(angle) * 7;
      const z = Math.sin(angle) * 7;
      addBox(place, [1.1, 4.5 + (pillar % 3), 1.1], [x, 2.6 + (pillar % 3) / 2, z], stone);
      addCollider(site.x + x, site.z + z, 0.9);
    }
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), glow);
    orb.position.y = 5.5;
    place.add(orb);
  } else if (site.type === 'colossus') {
    const body = addBox(place, [5, 3, 11], [0, 1.8, 0], darkStone);
    body.rotation.x = 0.12;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), stone);
    head.position.set(0, 3.5, -5.2);
    head.castShadow = true;
    place.add(head);
    for (const side of [-1, 1]) {
      const arm = addBox(place, [2, 2, 8], [side * 4.4, 1.4, 0.4], stone);
      arm.rotation.z = side * 0.15;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), glow);
      eye.position.set(side * 0.9, 3.7, -7.05);
      place.add(eye);
    }
    addCollider(site.x, site.z, 7);
  } else if (site.type === 'crater') {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(10, 2, 5, 12), stone);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.5;
    rim.castShadow = true;
    place.add(rim);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(8, 12), materials.water);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.06;
    place.add(pool);
    for (let rock = 0; rock < 7; rock += 1) {
      const angle = (rock / 7) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3 + (rock % 3), 5), glow);
      shard.position.set(Math.cos(angle) * 7.3, 1.8, Math.sin(angle) * 7.3);
      shard.rotation.z = (rock % 2 ? 1 : -1) * 0.17;
      shard.castShadow = true;
      place.add(shard);
      addCollider(site.x + Math.cos(angle) * 7.3, site.z + Math.sin(angle) * 7.3, 0.8);
    }
  } else if (site.type === 'volcano') {
    addClimbableMountain(site.x, site.z, 28, 38, 0x594945, 8);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(8, 1.8, 6, 16),
      makeMaterial(0x382f2f),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 38;
    rim.castShadow = true;
    place.add(rim);
    const lava = new THREE.Mesh(
      new THREE.CircleGeometry(6.2, 16),
      new THREE.MeshBasicMaterial({ color: 0xff562e }),
    );
    lava.rotation.x = -Math.PI / 2;
    lava.position.y = 37.85;
    place.add(lava);
    for (const side of [-1, 1]) {
      const stream = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 13, 0.32),
        new THREE.MeshBasicMaterial({ color: 0xff6937 }),
      );
      stream.position.set(side * 9, 18, 8);
      stream.rotation.z = side * -0.22;
      place.add(stream);
    }
  } else if (site.type === 'observatory') {
    addCylinder(place, 6, 7, 1.6, [0, 0.8, 0], darkStone, 10);
    addCylinder(place, 4.7, 5.3, 7, [0, 5, 0], stone, 10);
    addCylinder(place, 6, 6, 1, [0, 8.8, 0], makeMaterial(0xc08d50), 10);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(5.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), glow);
    dome.position.y = 9.3;
    dome.castShadow = true;
    place.add(dome);
    addCollider(site.x, site.z, 5.4);
  } else if (site.type === 'bridge') {
    for (const side of [-1, 1]) {
      addBox(place, [2, 6, 3], [side * 7, 3, 0], stone);
      addBox(place, [2.4, 1, 15], [side * 5.5, 5.5, 0], darkStone);
      addCollider(site.x + side * 7, site.z, 1.6);
    }
    addBox(place, [12, 0.7, 15], [0, 5, 0], stone);
  } else if (site.type === 'spring') {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(8, 12), materials.water);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.04;
    place.add(pool);
    for (let pillar = 0; pillar < 6; pillar += 1) {
      const angle = (pillar / 6) * Math.PI * 2;
      addCylinder(
        place, 0.7, 1.1, 3.4,
        [Math.cos(angle) * 10, 1.7, Math.sin(angle) * 10],
        pillar % 2 ? stone : glow, 6,
      );
      addCollider(site.x + Math.cos(angle) * 10, site.z + Math.sin(angle) * 10, 1.1);
    }
  }

  scene.add(place);
  addTownLabel(site.name, site.x, site.z, `#${new THREE.Color(site.color).getHexString()}`, 18);

  const nearestTown = towns.reduce((nearest, town) => (
    Math.hypot(site.x - town.x, site.z - town.z) < Math.hypot(site.x - nearest.x, site.z - nearest.z)
      ? town
      : nearest
  ));
  const dx = site.x - nearestTown.x;
  const dz = site.z - nearestTown.z;
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(2.8, Math.hypot(dx, dz)), materials.path);
  trail.rotation.x = -Math.PI / 2;
  trail.rotation.z = -Math.atan2(dx, dz);
  trail.position.set((site.x + nearestTown.x) / 2, 0.025, (site.z + nearestTown.z) / 2);
  scene.add(trail);
}

const roads = new THREE.Group();
for (const town of towns.slice(1).filter((place) => !place.island)) {
  const dx = town.x;
  const dz = town.z;
  const length = Math.hypot(dx, dz) + 10;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5.5, length), materials.path);
  road.rotation.x = -Math.PI / 2;
  road.rotation.z = -Math.atan2(dx, dz);
  road.position.set(dx / 2, 0.005, dz / 2);
  roads.add(road);
}
scene.add(roads);

for (const [index, town] of towns.entries()) {
  const offsets = town.island
    ? [[-9, -10], [9, -10], [-9, 10], [9, 10]]
    : index === 3
    ? [[-40, -22], [-13, -31], [14, -31], [41, -22], [-37, 9], [-8, 16], [22, 13]]
    : index === 4
      ? [[-12, -22], [12, -22], [-12, 22], [12, 22]]
      : [[-22, -18], [22, -18], [-22, 18], [22, 18]];
  offsets.forEach(([ox, oz], i) => addHouse(
    town.x + ox,
    town.z + oz,
    i * 0.22,
    town.wall,
    town.roof,
    (town.island ? 1.15 : index === 0 ? 2.2 : index === 3 ? 2.05 : 2.35)
      * houseSizeMultiplier,
    index === 0 && i === 0,
  ));
  const marker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.22, 16),
    makeMaterial(town.roof),
  );
  marker.position.set(town.x, 0.12, town.z + 13);
  marker.castShadow = true;
  scene.add(marker);
  addTownLabel(town.name, town.x, town.z, town.tint);
}

function addTownNpc(town, index) {
  const npc = new THREE.Group();
  const x = town.x + (town.island ? 0 : 4);
  const z = town.z + (town.island ? 0 : 6);
  npc.position.set(x, 0, z);
  const tunic = makeMaterial([0x687d59, 0x7b5d46, 0x627f8b, 0x9b754f][index % 4]);
  const skin = makeMaterial(0xd4a57f);
  addCylinder(npc, 0.42, 0.55, 1.15, [0, 0.9, 0], tunic, 8);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), skin);
  head.position.y = 1.75;
  npc.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 5), makeMaterial(0x513b2e));
  hair.position.set(0, 1.95, -0.07);
  hair.scale.set(1, 0.65, 1);
  npc.add(hair);
  addBox(npc, [0.18, 0.85, 0.18], [-0.53, 0.95, 0], tunic);
  addBox(npc, [0.18, 0.85, 0.18], [0.53, 0.95, 0], tunic);
  scene.add(npc);
  addCollider(x, z, 0.72);
  npcs.push({
    name: ['Mira the Guide', 'Tomas the Forester', 'Sana the Merchant', 'Edda the Climber',
      'Neri the Sailor', 'Pip the Islander', 'Oren the Fisher', 'Rhea the Wayfinder',
      'Sol the Stargazer'][index],
    x,
    z,
    isShopkeeper: town.name === 'Desert Town',
    dialogue: [
      'Welcome! Use 1-4 for tools. Craft a house kit at the table with 10 wood, then press B to build.',
      'Axe down trees for wood. The bow can hit monsters from far away.',
      'Welcome to my trading post! Press E to browse spells and tonics.',
      'Press E at the ladder to climb. W goes up and S goes down.',
      'The sea is safe to swim. Head east to visit the islands.',
      'There are buried coins around our island. Keep your shovel ready!',
      'Try the bow on monsters before they get close.',
      'Welcome to Emberfall Reach! Climb the volcanic ridge and explore the shore.',
      'Dawnspire Isle is yours to explore. The high ridge has a view across the sea.',
    ][index],
  });
}

towns.forEach(addTownNpc);
for (const town of towns.filter((place) => place.peak)) {
  for (const [offsetX, offsetZ] of [
    [-43, -22], [-25, -43], [9, -46], [42, -27],
    [46, 17], [23, 43], [-12, 45], [-45, 19],
  ]) addTree(town.x + offsetX, town.z + offsetZ, 0.8);
  addPalm(town.x - 43, town.z + 4, 0.9);
}
addCraftingTable(-8, -2);

for (const dungeon of dungeons) addDungeon(dungeon);
for (const landmark of landmarks) addLandmark(landmark);
const discoveries = new Set();
const locations = [...towns, ...dungeons, ...landmarks];
const discoverables = locations;
document.querySelector('#discovery-total').textContent = String(discoverables.length);

const random = (() => {
  let seed = 1931;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
})();

const hillLocations = [
  [-107, -2, 15, 5, 14, 0x91aa68],
  [-15, -119, 26, 8, 21, 0x829c5e],
  [15, -110, 17, 5, 17, 0x94a962],
  [42, -72, 20, 7, 24, 0x91a760],
  [113, 26, 19, 6, 20, 0x79945c],
  [114, 59, 18, 6, 16, 0x759361],
  [-116, 20, 20, 6, 17, 0x7d9168],
  [-120, 45, 17, 6, 19, 0x8ba167],
  [8, 120, 23, 7, 21, 0x90a760],
  [64, 158, 19, 7, 18, 0x8fa766],
];
for (const hill of hillLocations) addHill(...hill);

const duneLocations = [
  [80, -35, 20, 4.2, 13, 0xd1b16e],
  [166, -72, 22, 3.5, 14, 0xcaa66b],
  [78, -146, 24, 4.4, 13, 0xd8bc7c],
  [157, -158, 18, 3.3, 12, 0xc8a36a],
];
for (const dune of duneLocations) addHill(...dune);

const flowerSpots = [];
for (let attempt = 0; attempt < 2600 && flowerSpots.length < 360; attempt += 1) {
  const x = random() * 390 - 195;
  const z = random() * 390 - 195;
  if (x > 164) continue;
  if (boarBruteCamps.some((camp) => Math.hypot(x - camp.x, z - camp.z) < 14)) continue;
  if (towns.some((town) => Math.hypot(x - town.x, z - town.z) < 17)) continue;
  if (dungeons.some((dungeon) => Math.hypot(x - dungeon.x, z - dungeon.z) < 17)) continue;
  if (landmarks.some((landmark) => Math.hypot(x - landmark.x, z - landmark.z) < 17)) continue;
  if (hillLocations.some(([hx, hz, width, , depth]) => (
    Math.hypot((x - hx) / width, (z - hz) / depth) < 1.15
  ))) continue;
  if (duneLocations.some(([dx, dz, width, , depth]) => (
    Math.hypot((x - dx) / width, (z - dz) / depth) < 1.2
  ))) continue;
  if (Math.hypot(x - 130, z + 100) < 62 && random() > 0.12) continue;
  flowerSpots.push({ x, z, color: Math.floor(random() * 4), turn: random() * Math.PI * 2 });
}

const stemMaterial = makeMaterial(0x54794b);
const flowerMaterials = [0xf3db87, 0xf2eee0, 0xe7a1a0, 0x9cc8d8].map(makeMaterial);
const flowerStem = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.035, 0.05, 0.42, 5),
  stemMaterial,
  flowerSpots.length,
);
const flowerCenter = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.07, 6, 4),
  makeMaterial(0xe4ae4f),
  flowerSpots.length,
);
const flowerPetals = flowerMaterials.map((material, color) => new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.13, 6, 4),
  material,
  flowerSpots.filter((flower) => flower.color === color).length * 5,
));
const flowerTransform = new THREE.Object3D();
const petalTransform = new THREE.Object3D();
const petalCounts = [0, 0, 0, 0];
flowerSpots.forEach((flower, index) => {
  const surfaceY = terrainSurfaceHeightAt(flower.x, flower.z);
  flowerTransform.position.set(flower.x, surfaceY + 0.21, flower.z);
  flowerTransform.rotation.set(0, flower.turn, 0);
  flowerTransform.scale.setScalar(0.75 + random() * 0.5);
  flowerTransform.updateMatrix();
  flowerStem.setMatrixAt(index, flowerTransform.matrix);

  flowerTransform.position.y = surfaceY + 0.43;
  flowerTransform.scale.setScalar(1);
  flowerTransform.updateMatrix();
  flowerCenter.setMatrixAt(index, flowerTransform.matrix);

  const petals = flowerPetals[flower.color];
  for (let petal = 0; petal < 5; petal += 1) {
    const angle = (petal / 5) * Math.PI * 2 + flower.turn;
    petalTransform.position.set(
      flower.x + Math.cos(angle) * 0.12,
      surfaceY + 0.43,
      flower.z + Math.sin(angle) * 0.12,
    );
    petalTransform.rotation.set(0, -angle, 0);
    petalTransform.scale.set(0.1, 0.14, 0.075);
    petalTransform.updateMatrix();
    petals.setMatrixAt(petalCounts[flower.color]++, petalTransform.matrix);
  }
});
flowerStem.instanceMatrix.needsUpdate = true;
flowerCenter.instanceMatrix.needsUpdate = true;
flowerPetals.forEach((petals) => { petals.instanceMatrix.needsUpdate = true; });
scene.add(flowerStem, flowerCenter, ...flowerPetals);

const clouds = [];
const cloudMaterial = new THREE.MeshToonMaterial({
  color: 0xf6f5f0,
  gradientMap: toonGradient,
  transparent: true,
  opacity: 0.86,
  depthWrite: false,
});
for (let i = 0; i < 12; i += 1) {
  const cloud = new THREE.Group();
  const x = random() * 460 - 230;
  const z = random() * 460 - 230;
  cloud.position.set(x, 38 + random() * 15, z);
  cloud.scale.set(1.8 + random() * 1.8, 0.42 + random() * 0.2, 1);
  for (let puff = 0; puff < 6; puff += 1) {
    const shape = new THREE.Mesh(
      new THREE.SphereGeometry(3 + random() * 2.4, 20, 14),
      cloudMaterial,
    );
    shape.scale.set(1 + random() * 0.55, 0.58 + random() * 0.25, 0.82 + random() * 0.38);
    shape.position.set((puff - 2.5) * 3.1, random() * 1.5, random() * 1.8);
    cloud.add(shape);
  }
  scene.add(cloud);
  clouds.push(cloud);
}

for (let i = 0; i < 300; i += 1) {
  const x = random() * 400 - 200;
  const z = random() * 400 - 200;
  if (x > 163 || towns.some((town) => Math.hypot(x - town.x, z - town.z) < 20)) continue;
  if (boarBruteCamps.some((camp) => Math.hypot(x - camp.x, z - camp.z) < 14)) continue;
  if (dungeons.some((dungeon) => Math.hypot(x - dungeon.x, z - dungeon.z) < 15)) continue;
  if (landmarks.some((landmark) => Math.hypot(x - landmark.x, z - landmark.z) < 16)) continue;
  const inForest = Math.hypot(x + 140, z + 115) < 78;
  const inDesert = Math.hypot(x - 130, z + 100) < 82;
  const inMountain = Math.hypot(x + 140, z - 140) < 78;
  const inCoast = Math.hypot(x - 145, z - 125) < 66;
  if (inForest) addPine(x, z, 0.65 + random() * 0.65, 0x3e6649);
  else if (inDesert) {
    if (random() > 0.45) addCactus(x, z, 0.7 + random() * 0.55);
  } else if (inMountain) addPine(x, z, 0.7 + random() * 0.6, 0x50684f);
  else if (inCoast) {
    if (random() > 0.76) addPalm(x, z, 0.7 + random() * 0.45);
  } else if (x > 26 && z > 20) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), materials.stone);
    rock.position.set(x, 0.8, z);
    rock.scale.set(1.3, 0.8, 1);
    rock.castShadow = true;
    scene.add(rock);
    addCollider(x, z, 1.8);
  } else if (random() > 0.58) addTree(x, z, 0.65 + random() * 0.55);
}

for (const z of [-175, -125, -70, -15, 45, 90, 160, 190]) {
  addPalm(160 + random() * 3, z, 0.78 + random() * 0.25);
}
for (const [x, z] of [[237, -108], [280, -91], [238, 105], [280, 82]]) {
  addPalm(x, z, 0.9);
}

addClimbableMountain(-101, 57, 64, 54, 0x7f8882);
addMountain(-46, 99, 17, 34, 0x727d78);

function overlapsExistingCollider(x, z, padding) {
  return colliders.some((collider) => {
    if (collider.enabled === false) return false;
    if (collider.halfWidth !== undefined) {
      let dx = x - collider.x;
      let dz = z - collider.z;
      if (collider.rotation) {
        const cosine = Math.cos(collider.rotation);
        const sine = Math.sin(collider.rotation);
        [dx, dz] = [dx * cosine - dz * sine, dx * sine + dz * cosine];
      }
      return Math.abs(dx) < collider.halfWidth + padding
        && Math.abs(dz) < collider.halfDepth + padding;
    }
    return Math.hypot(x - collider.x, z - collider.z) < collider.radius + padding;
  });
}

const grassBladeGeometry = new THREE.ConeGeometry(0.07, 0.62, 3);
grassBladeGeometry.translate(0, 0.31, 0);
const grassWindUniforms = { uWindTime: { value: 0 } };
const grassBladeMaterial = makeMaterial(0xffffff, 0.96, 0, surfaceTextures.foliage);
grassBladeMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.uWindTime = grassWindUniforms.uWindTime;
  shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`;
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
      vec4 grassOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float grassGust = sin(uWindTime * 1.2 + grassOrigin.x * 0.15 + grassOrigin.z * 0.12);
      transformed.x += grassGust * position.y * 0.34;
      transformed.z += cos(uWindTime + grassOrigin.x * 0.09) * position.y * 0.16;`,
  );
};
grassBladeMaterial.customProgramCacheKey = () => 'asterra-grass-wind-v1';
const grassBlades = new THREE.InstancedMesh(
  grassBladeGeometry,
  grassBladeMaterial,
  6600,
);
grassBlades.castShadow = false;
grassBlades.receiveShadow = false;
const grassSpots = [];
for (let attempt = 0; attempt < 12000 && grassSpots.length < 2200; attempt += 1) {
  const x = random() * 365 - 205;
  const z = random() * 410 - 205;
  if (x > 158 || Math.hypot(x - 130, z + 100) < 70) continue;
  if (towns.some((town) => Math.hypot(x - town.x, z - town.z) < 17)) continue;
  if (dungeons.some((dungeon) => Math.hypot(x - dungeon.x, z - dungeon.z) < 14)) continue;
  if (landmarks.some((landmark) => Math.hypot(x - landmark.x, z - landmark.z) < 14)) continue;
  if (boarBruteCamps.some((camp) => Math.hypot(x - camp.x, z - camp.z) < 13)) continue;
  if (flowerSpots.some((flower) => Math.hypot(x - flower.x, z - flower.z) < 0.38)) continue;
  if (overlapsExistingCollider(x, z, 1.15)) continue;
  grassSpots.push({ x, z, scale: 0.65 + random() * 0.9 });
}

const grassBlade = new THREE.Object3D();
const grassTint = new THREE.Color();
let grassBladeIndex = 0;
for (const spot of grassSpots) {
  const turn = random() * Math.PI * 2;
  for (let blade = 0; blade < 3; blade += 1) {
    const angle = turn + (blade / 3) * Math.PI * 2;
    grassBlade.position.set(
      spot.x + Math.cos(angle) * 0.09,
      terrainSurfaceHeightAt(spot.x, spot.z) - 0.01,
      spot.z + Math.sin(angle) * 0.09,
    );
    grassBlade.rotation.set(
      (random() - 0.5) * 0.18,
      angle,
      (random() - 0.5) * 0.16,
    );
    const scale = spot.scale * (0.72 + random() * 0.48);
    grassBlade.scale.set(scale, scale, scale);
    grassBlade.updateMatrix();
    grassBlades.setMatrixAt(grassBladeIndex, grassBlade.matrix);
    grassTint.setHSL(0.25 + random() * 0.055, 0.48 + random() * 0.2, 0.36 + random() * 0.2);
    grassBlades.setColorAt(grassBladeIndex, grassTint);
    grassBladeIndex += 1;
  }
}
grassBlades.count = grassBladeIndex;
grassBlades.instanceMatrix.needsUpdate = true;
if (grassBlades.instanceColor) grassBlades.instanceColor.needsUpdate = true;
scene.add(grassBlades);

const avatar = new THREE.Group();
avatar.position.set(0, 0, 20);
scene.add(avatar);

const character = new THREE.Group();
avatar.add(character);
const armor = makeMaterial(0x536d61, 0.52, 0.24);
const armorLight = makeMaterial(0x9d8c65, 0.4, 0.42);
const skin = makeMaterial(0xc8936d, 0.85);
const dark = makeMaterial(0x332f2a, 0.9);
const leather = makeMaterial(0x694731, 0.88);
const metal = makeMaterial(0xb7aa86, 0.32, 0.72);
const torso = addBox(character, [0.95, 1.05, 0.52], [0, 1.8, 0], armor);
addBox(character, [1.02, 0.25, 0.57], [0, 2.35, 0], armorLight);
addBox(character, [0.7, 0.35, 0.59], [0, 1.28, 0], dark);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), skin);
head.position.set(0, 2.65, 0);
head.scale.set(0.9, 1.13, 0.86);
head.castShadow = true;
character.add(head);
const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), armorLight);
helmet.position.set(0, 2.69, 0);
helmet.castShadow = true;
character.add(helmet);
const hair = new THREE.Mesh(
  new THREE.SphereGeometry(0.29, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  leather,
);
hair.position.set(0, 2.68, -0.08);
hair.scale.set(1, 0.7, 0.9);
character.add(hair);
const ears = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), skin);
for (const side of [-1, 1]) {
  const ear = ears.clone();
  ear.position.set(side * 0.29, 2.6, 0);
  character.add(ear);
  const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), metal);
  eyeWhite.position.set(side * 0.11, 2.65, 0.288);
  character.add(eyeWhite);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), dark);
  pupil.position.set(side * 0.11, 2.65, 0.332);
  character.add(pupil);
  const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), armorLight);
  pauldron.position.set(side * 0.58, 2.22, 0);
  pauldron.scale.set(1.15, 0.72, 0.95);
  pauldron.castShadow = true;
  character.add(pauldron);
  const kneeGuard = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), armorLight);
  kneeGuard.position.set(side * 0.27, 0.55, 0.17);
  kneeGuard.scale.set(0.9, 0.65, 0.55);
  character.add(kneeGuard);
}
const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skin);
nose.position.set(0, 2.57, 0.33);
character.add(nose);
addBox(character, [0.12, 0.035, 0.04], [0, 2.48, 0.32], dark);
addBox(character, [0.58, 0.42, 0.08], [0, 1.89, 0.29], armorLight);
const chestStrap = addBox(character, [0.11, 0.88, 0.07], [0, 1.9, 0.35], leather);
chestStrap.rotation.z = -0.48;
const shoulderStrap = addBox(character, [0.11, 0.88, 0.07], [0, 1.9, 0.355], leather);
shoulderStrap.rotation.z = 0.48;
addBox(character, [0.76, 0.13, 0.62], [0, 1.35, 0], leather);
addBox(character, [0.17, 0.17, 0.08], [0, 1.35, 0.34], metal);
for (const x of [-0.2, 0, 0.2]) {
  const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), metal);
  rivet.position.set(x, 1.91, 0.345);
  character.add(rivet);
}

const legPivots = [];
const armPivots = [];
for (const side of [-1, 1]) {
  const leg = new THREE.Group();
  leg.position.set(side * 0.27, 1.12, 0);
  character.add(leg);
  addBox(leg, [0.34, 0.88, 0.36], [0, -0.42, 0], armor);
  addBox(leg, [0.4, 0.24, 0.44], [0, -0.72, 0], leather);
  addBox(leg, [0.42, 0.2, 0.58], [0, -0.83, -0.06], dark);
  addBox(leg, [0.43, 0.09, 0.6], [0, -0.93, -0.06], leather);
  legPivots.push(leg);

  const arm = new THREE.Group();
  arm.position.set(side * 0.62, 2.17, 0);
  character.add(arm);
  addBox(arm, [0.3, 0.72, 0.34], [0, -0.34, 0], armor);
  addBox(arm, [0.35, 0.16, 0.38], [0, -0.58, 0], leather);
  addBox(arm, [0.36, 0.22, 0.38], [0, -0.7, 0], armorLight);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skin);
  hand.position.set(0, -0.83, 0.04);
  hand.scale.set(0.8, 0.9, 0.72);
  arm.add(hand);
  armPivots.push(arm);
}

function createSword(material, length = 1.15) {
  const sword = new THREE.Group();
  addBox(sword, [0.15, length, 0.1], [0, length * 0.55, 0], material);
  const point = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 4), material);
  point.position.y = length + 0.22;
  point.castShadow = true;
  sword.add(point);
  addBox(sword, [0.55, 0.12, 0.16], [0, 0.22, 0], makeMaterial(0xb68b53));
  addBox(sword, [0.14, 0.48, 0.14], [0, -0.08, 0], makeMaterial(0x684632));
  sword.rotation.x = Math.PI / 2;
  sword.position.set(0, -0.7, 0.1);
  return sword;
}

function createRelicAxe() {
  const axe = new THREE.Group();
  const metal = makeMaterial(0xd8b969);
  addBox(axe, [0.16, 1.45, 0.16], [0, 0.42, 0], makeMaterial(0x805536));
  addBox(axe, [0.95, 0.48, 0.2], [0.35, 1.15, 0], metal);
  addBox(axe, [0.3, 0.25, 0.26], [-0.28, 1.15, 0], metal);
  addBox(axe, [0.08, 1.15, 0.08], [0.34, 1.15, 0.12], makeMaterial(0xffdf8b));
  axe.rotation.x = Math.PI / 2;
  axe.position.set(0, -0.7, 0.1);
  return axe;
}

function createShovel() {
  const shovel = new THREE.Group();
  addBox(shovel, [0.14, 1.65, 0.14], [0, 0.35, 0], makeMaterial(0x805536));
  const blade = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.55, 4),
    makeMaterial(0xa7b0a7),
  );
  blade.position.y = 1.3;
  blade.rotation.x = Math.PI;
  shovel.add(blade);
  shovel.rotation.x = Math.PI / 2;
  shovel.position.set(0, -0.7, 0.1);
  return shovel;
}

function createBow() {
  const bow = new THREE.Group();
  const wood = makeMaterial(0x9a6637);
  const curve = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.09, 6, 12, Math.PI), wood);
  curve.rotation.z = Math.PI / 2;
  bow.add(curve);
  addBox(bow, [0.06, 1.2, 0.06], [0, 0.62, 0], makeMaterial(0xe5d5ad));
  bow.rotation.x = Math.PI / 2;
  bow.position.set(0, -0.65, 0.15);
  return bow;
}

function createWoodcutterAxe() {
  const axe = new THREE.Group();
  addBox(axe, [0.15, 1.45, 0.15], [0, 0.42, 0], makeMaterial(0x805536));
  addBox(axe, [0.75, 0.5, 0.2], [0.3, 1.1, 0], makeMaterial(0x9fa99e));
  axe.rotation.x = Math.PI / 2;
  axe.position.set(0, -0.7, 0.1);
  return axe;
}

function createShears() {
  const shears = new THREE.Group();
  const steel = makeMaterial(0xbcc9c1);
  const handle = makeMaterial(0x805536);
  addBox(shears, [0.11, 0.88, 0.1], [-0.16, 0.42, 0], steel);
  addBox(shears, [0.11, 0.88, 0.1], [0.16, 0.42, 0], steel);
  addBox(shears, [0.1, 0.34, 0.1], [-0.19, -0.16, 0], handle);
  addBox(shears, [0.1, 0.34, 0.1], [0.19, -0.16, 0], handle);
  const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 5), steel);
  pivot.position.y = 0.03;
  shears.add(pivot);
  shears.rotation.x = Math.PI / 2;
  shears.position.set(0, -0.7, 0.1);
  return shears;
}

const weapons = {
  'Wayfarer Sword': { model: createSword(makeMaterial(0xc8d7ce)), damage: 1 },
  'Woodcutter Axe': { model: createWoodcutterAxe(), damage: 1.5 },
  Shovel: { model: createShovel(), damage: 0.5 },
  Bow: { model: createBow(), damage: 2 },
  Shears: { model: createShears(), damage: 0.5 },
  'Relic Axe': { model: createRelicAxe(), damage: 2 },
};
const weaponNames = Object.keys(weapons);
let currentWeapon = weaponNames[0];
let ownsRelicAxe = false;
armPivots[1].add(weapons['Wayfarer Sword'].model, weapons['Relic Axe'].model);
for (const [name, weapon] of Object.entries(weapons)) {
  weapon.model.visible = name === currentWeapon;
  if (name !== 'Relic Axe') armPivots[1].add(weapon.model);
}

function updateWeaponStatus() {
  weaponStatus.textContent = currentWeapon === 'Relic Axe'
    ? 'Relic Axe · Q to return to sword'
    : ownsRelicAxe
      ? `${currentWeapon} · 1-5 tools · Q axe`
      : `${currentWeapon} · 1-5 tools · 5 relics: R forge`;
}

function equipTool(name) {
  if (!weapons[name] || (name === 'Relic Axe' && !ownsRelicAxe)) return;
  currentWeapon = name;
  for (const [weaponName, weapon] of Object.entries(weapons)) {
    weapon.model.visible = weaponName === currentWeapon;
  }
  toolSlots.forEach((slot) => slot.classList.toggle('active', slot.dataset.tool === currentWeapon));
  updateWeaponStatus();
  showToast(`Equipped ${currentWeapon}`);
}

function switchWeapon() {
  if (!ownsRelicAxe) {
    showToast('Collect 5 relics, then press R to forge the Relic Axe');
    return;
  }
  if (chatPanel.contains(document.activeElement)) {
    if (event.code === 'Escape' && document.activeElement === chatInput) {
      event.preventDefault();
      chatInput.blur();
    }
    return;
  }
  if (event.code === 'Enter' && !event.repeat) {
    event.preventDefault();
    keys.clear();
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
    chatInput.focus();
    return;
  }
  equipTool(currentWeapon === 'Relic Axe' ? 'Wayfarer Sword' : 'Relic Axe');
}

function forgeRelicAxe() {
  if (ownsRelicAxe) {
    showToast('The Relic Axe is already forged; press Q to switch');
    return;
  }
  if (collectedRelics < 5) {
    showToast(`The Relic Axe needs 5 relics (${collectedRelics}/5)`);
    return;
  }
  collectedRelics -= 5;
  relicCount.textContent = String(collectedRelics);
  ownsRelicAxe = true;
  toolSlots.find((slot) => slot.dataset.tool === 'Relic Axe')?.classList.remove('locked');
  equipTool('Relic Axe');
  showToast('Forged the Relic Axe — press Q to switch weapons');
}

const healthPerHeart = 10;
const startingMaxHealth = healthPerHeart * 10;
const maximumMaxHealth = healthPerHeart * 20;
let maxHealth = startingMaxHealth;
const hearts = [];
function syncHeartDisplay() {
  while (hearts.length < maxHealth / healthPerHeart) {
    const heart = document.createElement('span');
    heart.className = 'heart';
    heart.textContent = '♥';
    heartRow.append(heart);
    hearts.push(heart);
  }
}
let playerHealth = maxHealth;
let collectedRelics = 0;
let collectedMoney = 0;
let collectedWood = 0;
let collectedDirt = 0;
let collectedWool = 0;
let craftedBeds = 0;
let collectedFood = 0;
let hydration = 100;
const maxMana = 100;
let mana = 0;
let knowsEmberBolt = false;
let magicCooldown = 0;
const hasWaterFilter = true;
let houseKits = 1;
let craftingTableKits = 1;
let sleeping = false;
let climbing = false;
let climbingLadder = null;
updateWeaponStatus();
const relics = [];
const moneyDrops = [];
const foodDrops = [];
const digSites = [];
const groundDigs = [];
const projectiles = [];
const enemies = [];
const relicMaterial = new THREE.MeshBasicMaterial({ color: 0xffd878 });
const relicCoreMaterial = makeMaterial(0xf4c666);
const coinMaterial = makeMaterial(0xe5b63c);
const coinRimMaterial = makeMaterial(0xffdf78);
const enemyHitMaterial = makeMaterial(0xf4c6a0);

function addRelic(x, z) {
  const relic = new THREE.Group();
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), relicCoreMaterial);
  crystal.castShadow = true;
  relic.add(crystal);
  const aura = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.045, 5, 14), relicMaterial);
  aura.rotation.x = Math.PI / 2;
  relic.add(aura);
  relic.position.set(x, 0.8, z);
  scene.add(relic);
  relics.push({ mesh: relic, x, z, baseY: 0.8, collected: false });
}

function addMoneyDrop(x, z, amount) {
  const mesh = new THREE.Group();
  for (let index = 0; index < 3; index += 1) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.09, 12), coinMaterial);
    coin.rotation.x = Math.PI / 2;
    coin.position.set((index - 1) * 0.2, 0.6 + index * 0.08, 0);
    coin.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 5, 12), coinRimMaterial);
    rim.position.set(coin.position.x, coin.position.y, 0.055);
    mesh.add(coin, rim);
  }
  mesh.position.set(x, 0, z);
  scene.add(mesh);
  moneyDrops.push({ mesh, x, z, amount, collected: false });
}

function addFoodDrop(x, z) {
  const mesh = new THREE.Group();
  const meat = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 8, 6),
    makeMaterial(0x9c5140),
  );
  meat.scale.set(1.35, 0.8, 0.85);
  mesh.add(meat);
  const bone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.72, 6),
    makeMaterial(0xeee1c5),
  );
  bone.rotation.z = Math.PI / 2;
  mesh.add(bone);
  for (const side of [-1, 1]) {
    const end = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 6, 4),
      makeMaterial(0xeee1c5),
    );
    end.position.x = side * 0.38;
    mesh.add(end);
  }
  mesh.position.set(x, 0.5, z);
  scene.add(mesh);
  foodDrops.push({ mesh, x, z, collected: false });
}

function addDigSite(x, z, amount = 8) {
  const mound = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.55, 0),
    makeMaterial(0x9a8057),
  );
  mound.scale.set(1.5, 0.45, 1.15);
  mound.position.set(x, 0.22, z);
  mound.castShadow = true;
  scene.add(mound);
  digSites.push({ mesh: mound, x, z, amount, dug: false });
}

for (const [x, z, amount] of [
  [-28, 94, 8], [48, 147, 12], [-176, -62, 10], [44, -80, 8],
  [112, 52, 15], [242, -110, 14], [270, 78, 20], [274, -63, 18],
]) addDigSite(x, z, amount);

for (const [index, site] of [...dungeons, ...landmarks].entries()) {
  const angle = index * 2.4;
  const distance = index % 2 ? 11 : 14;
  addRelic(site.x + Math.cos(angle) * distance, site.z + Math.sin(angle) * distance);
}
for (const [x, z] of [[-36, -139], [56, -139], [140, 38], [-81, 160], [24, 178], [155, -44]]) {
  addRelic(x, z);
}
for (const dungeon of dungeons) addRelic(dungeon.x, dungeon.z - 23);

function addEnemy(name, x, z, color, maxEnemyHealth = 5, size = 1) {
  const model = new THREE.Group();
  model.position.set(x, 0, z);
  const modelScale = 1.45 * size;
  model.scale.setScalar(modelScale);
  const hide = makeMaterial(color);
  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), hide);
  body.position.y = 1.05;
  body.scale.set(1, 1.12, 0.9);
  body.castShadow = true;
  model.add(body);
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.9, 5), makeMaterial(0xd0b98b));
    horn.position.set(side * 0.62, 2.02, 0);
    horn.rotation.z = side * -0.5;
    horn.castShadow = true;
    model.add(horn);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), makeMaterial(0xf5edcf));
    eye.position.set(side * 0.34, 1.45, 0.76);
    model.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), makeMaterial(0x482e2b));
    pupil.position.set(side * 0.34, 1.45, 0.89);
    model.add(pupil);
  }
  if (name === 'Boar Brute') {
    const snoutMaterial = makeMaterial(0xb87568);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), snoutMaterial);
    snout.position.set(0, 1.12, 0.94);
    snout.scale.set(1.15, 0.78, 0.76);
    model.add(snout);
    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), makeMaterial(0x543b38));
      nostril.position.set(side * 0.22, 1.12, 1.29);
      model.add(nostril);
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.65, 5), makeMaterial(0xe4d6ae));
      tusk.position.set(side * 0.55, 1.1, 0.88);
      tusk.rotation.z = side * 0.35;
      tusk.rotation.x = Math.PI;
      model.add(tusk);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.35, 7, 5), hide);
      ear.position.set(side * 0.82, 2.0, 0.12);
      ear.scale.set(0.55, 1.25, 0.4);
      model.add(ear);
    }
    const armor = makeMaterial(0x514539);
    addBox(model, [2.4, 0.55, 1.4], [0, 1.9, -0.15], armor);
    addBox(model, [1.4, 0.35, 0.6], [0, 0.35, 0], armor);
  }
  const bar = new THREE.Group();
  const barBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x263129 }),
  );
  const barFill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.1),
    new THREE.MeshBasicMaterial({ color: 0xe27c65 }),
  );
  barFill.position.z = 0.01;
  bar.add(barBack, barFill);
  bar.position.y = 2.75;
  model.add(bar);
  scene.add(model);
  enemies.push({
    name,
    model,
    body,
    bar,
    barFill,
    color: hide,
    position: model.position,
    radius: 1.05 * modelScale,
    health: maxEnemyHealth,
    maxHealth: maxEnemyHealth,
    damage: size > 1 ? 28 : 16,
    contactRange: 1.05 * modelScale + 0.75,
    attackInterval: size > 1 ? 1.15 : 0.85,
    size,
    attackTimer: 0,
    hitTimer: 0,
    alive: true,
    speed: size > 1 ? 2.7 : 3.2 + (enemies.length % 3) * 0.5,
    rewardDropped: false,
  });
}

function addGrandDungeon() {
  const { x, z, halfWidth, halfDepth } = grandDungeon;
  const stone = makeMaterial(0x555956);
  const trim = makeMaterial(0x9ca99b);
  const rune = new THREE.MeshBasicMaterial({ color: 0x68d9e8 });
  addBox(scene, [halfWidth * 2, 0.5, halfDepth * 2], [x, -0.2, z], makeMaterial(0x383d3a));
  addBox(scene, [halfWidth * 2, 0.6, halfDepth * 2], [x, 20.3, z], stone);

  const addWall = (width, depth, wallX, wallZ) => {
    addBox(scene, [width, 20, depth], [wallX, 10, wallZ], stone);
    dungeonColliders.push({
      x: wallX,
      z: wallZ,
      halfWidth: width / 2,
      halfDepth: depth / 2,
      enabled: true,
    });
  };
  addWall(3, halfDepth * 2, x - halfWidth + 1.5, z);
  addWall(3, halfDepth * 2, x + halfWidth - 1.5, z);
  addWall(halfWidth * 2, 3, x, z - halfDepth + 1.5);
  addWall(halfWidth - 20, 3, x - halfWidth / 2 - 10, z + halfDepth - 1.5);
  addWall(halfWidth - 20, 3, x + halfWidth / 2 + 10, z + halfDepth - 1.5);

  for (const columnX of [-88, -44, 44, 88]) {
    for (const columnZ of [-62, -20, 22, 64]) {
      const pillarX = x + columnX;
      const pillarZ = z + columnZ;
      addCylinder(scene, 3, 3.8, 15, [pillarX, 7.5, pillarZ], trim, 8);
      dungeonColliders.push({ x: pillarX, z: pillarZ, radius: 4, enabled: true });
    }
  }

  for (const [lightX, lightZ] of [[-90, -70], [90, -70], [-90, 60], [90, 60]]) {
    const light = new THREE.PointLight(0x9fe5dc, 80, 90);
    light.position.set(x + lightX, 14, z + lightZ);
    scene.add(light);
  }
  addBox(scene, [18, 1, 12], [x, 0.5, z - 72], makeMaterial(0x696b5d));
  addBox(scene, [8, 4, 4], [x, 2.5, z - 72], makeMaterial(0x806344));
  addRelic(x, z - 72);
  addTownLabel('The Deepvault', x, z, '#79e1e9', 17);

  const gate = new THREE.Group();
  gate.position.set(x, 0, z + halfDepth - 3);
  for (const side of [-1, 1]) {
    addBox(gate, [1.4, 13, 1.4], [side * 10, 6.5, 0], trim);
    addBox(gate, [0.35, 10, 0.45], [side * 10, 6.5, 0.8], rune, false);
  }
  addBox(gate, [22, 2, 2], [0, 13, 0], trim);
  addBox(gate, [18, 9, 0.4], [0, 6.5, -0.25], stone);
  for (let bar = -4; bar <= 4; bar += 1) {
    addBox(gate, [0.35, 8.5, 0.55], [bar * 2, 6.5, 0], rune, false);
  }
  scene.add(gate);
  const portal = new THREE.MeshBasicMaterial({ color: 0x14252a });
  const portalMesh = addBox(
    scene,
    [18, 9, 0.2],
    [x, 6.5, z + halfDepth - 3.15],
    portal,
    false,
  );
  const collider = {
    x,
    z: z + halfDepth - 3,
    halfWidth: 9,
    halfDepth: 0.4,
    enabled: true,
  };
  dungeonColliders.push(collider);
  doors.push({
    name: 'Deepvault exit gate',
    hinge: gate,
    collider,
    x,
    z: z + halfDepth - 8,
    interactionRadius: 10,
    portal: portalMesh,
    dungeonExit: true,
    open: false,
    targetAngle: 0,
    pendingCollision: false,
  });
}

function addSheep(x, z) {
  const model = new THREE.Group();
  model.position.set(x, 0, z);
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 10, 7),
    makeMaterial(0xb9ae98),
  );
  body.position.y = 1.05;
  body.scale.set(1.2, 0.9, 1.55);
  model.add(body);

  const wool = new THREE.Group();
  for (const [px, py, pz, scale] of [
    [0, 1.15, 0, [0.76, 0.72, 0.8]],
    [-0.48, 1.28, 0.38, [0.52, 0.52, 0.55]],
    [0.48, 1.28, 0.38, [0.52, 0.52, 0.55]],
    [-0.46, 1.28, -0.4, [0.53, 0.55, 0.56]],
    [0.46, 1.28, -0.4, [0.53, 0.55, 0.56]],
    [0, 1.55, -0.5, [0.5, 0.5, 0.5]],
  ]) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 8, 6),
      makeMaterial(0xf1ead7),
    );
    puff.position.set(px, py, pz);
    puff.scale.set(...scale);
    wool.add(puff);
  }
  model.add(wool);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 9, 7),
    makeMaterial(0xd0b89b),
  );
  head.position.set(0, 1.45, 0.9);
  head.scale.set(0.8, 1, 1.05);
  model.add(head);
  const eyeMaterial = makeMaterial(0x302a25);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 4), eyeMaterial);
    eye.position.set(side * 0.19, 1.52, 1.19);
    model.add(eye);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 4), makeMaterial(0xb88e79));
    ear.position.set(side * 0.36, 1.56, 0.82);
    ear.scale.set(1.5, 0.55, 0.65);
    model.add(ear);
  }
  const legs = [];
  for (const sideX of [-0.4, 0.4]) {
    for (const sideZ of [-0.43, 0.48]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 0.62, 6),
        makeMaterial(0x65594d),
      );
      leg.position.set(sideX, 0.38, sideZ);
      model.add(leg);
      legs.push(leg);
    }
  }
  scene.add(model);
  sheep.push({
    model,
    wool,
    legs,
    sheared: false,
    regrowTimer: 0,
    wanderTimer: 0,
    targetX: x,
    targetZ: z,
    phase: random() * Math.PI * 2,
  });
}

for (const [name, x, z, color] of [
  ['Mossling', -93, -87, 0x647d52],
  ['Mossling', -82, -102, 0x647d52],
  ['Mossling', -104, -124, 0x647d52],
  ['Dune Scrapper', 165, -42, 0xa9774e],
  ['Dune Scrapper', 177, -110, 0xb88253],
  ['Dune Scrapper', 109, -36, 0x9c704a],
  ['Frostback', -90, 100, 0x70858a],
  ['Frostback', -96, 174, 0x7d9194],
  ['Frostback', -57, 128, 0x647d83],
  ['Ruin Stalker', 158, 80, 0x796353],
  ['Ruin Stalker', 176, 110, 0x8c6b55],
  ['Ruin Stalker', 175, 158, 0x72594d],
  ['Nightroot', -140, -166, 0x576c55],
  ['Nightroot', -182, -119, 0x647c59],
  ['Nightroot', 75, -193, 0x80634e],
]) addEnemy(name, x, z, color);
for (const camp of boarBruteCamps) {
  addEnemy('Boar Brute', camp.x, camp.z, 0x805448, 14, 3);
}
for (const dungeon of dungeons) {
  addEnemy(`${dungeon.name} Guardian`, dungeon.x, dungeon.z - 18, dungeon.stone, 16, 1.2);
}
addGrandDungeon();
for (const [name, x, z, color] of [
  ['Deepvault Sentinel', 455, -24, 0x667b56],
  ['Deepvault Sentinel', 545, -24, 0x80614d],
  ['Deepvault Warden', 500, -56, 0x778389],
]) {
  addEnemy(name, x, z, color, 18, 1.5);
  enemies.at(-1).isDungeonEnemy = true;
}
for (const [x, z] of [
  [-32, 38], [42, 42], [-48, -42], [58, -28],
  [-174, -83], [-158, -143], [245, -82], [268, 96],
]) addSheep(x, z);

const cameraTarget = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const moveInput = new THREE.Vector2();
const keys = new Set();
const cameraDistance = 9;
const bounds = 500;
let cameraYaw = Math.PI;
let cameraPitch = 0.23;
let lastPointerX = null;
let lastPointerY = null;
let lockedPointerX = window.innerWidth / 2;
let lockedPointerY = window.innerHeight / 2;
let toastTimeout;
let attackCooldown = 0;
let attackTimer = 0;
let jumpVelocity = 0;
let swimSplashCooldown = 0;
const swimRipples = [];

const keyMap = new Map([
  ['KeyW', 'forward'], ['w', 'forward'], ['ArrowUp', 'forward'], ['arrowup', 'forward'],
  ['KeyS', 'back'], ['s', 'back'], ['ArrowDown', 'back'], ['arrowdown', 'back'],
  ['KeyA', 'left'], ['a', 'left'], ['ArrowLeft', 'left'], ['arrowleft', 'left'],
  ['KeyD', 'right'], ['d', 'right'], ['ArrowRight', 'right'], ['arrowright', 'right'],
]);

function movementDirectionForKey(event) {
  return keyMap.get(event.code) ?? keyMap.get(event.key.toLowerCase());
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove('visible'), 2200);
}

function updateShopUI() {
  shopMoney.textContent = String(collectedMoney);
  shopButtons.forEach((button) => {
    const item = button.dataset.buy;
    const cost = item === 'spell' ? 40
      : item === 'health' ? 20
        : item === 'mana' ? 12
          : item === 'heart' ? 30
            : 0;
    const owned = item === 'spell' && knowsEmberBolt;
    const toppedUp = (item === 'health' && playerHealth >= maxHealth)
      || (item === 'mana' && mana >= maxMana);
    const maxed = item === 'heart' && maxHealth >= maximumMaxHealth;
    button.disabled = owned || toppedUp || maxed || collectedMoney < cost;
    button.textContent = owned ? 'Learned' : maxed ? 'Max hearts' : toppedUp ? 'Full' : `Buy · ${cost}`;
  });
}

function openShop() {
  shopModal.hidden = false;
  updateShopUI();
  keys.clear();
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  shopClose.focus();
}

function closeShop() {
  shopModal.hidden = true;
  renderer.domElement.focus();
}

function buyShopItem(item) {
  const cost = item === 'spell' ? 40
    : item === 'health' ? 20
      : item === 'mana' ? 12
        : item === 'heart' ? 30
          : 0;
  if (!cost) return;
  if (collectedMoney < cost) {
    showToast(`You need ${cost} coins for that`);
    return;
  }
  if (item === 'spell' && knowsEmberBolt) {
    showToast('You already know Ember Bolt');
    return;
  }
  if (item === 'health' && playerHealth >= maxHealth) {
    showToast('Your health is already full');
    return;
  }
  if (item === 'mana' && mana >= maxMana) {
    showToast('Your mana is already full');
    return;
  }
  if (item === 'heart' && maxHealth >= maximumMaxHealth) {
    showToast('You already have the maximum number of hearts');
    return;
  }
  collectedMoney -= cost;
  moneyCount.textContent = String(collectedMoney);
  barMoneyCount.textContent = String(collectedMoney);
  if (item === 'spell') {
    knowsEmberBolt = true;
    mana = maxMana;
    updateMana();
    showToast('Ember Bolt learned! Press C to cast it');
  } else if (item === 'health') {
    playerHealth = Math.min(maxHealth, playerHealth + 40);
    updateHealth();
    showToast('Health tonic used');
  } else if (item === 'heart') {
    maxHealth += healthPerHeart;
    playerHealth += healthPerHeart;
    updateHealth();
    showToast('Max health increased! +1 heart');
  } else {
    mana = Math.min(maxMana, mana + 50);
    updateMana();
    showToast('Mana tonic used');
  }
  updateShopUI();
  saveProgress();
}

shopClose.addEventListener('click', closeShop);
shopButtons.forEach((button) => {
  button.addEventListener('click', () => buyShopItem(button.dataset.buy));
});

function drawWorldMap(canvas = worldMapCanvas, detailed = true) {
  const context = canvas.getContext('2d');
  if (!context) {
    showToast('Your browser could not draw the world map');
    return;
  }
  const { width, height } = canvas;
  const pad = width * 0.042;
  const uiScale = width / (canvas.clientWidth || width);
  const mapWidth = width - pad * 2;
  const mapHeight = height - pad * 2;
  const mapX = (x) => pad + ((x + 210) / 710) * mapWidth;
  const mapZ = (z) => pad + ((z + 210) / 420) * mapHeight;
  const ctx = context;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#527f88';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#8da76a';
  ctx.fillRect(mapX(-210), mapZ(-210), mapX(179) - mapX(-210), mapZ(210) - mapZ(-210));
  ctx.fillStyle = '#d7bd7d';
  ctx.fillRect(mapX(164), mapZ(-210), mapX(179) - mapX(164), mapZ(210) - mapZ(-210));

  const islandRadius = (radius) => (radius / 710) * mapWidth;
  for (const island of towns.filter((town) => town.island)) {
    ctx.beginPath();
    ctx.arc(mapX(island.x), mapZ(island.z), islandRadius(island.islandRadius ?? 37), 0, Math.PI * 2);
    ctx.fillStyle = '#d8c38b';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mapX(island.x), mapZ(island.z), islandRadius(island.grassRadius ?? 30), 0, Math.PI * 2);
    ctx.fillStyle = '#91ad68';
    ctx.fill();
  }

  ctx.strokeStyle = '#eee3c766';
  ctx.lineWidth = uiScale;
  for (let x = -200; x <= 500; x += 50) {
    ctx.beginPath();
    ctx.moveTo(mapX(x), pad);
    ctx.lineTo(mapX(x), height - pad);
    ctx.stroke();
  }
  for (let z = -200; z <= 200; z += 50) {
    ctx.beginPath();
    ctx.moveTo(pad, mapZ(z));
    ctx.lineTo(width - pad, mapZ(z));
    ctx.stroke();
  }
  ctx.strokeStyle = '#f3ead099';
  ctx.lineWidth = 2 * uiScale;
  ctx.strokeRect(mapX(-210), mapZ(-210), mapX(500) - mapX(-210), mapZ(210) - mapZ(-210));

  ctx.font = `${12 * uiScale}px Arial, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff3da';
  for (const town of towns) {
    const x = mapX(town.x);
    const z = mapZ(town.z);
    ctx.beginPath();
    ctx.arc(x, z, 6 * uiScale, 0, Math.PI * 2);
    ctx.fillStyle = '#f1d59d';
    ctx.fill();
    ctx.strokeStyle = '#27382d';
    ctx.lineWidth = 2 * uiScale;
    ctx.stroke();
    if (detailed) {
      ctx.fillStyle = '#fff3da';
      ctx.fillText(town.name, x + 10 * uiScale, z - 8 * uiScale);
    }
  }

  for (const dungeon of dungeons) {
    const entranceX = mapX(dungeon.x);
    const entranceZ = mapZ(dungeon.z + 3.4);
    ctx.beginPath();
    ctx.moveTo(entranceX, entranceZ + 7 * uiScale);
    ctx.lineTo(entranceX - 6 * uiScale, entranceZ - 5 * uiScale);
    ctx.lineTo(entranceX + 6 * uiScale, entranceZ - 5 * uiScale);
    ctx.closePath();
    ctx.fillStyle = dungeon.tint;
    ctx.fill();
    ctx.strokeStyle = '#27382d';
    ctx.lineWidth = 2 * uiScale;
    ctx.stroke();
    if (detailed) {
      ctx.fillStyle = '#fff3da';
      ctx.fillText(dungeon.name, entranceX + 10 * uiScale, entranceZ + 8 * uiScale);
    }
  }

  for (const landmark of landmarks) {
    const landmarkX = mapX(landmark.x);
    const landmarkZ = mapZ(landmark.z);
    ctx.save();
    ctx.translate(landmarkX, landmarkZ);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = `#${new THREE.Color(landmark.color).getHexString()}`;
    ctx.fillRect(-5 * uiScale, -5 * uiScale, 10 * uiScale, 10 * uiScale);
    ctx.strokeStyle = '#27382d';
    ctx.lineWidth = 2 * uiScale;
    ctx.strokeRect(-5 * uiScale, -5 * uiScale, 10 * uiScale, 10 * uiScale);
    ctx.restore();
    if (detailed) {
      ctx.fillStyle = '#fff3da';
      ctx.fillText(landmark.name, landmarkX + 9 * uiScale, landmarkZ - 8 * uiScale);
    }
  }

  const merchantTown = towns.find((town) => town.name === 'Desert Town');
  if (merchantTown) {
    const shopX = mapX(merchantTown.x + 4);
    const shopZ = mapZ(merchantTown.z + 6);
    ctx.save();
    ctx.translate(shopX, shopZ);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#f2a94a';
    ctx.fillRect(-7 * uiScale, -7 * uiScale, 14 * uiScale, 14 * uiScale);
    ctx.restore();
    if (detailed) {
      ctx.fillStyle = '#ffe0a3';
      ctx.fillText('Shop', shopX + 10 * uiScale, shopZ + 10 * uiScale);
    }
  }

  const starterBed = beds.find((bed) => bed.name === 'Starter Village bed');
  const homes = [
    ...(starterBed ? [{ x: starterBed.x, z: starterBed.z, label: 'Inn' }] : []),
    ...placedHouses.map((house, index) => ({
      x: house.x,
      z: house.z,
      label: placedHouses.length > 1 ? `Home ${index + 1}` : 'Your house',
    })),
  ];
  for (const home of homes) {
    const x = mapX(home.x);
    const z = mapZ(home.z);
    ctx.fillStyle = '#b7e5a1';
    ctx.fillRect(x - 5 * uiScale, z - 5 * uiScale, 10 * uiScale, 10 * uiScale);
    ctx.strokeStyle = '#20362b';
    ctx.lineWidth = 2 * uiScale;
    ctx.strokeRect(x - 5 * uiScale, z - 5 * uiScale, 10 * uiScale, 10 * uiScale);
    if (detailed) {
      ctx.fillStyle = '#e2f4d0';
      ctx.fillText(home.label, x + 8 * uiScale, z + 12 * uiScale);
    }
  }

  const mapPlayer = activeDungeon && dungeonReturnPosition ? dungeonReturnPosition : avatar.position;
  const mapYaw = activeDungeon && dungeonReturnPosition ? dungeonReturnPosition.yaw : cameraYaw;
  const playerX = mapX(mapPlayer.x);
  const playerZ = mapZ(mapPlayer.z);
  ctx.save();
  ctx.translate(playerX, playerZ);
  ctx.rotate(-mapYaw);
  ctx.beginPath();
  ctx.moveTo(0, -10 * uiScale);
  ctx.lineTo(7 * uiScale, 8 * uiScale);
  ctx.lineTo(0, 5 * uiScale);
  ctx.lineTo(-7 * uiScale, 8 * uiScale);
  ctx.closePath();
  ctx.fillStyle = '#7ce4ff';
  ctx.fill();
  ctx.strokeStyle = '#18313a';
  ctx.lineWidth = 2 * uiScale;
  ctx.stroke();
  ctx.restore();
  if (detailed) {
    ctx.fillStyle = '#c9f3ff';
    ctx.fillText('You', playerX + 10 * uiScale, playerZ - 12 * uiScale);
  }
}

function openWorldMap() {
  worldMapModal.hidden = false;
  drawWorldMap();
  keys.clear();
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  worldMapClose.focus();
}

function closeWorldMap() {
  worldMapModal.hidden = true;
  renderer.domElement.focus();
}

worldMapClose.addEventListener('click', closeWorldMap);
worldMapButton.addEventListener('click', openWorldMap);

function getNearbyInteraction(maxDistance = 7) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const door of doors) {
    const distance = Math.hypot(avatar.position.x - door.x, avatar.position.z - door.z);
    if (distance < (door.interactionRadius ?? maxDistance) && distance < nearestDistance) {
      nearest = { type: 'door', item: door };
      nearestDistance = distance;
    }
  }
  for (const bed of beds) {
    const distance = Math.hypot(avatar.position.x - bed.x, avatar.position.z - bed.z);
    if (distance < Math.min(nearestDistance, 4.5)) {
      nearest = { type: 'bed', item: bed };
      nearestDistance = distance;
    }
  }
  for (const ladder of ladders) {
    const distance = Math.hypot(avatar.position.x - ladder.x, avatar.position.z - ladder.z);
    if (distance < Math.min(nearestDistance, 3.5)) {
      nearest = { type: 'ladder', item: ladder };
      nearestDistance = distance;
    }
  }
  for (const npc of npcs) {
    const distance = Math.hypot(avatar.position.x - npc.x, avatar.position.z - npc.z);
    if (distance < Math.min(nearestDistance, 4)) {
      nearest = { type: npc.isShopkeeper ? 'shopkeeper' : 'npc', item: npc };
      nearestDistance = distance;
    }
  }
  for (const table of craftingTables) {
    const distance = Math.hypot(avatar.position.x - table.x, avatar.position.z - table.z);
    if (distance < Math.min(nearestDistance, 3.5)) {
      nearest = { type: 'craftingTable', item: table };
      nearestDistance = distance;
    }
  }
  return nearest;
}

function getNearbyPickup() {
  if (sleeping || climbing) return null;
  let nearest = null;
  let nearestDistance = Infinity;
  for (const table of placedCraftingTables) {
    const distance = Math.hypot(avatar.position.x - table.x, avatar.position.z - table.z);
    if (distance < Math.min(nearestDistance, 3.5)) {
      nearest = { type: 'craftingTable', item: table };
      nearestDistance = distance;
    }
  }
  for (const bed of placedBeds) {
    const distance = Math.hypot(avatar.position.x - bed.x, avatar.position.z - bed.z);
    if (distance < Math.min(nearestDistance, 4.5)) {
      nearest = { type: 'bed', item: bed };
      nearestDistance = distance;
    }
  }
  for (const house of placedHouses) {
    const distance = Math.hypot(avatar.position.x - house.x, avatar.position.z - house.z);
    if (distance < Math.min(nearestDistance, 5.2)) {
      nearest = { type: 'house', item: house };
      nearestDistance = distance;
    }
  }
  return nearest;
}

function removeFromArray(array, item) {
  const index = array.indexOf(item);
  if (index !== -1) array.splice(index, 1);
}

function pickUpPlacedCraftingTable(table) {
  scene.remove(table.model);
  removeFromArray(colliders, table.collider);
  removeFromArray(craftingTables, table);
  removeFromArray(placedCraftingTables, table);
  craftingTableKits += 1;
  tableCount.textContent = String(craftingTableKits);
  showToast('Crafting table returned to your inventory');
  saveProgress();
}

function pickUpPlacedBed(bed) {
  scene.remove(bed.model);
  removeFromArray(colliders, bed.collider);
  removeFromArray(beds, bed);
  removeFromArray(placedBeds, bed);
  craftedBeds += 1;
  bedCount.textContent = String(craftedBeds);
  showToast('Bed returned to your inventory');
  saveProgress();
}

function pickUpPlacedHouse(house) {
  scene.remove(house.model);
  scene.remove(house.label);
  house.colliders.forEach((collider) => removeFromArray(colliders, collider));
  house.doors.forEach((door) => removeFromArray(doors, door));
  house.beds.forEach((bed) => removeFromArray(beds, bed));
  removeFromArray(placedHouses, house);
  if (respawnHouse === house) respawnHouse = placedHouses.at(-1) ?? null;
  houseKits += 1;
  houseCount.textContent = String(houseKits);
  showToast('House kit returned to your inventory');
  saveProgress();
}

function enterGrandDungeon(door) {
  dungeonReturnPosition = {
    x: avatar.position.x,
    y: avatar.position.y,
    z: avatar.position.z,
    yaw: cameraYaw,
    pitch: cameraPitch,
  };
  activeDungeonGate = door;
  activeDungeon = true;
  door.open = true;
  door.targetAngle = -Math.PI / 2;
  door.collider.enabled = false;
  door.portal.visible = false;
  avatar.position.set(grandDungeon.x, 0.1, grandDungeon.z + grandDungeon.halfDepth - 11);
  cameraYaw = 0;
  character.rotation.y = Math.PI;
  keys.clear();
  showToast('The gate opens into the enormous Deepvault dungeon');
  saveProgress();
}

function leaveGrandDungeon() {
  if (!dungeonReturnPosition) return;
  activeDungeon = false;
  const { x, y, z, yaw, pitch } = dungeonReturnPosition;
  avatar.position.set(x, y, z);
  cameraYaw = yaw;
  cameraPitch = pitch;
  if (activeDungeonGate) {
    activeDungeonGate.open = false;
    activeDungeonGate.targetAngle = 0;
    activeDungeonGate.collider.enabled = true;
    activeDungeonGate.portal.visible = true;
  }
  activeDungeonGate = null;
  dungeonReturnPosition = null;
  keys.clear();
  showToast('You return through the gate');
  saveProgress();
}

function respawnAtHome() {
  const house = respawnHouse ?? placedHouses.at(-1);
  const position = house
    ? {
      x: house.x + Math.sin(house.rotation) * 5.5,
      z: house.z + Math.cos(house.rotation) * 5.5,
    }
    : starterRespawn;
  avatar.position.set(position.x, groundHeightAt(position.x, position.z), position.z);
  if (house) {
    cameraYaw = THREE.MathUtils.euclideanModulo(house.rotation + Math.PI, Math.PI * 2);
    character.rotation.y = house.rotation;
  }
}

function goHome() {
  if (activeDungeon) leaveGrandDungeon();
  respawnAtHome();
  saveProgress();
  showToast(respawnHouse ? 'Returned to your house' : 'Returned to Starter Village');
}

function interactWithDoor() {
  if (sleeping) return;
  if (climbing) {
    climbing = false;
    climbingLadder = null;
    jumpVelocity = 0;
    showToast('You let go of the ladder');
    return;
  }
  const interaction = getNearbyInteraction();
  if (!interaction) return;
  if (interaction.type === 'ladder') {
    climbing = true;
    climbingLadder = interaction.item;
    avatar.position.set(climbingLadder.x, Math.max(0, avatar.position.y), climbingLadder.z);
    jumpVelocity = 0;
    keys.clear();
    showToast('Climbing — use W/S to climb, E to let go');
    return;
  }
  if (interaction.type === 'bed') {
    sleeping = true;
    jumpVelocity = 0;
    keys.clear();
    sleepOverlay.classList.add('active');
    window.setTimeout(() => {
      playerHealth = maxHealth;
      updateHealth();
      sleeping = false;
      sleepOverlay.classList.remove('active');
      showToast('You slept well and restored your health');
    }, 1200);
    return;
  }
  if (interaction.type === 'npc') {
    showToast(interaction.item.dialogue);
    return;
  }
  if (interaction.type === 'shopkeeper') {
    openShop();
    return;
  }
  if (interaction.type === 'craftingTable') {
    craftHouseKit();
    return;
  }

  const { item: door } = interaction;
  if (door.dungeonExit) {
    leaveGrandDungeon();
    return;
  }
  if (door.dungeonEntrance) {
    enterGrandDungeon(door);
    return;
  }
  door.open = !door.open;
  if (door.portal) door.portal.visible = !door.open;
  door.targetAngle = door.open ? -Math.PI / 2 : 0;
  if (door.open) {
    door.collider.enabled = false;
    door.pendingCollision = false;
  } else {
    door.pendingCollision = Math.hypot(
      avatar.position.x - door.x,
      avatar.position.z - door.z,
    ) <= 1.8;
    door.collider.enabled = !door.pendingCollision;
  }
  showToast(`${door.open ? 'Opened' : 'Closed'} ${door.name}`);
}

function updateDoors(delta) {
  for (const door of doors) {
    door.hinge.rotation.y = THREE.MathUtils.damp(door.hinge.rotation.y, door.targetAngle, 8, delta);
    if (door.pendingCollision && Math.hypot(
      avatar.position.x - door.x,
      avatar.position.z - door.z,
    ) > 1.8) {
      door.collider.enabled = true;
      door.pendingCollision = false;
    }
  }
  const nearbyInteraction = getNearbyInteraction();
  const nearbyPickup = climbing ? null : getNearbyPickup();
  let prompt = climbing ? 'E  Let go of ladder' : '';
  if (!climbing && nearbyInteraction) {
    if (nearbyInteraction.type === 'bed') prompt = `E  Sleep at ${nearbyInteraction.item.name}`;
    else if (nearbyInteraction.type === 'ladder') prompt = 'E  Climb ladder';
    else if (nearbyInteraction.type === 'npc') prompt = `E  Talk to ${nearbyInteraction.item.name}`;
    else if (nearbyInteraction.type === 'shopkeeper') prompt = `E  Shop with ${nearbyInteraction.item.name}`;
    else if (nearbyInteraction.type === 'craftingTable') {
      prompt = 'E  House kit (10 wood) · F  Bed (3 wood + 3 wool)';
    } else if (nearbyInteraction.item.dungeonEntrance) {
      prompt = 'E  Enter the Deepvault';
    } else if (nearbyInteraction.item.dungeonExit) {
      prompt = 'E  Return to the islands';
    } else {
      prompt = `E  ${nearbyInteraction.item.open ? 'Close' : 'Open'} ${nearbyInteraction.item.name}`;
    }
  }
  if (nearbyPickup) {
    const name = nearbyPickup.type === 'craftingTable'
      ? 'crafting table'
      : nearbyPickup.type;
    prompt = `${prompt}${prompt ? '  ·  ' : ''}X  Pick up ${name}`;
  }
  interactionPrompt.textContent = prompt;
  interactionPrompt.classList.toggle(
    'visible',
    climbing || Boolean(nearbyInteraction) || Boolean(nearbyPickup),
  );
}

function canOccupy(x, z, movingEnemy = null) {
  const radius = movingEnemy ? movingEnemy.radius : 0.68;
  if (activeDungeon) {
    if (Math.abs(x - grandDungeon.x) > grandDungeon.halfWidth - radius
      || Math.abs(z - grandDungeon.z) > grandDungeon.halfDepth - radius) return false;
  } else if (Math.abs(x) > bounds - radius || Math.abs(z) > 206 - radius) {
    return false;
  }
  const activeColliders = activeDungeon ? dungeonColliders : colliders;
  if (activeColliders.some((obstacle) => {
    if (obstacle.enabled === false) return false;
    if (!activeDungeon && obstacle.climbableHill && !movingEnemy && !isInWater(x, z)) return false;
    if (obstacle.exemptions?.some((opening) => (
      Math.abs(x - opening.x) < opening.halfWidth + radius
      && Math.abs(z - opening.z) < opening.halfDepth + radius
    ))) return false;
    if ('halfWidth' in obstacle) {
      const offsetX = x - obstacle.x;
      const offsetZ = z - obstacle.z;
      const rotation = obstacle.rotation ?? 0;
      const localX = Math.cos(rotation) * offsetX - Math.sin(rotation) * offsetZ;
      const localZ = Math.sin(rotation) * offsetX + Math.cos(rotation) * offsetZ;
      return Math.abs(localX) < obstacle.halfWidth + radius
        && Math.abs(localZ) < obstacle.halfDepth + radius;
    }
    return Math.hypot(x - obstacle.x, z - obstacle.z) < radius + obstacle.radius;
  })) {
    return false;
  }
  if (movingEnemy) {
    if (Math.hypot(x - avatar.position.x, z - avatar.position.z) < radius + 0.68) return false;
    return !enemies.some((other) => (
      other !== movingEnemy
      && Boolean(other.isDungeonEnemy) === activeDungeon
      && other.alive
      && Math.hypot(x - other.position.x, z - other.position.z) < radius + other.radius + 0.3
    ));
  }
  return !enemies.some((enemy) => (
    Boolean(enemy.isDungeonEnemy) === activeDungeon
      && enemy.alive
      && Math.hypot(x - enemy.position.x, z - enemy.position.z) < enemy.radius + radius
  ));
}

function moveWithCollision(position, dx, dz, movingEnemy = null) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.3));
  const stepX = dx / steps;
  const stepZ = dz / steps;
  const walkingOnGround = !movingEnemy
    && position === avatar.position
    && jumpVelocity <= 0
    && position.y <= groundHeightAt(position.x, position.z) + 0.12;
  let moved = false;
  const canStepTo = (x, z) => {
    if (!canOccupy(x, z, movingEnemy)) return false;
    return !walkingOnGround || groundHeightAt(x, z) - position.y <= 0.5;
  };
  for (let step = 0; step < steps; step += 1) {
    const nextX = position.x + stepX;
    const nextZ = position.z + stepZ;
    if (canStepTo(nextX, position.z)) {
      position.x = nextX;
      if (walkingOnGround) position.y = groundHeightAt(position.x, position.z);
      moved = true;
    }
    if (canStepTo(position.x, nextZ)) {
      position.z = nextZ;
      if (walkingOnGround) position.y = groundHeightAt(position.x, position.z);
      moved = true;
    }
  }
  return moved;
}

function updateHealth() {
  syncHeartDisplay();
  healthValue.textContent = `${playerHealth} / ${maxHealth}`;
  const filled = Math.ceil(playerHealth / healthPerHeart);
  hearts.forEach((heart, index) => heart.classList.toggle('empty', index >= filled));
  heartRow.setAttribute('aria-label', `${filled} of ${hearts.length} hearts`);
}

function updateHydration() {
  const roundedHydration = Math.round(hydration);
  waterValue.textContent = `${roundedHydration}%`;
  waterFill.style.width = `${roundedHydration}%`;
  waterFill.classList.toggle('low', hydration < 25);
}

function updateMana() {
  const roundedMana = Math.round(mana);
  manaValue.textContent = `${roundedMana} / ${maxMana}`;
  manaFill.style.width = `${roundedMana}%`;
  manaFill.classList.toggle('low', mana < 25);
}

function damageEnemy(enemy, damage) {
  enemy.health -= damage;
  enemy.hitTimer = 0.16;
  enemy.body.material = enemyHitMaterial;
  enemy.barFill.scale.x = Math.max(0, enemy.health / enemy.maxHealth);
  enemy.barFill.position.x = -(1 - enemy.health / enemy.maxHealth) * 0.7;
  if (enemy.health <= 0) {
    enemy.alive = false;
    enemy.model.visible = false;
    addRelic(enemy.position.x, enemy.position.z);
    const reward = enemy.size * 5;
    addMoneyDrop(enemy.position.x, enemy.position.z, reward);
    addFoodDrop(enemy.position.x, enemy.position.z);
    showToast(`Enemy defeated! ${reward} coins dropped`);
  }
}

function chopNearbyTree() {
  const facingX = -Math.sin(cameraYaw);
  const facingZ = -Math.cos(cameraYaw);
  const tree = trees.find((candidate) => {
    if (candidate.chopped) return false;
    const dx = candidate.x - avatar.position.x;
    const dz = candidate.z - avatar.position.z;
    const distance = Math.hypot(dx, dz);
    return distance <= 5 && (dx * facingX + dz * facingZ) / Math.max(distance, 0.01) > 0.15;
  });
  if (!tree) return false;
  tree.chopped = true;
  tree.mesh.visible = false;
  tree.collider.enabled = false;
  collectedWood += 3;
  woodCount.textContent = String(collectedWood);
  showToast('Tree chopped — collected 3 wood');
  return true;
}

function addGroundDigHole(x, z) {
  const height = groundHeightAt(x, z);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.68, 16), makeMaterial(0x513b2c));
  hole.rotation.x = -Math.PI / 2;
  hole.position.set(x, height + 0.015, z);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.09, 6, 16),
    makeMaterial(0x9a8057),
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.set(x, height + 0.025, z);
  scene.add(hole, rim);
  groundDigs.push({ x, z, hole, rim });
}

function digNearbySite() {
  const site = digSites.find((candidate) => (
    !candidate.dug
    && Math.hypot(avatar.position.x - candidate.x, avatar.position.z - candidate.z) <= 4.5
  ));
  if (site) {
    site.dug = true;
    site.mesh.visible = false;
    collectedDirt += 1;
    dirtCount.textContent = String(collectedDirt);
    addMoneyDrop(site.x, site.z, site.amount);
    showToast(`You uncovered ${site.amount} coins`);
    saveProgress();
    return;
  }

  const facingX = -Math.sin(cameraYaw);
  const facingZ = -Math.cos(cameraYaw);
  const x = avatar.position.x + facingX * 2.8;
  const z = avatar.position.z + facingZ * 2.8;
  if (isInWater(x, z) || !canOccupy(x, z)) {
    showToast('Choose a clear patch of land to dig');
    return;
  }
  if (groundDigs.some((hole) => Math.hypot(x - hole.x, z - hole.z) < 1.5)) {
    showToast('This patch has already been dug');
    return;
  }

  addGroundDigHole(x, z);
  collectedDirt += 1;
  dirtCount.textContent = String(collectedDirt);
  showToast('Dug a fresh patch of earth — collected 1 dirt');
  saveProgress();
}

function fireArrow() {
  const arrow = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.1, 5),
    makeMaterial(0x805536),
  );
  shaft.rotation.x = Math.PI / 2;
  arrow.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 5), makeMaterial(0xb9c2b7));
  tip.rotation.x = Math.PI / 2;
  tip.position.z = -0.65;
  arrow.add(tip);
  const direction = new THREE.Vector3(
    -Math.sin(cameraYaw) * Math.cos(cameraPitch),
    -Math.sin(cameraPitch),
    -Math.cos(cameraYaw) * Math.cos(cameraPitch),
  ).normalize();
  arrow.position.set(avatar.position.x, avatar.position.y + 1.65, avatar.position.z);
  arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), direction);
  scene.add(arrow);
  projectiles.push({
    mesh: arrow,
    direction,
    distance: 0,
    speed: 48,
    damage: weapons.Bow.damage,
    lifetime: 0,
  });
  attackTimer = 0.22;
}

function castEmberBolt() {
  if (!knowsEmberBolt) {
    showToast('Learn Ember Bolt from Sana at the Desert Town shop');
    return;
  }
  if (mana < 25) {
    showToast('Not enough mana — wait for it to recharge or buy a mana tonic');
    return;
  }
  if (magicCooldown > 0) return;

  const bolt = new THREE.Group();
  const flame = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.42, 1),
    new THREE.MeshBasicMaterial({ color: 0xff8a35 }),
  );
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffedaa }),
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.055, 6, 12),
    new THREE.MeshBasicMaterial({ color: 0xffc15e }),
  );
  ring.rotation.x = Math.PI / 2;
  bolt.add(flame, core, ring);
  const direction = new THREE.Vector3(
    -Math.sin(cameraYaw) * Math.cos(cameraPitch),
    -Math.sin(cameraPitch),
    -Math.cos(cameraYaw) * Math.cos(cameraPitch),
  ).normalize();
  bolt.position.set(avatar.position.x, avatar.position.y + 1.7, avatar.position.z);
  bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), direction);
  scene.add(bolt);
  projectiles.push({
    mesh: bolt,
    direction,
    distance: 0,
    speed: 34,
    damage: 12,
    lifetime: 0,
  });
  mana -= 25;
  updateMana();
  magicCooldown = 0.55;
  attackTimer = 0.24;
}

function updateProjectiles(delta) {
  for (let index = projectiles.length - 1; index >= 0; index -= 1) {
    const projectile = projectiles[index];
    const step = projectile.speed * delta;
    projectile.mesh.position.addScaledVector(projectile.direction, step);
    projectile.distance += step;
    projectile.lifetime += delta;
    if (projectile.mesh.children.length > 1) {
      projectile.mesh.rotation.z += delta * 5;
    }
    const hit = enemies.find((enemy) => (
      enemy.alive
      && projectile.mesh.position.distanceTo(new THREE.Vector3(
        enemy.position.x,
        enemy.position.y + 1.3 * enemy.size,
        enemy.position.z,
      )) < enemy.radius + 0.7
    ));
    if (hit) damageEnemy(hit, projectile.damage);
    if (hit || projectile.distance > 65 || projectile.lifetime > 3) {
      scene.remove(projectile.mesh);
      projectile.mesh.traverse((child) => {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) child.material.forEach((material) => material.dispose());
        else child.material?.dispose();
      });
      projectiles.splice(index, 1);
    }
  }
}

function attack() {
  if (sleeping || climbing || attackCooldown > 0) return;
  attackCooldown = currentWeapon === 'Bow' ? 0.65 : 0.48;
  if (currentWeapon === 'Bow') {
    fireArrow();
    return;
  }
  if (currentWeapon === 'Shovel') {
    attackTimer = 0.3;
    digNearbySite();
    return;
  }
  if (currentWeapon === 'Shears') {
    attackTimer = 0.3;
    shearNearbySheep();
    return;
  }
  if (currentWeapon === 'Woodcutter Axe' && chopNearbyTree()) {
    attackTimer = 0.3;
    return;
  }
  attackTimer = 0.3;
  const facingX = -Math.sin(cameraYaw);
  const facingZ = -Math.cos(cameraYaw);
  let hits = 0;
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const dx = enemy.position.x - avatar.position.x;
    const dz = enemy.position.z - avatar.position.z;
    const distance = Math.hypot(dx, dz);
    const facingDot = distance ? (dx * facingX + dz * facingZ) / distance : 1;
    const attackReach = 4.4 + Math.max(0, enemy.radius - 1.52);
    if (distance > attackReach || facingDot < 0.15) continue;
    damageEnemy(enemy, weapons[currentWeapon].damage);
    const knockback = 2.4 / Math.max(distance, 0.5);
    moveWithCollision(enemy.position, dx * knockback, dz * knockback, enemy);
    hits += 1;
  }
  if (hits) showToast(hits > 1 ? `Strike! ${hits} foes hit` : 'Solid hit!');
  else showToast('Your blade cuts through the air');
}

function updateEnemies(delta) {
  for (const enemy of enemies) {
    if (Boolean(enemy.isDungeonEnemy) !== activeDungeon) continue;
    if (!enemy.alive) continue;
    enemy.attackTimer = Math.max(0, enemy.attackTimer - delta);
    enemy.hitTimer = Math.max(0, enemy.hitTimer - delta);
    if (enemy.hitTimer === 0) enemy.body.material = enemy.color;

    const dx = avatar.position.x - enemy.position.x;
    const dz = avatar.position.z - enemy.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 40 && distance > enemy.contactRange) {
      const step = Math.min(enemy.speed * delta, distance - enemy.contactRange);
      moveWithCollision(enemy.position, (dx / distance) * step, (dz / distance) * step, enemy);
      enemy.model.rotation.y = Math.atan2(dx, dz);
    } else if (distance <= enemy.contactRange && enemy.attackTimer === 0) {
      enemy.attackTimer = enemy.attackInterval;
      playerHealth = Math.max(0, playerHealth - enemy.damage);
      updateHealth();
      showToast(`${enemy.name} hit you`);
      if (playerHealth === 0) {
        playerHealth = maxHealth;
        if (activeDungeon) leaveGrandDungeon();
        respawnAtHome();
        updateHealth();
        showToast(respawnHouse
          ? 'You were rescued and returned home'
          : 'You were rescued and returned to Starter Village');
      }
    }
    enemy.bar.quaternion.copy(camera.quaternion);
  }
}

function shearNearbySheep() {
  const facingX = -Math.sin(cameraYaw);
  const facingZ = -Math.cos(cameraYaw);
  const target = sheep.find((animal) => {
    if (animal.sheared) return false;
    const dx = animal.model.position.x - avatar.position.x;
    const dz = animal.model.position.z - avatar.position.z;
    const distance = Math.hypot(dx, dz);
    return distance <= 4.5
      && (dx * facingX + dz * facingZ) / Math.max(distance, 0.01) > 0.1;
  });
  if (!target) {
    showToast('Face a nearby woolly sheep to shear it');
    return;
  }
  target.sheared = true;
  target.wool.visible = false;
  target.regrowTimer = 35;
  collectedWool += 1;
  woolCount.textContent = String(collectedWool);
  showToast('Sheep sheared — collected 1 wool');
}

function updateSheep(delta, elapsed) {
  for (const animal of sheep) {
    if (animal.sheared) {
      animal.regrowTimer -= delta;
      if (animal.regrowTimer <= 0) {
        animal.sheared = false;
        animal.wool.visible = true;
      }
    }
    animal.wanderTimer -= delta;
    if (animal.wanderTimer <= 0) {
      animal.wanderTimer = 1.5 + random() * 3.5;
      animal.targetX = THREE.MathUtils.clamp(animal.model.position.x + (random() - 0.5) * 14, -190, 285);
      animal.targetZ = THREE.MathUtils.clamp(animal.model.position.z + (random() - 0.5) * 14, -190, 190);
      if (isInWater(animal.targetX, animal.targetZ)) {
        animal.targetX = animal.model.position.x;
        animal.targetZ = animal.model.position.z;
      }
    }
    const dx = animal.targetX - animal.model.position.x;
    const dz = animal.targetZ - animal.model.position.z;
    const distance = Math.hypot(dx, dz);
    const walking = distance > 0.25;
    if (walking) {
      const step = Math.min(1.15 * delta, distance);
      animal.model.position.x += (dx / distance) * step;
      animal.model.position.z += (dz / distance) * step;
      animal.model.rotation.y = Math.atan2(dx, dz);
    }
    animal.legs.forEach((leg, index) => {
      leg.rotation.x = walking
        ? Math.sin(elapsed * 8 + animal.phase + index * Math.PI) * 0.45
        : 0;
    });
  }
}

function collectRelics() {
  for (const relic of relics) {
    if (relic.collected) continue;
    if (Math.hypot(avatar.position.x - relic.x, avatar.position.z - relic.z) > 2.2) continue;
    relic.collected = true;
    relic.mesh.visible = false;
    collectedRelics += 1;
    relicCount.textContent = String(collectedRelics);
    showToast('Asterra relic collected');
  }
}

function collectMoney() {
  for (const drop of moneyDrops) {
    if (drop.collected) continue;
    if (Math.hypot(avatar.position.x - drop.x, avatar.position.z - drop.z) > 2.8) continue;
    drop.collected = true;
    drop.mesh.visible = false;
    collectedMoney += drop.amount;
    moneyCount.textContent = String(collectedMoney);
    barMoneyCount.textContent = String(collectedMoney);
    showToast(`Collected ${drop.amount} coins`);
  }
}

function collectFood() {
  for (const drop of foodDrops) {
    if (drop.collected) continue;
    if (Math.hypot(avatar.position.x - drop.x, avatar.position.z - drop.z) > 2.8) continue;
    drop.collected = true;
    drop.mesh.visible = false;
    collectedFood += 1;
    foodCount.textContent = String(collectedFood);
    showToast('Collected food — press H to eat and heal');
  }
}

function eatFood() {
  if (collectedFood < 1) {
    showToast('You have no food to eat');
    return;
  }
  if (playerHealth >= maxHealth) {
    showToast('You are already at full health');
    return;
  }
  collectedFood -= 1;
  playerHealth = Math.min(maxHealth, playerHealth + 25);
  foodCount.textContent = String(collectedFood);
  updateHealth();
  showToast('You ate food and restored health');
}

function isNearDrinkableWater(x, z) {
  if (isInWater(x, z) || (x >= 174 && x <= 186)) return true;
  return towns.some((town) => (
    town.island && Math.abs(
      Math.hypot(x - town.x, z - town.z) - (town.islandRadius ?? 37),
    ) <= 5
  ));
}

function drinkFilteredWater() {
  if (!hasWaterFilter) {
    showToast('You need a water filter to drink from the sea');
    return;
  }
  if (!isNearDrinkableWater(avatar.position.x, avatar.position.z)) {
    showToast('Go to the shore or swim to water to use your filter');
    return;
  }
  if (hydration >= 99) {
    showToast('You are already fully hydrated');
    return;
  }
  hydration = Math.min(100, hydration + 45);
  updateHydration();
  showToast('Filtered water — hydration restored');
}

function craftHouseKit() {
  const woodCost = 10;
  if (collectedWood < woodCost) {
    showToast(`A house kit costs ${woodCost} wood (${collectedWood}/${woodCost})`);
    return;
  }
  collectedWood -= woodCost;
  woodCount.textContent = String(collectedWood);
  houseKits += 1;
  houseCount.textContent = String(houseKits);
  showToast('Crafted a house kit — press B to place it');
}

function craftBed() {
  const cost = 3;
  if (collectedWood < cost || collectedWool < cost) {
    showToast(`A bed needs 3 wood and 3 wool (wood ${collectedWood}/3, wool ${collectedWool}/3)`);
    return;
  }
  collectedWood -= cost;
  collectedWool -= cost;
  woodCount.textContent = String(collectedWood);
  woolCount.textContent = String(collectedWool);
  craftedBeds += 1;
  bedCount.textContent = String(craftedBeds);
  showToast('Bed crafted — press 7 to place it');
}

function placeBedKit() {
  if (craftedBeds < 1) {
    showToast('Craft a bed at a crafting table first');
    return;
  }
  const forwardX = -Math.sin(cameraYaw);
  const forwardZ = -Math.cos(cameraYaw);
  for (const distance of [4, 6, 8, 10]) {
    const x = avatar.position.x + forwardX * distance;
    const z = avatar.position.z + forwardZ * distance;
    if (Math.abs(x) > bounds - 3 || Math.abs(z) > 203 || isInWater(x, z)) continue;
    const blocked = colliders.some((obstacle) => {
      if (obstacle.enabled === false) return false;
      if ('halfWidth' in obstacle) {
        return Math.abs(x - obstacle.x) < obstacle.halfWidth + 2
          && Math.abs(z - obstacle.z) < obstacle.halfDepth + 2;
      }
      return Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius + 2;
    });
    if (blocked) continue;
    const placedBed = addPlaceableBed(x, z);
    placedBeds.push(placedBed);
    craftedBeds -= 1;
    bedCount.textContent = String(craftedBeds);
    showToast('Bed placed — press E nearby to sleep');
    return;
  }
  showToast('No clear ground to place the bed');
}

function canPlaceHouse(x, z) {
  if (Math.abs(x) > bounds - 9 || Math.abs(z) > 197 || isInWater(x, z)) return false;
  return !colliders.some((obstacle) => {
    if (obstacle.enabled === false) return false;
    if ('halfWidth' in obstacle) {
      return Math.abs(x - obstacle.x) < obstacle.halfWidth + 5.5
        && Math.abs(z - obstacle.z) < obstacle.halfDepth + 5.5;
    }
    return Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius + 6.5;
  });
}

function placeHouseKit() {
  if (houseKits < 1) {
    showToast('Visit the Starter Village crafting table to make a house kit');
    return;
  }
  const forwardX = -Math.sin(cameraYaw);
  const forwardZ = -Math.cos(cameraYaw);
  for (const distance of [9, 13, 17, 21, 25]) {
    const x = avatar.position.x + forwardX * distance;
    const z = avatar.position.z + forwardZ * distance;
    if (!canPlaceHouse(x, z)) continue;
    const rotation = cameraYaw + Math.PI;
    addPlacedHouse(x, z, rotation);
    houseKits -= 1;
    houseCount.textContent = String(houseKits);
    showToast('House placed!');
    saveProgress();
    return;
  }
  showToast('No room for a house here — find a clear patch of land');
}

function placeCraftingTableKit() {
  if (craftingTableKits < 1) {
    showToast('You have no crafting tables in your items');
    return;
  }
  const forwardX = -Math.sin(cameraYaw);
  const forwardZ = -Math.cos(cameraYaw);
  for (const distance of [4, 6, 8, 10]) {
    const x = avatar.position.x + forwardX * distance;
    const z = avatar.position.z + forwardZ * distance;
    if (Math.abs(x) > bounds - 3 || Math.abs(z) > 203 || isInWater(x, z)) continue;
    const blocked = colliders.some((obstacle) => {
      if (obstacle.enabled === false) return false;
      if ('halfWidth' in obstacle) {
        return Math.abs(x - obstacle.x) < obstacle.halfWidth + 2
          && Math.abs(z - obstacle.z) < obstacle.halfDepth + 2;
      }
      return Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius + 2;
    });
    if (blocked) continue;
    const placedTable = addCraftingTable(x, z);
    placedTable.placed = true;
    placedCraftingTables.push(placedTable);
    craftingTableKits -= 1;
    tableCount.textContent = String(craftingTableKits);
    showToast('Crafting table placed');
    return;
  }
  showToast('No clear ground to place the crafting table');
}

function isInWater(x, z) {
  if (x <= 179 || x >= 500 || Math.abs(z) >= 210) return false;
  return !towns.some((town) => (
    town.island
    && Math.hypot(x - town.x, z - town.z) < (town.islandRadius ?? 37)
  ));
}

function groundHeightAt(x, z) {
  if (activeDungeon) return 0.1;
  for (const ladder of ladders) {
    if (Math.abs(x - ladder.x) < 2.5 && Math.abs(z - (ladder.z - 1.2)) < 2.5) {
      return ladder.top;
    }
  }
  let height = isInWater(x, z) ? 0.12 : 0;
  for (const hill of climbableHills) {
    const normalizedDistance = ((x - hill.x) / hill.width) ** 2
      + ((z - hill.z) / hill.depth) ** 2;
    if (normalizedDistance >= 1) continue;
    const distance = Math.sqrt(normalizedDistance);
    const craterRadius = (hill.topRadius ?? 0) / hill.width;
    height = Math.max(
      height,
      0.1 + (hill.linear
        ? hill.height * (1 - Math.max(0, distance - craterRadius) / (1 - craterRadius))
        : hill.height * Math.sqrt(1 - normalizedDistance)),
    );
  }
  return height;
}

const toolKeys = new Map([
  ['Digit1', 'Wayfarer Sword'],
  ['Digit2', 'Woodcutter Axe'],
  ['Digit3', 'Shovel'],
  ['Digit4', 'Bow'],
  ['Digit5', 'Shears'],
]);

window.addEventListener('keydown', (event) => {
  if (!worldMapModal.hidden) {
    if (event.code === 'Escape' || event.code === 'KeyM') {
      event.preventDefault();
      closeWorldMap();
    }
    return;
  }
  if (!shopModal.hidden) {
    if (event.code === 'Escape') {
      event.preventDefault();
      closeShop();
    }
    return;
  }
  if (event.code === 'KeyM' && !event.repeat) {
    event.preventDefault();
    openWorldMap();
    return;
  }
  if (event.code === 'KeyT' && !event.repeat) {
    event.preventDefault();
    goHome();
    return;
  }
  const movementDirection = movementDirectionForKey(event);
  if (movementDirection) {
    event.preventDefault();
    keys.add(movementDirection);
  }
  if (event.code === 'Space') {
    event.preventDefault();
    const groundHeight = groundHeightAt(avatar.position.x, avatar.position.z);
    if (!sleeping && !climbing && !isInWater(avatar.position.x, avatar.position.z)
      && !event.repeat && Math.abs(avatar.position.y - groundHeight) < 0.05) {
      jumpVelocity = 8.5;
    }
  }
  if (event.code === 'KeyX' && !event.repeat) {
    const pickup = getNearbyPickup();
    if (pickup) {
      event.preventDefault();
      if (pickup.type === 'craftingTable') pickUpPlacedCraftingTable(pickup.item);
      else if (pickup.type === 'bed') pickUpPlacedBed(pickup.item);
      else pickUpPlacedHouse(pickup.item);
    }
  }
  if (event.code === 'KeyE' && !event.repeat) {
    event.preventDefault();
    interactWithDoor();
  }
  if (event.code === 'KeyR' && !event.repeat) {
    event.preventDefault();
    forgeRelicAxe();
  }
  if (event.code === 'KeyQ' && !event.repeat) {
    event.preventDefault();
    switchWeapon();
  }
  if (event.code === 'KeyH' && !event.repeat) {
    event.preventDefault();
    eatFood();
  }
  if (event.code === 'KeyG' && !event.repeat) {
    event.preventDefault();
    drinkFilteredWater();
  }
  if (event.code === 'KeyC' && !event.repeat) {
    event.preventDefault();
    castEmberBolt();
  }
  if (event.code === 'KeyB' && !event.repeat) {
    event.preventDefault();
    placeHouseKit();
  }
  if (event.code === 'KeyF' && !event.repeat) {
    const interaction = getNearbyInteraction();
    if (interaction?.type === 'craftingTable') {
      event.preventDefault();
      craftBed();
    }
  }
  if (event.code === 'Digit7' && !event.repeat) {
    event.preventDefault();
    placeBedKit();
  }
  if (event.code === 'Digit6' && !event.repeat) {
    event.preventDefault();
    placeCraftingTableKit();
  }
  if (toolKeys.has(event.code) && !event.repeat) {
    event.preventDefault();
    equipTool(toolKeys.get(event.code));
  }
}, true);
window.addEventListener('keyup', (event) => {
  const direction = movementDirectionForKey(event);
  if (direction) keys.delete(direction);
}, true);
window.addEventListener('blur', () => {
  keys.clear();
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  game.classList.toggle('pointer-locked', locked);
  lastPointerX = null;
  lastPointerY = null;
  lockedPointerX = window.innerWidth / 2;
  lockedPointerY = window.innerHeight / 2;
  lockedPointer.style.left = `${lockedPointerX}px`;
  lockedPointer.style.top = `${lockedPointerY}px`;
});
document.addEventListener('pointerlockerror', () => {
  showToast('Could not capture the mouse. Click the game view to try again.');
});
window.addEventListener('mousemove', (event) => {
  if (document.pointerLockElement === renderer.domElement) {
    turnCamera(event.movementX, event.movementY);
    lockedPointerX = THREE.MathUtils.euclideanModulo(
      lockedPointerX + event.movementX - 8,
      Math.max(1, window.innerWidth - 16),
    ) + 8;
    lockedPointerY = THREE.MathUtils.euclideanModulo(
      lockedPointerY + event.movementY - 8,
      Math.max(1, window.innerHeight - 16),
    ) + 8;
    lockedPointer.style.left = `${lockedPointerX}px`;
    lockedPointer.style.top = `${lockedPointerY}px`;
    return;
  }
  if (event.target !== renderer.domElement) return;
  if (lastPointerX === null || lastPointerY === null) {
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    return;
  }
  const deltaX = event.clientX - lastPointerX;
  const deltaY = event.clientY - lastPointerY;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  turnCamera(deltaX, deltaY);
});
renderer.domElement.addEventListener('pointerdown', (event) => {
  if (event.button === 0) {
    renderer.domElement.focus();
    if (document.pointerLockElement !== renderer.domElement) {
      if (!renderer.domElement.requestPointerLock) {
        showToast('Your browser does not support unlimited mouse-look.');
        return;
      }
      const request = renderer.domElement.requestPointerLock();
      if (request && typeof request.catch === 'function') {
        request.catch(() => showToast('Could not capture the mouse. Click the game view to try again.'));
      }
      return;
    }
    attack();
  } else if (event.button === 2 && document.pointerLockElement === renderer.domElement) {
    document.exitPointerLock();
  }
});
renderer.domElement.addEventListener('contextmenu', (event) => {
  if (document.pointerLockElement === renderer.domElement) event.preventDefault();
});
function turnCamera(deltaX, deltaY) {
  cameraYaw = THREE.MathUtils.euclideanModulo(cameraYaw - deltaX * 0.006, Math.PI * 2);
  cameraPitch = THREE.MathUtils.clamp(cameraPitch + deltaY * 0.004, -0.08, 0.82);
}

function updateLocation() {
  if (activeDungeon) {
    townName.textContent = 'The Deepvault';
    return;
  }
  let nearest = null;
  let nearestDistance = Infinity;
  for (const place of locations) {
    const distance = Math.hypot(avatar.position.x - place.x, avatar.position.z - place.z);
    if (distance < nearestDistance) {
      nearest = place;
      nearestDistance = distance;
    }
  }
  townName.textContent = nearestDistance < 24 ? nearest.name : 'The Open Frontier';
}

function updateDiscoveries() {
  for (const place of discoverables) {
    const distance = Math.hypot(avatar.position.x - place.x, avatar.position.z - place.z);
    if (distance < 24 && !discoveries.has(place.name)) {
      discoveries.add(place.name);
      discoveryCount.textContent = String(discoveries.size);
      showToast(`Discovered: ${place.name}`);
    }
  }
}

function spawnSwimSplash() {
  const ripple = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.035, 5, 14),
    new THREE.MeshBasicMaterial({
      color: 0xc3e6dc,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  const backX = -Math.sin(character.rotation.y);
  const backZ = -Math.cos(character.rotation.y);
  ripple.rotation.x = Math.PI / 2;
  ripple.position.set(
    avatar.position.x + backX * 0.9,
    -0.035,
    avatar.position.z + backZ * 0.9,
  );
  scene.add(ripple);
  swimRipples.push({ mesh: ripple, life: 0.65, maxLife: 0.65, ripple: true });

  for (let index = 0; index < 4; index += 1) {
    const droplet = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 6, 4),
      new THREE.MeshBasicMaterial({
        color: 0xd7f0e9,
        transparent: true,
        depthWrite: false,
      }),
    );
    droplet.position.set(
      avatar.position.x + (random() - 0.5) * 1.5,
      0.15 + random() * 0.25,
      avatar.position.z + (random() - 0.5) * 1.5,
    );
    scene.add(droplet);
    swimRipples.push({
      mesh: droplet,
      velocity: new THREE.Vector3((random() - 0.5) * 1.4, 1 + random() * 1.3, (random() - 0.5) * 1.4),
      life: 0.45,
      maxLife: 0.45,
      ripple: false,
    });
  }
}

function updateSwimSplash(delta) {
  for (let index = swimRipples.length - 1; index >= 0; index -= 1) {
    const particle = swimRipples[index];
    particle.life -= delta;
    const progress = 1 - Math.max(0, particle.life) / particle.maxLife;
    if (particle.ripple) {
      particle.mesh.scale.setScalar(0.6 + progress * 2.2);
      particle.mesh.material.opacity = 0.48 * (1 - progress);
    } else {
      particle.velocity.y -= 4 * delta;
      particle.mesh.position.addScaledVector(particle.velocity, delta);
      particle.mesh.material.opacity = Math.max(0, particle.life / particle.maxLife);
    }
    if (particle.life <= 0) {
      scene.remove(particle.mesh);
      particle.mesh.geometry.dispose();
      particle.mesh.material.dispose();
      swimRipples.splice(index, 1);
    }
  }
}

const saveKey = 'realms-of-asterra-progress-v1';

function saveProgress() {
  const savedPlayer = activeDungeon && dungeonReturnPosition
    ? dungeonReturnPosition
    : { ...avatar.position, yaw: cameraYaw, pitch: cameraPitch };
  const progress = {
    version: 1,
    player: {
      x: savedPlayer.x,
      y: savedPlayer.y,
      z: savedPlayer.z,
      yaw: savedPlayer.yaw,
      pitch: savedPlayer.pitch,
    },
    dungeon: {
      active: activeDungeon,
      returnPosition: dungeonReturnPosition,
      gateName: activeDungeonGate?.name ?? null,
    },
    homeSpawn: respawnHouse
      ? { x: respawnHouse.x, z: respawnHouse.z, rotation: respawnHouse.rotation }
      : null,
    health: playerHealth,
    maxHealth,
    hydration,
    mana,
    inventory: {
      relics: collectedRelics,
      money: collectedMoney,
      wood: collectedWood,
      dirt: collectedDirt,
      wool: collectedWool,
      food: collectedFood,
      houseKits,
      craftingTableKits,
      craftedBeds,
      ownsRelicAxe,
      knowsEmberBolt,
      hasWaterFilter,
      currentWeapon,
    },
    discoveries: [...discoveries],
    trees: trees.map((tree) => tree.chopped),
    sheep: sheep.map((animal) => ({
      x: animal.model.position.x,
      z: animal.model.position.z,
      sheared: animal.sheared,
      regrowTimer: animal.regrowTimer,
    })),
    enemies: enemies.map((enemy) => ({
      x: enemy.position.x,
      z: enemy.position.z,
      health: enemy.health,
      alive: enemy.alive,
    })),
    relicDrops: relics.map(({ x, z, collected }) => ({ x, z, collected })),
    moneyDrops: moneyDrops.map(({ x, z, amount, collected }) => ({ x, z, amount, collected })),
    foodDrops: foodDrops.map(({ x, z, collected }) => ({ x, z, collected })),
    dugSites: digSites.map((site) => site.dug),
    groundDigs: groundDigs.map(({ x, z }) => ({ x, z })),
    doors: doors.map((door) => door.open),
    placedHouses: placedHouses.map(({ x, z, rotation }) => ({
      x,
      z,
      rotation,
      scale: playerHouseScale,
      scaleVersion: 3,
    })),
    placedCraftingTables: placedCraftingTables.map(({ x, z }) => ({ x, z })),
    placedBeds: placedBeds.map(({ x, z }) => ({ x, z })),
  };
  try {
    window.localStorage.setItem(saveKey, JSON.stringify(progress));
  } catch (error) {
    console.error('Unable to save game progress to local storage.', error);
  }
}

function restoreProgress() {
  let serialized;
  try {
    serialized = window.localStorage.getItem(saveKey);
  } catch (error) {
    console.error('Unable to read game progress from local storage.', error);
    return;
  }
  if (!serialized) return;

  let progress;
  try {
    progress = JSON.parse(serialized);
  } catch (error) {
    console.error('Saved game progress is not valid JSON.', error);
    return;
  }
  if (!progress || progress.version !== 1) {
    console.error('Saved game progress has an unsupported format.');
    return;
  }

  const nonnegativeInt = (value, fallback = 0) => (
    Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback
  );
  const inventory = progress.inventory ?? {};
  const player = progress.player ?? {};
  if ([player.x, player.y, player.z].every(Number.isFinite)
    && Math.abs(player.x) <= bounds
    && Math.abs(player.z) <= 206
    && player.y >= 0
    && player.y <= 30) {
    avatar.position.set(player.x, player.y, player.z);
  }
  if (Number.isFinite(player.yaw)) cameraYaw = player.yaw;
  if (Number.isFinite(player.pitch)) cameraPitch = THREE.MathUtils.clamp(player.pitch, -0.08, 0.82);
  maxHealth = Number.isFinite(progress.maxHealth)
    ? THREE.MathUtils.clamp(
      Math.floor(progress.maxHealth / healthPerHeart) * healthPerHeart,
      startingMaxHealth,
      maximumMaxHealth,
    )
    : startingMaxHealth;
  playerHealth = Number.isFinite(progress.health)
    ? THREE.MathUtils.clamp(progress.health, 0, maxHealth)
    : maxHealth;
  hydration = Number.isFinite(progress.hydration)
    ? THREE.MathUtils.clamp(progress.hydration, 0, 100)
    : 100;
  mana = Number.isFinite(progress.mana)
    ? THREE.MathUtils.clamp(progress.mana, 0, maxMana)
    : 0;

  collectedRelics = nonnegativeInt(inventory.relics);
  collectedMoney = nonnegativeInt(inventory.money);
  collectedWood = nonnegativeInt(inventory.wood);
  collectedDirt = nonnegativeInt(inventory.dirt);
  collectedWool = nonnegativeInt(inventory.wool);
  collectedFood = nonnegativeInt(inventory.food);
  houseKits = nonnegativeInt(inventory.houseKits, 1);
  craftingTableKits = nonnegativeInt(inventory.craftingTableKits, 1);
  craftedBeds = nonnegativeInt(inventory.craftedBeds);
  ownsRelicAxe = inventory.ownsRelicAxe === true;
  knowsEmberBolt = inventory.knowsEmberBolt === true;
  if (Object.hasOwn(weapons, inventory.currentWeapon)
    && (inventory.currentWeapon !== 'Relic Axe' || ownsRelicAxe)) {
    currentWeapon = inventory.currentWeapon;
  }
  for (const [name, weapon] of Object.entries(weapons)) {
    weapon.model.visible = name === currentWeapon;
  }
  toolSlots.forEach((slot) => {
    slot.classList.toggle('active', slot.dataset.tool === currentWeapon);
    if (slot.dataset.tool === 'Relic Axe') slot.classList.toggle('locked', !ownsRelicAxe);
  });

  relicCount.textContent = String(collectedRelics);
  moneyCount.textContent = String(collectedMoney);
  barMoneyCount.textContent = String(collectedMoney);
  woodCount.textContent = String(collectedWood);
  dirtCount.textContent = String(collectedDirt);
  woolCount.textContent = String(collectedWool);
  foodCount.textContent = String(collectedFood);
  filterCount.textContent = hasWaterFilter ? '1' : '0';
  houseCount.textContent = String(houseKits);
  tableCount.textContent = String(craftingTableKits);
  bedCount.textContent = String(craftedBeds);
  updateWeaponStatus();
  updateHealth();
  updateHydration();
  updateMana();
  updateShopUI();

  if (Array.isArray(progress.discoveries)) {
    discoveries.clear();
    const knownPlaces = new Set(locations.map((place) => place.name));
    for (const name of progress.discoveries) {
      if (knownPlaces.has(name)) discoveries.add(name);
    }
    discoveryCount.textContent = String(discoveries.size);
  }

  if (Array.isArray(progress.trees)) {
    progress.trees.forEach((chopped, index) => {
      if (chopped !== true || !trees[index]) return;
      trees[index].chopped = true;
      trees[index].mesh.visible = false;
      trees[index].collider.enabled = false;
    });
  }
  if (Array.isArray(progress.sheep)) {
    progress.sheep.forEach((saved, index) => {
      const animal = sheep[index];
      if (!animal || !saved || !Number.isFinite(saved.x) || !Number.isFinite(saved.z)) return;
      animal.model.position.set(saved.x, 0, saved.z);
      animal.targetX = saved.x;
      animal.targetZ = saved.z;
      animal.sheared = saved.sheared === true;
      animal.regrowTimer = Math.max(0, Number.isFinite(saved.regrowTimer) ? saved.regrowTimer : 0);
      animal.wool.visible = !animal.sheared;
    });
  }
  if (Array.isArray(progress.enemies)) {
    progress.enemies.forEach((saved, index) => {
      const enemy = enemies[index];
      if (!enemy || !saved) return;
      if (Number.isFinite(saved.x) && Number.isFinite(saved.z)) {
        enemy.position.set(saved.x, 0, saved.z);
      }
      enemy.health = Number.isFinite(saved.health)
        ? THREE.MathUtils.clamp(saved.health, 0, enemy.maxHealth)
        : enemy.maxHealth;
      enemy.alive = saved.alive !== false && enemy.health > 0;
      enemy.model.visible = enemy.alive;
      enemy.barFill.scale.x = enemy.health / enemy.maxHealth;
      enemy.barFill.position.x = -(1 - enemy.health / enemy.maxHealth) * 0.7;
    });
  }
  if (Array.isArray(progress.relicDrops)) {
    progress.relicDrops.forEach((saved, index) => {
      if (!saved || !Number.isFinite(saved.x) || !Number.isFinite(saved.z)) return;
      if (!relics[index]) addRelic(saved.x, saved.z);
      const relic = relics[index];
      relic.collected = saved.collected === true;
      relic.mesh.visible = !relic.collected;
    });
  }
  if (Array.isArray(progress.moneyDrops)) {
    progress.moneyDrops.slice(0, 200).forEach((saved) => {
      if (!saved || !Number.isFinite(saved.x) || !Number.isFinite(saved.z)) return;
      const amount = nonnegativeInt(saved.amount);
      addMoneyDrop(saved.x, saved.z, amount);
      const drop = moneyDrops[moneyDrops.length - 1];
      drop.collected = saved.collected === true;
      drop.mesh.visible = !drop.collected;
    });
  }
  if (Array.isArray(progress.foodDrops)) {
    progress.foodDrops.slice(0, 200).forEach((saved) => {
      if (!saved || !Number.isFinite(saved.x) || !Number.isFinite(saved.z)) return;
      addFoodDrop(saved.x, saved.z);
      const drop = foodDrops[foodDrops.length - 1];
      drop.collected = saved.collected === true;
      drop.mesh.visible = !drop.collected;
    });
  }
  if (Array.isArray(progress.dugSites)) {
    progress.dugSites.forEach((dug, index) => {
      if (dug !== true || !digSites[index]) return;
      digSites[index].dug = true;
      digSites[index].mesh.visible = false;
    });
  }
  if (Array.isArray(progress.groundDigs)) {
    progress.groundDigs.slice(0, 1000).forEach((saved) => {
      if (!saved || !Number.isFinite(saved.x) || !Number.isFinite(saved.z)
        || Math.abs(saved.x) > bounds || Math.abs(saved.z) > 206
        || isInWater(saved.x, saved.z)) return;
      addGroundDigHole(saved.x, saved.z);
    });
  }

  if (Array.isArray(progress.placedHouses)) {
    progress.placedHouses.slice(0, 50).forEach((house) => {
      if (!house || ![house.x, house.z, house.rotation, house.scale].every(Number.isFinite)) return;
      addPlacedHouse(house.x, house.z, house.rotation);
    });
  }
  const savedHome = progress.homeSpawn;
  if (savedHome && [savedHome.x, savedHome.z, savedHome.rotation].every(Number.isFinite)) {
    respawnHouse = placedHouses.find((house) => (
      Math.abs(house.x - savedHome.x) < 0.01
      && Math.abs(house.z - savedHome.z) < 0.01
      && Math.abs(house.rotation - savedHome.rotation) < 0.01
    )) ?? placedHouses.at(-1) ?? null;
  }
  if (Array.isArray(progress.placedCraftingTables)) {
    progress.placedCraftingTables.slice(0, 50).forEach((table) => {
      if (!table || ![table.x, table.z].every(Number.isFinite)) return;
      const placedTable = addCraftingTable(table.x, table.z);
      placedTable.placed = true;
      placedCraftingTables.push(placedTable);
    });
  }
  if (Array.isArray(progress.placedBeds)) {
    progress.placedBeds.slice(0, 50).forEach((bed) => {
      if (!bed || ![bed.x, bed.z].every(Number.isFinite)) return;
      const placedBed = addPlaceableBed(bed.x, bed.z);
      placedBeds.push(placedBed);
    });
  }
  if (Array.isArray(progress.doors)) {
    progress.doors.forEach((open, index) => {
      const door = doors[index];
      if (!door || typeof open !== 'boolean') return;
      door.open = open;
      if (door.portal) door.portal.visible = !open;
      door.targetAngle = open ? -Math.PI / 2 : 0;
      door.hinge.rotation.y = door.targetAngle;
      door.collider.enabled = !open;
      door.pendingCollision = false;
    });
  }
  const savedDungeon = progress.dungeon;
  const returnPosition = savedDungeon?.returnPosition;
  const returnCoordinates = returnPosition
    && [returnPosition.x, returnPosition.y, returnPosition.z, returnPosition.yaw, returnPosition.pitch]
      .every(Number.isFinite);
  if (savedDungeon?.active === true && returnCoordinates
    && Math.abs(returnPosition.x) <= bounds
    && Math.abs(returnPosition.z) <= 206
    && returnPosition.y >= 0
    && returnPosition.y <= 30) {
    const gate = doors.find((door) => (
      door.dungeonEntrance && door.name === savedDungeon.gateName
    ));
    if (gate) {
      activeDungeon = true;
      activeDungeonGate = gate;
      dungeonReturnPosition = returnPosition;
      gate.open = true;
      gate.targetAngle = -Math.PI / 2;
      gate.collider.enabled = false;
      gate.portal.visible = false;
      avatar.position.set(grandDungeon.x, 0.1, grandDungeon.z + grandDungeon.halfDepth - 11);
      cameraYaw = 0;
      character.rotation.y = Math.PI;
    }
  }
}

const clock = new THREE.Clock();
let elapsed = 0;
let mapRefreshTimer = 0;
filterCount.textContent = hasWaterFilter ? '1' : '0';
updateHealth();
updateHydration();
updateMana();
restoreProgress();
if (respawnHouse) {
  respawnAtHome();
  saveProgress();
}
drawWorldMap(worldMinimapCanvas, false);
let autosaveTimer = 0;
const remotePlayers = new Map();
const maximumChatMessages = 50;
let multiplayerSocket = null;
let multiplayerSelfId = null;
let multiplayerReconnectTimer = null;
let multiplayerSendTimer = 0;

function setChatFeedback(message, isError = false) {
  chatFeedback.textContent = message;
  chatFeedback.dataset.error = String(isError);
}

function appendChatMessage(message) {
  if (typeof message.player?.name !== 'string' || typeof message.text !== 'string') return;
  const entry = document.createElement('li');
  entry.className = 'chat-message';
  const playerName = document.createElement('strong');
  playerName.textContent = message.player.name;
  entry.append(playerName, document.createTextNode(message.text));
  chatMessages.append(entry);
  while (chatMessages.children.length > maximumChatMessages) {
    chatMessages.firstElementChild?.remove();
  }
  chatMessages.scrollTop = chatMessages.scrollHeight;
  setChatFeedback('Keep it friendly—profanity is blocked.');
}

function sendChatMessage(event) {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  if (containsProfanity(text)) {
    setChatFeedback('That message was not sent. Please keep chat friendly.', true);
    return;
  }
  if (multiplayerSocket?.readyState !== WebSocket.OPEN) {
    setChatFeedback('Chat is unavailable while co-op reconnects.', true);
    return;
  }
  multiplayerSocket.send(JSON.stringify({ type: 'chat', text }));
  chatInput.value = '';
  setChatFeedback('Message sent.');
}

chatForm.addEventListener('submit', sendChatMessage);
chatToggle.addEventListener('click', () => {
  const collapsed = chatPanel.classList.toggle('collapsed');
  chatToggle.setAttribute('aria-expanded', String(!collapsed));
  chatToggle.setAttribute('aria-label', collapsed ? 'Expand chat' : 'Minimize chat');
  chatToggle.textContent = collapsed ? '+' : '−';
  if (collapsed && chatPanel.contains(document.activeElement)) chatToggle.focus();
});
chatInput.addEventListener('focus', () => {
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
});

function updateMultiplayerStatus() {
  multiplayerStatus.textContent = `Co-op online · ${remotePlayers.size + 1} adventurer${remotePlayers.size ? 's' : ''}`;
  multiplayerStatus.dataset.connected = 'true';
}

function addRemotePlayer(player) {
  if (player.id === multiplayerSelfId || remotePlayers.has(player.id)) return;
  const model = character.clone(true);
  model.position.set(player.x, player.y, player.z);
  model.rotation.y = player.yaw;
  scene.add(model);

  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 256;
  labelCanvas.height = 64;
  const labelContext = labelCanvas.getContext('2d');
  if (!labelContext) throw new Error('Unable to create a co-op player name label.');
  labelContext.fillStyle = 'rgba(23, 37, 30, 0.88)';
  labelContext.beginPath();
  labelContext.roundRect(4, 4, 248, 56, 20);
  labelContext.fill();
  labelContext.fillStyle = '#fff3da';
  labelContext.font = 'bold 28px Arial, sans-serif';
  labelContext.textAlign = 'center';
  labelContext.textBaseline = 'middle';
  labelContext.fillText(player.name, 128, 33, 232);
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Sprite(new THREE.SpriteMaterial({
    map: labelTexture,
    transparent: true,
    depthWrite: false,
  }));
  label.scale.set(4.2, 1.05, 1);
  label.position.set(player.x, player.y + 3.7, player.z);
  scene.add(label);

  remotePlayers.set(player.id, {
    model,
    label,
    target: new THREE.Vector3(player.x, player.y, player.z),
    targetYaw: player.yaw,
  });
  updateMultiplayerStatus();
}

function removeRemotePlayer(id) {
  const remote = remotePlayers.get(id);
  if (!remote) return;
  scene.remove(remote.model, remote.label);
  remote.label.material.map.dispose();
  remote.label.material.dispose();
  remotePlayers.delete(id);
  updateMultiplayerStatus();
}

function clearRemotePlayers() {
  for (const id of remotePlayers.keys()) removeRemotePlayer(id);
}

function connectMultiplayer() {
  multiplayerStatus.textContent = 'Connecting to co-op...';
  multiplayerStatus.dataset.connected = 'false';
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const socket = new WebSocket(`${protocol}//${window.location.host}/multiplayer`);
  multiplayerSocket = socket;

  socket.addEventListener('message', (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch (error) {
      console.error('Received an invalid multiplayer message.', error);
      return;
    }

    if (message.type === 'welcome') {
      multiplayerSelfId = message.selfId;
      message.players.forEach(addRemotePlayer);
      updateMultiplayerStatus();
      showToast('Co-op connected — other adventurers are visible');
    } else if (message.type === 'player-joined') {
      addRemotePlayer(message.player);
      showToast(`${message.player.name} joined the realm`);
    } else if (message.type === 'player-moved') {
      const remote = remotePlayers.get(message.player.id);
      if (remote) {
        remote.target.set(message.player.x, message.player.y, message.player.z);
        remote.targetYaw = message.player.yaw;
      } else {
        addRemotePlayer(message.player);
      }
    } else if (message.type === 'player-left') {
      removeRemotePlayer(message.id);
    } else if (message.type === 'chat') {
      appendChatMessage(message);
    } else if (message.type === 'chat-error') {
      setChatFeedback(message.message, true);
    } else if (message.type === 'error') {
      multiplayerStatus.textContent = message.message;
      showToast(message.message);
    }
  });
  socket.addEventListener('close', () => {
    if (multiplayerSocket !== socket) return;
    multiplayerSelfId = null;
    clearRemotePlayers();
    multiplayerStatus.textContent = 'Co-op disconnected · reconnecting...';
    multiplayerStatus.dataset.connected = 'false';
    multiplayerReconnectTimer = window.setTimeout(connectMultiplayer, 2500);
  });
  socket.addEventListener('error', (error) => {
    console.error('Unable to connect to the co-op server.', error);
  });
}

function updateMultiplayer(delta) {
  multiplayerSendTimer += delta;
  if (multiplayerSendTimer >= 0.1) {
    multiplayerSendTimer = 0;
    if (multiplayerSocket?.readyState === WebSocket.OPEN && multiplayerSelfId) {
      multiplayerSocket.send(JSON.stringify({
        type: 'position',
        x: avatar.position.x,
        y: avatar.position.y,
        z: avatar.position.z,
        yaw: character.rotation.y,
      }));
    }
  }

  for (const remote of remotePlayers.values()) {
    remote.model.position.lerp(remote.target, 1 - Math.exp(-12 * delta));
    const yawDelta = THREE.MathUtils.euclideanModulo(
      remote.targetYaw - remote.model.rotation.y + Math.PI,
      Math.PI * 2,
    ) - Math.PI;
    remote.model.rotation.y += yawDelta * (1 - Math.exp(-12 * delta));
    remote.label.position.set(
      remote.model.position.x,
      remote.model.position.y + 3.7,
      remote.model.position.z,
    );
  }
}

connectMultiplayer();
window.addEventListener('pagehide', () => {
  saveProgress();
  window.clearTimeout(multiplayerReconnectTimer);
  multiplayerSocket?.close();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveProgress();
});
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  elapsed += delta;
  waterUniforms.uTime.value = elapsed;
  grassWindUniforms.uWindTime.value = elapsed;
  trees.forEach(({ mesh }, index) => {
    const breeze = elapsed * 0.55 + index * 1.73;
    mesh.rotation.z = Math.sin(breeze) * 0.035;
    mesh.rotation.x = Math.cos(breeze * 0.82) * 0.016;
  });
  clouds.forEach((cloud) => {
    cloud.position.x += delta * 0.65;
    if (cloud.position.x > 250) cloud.position.x = -250;
  });
  sunlight.target.position.copy(avatar.position);
  sunlight.position.set(
    avatar.position.x - 55,
    avatar.position.y + 85,
    avatar.position.z + 28,
  );
  sunlight.target.updateMatrixWorld();
  updateMultiplayer(delta);
  mapRefreshTimer += delta;
  if (mapRefreshTimer >= 0.15) {
    drawWorldMap(worldMinimapCanvas, false);
    if (!worldMapModal.hidden) drawWorldMap();
    mapRefreshTimer = 0;
  }
  magicCooldown = Math.max(0, magicCooldown - delta);
  if (knowsEmberBolt && mana < maxMana) {
    const previousMana = Math.round(mana);
    mana = Math.min(maxMana, mana + delta * 4);
    if (Math.round(mana) !== previousMana) updateMana();
  }
  autosaveTimer += delta;
  if (autosaveTimer >= 5) {
    saveProgress();
    autosaveTimer = 0;
  }
  const previousHydration = Math.round(hydration);
  hydration = Math.max(0, hydration - delta * 0.18);
  if (Math.round(hydration) !== previousHydration) updateHydration();
  attackCooldown = Math.max(0, attackCooldown - delta);
  attackTimer = Math.max(0, attackTimer - delta);
  const swimming = isInWater(avatar.position.x, avatar.position.z);
  const groundHeight = groundHeightAt(avatar.position.x, avatar.position.z);
  if (climbing && climbingLadder) {
    const climbDirection = Number(keys.has('forward')) - Number(keys.has('back'));
    avatar.position.x = climbingLadder.x;
    avatar.position.z = climbingLadder.z;
    avatar.position.y = THREE.MathUtils.clamp(
      avatar.position.y + climbDirection * 5 * delta,
      0,
      climbingLadder.top,
    );
    if (avatar.position.y >= climbingLadder.top) {
      avatar.position.z = climbingLadder.z - 1.2;
      climbing = false;
      climbingLadder = null;
      showToast('You reached the lookout ledge');
    }
  } else if (swimming) {
    jumpVelocity = 0;
    avatar.position.y = 0.42 + Math.sin(elapsed * 3.2) * 0.055;
  } else if (avatar.position.y > groundHeight || jumpVelocity > 0) {
    jumpVelocity -= 22 * delta;
    avatar.position.y = Math.max(groundHeight, avatar.position.y + jumpVelocity * delta);
    if (avatar.position.y === groundHeight) jumpVelocity = 0;
  }
  moveInput.set(
    sleeping || climbing ? 0 : Number(keys.has('right')) - Number(keys.has('left')),
    sleeping || climbing ? 0 : Number(keys.has('forward')) - Number(keys.has('back')),
  );
  let moving = climbing && (keys.has('forward') || keys.has('back'));
  if (moveInput.lengthSq() > 0) {
    moveInput.normalize();
    const forwardX = -Math.sin(cameraYaw);
    const forwardZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);
    const speed = swimming ? 6 : 13;
    moving = moveWithCollision(
      avatar.position,
      (forwardX * moveInput.y + rightX * moveInput.x) * speed * delta,
      (forwardZ * moveInput.y + rightZ * moveInput.x) * speed * delta,
    );
    character.rotation.y = Math.atan2(
      forwardX * moveInput.y + rightX * moveInput.x,
      forwardZ * moveInput.y + rightZ * moveInput.x,
    );
  }

  const stride = moving ? Math.sin(elapsed * 10) * 0.48 : 0;
  if (swimming) {
    character.rotation.x = Math.PI / 2;
    character.rotation.z = Math.sin(elapsed * 5.2) * 0.045;
    character.position.y = 0;
    const stroke = elapsed * 5.2;
    armPivots[0].rotation.x = 0.35 + Math.sin(stroke) * 0.45;
    armPivots[1].rotation.x = 0.35 + Math.sin(stroke + Math.PI) * 0.45;
    armPivots[0].rotation.z = -0.75 - Math.cos(stroke) * 0.55;
    armPivots[1].rotation.z = 0.75 + Math.cos(stroke + Math.PI) * 0.55;
    const kick = Math.sin(stroke * 2) * 0.32;
    legPivots[0].rotation.x = kick;
    legPivots[1].rotation.x = -kick;
    legPivots[0].rotation.z = 0;
    legPivots[1].rotation.z = 0;
    swimSplashCooldown -= delta;
    if (moving && swimSplashCooldown <= 0) {
      spawnSwimSplash();
      swimSplashCooldown = 0.28;
    }
  } else {
    character.rotation.x = 0;
    character.rotation.z = 0;
    character.position.y = moving ? Math.abs(Math.sin(elapsed * 10)) * 0.045 : 0;
    armPivots[0].rotation.z = 0;
    armPivots[1].rotation.z = 0;
    legPivots[0].rotation.z = 0;
    legPivots[1].rotation.z = 0;
    legPivots[0].rotation.x = stride;
    legPivots[1].rotation.x = -stride;
    armPivots[0].rotation.x = attackTimer > 0 ? -1.8 * (1 - attackTimer / 0.3) : -stride * 0.65;
    armPivots[1].rotation.x = attackTimer > 0 ? -0.8 : stride * 0.65;
  }
  updateSwimSplash(delta);
  updateLocation();
  updateDiscoveries();
  updateDoors(delta);
  if (!sleeping && shopModal.hidden) updateEnemies(delta);
  updateSheep(delta, elapsed);
  updateProjectiles(delta);
  collectRelics();
  collectMoney();
  collectFood();
  relics.forEach((relic, index) => {
    if (relic.collected) return;
    relic.mesh.position.y = relic.baseY + Math.sin(elapsed * 2.8 + index) * 0.17;
    relic.mesh.rotation.y += delta * 1.3;
  });
  moneyDrops.forEach((drop, index) => {
    if (drop.collected) return;
    drop.mesh.position.y = 0.08 + Math.sin(elapsed * 3.2 + index) * 0.12;
    drop.mesh.rotation.y += delta * 1.4;
  });
  foodDrops.forEach((drop, index) => {
    if (drop.collected) return;
    drop.mesh.position.y = 0.48 + Math.sin(elapsed * 3 + index) * 0.12;
    drop.mesh.rotation.y += delta * 0.9;
  });

  const cameraFocusHeight = swimming ? 0.8 : 2.1;
  cameraTarget.set(avatar.position.x, avatar.position.y + cameraFocusHeight, avatar.position.z);
  const horizontalDistance = Math.cos(cameraPitch) * cameraDistance;
  cameraPosition.set(
    avatar.position.x + Math.sin(cameraYaw) * horizontalDistance,
    avatar.position.y + cameraFocusHeight + Math.sin(cameraPitch) * cameraDistance + 1,
    avatar.position.z + Math.cos(cameraYaw) * horizontalDistance,
  );
  camera.position.lerp(cameraPosition, 1 - Math.exp(-7 * delta));
  camera.lookAt(cameraTarget);

  composer.render();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  const pixelRatio = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(window.innerWidth, window.innerHeight);
  drawWorldMap(worldMinimapCanvas, false);
  if (!worldMapModal.hidden) drawWorldMap();
});

window.setTimeout(() => loadingScreen.classList.add('hidden'), 450);
animate();
