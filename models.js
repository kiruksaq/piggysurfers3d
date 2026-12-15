import * as THREE from 'three';

export function createPiggy() {
  const pig = new THREE.Group();
  const pink = new THREE.MeshStandardMaterial({ color: 0xff9eb5, roughness: 0.45 });
  const darkPink = new THREE.MeshStandardMaterial({ color: 0xf06292, roughness: 0.5 });
  const hoof = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.7 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const black = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 });
  const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55 });

  // Тело
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.65, 12, 20), pink);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.85;
  body.castShadow = true;
  pig.add(body);

  // Синее худи + капюшон
  const hoodie = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.59, 0.68, 16), hoodieMat);
  hoodie.rotation.x = Math.PI / 2;
  hoodie.position.set(0, 0.86, 0.04);
  hoodie.castShadow = true;
  pig.add(hoodie);

  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.14, 10, 18), hoodieMat);
  hood.position.set(0, 1.05, -0.26);
  hood.rotation.x = 0.45;
  pig.add(hood);

  // Голова
  const headG = new THREE.Group();
  headG.position.set(0, 1.18, -0.55);
  pig.add(headG);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 20), pink);
  head.castShadow = true;
  headG.add(head);

  // Пятачок и ноздри
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.18, 16), darkPink);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.05, -0.52);
  headG.add(snout);

  [-0.07, 0.07].forEach(nx => {
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.19, 8), hoof);
    n.rotation.x = Math.PI / 2;
    n.position.set(nx, -0.05, -0.525);
    headG.add(n);
  });

  // Глаза
  [-0.22, 0.22].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), white);
    eye.position.set(ex, 0.14, -0.43);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), black);
    pup.position.set(0, 0, -0.06);
    eye.add(pup);
    headG.add(eye);
  });

  // Уши
  const ears = [];
  const earGeo = new THREE.ConeGeometry(0.18, 0.34, 4);
  [-0.32, 0.32].forEach((ex, i) => {
    const ear = new THREE.Mesh(earGeo, darkPink);
    ear.position.set(ex, 0.46, -0.08);
    ear.rotation.z = i === 0 ? 0.45 : -0.45;
    ear.rotation.x = -0.3;
    headG.add(ear);
    ears.push(ear);
  });

  // Хвостик
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 16, Math.PI * 1.5), darkPink);
  tail.position.set(0, 1.0, 0.66);
  tail.rotation.y = Math.PI / 2;
  pig.add(tail);

  // Лапки
  const legs = [];
  [[-0.28, 0.45, -0.35], [0.28, 0.45, -0.35], [-0.28, 0.45, 0.35], [0.28, 0.45, 0.35]].forEach(p => {
    const piv = new THREE.Group();
    piv.position.set(p[0], p[1], p[2]);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.45, 10), pink);
    leg.position.y = -0.2;
    leg.castShadow = true;
    const hf = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.1, 10), hoof);
    hf.position.y = -0.42;
    piv.add(leg, hf);
    pig.add(piv);
    legs.push(piv);
  });

  pig.userData = { legs, headG, tail, ears };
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

  const skin = new THREE.MeshStandardMaterial({ color: 0xffcc99, roughness: 0.6 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 });
  const denim = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.75 });
  const straw = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const hair = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
  const boot = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

  // Туловище (комбинезон поверх красной рубахи)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.05, 14), denim);
  torso.position.y = 1.15;
  torso.castShadow = true;
  group.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.55), shirt);
  chest.position.y = 1.45;
  group.add(chest);

  // Голова, усы и соломенная шляпа
  const headG = new THREE.Group();
  headG.position.set(0, 1.95, 0);
  group.add(headG);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), skin);
  head.castShadow = true;
  headG.add(head);

  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.14), hair);
  mustache.position.set(0, -0.06, -0.34);
  headG.add(mustache);

  // Широкополая соломенная шляпа
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.06, 18), straw);
  brim.position.y = 0.22;
  brim.rotation.x = -0.15;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.28, 16), straw);
  crown.position.y = 0.36;
  crown.rotation.x = -0.15;
  headG.add(brim, crown);

  // Ноги в сапогах
  const legs = [];
  [-0.2, 0.2].forEach(lx => {
    const piv = new THREE.Group();
    piv.position.set(lx, 0.65, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.65, 10), boot);
    leg.position.y = -0.32;
    leg.castShadow = true;
    piv.add(leg);
    group.add(piv);
    legs.push(piv);
  });

  // Правая рука с пастушьим посохом
  const rightArm = new THREE.Group();
  rightArm.position.set(0.52, 1.55, 0);
  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.6, 10), shirt);
  armMesh.position.y = -0.25;
  rightArm.add(armMesh);

  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.2, 8), wood);
  staff.position.set(0, -0.3, -0.45);
  staff.rotation.x = Math.PI / 2.4;
  staff.castShadow = true;
  rightArm.add(staff);
  group.add(rightArm);

  // Левая рука
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.52, 1.55, 0);
  const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.6, 10), shirt);
  lArmMesh.position.y = -0.25;
  leftArm.add(lArmMesh);
  group.add(leftArm);

  // Верный пастуший пёс рядом
  const dog = new THREE.Group();
  dog.position.set(-0.85, 0, 0.2);
  const dogMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
  const dBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.68), dogMat);
  dBody.position.y = 0.42;
  dBody.castShadow = true;
  const dHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.32), dogMat);
  dHead.position.set(0, 0.62, -0.38);
  dog.add(dBody, dHead);

  const dogLegs = [];
  [[-0.12, 0.26, -0.22], [0.12, 0.26, -0.22], [-0.12, 0.26, 0.22], [0.12, 0.26, 0.22]].forEach(p => {
    const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.26, 6), dogMat);
    dl.position.set(p[0], p[1] - 0.13, p[2]);
    dog.add(dl);
    dogLegs.push(dl);
  });
  group.add(dog);

  group.userData = { legs, rightArm, leftArm, headG, dog, dogLegs };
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
