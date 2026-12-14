import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

export function createPiggy() {
  const pig = new THREE.Group();

  // Создаём пустые пивоты, чтобы анимации в game.js не падали до загрузки
  const legs = [new THREE.Group(), new THREE.Group(), new THREE.Group(), new THREE.Group()];
  const headG = new THREE.Group(); headG.position.set(0, 1.18, -0.55);
  const tail = new THREE.Group();
  const ears = [new THREE.Group(), new THREE.Group()];

  pig.add(...legs, headG, tail, ...ears);
  pig.userData = { legs, headG, tail, ears, loaded: false };

  loader.load('assets/Pig.glb', (gltf) => {
    const root = gltf.scene.children[0];
    // Переносим детей из загруженной модели в pig
    while(root.children.length > 0) pig.add(root.children[0]);

    // Перепривязываем userData к реальным узлам GLB
    const newLegs = [pig.getObjectByName('leg0'), pig.getObjectByName('leg1'), pig.getObjectByName('leg2'), pig.getObjectByName('leg3')];
    pig.userData.legs = newLegs;
    pig.userData.headG = pig.getObjectByName('headG');
    pig.userData.tail = pig.getObjectByName('tail');
    pig.userData.ears = [pig.getObjectByName('ear0'), pig.getObjectByName('ear1')];
    pig.userData.loaded = true;
  });

  return pig;
}


export function createSapsan(len = 28) {
  const train = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.18 });
  const red = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
  const grey = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.92 });
  const light = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const bLen = len - 5.2, w = 2.48, h = 2.75;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, bLen), white);
  body.position.set(0, h / 2 + 0.5, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  train.add(body);

  // Нижняя рама и колёсные тележки
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.52, len - 2.2), grey);
  skirt.position.set(0, 0.55, 0);
  train.add(skirt);

  // Фирменная красная полоса РЖД
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.3, bLen + 0.6), red);
  stripe.position.set(0, 1.35, 0);
  train.add(stripe);

  // Пассажирские окна и двери
  const winGeo = new THREE.BoxGeometry(w + 0.07, 0.68, 1.35);
  for (let z = -bLen / 2 + 1.8; z <= bLen / 2 - 1.8; z += 2.2) {
    const win = new THREE.Mesh(winGeo, glass);
    win.position.set(0, 2.15, z);
    train.add(win);
  }

  // Аэродинамические обтекаемые носы с обеих сторон
  [-1, 1].forEach(dir => {
    const ng = new THREE.Group();
    ng.position.set(0, 0.5, dir * (bLen / 2));
    if (dir === -1) ng.rotation.y = Math.PI;

    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.58, w * 0.68, 5.0, 18), white);
    nose.rotation.x = Math.PI / 2;
    nose.scale.set(1, 1, 0.72);
    nose.position.set(0, 1.25, 2.3);
    nose.castShadow = true;
    ng.add(nose);

    const ws = new THREE.Mesh(new THREE.SphereGeometry(1.16, 16, 12), glass);
    ws.scale.set(0.95, 0.75, 1.65);
    ws.position.set(0, 2.05, 1.35);
    ng.add(ws);

    [-0.72, 0.72].forEach(fx => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), light);
      lamp.position.set(fx, 1.0, 4.4);
      ng.add(lamp);
    });
    train.add(ng);
  });

  // Пантограф на крыше
  const pantoMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.75, roughness: 0.25 });
  const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 1.6), grey);
  pBase.position.set(0, h + 0.55, -bLen / 4);
  const pArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 1.2), pantoMat);
  pArm.rotation.x = 0.4;
  pArm.position.set(0, h + 0.85, -bLen / 4);
  const pBow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.2), pantoMat);
  pBow.position.set(0, h + 1.1, -bLen / 4 + 0.4);
  train.add(pBase, pArm, pBow);

  return train;
}

export function createRamp() {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(6.5, 0);
  shape.lineTo(6.5, 3.0);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, { depth: 2.2, bevelEnabled: false });
  const mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.2 });
  const mesh = new THREE.Mesh(extrude, mat);
  mesh.rotation.y = Math.PI / 2;
  mesh.position.set(-1.1, 0, 3.25);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

export function createBarrier(high = false) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65 });
  const boardMat = new THREE.MeshStandardMaterial({ color: high ? 0xe11d48 : 0xf97316, roughness: 0.35 });
  [-0.95, 0.95].forEach(px => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, high ? 2.6 : 1.2, 8), postMat);
    p.position.set(px, high ? 1.3 : 0.6, 0);
    p.castShadow = true;
    g.add(p);
  });
  const b = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.58, 0.18), boardMat);
  b.position.set(0, high ? 2.2 : 0.9, 0);
  b.castShadow = true;
  g.add(b);
  return g;
}

export function createAcorn() {
  const g = new THREE.Group();
  const nut = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 14), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.3 }));
  nut.scale.set(0.9, 1.2, 0.9);
  const capMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
  cap.position.y = 0.12;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 6), capMat);
  stem.position.y = 0.48;
  g.add(nut, cap, stem);
  return g;
}

export function createTree() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 }));
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  const leavesMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 });
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.0, 8), leavesMat);
  c1.position.y = 3.2;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 8), leavesMat);
  c2.position.y = 4.6;
  c2.castShadow = true;
  g.add(trunk, c1, c2);
  return g;
}
export function createSwineherd() {
  const group = new THREE.Group();

  // Плейсхолдеры
  const legs = [new THREE.Group(), new THREE.Group()];
  const rightArm = new THREE.Group();
  const leftArm = new THREE.Group();
  const headG = new THREE.Group();
  const dog = new THREE.Group();
  const dogLegs = [new THREE.Group(), new THREE.Group(), new THREE.Group(), new THREE.Group()];
  dog.add(...dogLegs);
  group.add(...legs, rightArm, leftArm, headG, dog);

  group.userData = { legs, rightArm, leftArm, headG, dog, dogLegs, loaded: false };

  loader.load('assets/Farmer.glb', (gltf) => {
    const root = gltf.scene.children[0];
    while(root.children.length > 0) group.add(root.children[0]);

    group.userData.legs = [group.getObjectByName('leg0'), group.getObjectByName('leg1')];
    group.userData.rightArm = group.getObjectByName('arm0');
    group.userData.leftArm = group.getObjectByName('arm1');
    group.userData.headG = group.getObjectByName('headG');
    group.userData.dog = group.getObjectByName('dog');
    group.userData.dogLegs = [group.getObjectByName('dogleg0'), group.getObjectByName('dogleg1'), group.getObjectByName('dogleg2'), group.getObjectByName('dogleg3')];
    group.userData.loaded = true;
  });

  return group;
}

function makeSignTexture(text, bg = '#1e3a8a', fg = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = fg;
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 64);
  return new THREE.CanvasTexture(c);
}

export function createOdintsovoSchool() {
  const g = new THREE.Group();
  const brick = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.8 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // Основной 3-этажный корпус
  const main = new THREE.Mesh(new THREE.BoxGeometry(10, 7.5, 16), brick);
  main.position.set(0, 3.75, 0);
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Крыша и парапет
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.5, 16.6), roofMat);
  roof.position.set(0, 7.75, 0);
  g.add(roof);

  // Ряды светящихся окон
  for (let y = 1.6; y <= 6.0; y += 2.1) {
    for (let z = -6; z <= 6; z += 3.0) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(10.15, 1.1, 1.4), winMat);
      w.position.set(0, y, z);
      g.add(w);
    }
  }

  // Крыльцо и вывеска «ШКОЛА • ОДИНЦОВО»
  const porch = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 4.2), trim);
  porch.position.set(5.2, 1.2, 0);
  g.add(porch);

  const signMat = new THREE.MeshBasicMaterial({ map: makeSignTexture('ШКОЛА • ОДИНЦОВО', '#1e40af', '#ffffff') });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.4, 6.2), signMat);
  sign.position.set(5.1, 6.8, 0);
  g.add(sign);

  return g;
}

export function createBanyaWithBratan() {
  const g = new THREE.Group();
  const logMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xffcc99, roughness: 0.6 });
  const towel = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });

  // Сруб бани
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.6, 7.5), logMat);
  cabin.position.set(0, 1.8, 0);
  cabin.castShadow = true;
  g.add(cabin);

  // Двускатная крыша и труба
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.4, 4), roofMat);
  roof.position.set(0, 4.8, 0);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), new THREE.MeshStandardMaterial({ color: 0x475569 }));
  chimney.position.set(-1.5, 5.2, -1.5);
  g.add(chimney);

  // Вывеска «БАНЯ»
  const signMat = new THREE.MeshBasicMaterial({ map: makeSignTexture('♨ БАНЯ ♨', '#78350f', '#fde047') });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 3.4), signMat);
  sign.position.set(-3.3, 3.1, 0);
  g.add(sign);

  // Братан у входа (в простыне, шапке и с веником)
  const bratan = new THREE.Group();
  bratan.position.set(-4.3, 0, 1.2);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.95, 12), towel);
  body.position.y = 0.85;
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.45, 12), skin);
  chest.position.y = 1.45;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), skin);
  head.position.y = 1.92;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.35, 12), towel);
  hat.position.y = 2.25;
  const venik = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35), leaf);
  venik.position.set(-0.45, 1.45, -0.35);
  bratan.add(body, chest, head, hat, venik);
  g.add(bratan);

  return g;
}

export function createTourist() {
  const g = new THREE.Group();
  const camo = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.8 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.7 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xffcc99, roughness: 0.6 });
  const tentMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 });

  // Палатка рядом
  const tent = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.9, 4), tentMat);
  tent.position.set(2.2, 0.95, -1.5);
  tent.rotation.y = Math.PI / 4;
  tent.castShadow = true;
  g.add(tent);

  // Костёр
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 7), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  fire.position.set(0.4, 0.4, 1.4);
  g.add(fire);

  // Позывной «Турист» с огромным рюкзаком
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 1.1, 12), camo);
  body.position.y = 1.1;
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.05, 0.55), packMat);
  backpack.position.set(0.35, 1.3, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), skin);
  head.position.y = 1.9;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 14), camo);
  hat.position.y = 2.12;
  g.add(body, backpack, head, hat);

  // Табличка «ПОЗЫВНОЙ: ТУРИСТ»
  const signMat = new THREE.MeshBasicMaterial({ map: makeSignTexture('ПОЗЫВНОЙ: ТУРИСТ', '#14532d', '#bef264') });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.85, 3.8), signMat);
  sign.position.set(-0.6, 2.75, 0);
  g.add(sign);

  return g;
}

export function createPortalZone(color = 0x3b82f6) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.12, 10, 24),
    new THREE.MeshBasicMaterial({ color })
  );
  ring.position.y = 1.45;
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 0.1, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45 })
  );
  pad.position.y = 0.08;
  g.add(ring, pad);
  return g;
}

export function createCutsceneStage() {
  const stage = new THREE.Group();
  stage.visible = false;

  // Пол и стены комнаты-сцены
  const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 14), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }));
  stage.add(floor);

  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(14, 7, 0.4), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }));
  wallBack.position.set(0, 3.5, -5);
  stage.add(wallBack);

  // 1. Декор для ШКОЛЫ (парта + зелёная доска)
  const schoolProps = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(6, 2.8, 0.2), new THREE.MeshStandardMaterial({ color: 0x14532d }));
  board.position.set(0, 3.4, -4.7);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 1.4), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
  desk.position.set(0, 0.75, -1.2);
  schoolProps.add(board, desk);
  stage.add(schoolProps);

  // 2. Декор для БАНИ (деревянный полок + печка с камнями)
  const banyaProps = new THREE.Group();
  const bench = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.0, 2.2), new THREE.MeshStandardMaterial({ color: 0xb45309 }));
  bench.position.set(0, 0.7, -1.5);
  const stove = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 1.8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
  stove.position.set(-3.5, 1.3, -2.5);
  banyaProps.add(bench, stove);
  stage.add(banyaProps);

  // 3. Декор для ТУРИСТА (ночное небо/поляна + большой костёр)
  const touristProps = new THREE.Group();
  const grass = new THREE.Mesh(new THREE.BoxGeometry(14, 0.45, 14), new THREE.MeshStandardMaterial({ color: 0x15803d }));
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  fire.position.set(0, 1.0, -0.5);
  touristProps.add(grass, fire);
  stage.add(touristProps);

  stage.userData = { schoolProps, banyaProps, touristProps, fire };
  return stage;
}

export function createShawarma() {
  const g = new THREE.Group();
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.4, 6.5), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 }));
  kiosk.position.y = 1.7; kiosk.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.45, 7.0), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
  roof.position.y = 3.6;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 5.2), new THREE.MeshBasicMaterial({ map: makeSignTexture('🥙 ШАУРМА 24/7', '#dc2626', '#fef08a') }));
  sign.position.set(2.85, 3.0, 0);
  const spit = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.3, 1.3, 12), new THREE.MeshStandardMaterial({ color: 0x92400e }));
  spit.position.set(2.85, 1.6, 0);
  g.add(kiosk, roof, sign, spit);
  return g;
}

export function createPyaterochka() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.4, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
  wall.position.y = 2.2; wall.castShadow = true;
  const band = new THREE.Mesh(new THREE.BoxGeometry(8.65, 1.1, 12.1), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
  band.position.y = 3.7;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 7.5), new THREE.MeshBasicMaterial({ map: makeSignTexture('⑤ ПЯТЁРОЧКА', '#16a34a', '#ffffff') }));
  sign.position.set(4.35, 3.7, 0);
  g.add(wall, band, sign);
  return g;
}

export function createGarages() {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.6 });
  for (let i = -1; i <= 1; i++) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.8, 4.2), boxMat);
    box.position.set(0, 1.4, i * 4.5); box.castShadow = true;
    g.add(box);
  }
  const lada = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 1.7), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 }));
  lada.position.set(4.2, 0.65, 0);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 5.0), new THREE.MeshBasicMaterial({ map: makeSignTexture('🔧 ГСК «ЛАДА»', '#334155', '#fbbf24') }));
  sign.position.set(2.8, 2.5, 0);
  g.add(lada, sign);
  return g;
}

export function createStation() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(7.5, 4.2, 14), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }));
  base.position.y = 2.1; base.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.35, 15.5), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
  roof.position.y = 4.35;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 7.2), new THREE.MeshBasicMaterial({ map: makeSignTexture('🚉 ВОКЗАЛ ОДИНЦОВО', '#0f172a', '#38bdf8') }));
  sign.position.set(3.85, 3.6, 0);
  g.add(base, roof, sign);
  return g;
}

export function createRadioTower() {
  const g = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.2, 16, 4), new THREE.MeshStandardMaterial({ color: 0xef4444, wireframe: true }));
  tower.position.y = 8;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
  beacon.position.y = 16.2;
  g.add(tower, beacon);
  return g;
}

export function createKhrushchyovka() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(9.5, 11.5, 16), new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.9 }));
  wall.position.y = 5.75; wall.castShadow = true;
  const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let y = 1.8; y <= 9.8; y += 2.2) {
    for (let z = -5.5; z <= 5.5; z += 3.5) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(9.65, 1.1, 1.5), winMat);
      w.position.set(0, y, z);
      g.add(w);
    }
  }
  g.add(wall);
  return g;
}

export function createCarWash() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.8, 9), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
  box.position.y = 1.9;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 6.2), new THREE.MeshBasicMaterial({ map: makeSignTexture('💦 АВТОМОЙКА 24/7', '#0369a1', '#ffffff') }));
  sign.position.set(3.35, 3.2, 0);
  g.add(box, sign);
  return g;
}

export function createVillageClub() {
  const g = new THREE.Group();
  const hall = new THREE.Mesh(new THREE.BoxGeometry(8, 4.8, 11), new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.6 }));
  hall.position.y = 2.4;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 6.5), new THREE.MeshBasicMaterial({ map: makeSignTexture('🪩 ДИСКО-КЛУБ 90-Х', '#4c1d95', '#f472b6') }));
  sign.position.set(4.1, 4.0, 0);
  g.add(hall, sign);
  return g;
}
