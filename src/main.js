import * as THREE from 'three';
import './style.css';

const game = document.querySelector('#game');
const townName = document.querySelector('#town-name');
const loadingScreen = document.querySelector('#loading');
const toast = document.querySelector('#toast');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb7cfc2);
scene.fog = new THREE.Fog(0xb7cfc2, 100, 265);

const toonGradient = new THREE.DataTexture(
  new Uint8Array([72, 132, 194, 255]),
  4,
  1,
  THREE.RedFormat,
);
toonGradient.minFilter = THREE.NearestFilter;
toonGradient.magFilter = THREE.NearestFilter;
toonGradient.generateMipmaps = false;
toonGradient.needsUpdate = true;

const makeMaterial = (color) => new THREE.MeshToonMaterial({ color, gradientMap: toonGradient });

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

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.domElement.setAttribute('aria-label', '3D game world. Click to capture the mouse and explore.');
game.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe4f0e2, 0x645943, 2.0));
const sunlight = new THREE.DirectionalLight(0xffe4b7, 2.6);
sunlight.position.set(-45, 80, 35);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(2048, 2048);
sunlight.shadow.camera.left = -175;
sunlight.shadow.camera.right = 175;
sunlight.shadow.camera.top = 175;
sunlight.shadow.camera.bottom = -175;
sunlight.shadow.normalBias = 0.035;
scene.add(sunlight);

const materials = {
  grass: makeMaterial(0x91ad68),
  path: makeMaterial(0xc9ae79),
  wood: makeMaterial(0x805536),
  roof: makeMaterial(0xb56d48),
  stone: makeMaterial(0x969b91),
  leaf: makeMaterial(0x4f794d),
  sand: makeMaterial(0xd5b773),
  water: new THREE.MeshToonMaterial({ color: 0x5ca7ad, gradientMap: toonGradient }),
};

const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), materials.grass);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.08;
ground.receiveShadow = true;
scene.add(ground);

for (const [x, z, radius, color] of [
  [69, -69, 38, 0xd8bd7a],
  [-69, 68, 34, 0x7d8878],
  [77, 73, 33, 0x91b6a0],
]) {
  const region = new THREE.Mesh(new THREE.CircleGeometry(radius, 12), makeMaterial(color));
  region.rotation.x = -Math.PI / 2;
  region.position.set(x, -0.035, z);
  region.receiveShadow = true;
  scene.add(region);
}

const mapEdgeMaterial = makeMaterial(0x596f48);
for (const [x, z, width, depth] of [
  [0, -151, 302, 2], [0, 151, 302, 2], [-151, 0, 2, 302], [151, 0, 2, 302],
]) {
  const edge = new THREE.Mesh(new THREE.BoxGeometry(width, 1.2, depth), mapEdgeMaterial);
  edge.position.set(x, -0.55, z);
  edge.receiveShadow = true;
  scene.add(edge);
}

const water = new THREE.Mesh(new THREE.PlaneGeometry(56, 300), materials.water);
water.rotation.x = -Math.PI / 2;
water.position.set(123, -0.055, 0);
scene.add(water);

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);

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
  return hill;
}

function addHouse(x, z, rotation, wallColor, roofColor, scale = 1) {
  const house = new THREE.Group();
  house.position.set(x, 0, z);
  house.rotation.y = rotation;
  house.scale.setScalar(scale);
  const walls = makeMaterial(wallColor);
  const roof = makeMaterial(roofColor);
  addBox(house, [5.2, 3.2, 4.2], [0, 1.6, 0], walls);
  const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.7, 4), roof);
  roofMesh.position.set(0, 4.3, 0);
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.scale.set(1, 1, 0.78);
  roofMesh.castShadow = true;
  house.add(roofMesh);
  addBox(house, [1.05, 2.1, 0.14], [0, 1.05, 2.12], makeMaterial(0x49392e));
  addBox(house, [0.85, 0.75, 0.12], [-1.6, 2.1, 2.13], makeMaterial(0x83a6a0));
  scene.add(house);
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
}

function addMountain(x, z, radius, height, color) {
  const peak = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 7),
    makeMaterial(color),
  );
  peak.position.set(x, height / 2 - 0.1, z);
  peak.rotation.y = 0.3;
  peak.castShadow = true;
  peak.receiveShadow = true;
  scene.add(peak);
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
  { name: 'Forest Town', x: -72, z: -64, wall: 0xa39d78, roof: 0x557252, tint: '#c4e0ae' },
  { name: 'Desert Town', x: 69, z: -69, wall: 0xd5b87f, roof: 0xb77546, tint: '#f6d69a' },
  { name: 'Mountain Town', x: -69, z: 68, wall: 0xaaa99c, roof: 0x69757a, tint: '#d8e5e9' },
  { name: 'Coastal Town', x: 70, z: 67, wall: 0xc6c0a3, roof: 0x618f91, tint: '#b9e3e6' },
];

const dungeons = [
  { name: 'Hollowroot Shrine', x: -113, z: -35, tint: '#c4e0ae', stone: 0x667b56, glow: 0x9bdc91, trailTown: 'Forest Town' },
  { name: 'Cinderdeep Catacombs', x: 105, z: -110, tint: '#f4c18c', stone: 0x80614d, glow: 0xff9a62, trailTown: 'Desert Town' },
  { name: 'Crownstone Keep', x: -118, z: 111, tint: '#d8e5e9', stone: 0x778389, glow: 0xa6d7ef, trailTown: 'Mountain Town' },
  { name: 'Tideglass Archive', x: 105, z: 103, tint: '#b9e3e6', stone: 0x577d81, glow: 0x80e0d6, trailTown: 'Coastal Town' },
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
  }
  addBox(structure, [8.6, 2.2, 5.3], [0, 11.1, 0], stone);
  addBox(structure, [4.7, 5.8, 0.3], [0, 3.6, 2.8], portal, false);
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

const roads = new THREE.Group();
for (const town of towns.slice(1)) {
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
  const [offsets, palette] = index === 1
    ? [[[-9, -4], [-1, -12], [8, -3], [1, 8]], [town.wall, town.roof]]
    : index === 2
      ? [[[-9, -4], [-1, -12], [8, -3], [1, 8]], [town.wall, town.roof]]
      : [[[-9, -4], [-1, -12], [8, -3], [1, 8]], [town.wall, town.roof]];
  offsets.forEach(([ox, oz], i) => addHouse(
    town.x + ox, town.z + oz, i * 0.22, palette[0], palette[1], index === 0 ? 0.82 : 0.9,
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

for (const dungeon of dungeons) addDungeon(dungeon);
const discoveredDungeons = new Set();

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
  [117, -65, 20, 7, 24, 0x91a760],
  [113, 26, 19, 6, 20, 0x79945c],
  [114, 59, 18, 6, 16, 0x759361],
  [-116, 20, 20, 6, 17, 0x7d9168],
  [-120, 45, 17, 6, 19, 0x8ba167],
  [8, 120, 23, 7, 21, 0x90a760],
  [20, 40, 14, 4, 12, 0x9cad6c],
];
for (const hill of hillLocations) addHill(...hill);

const flowerSpots = [];
for (let attempt = 0; attempt < 1600 && flowerSpots.length < 190; attempt += 1) {
  const x = random() * 270 - 135;
  const z = random() * 270 - 135;
  if (x > 103) continue;
  if (towns.some((town) => Math.hypot(x - town.x, z - town.z) < 17)) continue;
  if (dungeons.some((dungeon) => Math.hypot(x - dungeon.x, z - dungeon.z) < 17)) continue;
  if (hillLocations.some(([hx, hz, width, , depth]) => (
    Math.hypot((x - hx) / width, (z - hz) / depth) < 1.15
  ))) continue;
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
for (let i = 0; i < 10; i += 1) {
  const cloud = new THREE.Group();
  const x = random() * 340 - 170;
  const z = random() * 340 - 170;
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

for (let i = 0; i < 145; i += 1) {
  const x = random() * 280 - 140;
  const z = random() * 280 - 140;
  if (x > 105 || towns.some((town) => Math.hypot(x - town.x, z - town.z) < 20)) continue;
  if (x < -38 && z < -30) addPine(x, z, 0.65 + random() * 0.65, 0x3e6649);
  else if (x > 28 && z < -30) {
    if (random() > 0.45) addCactus(x, z, 0.7 + random() * 0.55);
  } else if (x < -28 && z > 26) addPine(x, z, 0.7 + random() * 0.6, 0x50684f);
  else if (x > 26 && z > 20) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), materials.stone);
    rock.position.set(x, 0.8, z);
    rock.scale.set(1.3, 0.8, 1);
    rock.castShadow = true;
    scene.add(rock);
  } else if (random() > 0.58) addTree(x, z, 0.65 + random() * 0.55);
}

addMountain(-101, 57, 19, 40, 0x7f8882);
addMountain(-83, 91, 24, 53, 0x87908a);
addMountain(-46, 99, 17, 34, 0x727d78);
addMountain(-93, 73, 8, 19, 0xbfc4bb);

const avatar = new THREE.Group();
avatar.position.set(0, 0, 7);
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

const cameraTarget = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const moveInput = new THREE.Vector2();
const keys = new Set();
const bounds = 146;
const cameraDistance = 9;
let cameraYaw = 0;
let cameraPitch = 0.23;
let locked = false;
let toastTimeout;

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

window.addEventListener('keydown', (event) => {
  if (keyMap.has(event.code)) {
    event.preventDefault();
    keys.add(keyMap.get(event.code));
  }
});
window.addEventListener('keyup', (event) => {
  const direction = keyMap.get(event.code);
  if (direction) keys.delete(direction);
});
window.addEventListener('blur', () => keys.clear());

renderer.domElement.addEventListener('click', () => {
  if (!locked && renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
  game.classList.toggle('locked', locked);
  if (locked) showToast('You are ready to explore Asterra');
});
document.addEventListener('mousemove', (event) => {
  if (!locked) return;
  cameraYaw -= event.movementX * 0.0025;
  cameraPitch = THREE.MathUtils.clamp(cameraPitch + event.movementY * 0.0018, -0.08, 0.82);
});

function updateLocation() {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const town of towns) {
    const distance = Math.hypot(avatar.position.x - town.x, avatar.position.z - town.z);
    if (distance < nearestDistance) {
      nearest = town;
      nearestDistance = distance;
    }
  }
  townName.textContent = nearestDistance < 22 ? nearest.name : 'The Open Frontier';
}

function updateDungeonDiscoveries() {
  for (const dungeon of dungeons) {
    const distance = Math.hypot(avatar.position.x - dungeon.x, avatar.position.z - dungeon.z);
    if (distance < 19 && !discoveredDungeons.has(dungeon.name)) {
      discoveredDungeons.add(dungeon.name);
      showToast(`Discovered: ${dungeon.name}`);
    }
  }
}

const clock = new THREE.Clock();
let elapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  elapsed += delta;
  moveInput.set(
    Number(keys.has('right')) - Number(keys.has('left')),
    Number(keys.has('forward')) - Number(keys.has('back')),
  );
  const moving = moveInput.lengthSq() > 0;
  if (moving) {
    moveInput.normalize();
    const forwardX = -Math.sin(cameraYaw);
    const forwardZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);
    const speed = 13;
    avatar.position.x = THREE.MathUtils.clamp(
      avatar.position.x + (forwardX * moveInput.y + rightX * moveInput.x) * speed * delta,
      -bounds, bounds,
    );
    avatar.position.z = THREE.MathUtils.clamp(
      avatar.position.z + (forwardZ * moveInput.y + rightZ * moveInput.x) * speed * delta,
      -bounds, bounds,
    );
    character.rotation.y = Math.atan2(
      forwardX * moveInput.y + rightX * moveInput.x,
      forwardZ * moveInput.y + rightZ * moveInput.x,
    ) + Math.PI;
  }

  const stride = moving ? Math.sin(elapsed * 10) * 0.48 : 0;
  legPivots[0].rotation.x = stride;
  legPivots[1].rotation.x = -stride;
  armPivots[0].rotation.x = -stride * 0.65;
  armPivots[1].rotation.x = stride * 0.65;
  character.position.y = moving ? Math.abs(Math.sin(elapsed * 10)) * 0.045 : 0;
  updateLocation();
  updateDungeonDiscoveries();

  cameraTarget.set(avatar.position.x, avatar.position.y + 2.1, avatar.position.z);
  const horizontalDistance = Math.cos(cameraPitch) * cameraDistance;
  cameraPosition.set(
    avatar.position.x + Math.sin(cameraYaw) * horizontalDistance,
    avatar.position.y + 2.1 + Math.sin(cameraPitch) * cameraDistance + 1,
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
});

window.setTimeout(() => loadingScreen.classList.add('hidden'), 850);
animate();
