import * as THREE from 'three';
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

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb7cfc2);
scene.fog = new THREE.Fog(0xb7cfc2, 145, 370);

const toonGradient = new THREE.DataTexture(
  new Uint8Array([90, 150, 210, 255]),
  4,
  1,
  THREE.RedFormat,
);
toonGradient.minFilter = THREE.NearestFilter;
toonGradient.magFilter = THREE.NearestFilter;
toonGradient.generateMipmaps = false;
toonGradient.needsUpdate = true;

const materialCache = new Map();
const makeMaterial = (color) => {
  if (!materialCache.has(color)) {
    materialCache.set(color, new THREE.MeshToonMaterial({ color, gradientMap: toonGradient }));
  }
  return materialCache.get(color);
};

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(450, 32, 20),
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
        vec3 horizon = vec3(0.91, 0.83, 0.65);
        vec3 zenith = vec3(0.37, 0.66, 0.75);
        vec3 skyColor = mix(horizon, zenith, height);
        float glow = pow(max(dot(normalize(vDirection), normalize(vec3(-0.5, 0.48, 0.7))), 0.0), 30.0);
        skyColor += vec3(1.0, 0.74, 0.43) * glow * 0.28;
        gl_FragColor = vec4(skyColor, 1.0);
      }
    `,
  }),
);
scene.add(sky);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 700);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.domElement.setAttribute('aria-label', '3D game world. Move the mouse to look and use the keyboard to explore.');
game.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe4f3ea, 0x68714f, 2.2));
const sunlight = new THREE.DirectionalLight(0xffe4ba, 2.9);
sunlight.position.set(-55, 85, 28);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(2048, 2048);
sunlight.shadow.camera.left = -240;
sunlight.shadow.camera.right = 240;
sunlight.shadow.camera.top = 240;
sunlight.shadow.camera.bottom = -240;
sunlight.shadow.normalBias = 0.035;
scene.add(sunlight);

const materials = {
  grass: new THREE.MeshToonMaterial({ gradientMap: toonGradient, vertexColors: true }),
  path: makeMaterial(0xc9ae79),
  wood: makeMaterial(0x805536),
  roof: makeMaterial(0xb56d48),
  stone: makeMaterial(0x969b91),
  leaf: makeMaterial(0x4f794d),
  sand: makeMaterial(0xd5b773),
  water: new THREE.MeshToonMaterial({ color: 0x5ca7ad, gradientMap: toonGradient }),
};

const terrainGeometry = new THREE.PlaneGeometry(420, 420, 168, 168);
const terrainPositions = terrainGeometry.attributes.position;
const terrainColors = new Float32Array(terrainPositions.count * 3);
const terrainBase = new THREE.Color(0x91ad68);
const terrainBiomes = [
  { x: -140, z: -115, radius: 72, color: new THREE.Color(0x6f955b) },
  { x: 130, z: -100, radius: 76, color: new THREE.Color(0xd5b773) },
  { x: -140, z: 140, radius: 76, color: new THREE.Color(0x87927c) },
  { x: 145, z: 125, radius: 68, color: new THREE.Color(0x83b4a9) },
];
for (let i = 0; i < terrainPositions.count; i += 1) {
  const x = terrainPositions.getX(i);
  const z = -terrainPositions.getY(i);
  const height = (
    Math.sin(x * 0.035) * Math.cos(z * 0.027)
    + Math.sin((x + z) * 0.018) * 0.55
  ) * 0.13;
  terrainPositions.setZ(i, height);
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
  [45, -211, 512, 2], [45, 211, 512, 2], [-211, 0, 2, 422], [301, 0, 2, 422],
]) {
  const edge = new THREE.Mesh(new THREE.BoxGeometry(width, 1.2, depth), mapEdgeMaterial);
  edge.position.set(x, -0.55, z);
  edge.receiveShadow = true;
  scene.add(edge);
}

const water = new THREE.Mesh(new THREE.PlaneGeometry(130, 420), materials.water);
water.rotation.x = -Math.PI / 2;
water.position.set(244, -0.055, 0);
scene.add(water);
const beach = new THREE.Mesh(new THREE.PlaneGeometry(14, 420), materials.sand);
beach.rotation.x = -Math.PI / 2;
beach.position.set(172, -0.02, 0);
beach.receiveShadow = true;
scene.add(beach);

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
const houseSizeMultiplier = 1.5;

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
  const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), makeMaterial(color));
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
  addCollider(x, z, 1.2);
  craftingTables.push({ x, z });
}

function addPlaceableBed(x, z) {
  const bed = new THREE.Group();
  bed.position.set(x, 0, z);
  addBox(bed, [2.4, 0.38, 3.2], [0, 0.24, 0], makeMaterial(0x624b38));
  addBox(bed, [2.25, 0.28, 2.85], [0, 0.57, 0], makeMaterial(0xe4d8bd));
  addBox(bed, [2.18, 0.16, 1.7], [0, 0.78, 0.62], makeMaterial(0x8e5660));
  addBox(bed, [2.4, 0.85, 0.22], [0, 0.6, -1.5], makeMaterial(0x805536));
  scene.add(bed);
  addCollider(x, z, 1.8);
  beds.push({ name: 'crafted bed', x, z });
}

function addTree(x, z, size = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(size);
  addCylinder(tree, 0.25, 0.42, 3.1, [0, 1.55, 0], materials.wood, 7);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 1), materials.leaf);
  crown.position.set(0, 3.6, 0);
  crown.scale.set(1, 1.2, 1);
  crown.castShadow = true;
  tree.add(crown);
  scene.add(tree);
  const collider = addCollider(x, z, 0.85 * size);
  trees.push({ mesh: tree, x, z, collider, chopped: false });
}

function addPalm(x, z, size = 1) {
  const palm = new THREE.Group();
  palm.position.set(x, 0, z);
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
  pine.position.set(x, 0, z);
  pine.scale.setScalar(size);
  addCylinder(pine, 0.18, 0.3, 2.8, [0, 1.4, 0], materials.wood, 7);
  for (let tier = 0; tier < 3; tier += 1) {
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(1.7 - tier * 0.25, 2.6, 7),
      makeMaterial(color),
    );
    crown.position.y = 2.65 + tier * 1.25;
    crown.castShadow = true;
    pine.add(crown);
  }
  scene.add(pine);
  const collider = addCollider(x, z, 0.8 * size);
  trees.push({ mesh: pine, x, z, collider, chopped: false });
}

function addCactus(x, z, size = 1) {
  const cactus = new THREE.Group();
  cactus.position.set(x, 0, z);
  cactus.scale.setScalar(size);
  const green = makeMaterial(0x63814d);
  addCylinder(cactus, 0.38, 0.42, 2.6, [0, 1.3, 0], green, 9);
  addCylinder(cactus, 0.15, 0.15, 1.2, [0.45, 1.2, 0], green, 8).rotation.z = -0.7;
  addCylinder(cactus, 0.15, 0.15, 1.05, [0.68, 1.65, 0], green, 8).rotation.z = 0.25;
  scene.add(cactus);
  addCollider(x, z, 0.62 * size);
}

function addMountain(x, z, radius, height, color, exemptions = []) {
  const peak = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 7),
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
}

const towns = [
  { name: 'Starter Village', x: 0, z: 0, wall: 0xc6b18b, roof: 0x9b6244, tint: '#f1d59d' },
  { name: 'Forest Town', x: -140, z: -115, wall: 0x9ca77d, roof: 0x557252, tint: '#c4e0ae' },
  { name: 'Desert Town', x: 130, z: -100, wall: 0xd5b87f, roof: 0xb77546, tint: '#f6d69a' },
  { name: 'Mountain Town', x: -140, z: 140, wall: 0xaaa99c, roof: 0x69757a, tint: '#d8e5e9' },
  { name: 'Coastal Town', x: 145, z: 125, wall: 0xc6c0a3, roof: 0x618f91, tint: '#b9e3e6' },
  { name: 'Tidewatch Isle', x: 258, z: -88, wall: 0xb9a77f, roof: 0x567c77, tint: '#c4e7dc', island: true },
  { name: 'Shellrest Island', x: 258, z: 88, wall: 0xd0ba8e, roof: 0x557d86, tint: '#c4e5e9', island: true },
];
addMountainVillage(towns[3]);

for (const town of towns.filter((place) => place.island)) {
  const beachRing = new THREE.Mesh(new THREE.CircleGeometry(37, 32), materials.sand);
  beachRing.rotation.x = -Math.PI / 2;
  beachRing.position.set(town.x, -0.015, town.z);
  scene.add(beachRing);
  const islandGrass = new THREE.Mesh(new THREE.CircleGeometry(30, 32), makeMaterial(0x91ad68));
  islandGrass.rotation.x = -Math.PI / 2;
  islandGrass.position.set(town.x, 0.005, town.z);
  scene.add(islandGrass);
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
  const portal = new THREE.MeshBasicMaterial({ color: 0x1b2a2b });
  const rune = new THREE.MeshBasicMaterial({ color: dungeon.glow });

  addBox(structure, [22, 1.4, 18], [0, 0.7, 0], stone);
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
  addBox(structure, [4.7, 5.8, 0.3], [0, 3.6, 2.8], portal, false);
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
    open: false,
    targetAngle: 0,
    pendingCollision: false,
  });
  addBox(structure, [0.35, 6.8, 0.4], [-2.65, 3.8, 3.02], rune, false);
  addBox(structure, [0.35, 6.8, 0.4], [2.65, 3.8, 3.02], rune, false);
  addBox(structure, [5.7, 0.35, 0.4], [0, 7.2, 3.02], rune, false);
  addBox(structure, [0.45, 2.3, 0.5], [0, 4.4, 3.12], trim);
  for (let step = 0; step < 4; step += 1) {
    addBox(
      structure,
      [10.5 - step * 0.8, 0.42, 1.05],
      [0, 0.35 + step * 0.42, 4.2 + step * 1.05],
      step % 2 ? trim : stone,
    );
  }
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
      'Neri the Sailor', 'Pip the Islander', 'Oren the Fisher'][index],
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
    ][index],
  });
}

towns.forEach(addTownNpc);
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
  [-118, -14, 23, 8, 20, 0x829c5e],
  [-107, -2, 15, 5, 14, 0x91aa68],
  [-15, -119, 26, 8, 21, 0x829c5e],
  [15, -110, 17, 5, 17, 0x94a962],
  [42, -72, 20, 7, 24, 0x91a760],
  [113, 26, 19, 6, 20, 0x79945c],
  [114, 59, 18, 6, 16, 0x759361],
  [-116, 20, 20, 6, 17, 0x7d9168],
  [-120, 45, 17, 6, 19, 0x8ba167],
  [8, 120, 23, 7, 21, 0x90a760],
  [20, 40, 14, 4, 12, 0x9cad6c],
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
  flowerTransform.position.set(flower.x, 0.23, flower.z);
  flowerTransform.rotation.set(0, flower.turn, 0);
  flowerTransform.scale.setScalar(0.75 + random() * 0.5);
  flowerTransform.updateMatrix();
  flowerStem.setMatrixAt(index, flowerTransform.matrix);

  flowerTransform.position.y = 0.48;
  flowerTransform.scale.setScalar(1);
  flowerTransform.updateMatrix();
  flowerCenter.setMatrixAt(index, flowerTransform.matrix);

  const petals = flowerPetals[flower.color];
  for (let petal = 0; petal < 5; petal += 1) {
    const angle = (petal / 5) * Math.PI * 2 + flower.turn;
    petalTransform.position.set(
      flower.x + Math.cos(angle) * 0.12,
      0.48,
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

const cloudMaterial = new THREE.MeshBasicMaterial({ color: 0xf2eee0, transparent: true, opacity: 0.82 });
for (let i = 0; i < 12; i += 1) {
  const cloud = new THREE.Group();
  const x = random() * 460 - 230;
  const z = random() * 460 - 230;
  cloud.position.set(x, 38 + random() * 15, z);
  cloud.scale.set(1.8 + random() * 1.8, 0.42 + random() * 0.2, 1);
  for (let puff = 0; puff < 4; puff += 1) {
    const shape = new THREE.Mesh(
      new THREE.SphereGeometry(3 + random() * 1.8, 10, 8),
      cloudMaterial,
    );
    shape.position.set((puff - 1.5) * 3.4, random() * 1.2, random() * 1.5);
    cloud.add(shape);
  }
  scene.add(cloud);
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

addMountain(-101, 57, 19, 40, 0x7f8882, [
  { x: -101, z: 77, halfWidth: 1.8, halfDepth: 3 },
]);
addMountain(-83, 91, 24, 53, 0x87908a);
addMountain(-46, 99, 17, 34, 0x727d78);
addMountain(-93, 73, 8, 19, 0xbfc4bb);

function addClimbingLadder(x, z, top) {
  const ladder = new THREE.Group();
  ladder.position.set(x, 0, z);
  const wood = makeMaterial(0x805536);
  for (const side of [-0.62, 0.62]) {
    addBox(ladder, [0.2, top, 0.2], [side, top / 2, 0], wood);
  }
  for (let rungY = 0.7; rungY < top; rungY += 0.85) {
    addBox(ladder, [1.35, 0.13, 0.2], [0, rungY, 0], materials.wood);
  }
  scene.add(ladder);
  addBox(scene, [5, 0.55, 5], [x, top - 0.3, z - 1.2], materials.stone);
  ladders.push({ x, z, top: top - 0.025 });
}

addClimbingLadder(-101, 77, 11);

const avatar = new THREE.Group();
avatar.position.set(0, 0, 20);
scene.add(avatar);

const character = new THREE.Group();
avatar.add(character);
const armor = makeMaterial(0x536d61, 0.78);
const armorLight = makeMaterial(0x9d8c65, 0.72);
const skin = makeMaterial(0xc8936d, 0.85);
const dark = makeMaterial(0x332f2a, 0.9);
const torso = addBox(character, [0.95, 1.05, 0.52], [0, 1.8, 0], armor);
addBox(character, [1.02, 0.25, 0.57], [0, 2.35, 0], armorLight);
addBox(character, [0.7, 0.35, 0.59], [0, 1.28, 0], dark);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), skin);
head.position.set(0, 2.65, 0);
head.castShadow = true;
character.add(head);
const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), armorLight);
helmet.position.set(0, 2.69, 0);
helmet.castShadow = true;
character.add(helmet);

const legPivots = [];
const armPivots = [];
for (const side of [-1, 1]) {
  const leg = new THREE.Group();
  leg.position.set(side * 0.27, 1.12, 0);
  character.add(leg);
  addBox(leg, [0.38, 0.85, 0.42], [0, -0.42, 0], armor);
  addBox(leg, [0.42, 0.2, 0.58], [0, -0.83, -0.06], dark);
  legPivots.push(leg);

  const arm = new THREE.Group();
  arm.position.set(side * 0.62, 2.17, 0);
  character.add(arm);
  addBox(arm, [0.34, 0.77, 0.38], [0, -0.34, 0], armor);
  addBox(arm, [0.4, 0.28, 0.42], [0, -0.63, 0], armorLight);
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

const maxHealth = 100;
const hearts = Array.from({ length: 10 }, () => {
  const heart = document.createElement('span');
  heart.className = 'heart';
  heart.textContent = '♥';
  heartRow.append(heart);
  return heart;
});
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
for (const [x, z] of [
  [-32, 38], [42, 42], [-48, -42], [58, -28],
  [-174, -83], [-158, -143], [245, -82], [268, 96],
]) addSheep(x, z);

const cameraTarget = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const moveInput = new THREE.Vector2();
const keys = new Set();
const cameraDistance = 9;
const bounds = 300;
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
  ['KeyW', 'forward'], ['ArrowUp', 'forward'],
  ['KeyS', 'back'], ['ArrowDown', 'back'],
  ['KeyA', 'left'], ['ArrowLeft', 'left'],
  ['KeyD', 'right'], ['ArrowRight', 'right'],
]);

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
    const cost = item === 'spell' ? 40 : item === 'health' ? 20 : 12;
    const owned = item === 'spell' && knowsEmberBolt;
    const toppedUp = (item === 'health' && playerHealth >= maxHealth)
      || (item === 'mana' && mana >= maxMana);
    button.disabled = owned || toppedUp || collectedMoney < cost;
    button.textContent = owned ? 'Learned' : toppedUp ? 'Full' : `Buy · ${cost}`;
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
  const cost = item === 'spell' ? 40 : item === 'health' ? 20 : item === 'mana' ? 12 : 0;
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
  const mapX = (x) => pad + ((x + 210) / 510) * mapWidth;
  const mapZ = (z) => pad + ((z + 210) / 420) * mapHeight;
  const ctx = context;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#527f88';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#8da76a';
  ctx.fillRect(mapX(-210), mapZ(-210), mapX(179) - mapX(-210), mapZ(210) - mapZ(-210));
  ctx.fillStyle = '#d7bd7d';
  ctx.fillRect(mapX(164), mapZ(-210), mapX(179) - mapX(164), mapZ(210) - mapZ(-210));

  const islandRadius = (radius) => (radius / 510) * mapWidth;
  for (const island of towns.filter((town) => town.island)) {
    ctx.beginPath();
    ctx.arc(mapX(island.x), mapZ(island.z), islandRadius(37), 0, Math.PI * 2);
    ctx.fillStyle = '#d8c38b';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mapX(island.x), mapZ(island.z), islandRadius(30), 0, Math.PI * 2);
    ctx.fillStyle = '#91ad68';
    ctx.fill();
  }

  ctx.strokeStyle = '#eee3c766';
  ctx.lineWidth = uiScale;
  for (let x = -200; x <= 300; x += 50) {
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
  ctx.strokeRect(mapX(-210), mapZ(-210), mapX(300) - mapX(-210), mapZ(210) - mapZ(-210));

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

  const playerX = mapX(avatar.position.x);
  const playerZ = mapZ(avatar.position.z);
  ctx.save();
  ctx.translate(playerX, playerZ);
  ctx.rotate(cameraYaw);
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
  let nearestDistance = maxDistance;
  for (const door of doors) {
    const distance = Math.hypot(avatar.position.x - door.x, avatar.position.z - door.z);
    if (distance < nearestDistance) {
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
  door.open = !door.open;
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
  interactionPrompt.textContent = climbing
    ? 'E  Let go of ladder'
    : nearbyInteraction
    ? nearbyInteraction.type === 'bed'
      ? `E  Sleep at ${nearbyInteraction.item.name}`
      : nearbyInteraction.type === 'ladder'
        ? 'E  Climb ladder'
        : nearbyInteraction.type === 'npc'
          ? `E  Talk to ${nearbyInteraction.item.name}`
            : nearbyInteraction.type === 'shopkeeper'
              ? `E  Shop with ${nearbyInteraction.item.name}`
            : nearbyInteraction.type === 'craftingTable'
              ? 'E  House kit (10 wood) · F  Bed (3 wood + 3 wool)'
              : `E  ${nearbyInteraction.item.open ? 'Close' : 'Open'} ${nearbyInteraction.item.name}`
    : '';
  interactionPrompt.classList.toggle('visible', climbing || Boolean(nearbyInteraction));
}

function canOccupy(x, z, movingEnemy = null) {
  const radius = movingEnemy ? movingEnemy.radius : 0.68;
  if (Math.abs(x) > bounds - radius || Math.abs(z) > 206 - radius) return false;
  if (!movingEnemy && isInWater(x, z)) return true;
  if (colliders.some((obstacle) => {
    if (obstacle.enabled === false) return false;
    if (obstacle.climbableHill && !movingEnemy) return false;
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
      && other.alive
      && Math.hypot(x - other.position.x, z - other.position.z) < radius + other.radius + 0.3
    ));
  }
  return !enemies.some((enemy) => (
    enemy.alive && Math.hypot(x - enemy.position.x, z - enemy.position.z) < enemy.radius + radius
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
  healthValue.textContent = `${playerHealth} / ${maxHealth}`;
  const filled = Math.ceil(playerHealth / 10);
  hearts.forEach((heart, index) => heart.classList.toggle('empty', index >= filled));
  heartRow.setAttribute('aria-label', `${filled} of 10 hearts`);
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

function digNearbySite() {
  const site = digSites.find((candidate) => (
    !candidate.dug
    && Math.hypot(avatar.position.x - candidate.x, avatar.position.z - candidate.z) <= 4.5
  ));
  if (!site) {
    showToast('No buried treasure nearby');
    return;
  }
  site.dug = true;
  site.mesh.visible = false;
  collectedDirt += 1;
  dirtCount.textContent = String(collectedDirt);
  addMoneyDrop(site.x, site.z, site.amount);
  showToast(`You uncovered ${site.amount} coins`);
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
        avatar.position.set(0, 0, 20);
        updateHealth();
        showToast('You were rescued and returned to Starter Village');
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
    town.island && Math.abs(Math.hypot(x - town.x, z - town.z) - 37) <= 5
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
    addPlaceableBed(x, z);
    placedBeds.push({ x, z });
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
    const scale = 1.7 * houseSizeMultiplier * 3;
    addHouse(x, z, rotation, 0xc6b18b, 0x9b6244, scale);
    addTownLabel('Wayfarer Home', x, z, '#f1d59d', 8);
    placedHouses.push({ x, z, rotation, scale, scaleVersion: 2 });
    houseKits -= 1;
    houseCount.textContent = String(houseKits);
    showToast('House placed!');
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
    addCraftingTable(x, z);
    placedCraftingTables.push({ x, z });
    craftingTableKits -= 1;
    tableCount.textContent = String(craftingTableKits);
    showToast('Crafting table placed');
    return;
  }
  showToast('No clear ground to place the crafting table');
}

function isInWater(x, z) {
  if (x <= 179 || x >= 300 || Math.abs(z) >= 210) return false;
  return !towns.some((town) => town.island && Math.hypot(x - town.x, z - town.z) < 37);
}

function groundHeightAt(x, z) {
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
    height = Math.max(
      height,
      0.1 + hill.height * Math.sqrt(1 - normalizedDistance),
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
  if (keyMap.has(event.code)) {
    event.preventDefault();
    keys.add(keyMap.get(event.code));
  }
  if (event.code === 'Space') {
    event.preventDefault();
    const groundHeight = groundHeightAt(avatar.position.x, avatar.position.z);
    if (!sleeping && !climbing && !isInWater(avatar.position.x, avatar.position.z)
      && !event.repeat && Math.abs(avatar.position.y - groundHeight) < 0.05) {
      jumpVelocity = 8.5;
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
});
window.addEventListener('keyup', (event) => {
  const direction = keyMap.get(event.code);
  if (direction) keys.delete(direction);
});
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
    lockedPointerX = THREE.MathUtils.clamp(lockedPointerX + event.movementX, 8, window.innerWidth - 8);
    lockedPointerY = THREE.MathUtils.clamp(lockedPointerY + event.movementY, 8, window.innerHeight - 8);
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
  const progress = {
    version: 1,
    player: {
      x: avatar.position.x,
      y: avatar.position.y,
      z: avatar.position.z,
      yaw: cameraYaw,
      pitch: cameraPitch,
    },
    health: playerHealth,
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
    doors: doors.map((door) => door.open),
    placedHouses,
    placedCraftingTables,
    placedBeds,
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

  if (Array.isArray(progress.placedHouses)) {
    progress.placedHouses.slice(0, 50).forEach((house) => {
      if (!house || ![house.x, house.z, house.rotation, house.scale].every(Number.isFinite)) return;
      const restoredHouse = house.scaleVersion === 2
        ? house
        : { ...house, scale: house.scale * 3, scaleVersion: 2 };
      addHouse(
        restoredHouse.x,
        restoredHouse.z,
        restoredHouse.rotation,
        0xc6b18b,
        0x9b6244,
        restoredHouse.scale,
      );
      addTownLabel('Wayfarer Home', house.x, house.z, '#f1d59d', 8);
      placedHouses.push(restoredHouse);
    });
  }
  if (Array.isArray(progress.placedCraftingTables)) {
    progress.placedCraftingTables.slice(0, 50).forEach((table) => {
      if (!table || ![table.x, table.z].every(Number.isFinite)) return;
      addCraftingTable(table.x, table.z);
      placedCraftingTables.push(table);
    });
  }
  if (Array.isArray(progress.placedBeds)) {
    progress.placedBeds.slice(0, 50).forEach((bed) => {
      if (!bed || ![bed.x, bed.z].every(Number.isFinite)) return;
      addPlaceableBed(bed.x, bed.z);
      placedBeds.push(bed);
    });
  }
  if (Array.isArray(progress.doors)) {
    progress.doors.forEach((open, index) => {
      const door = doors[index];
      if (!door || typeof open !== 'boolean') return;
      door.open = open;
      door.targetAngle = open ? -Math.PI / 2 : 0;
      door.hinge.rotation.y = door.targetAngle;
      door.collider.enabled = !open;
      door.pendingCollision = false;
    });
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
drawWorldMap(worldMinimapCanvas, false);
let autosaveTimer = 0;
window.addEventListener('pagehide', saveProgress);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveProgress();
});
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  elapsed += delta;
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
    character.position.y = 0;
    const paddle = Math.sin(elapsed * 5.5) * 0.65;
    armPivots[0].rotation.x = 0;
    armPivots[1].rotation.x = 0;
    armPivots[0].rotation.z = paddle;
    armPivots[1].rotation.z = -paddle;
    legPivots[0].rotation.x = 0;
    legPivots[1].rotation.x = 0;
    legPivots[0].rotation.z = -paddle * 0.7;
    legPivots[1].rotation.z = paddle * 0.7;
    swimSplashCooldown -= delta;
    if (moving && swimSplashCooldown <= 0) {
      spawnSwimSplash();
      swimSplashCooldown = 0.28;
    }
  } else {
    character.rotation.x = 0;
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

  const cameraFocusHeight = swimming ? 1 : 2.1;
  cameraTarget.set(avatar.position.x, avatar.position.y + cameraFocusHeight, avatar.position.z);
  const horizontalDistance = Math.cos(cameraPitch) * cameraDistance;
  cameraPosition.set(
    avatar.position.x + Math.sin(cameraYaw) * horizontalDistance,
    avatar.position.y + cameraFocusHeight + Math.sin(cameraPitch) * cameraDistance + 1,
    avatar.position.z + Math.cos(cameraYaw) * horizontalDistance,
  );
  camera.position.lerp(cameraPosition, 1 - Math.exp(-7 * delta));
  camera.lookAt(cameraTarget);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
  drawWorldMap(worldMinimapCanvas, false);
  if (!worldMapModal.hidden) drawWorldMap();
});

window.setTimeout(() => loadingScreen.classList.add('hidden'), 450);
animate();
