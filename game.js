import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createPiggy, createSapsan, createRamp, createBarrier, createAcorn, createTree, createSwineherd, createOdintsovoSchool, createBanyaWithBratan, createTourist, createPortalZone, createCutsceneStage, createShawarma, createPyaterochka, createGarages, createStation, createRadioTower, createKhrushchyovka, createCarWash, createVillageClub } from './models.js';
import { sfx } from './audio.js';
import { cfg, saveCfg, speakPhrase, submitOnlineScore, getLeaderboard, registerAccount, loginAccount, logoutAccount, currentAccount } from './social.js';
import { mpState, hostRoom, joinRoom, sendSync, setIdentity, getRoomSeed, setMyAlive, setMyState } from './multiplayer.js';
import { setupAAAGraphics } from './aaa_gfx.js';

const LANE_W = 3.2;
const LANES = [-LANE_W, 0, LANE_W];

let lane = 1, playing = false, score = 0, coins = 0;
let best = parseInt(localStorage.getItem('piggy_hi') || '0', 10);
let speed = 25, py = 0.3, vy = 0, jumping = false, sliding = false, slideT = 0, onRoof = false;
let spawnT = 0, runT = 0, shake = 0, dustTimer = 0;

const scEl = document.getElementById('score');
const coEl = document.getElementById('coins');
const hiEl = document.getElementById('best');
const boostBar = document.getElementById('boost-bar');
const overlay = document.getElementById('overlay');
const titleEl = document.getElementById('title');
const subEl = document.getElementById('subtitle');
const startBtn = document.getElementById('start-btn');
hiEl.textContent = best;

const vib = (ms) => { if (cfg.vibro && navigator.vibrate) navigator.vibrate(ms); };

// ── Читы (управляются из скрытой консоли разраба) ──
const cheats = { god: false, moon: false, nowind: false, magnet: false, speedMul: 1 };

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7dd3fc);
scene.fog = new THREE.FogExp2(0x7dd3fc, 0.01);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 220);
camera.position.set(0, 6.2, 11);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, /Android|iPhone|iPad/i.test(navigator.userAgent) ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x3f6212, 0.55);
scene.add(hemiLight);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.38, 0.55, 0.82);
composer.addPass(bloomPass);
document.getElementById('canvas-wrap').appendChild(renderer.domElement);

const ambLight = new THREE.AmbientLight(0xffffff, 0.7); scene.add(ambLight);
const sun = new THREE.DirectionalLight(0xfffbeb, 1.25);
sun.position.set(22, 45, 22);
sun.castShadow = true;
const isMobShadow = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent); sun.shadow.mapSize.set(isMobShadow ? 1024 : 2048, isMobShadow ? 1024 : 2048); sun.shadow.bias = -0.0005;
const d = 38;
sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 320), new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.9 }));
ground.rotation.x = -Math.PI / 2;
ground.position.z = -110;
ground.receiveShadow = true;
scene.add(ground);

const ballast = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.3, 320), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.95 }));
ballast.position.set(0, 0.15, -110);
ballast.receiveShadow = true;
scene.add(ballast);

// ── Вторая дорога для дуэли (слева, x = RIVAL_TRACK_X) ───────────────────────
const RIVAL_TRACK_X = -13.5;
const rivalTrack = new THREE.Group();
rivalTrack.visible = false;
scene.add(rivalTrack);

const rivalBallast = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.3, 320), new THREE.MeshStandardMaterial({ color: 0x536071, roughness: 0.95 }));
rivalBallast.position.set(RIVAL_TRACK_X, 0.15, -110);
rivalBallast.receiveShadow = true;
rivalTrack.add(rivalBallast);

const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });
const railGeo = new THREE.BoxGeometry(0.14, 0.2, 320);
LANES.forEach(lx => {
  [-0.75, 0.75].forEach(ox => {
    const r = new THREE.Mesh(railGeo, railMat);
    r.position.set(lx + ox, 0.4, -110);
    scene.add(r);
    // рельсы второй дороги
    const rr = new THREE.Mesh(railGeo, railMat);
    rr.position.set(RIVAL_TRACK_X + lx + ox, 0.4, -110);
    rivalTrack.add(rr);
  });
});

const sleepers = [];
const rivalSleepers = [];
const slGeo = new THREE.BoxGeometry(2.2, 0.12, 0.4);
const slMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
for (let z = 20; z > -200; z -= 2.5) {
  const g = new THREE.Group();
  LANES.forEach(lx => {
    const s = new THREE.Mesh(slGeo, slMat);
    s.position.set(lx, 0.32, 0);
    g.add(s);
  });
  g.position.z = z;
  scene.add(g);
  sleepers.push(g);
  // шпалы второй дороги
  const rg = new THREE.Group();
  LANES.forEach(lx => {
    const s = new THREE.Mesh(slGeo, slMat);
    s.position.set(RIVAL_TRACK_X + lx, 0.32, 0);
    rg.add(s);
  });
  rg.position.z = z;
  rivalTrack.add(rg);
  rivalSleepers.push(rg);
}

const trees = [];
for (let z = 10; z > -200; z -= 14) {
  [-1, 1].forEach(side => {
    const t = createTree();
    t.position.set(side * (9.5 + Math.random() * 8), 0, z + Math.random() * 5);
    const sc = 0.8 + Math.random() * 0.5;
    t.scale.set(sc, sc, sc);
    scene.add(t);
    trees.push(t);
  });
}

const player = createPiggy();
scene.add(player);

let subBox = document.getElementById('subtitles');
let subHideT = 0;
function showSubtitle(text, withRadio = false) {
  if (!subBox) {
    subBox = document.createElement('div');
    subBox.id = 'subtitles';
    document.body.appendChild(subBox);
  }
  subBox.style.cssText = 'position:fixed;bottom:32px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.95);border:3px solid #facc15;color:#fff;padding:12px 24px;border-radius:16px;font:900 18px/1.3 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,0.7);z-index:99999;white-space:nowrap;pointer-events:none;display:block;opacity:1;';
  subBox.innerHTML = iconize(text);
  subHideT = 3.2;
  if (withRadio) sfx.radioCall(); speakPhrase(text);
}

// Сцена для 3D-катсцен (расположена в стороне x = 80, чтобы не мешать трассе)
const cutStage = createCutsceneStage();
cutStage.position.set(80, 0, 0);
scene.add(cutStage);

const banyaSample = createBanyaWithBratan();
const cutBratan = banyaSample.children[banyaSample.children.length - 1].clone();
cutBratan.position.set(81.2, 0.2, -1.5);
cutBratan.visible = false;
scene.add(cutBratan);

const touristSample = createTourist();
const cutTouristGroup = new THREE.Group();
touristSample.children.slice(2, 6).forEach(ch => cutTouristGroup.add(ch.clone()));
cutTouristGroup.position.set(81.5, 0.2, -1.2);
cutTouristGroup.visible = false;
scene.add(cutTouristGroup);

let activeCutscene = null; // 'school' | 'banya' | 'tourist'
let cutTimer = 0;
let invulnTimer = 0;

const landmarks = [];

const school = createOdintsovoSchool();
school.position.set(-12.0, 0, -140);
const schoolPortal = createPortalZone(0x3b82f6);
schoolPortal.position.set(LANES[0], 0.3, -140);
scene.add(school, schoolPortal);
landmarks.push({ id: 'school', mesh: school, portal: schoolPortal, lane: 0, zStep: 750, shouted: false, msg: '🏫 [ШКОЛА • ОДИНЦОВО]: «Пизда тебе, ГАЛДАА!»', radio: false });

const banya = createBanyaWithBratan();
banya.position.set(10.2, 0, -320);
const banyaPortal = createPortalZone(0xf97316);
banyaPortal.position.set(LANES[2], 0.3, -320);
scene.add(banya, banyaPortal);
landmarks.push({ id: 'banya', mesh: banya, portal: banyaPortal, lane: 2, zStep: 750, shouted: false, msg: '♨ [БРАТАН ИЗ БАНИ]: «КООЧЧ БРАТИШКА!»', radio: false });

const tourist = createTourist();
tourist.position.set(8.8, 0, -500);
const touristPortal = createPortalZone(0x22c55e);
touristPortal.position.set(LANES[2], 0.3, -500);
scene.add(tourist, touristPortal);
landmarks.push({ id: 'tourist', mesh: tourist, portal: touristPortal, lane: 2, zStep: 750, shouted: false, msg: '📻 [ТУРИСТ]: «ПОЗЫВНОЙ ТУРИСТ! НА СВЯЗИ, ПРИЁМ!»', radio: true });
const scenicPool = [
  { id: 'shawarma', fn: createShawarma, side: -1, lane: 0, color: 0xef4444, x: -10.5, msg: '🥙 [ШАУРМА 24/7]: «Свежий лаваш, брат, заходи!» (+3 🌰)' },
  { id: 'pyaterochka', fn: createPyaterochka, side: 1, lane: 2, color: 0x22c55e, x: 11.5, msg: '⑤ [ПЯТЁРОЧКА]: «Галя, у нас отмена!» (+100 очков)' },
  { id: 'garages', fn: createGarages, side: -1, lane: 0, color: 0x94a3b8, x: -10.8, msg: '🔧 [ГСК «ЛАДА»]: «Ключ на 13 подай!» (+100 очков)' },
  { id: 'station', fn: createStation, side: -1, lane: 0, color: 0x0284c7, x: -11.2, msg: '🚉 [ВОКЗАЛ ОДИНЦОВО]: «Осторожно, двери закрываются!» (+100 очков)' },
  { id: 'tower', fn: createRadioTower, side: 1, lane: 2, color: 0xf43f5e, x: 13.0, msg: '📡 [ВЫШКА СВЯЗИ]: «5G сигнал на максимуме!» (+3 🌰)' },
  { id: 'khrush', fn: createKhrushchyovka, side: -1, lane: 0, color: 0xfacc15, x: -13.5, msg: '🏢 [ХРУЩЁВКА]: «Бабушки у подъезда всё видят!» (+100 очков)' },
  { id: 'carwash', fn: createCarWash, side: 1, lane: 2, color: 0x38bdf8, x: 10.8, msg: '💦 [АВТОМОЙКА]: «Пятачок до блеска отмоем!» (+100 очков)' },
  { id: 'club', fn: createVillageClub, side: 1, lane: 2, color: 0xd946ef, x: 11.5, msg: '🪩 [ДИСКО-КЛУБ]: «Танцуют все!» (+3 🌰)' }
];

const scenicActive = [];
for (let k = 0; k < 2; k++) {
  const item = scenicPool[k % scenicPool.length];
  const m = item.fn();
  if (item.side === 1) m.rotation.y = Math.PI;
  const zStart = -220 - k * 320;
  m.position.set(item.x, 0, zStart);
  const p = createPortalZone(item.color);
  p.position.set(LANES[item.lane], 0.3, zStart);
  scene.add(m, p);
  scenicActive.push({ ...item, mesh: m, portal: p, shouted: false });
}

const dustList = [];
const dustGeo = new THREE.SphereGeometry(0.12, 6, 6);
const dustMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.7 });
function spawnDust() {
  const m = new THREE.Mesh(dustGeo, dustMat.clone());
  const tc = trailColorFor();
  if (tc !== null && tc !== -1) m.material.color.setHex(tc);
  else if (tc === -1) m.material.color.setHSL((Date.now() * 0.002) % 1, 1, 0.5);
  m.position.set(player.position.x + (Math.random() - 0.5) * 0.5, player.position.y + 0.15, player.position.z + 0.5);
  scene.add(m);
  dustList.push({ mesh: m, life: 0.35, vy: 1 + Math.random() });
}
const obstacles = [];
const acorns = [];
const rivalObstacles = []; // копия препятствий на дороге соперника (только для вида)

// ── Детерминированная генерация карты для дуэли ──────────────────────────────
// В дуэли оба игрока должны бежать по ОДНОЙ трассе. Поэтому генерация волн
// привязана к номеру волны: seeded-PRNG выдаёт одинаковую последовательность
// у обоих (сид = хеш кода комнаты), а волна #N спавнится на одинаковой глубине.
// В одиночной игре включаем то же самое с рандомным сидом — поведение то же,
// что раньше, но код один.
let mapSeed = (Math.random() * 0xffffffff) >>> 0;
let waveNo = 0;
let waveDist = 0;

function rngFor(wave) {
  // xorshift-PRNG с сидом от волны: одна волна = один детерминированный поток
  let s = (mapSeed ^ Math.imul(wave + 1, 2654435761)) >>> 0;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const WAVE_STEP = 60; // «глубина» между волнами (в единицах, ~75/скорость — прежний темп)

// В дуэли мир дублируется: слева — моя дорога, справа от неё — дорога соперника.
// Обе строятся из ОДНОГО потока PRNG, поэтому карта у игроков идентична.
function spawnWave() {
  const z0 = -150;
  const rnd = rngFor(waveNo);
  waveNo++;

  const busy = new Set();

  if (rnd() < 0.6) {
    const li = Math.floor(rnd() * 3);
    busy.add(li);
    const len = 85 + rnd() * 30;
    const tr = createSapsan(len);
    tr.position.set(LANES[li], 0, z0 - len / 2);
    scene.add(tr);
    obstacles.push({ mesh: tr, type: 'sapsan', lane: li, len, h: 3.3, bonus: 15, z0 });

    if (rnd() < 0.8) {
      const ramp = createRamp();
      ramp.position.set(LANES[li], 0.3, z0 + 3.25);
      scene.add(ramp);
      obstacles.push({ mesh: ramp, type: 'ramp', lane: li, len: 6.5, h: 3.3, bonus: 15, z0 });
    }

    for (let i = -len / 2 + 4; i < len / 2 - 4; i += 3.5) {
      const ac = createAcorn();
      ac.position.set(LANES[li], 4.05, z0 - len / 2 + i);
      scene.add(ac);
      acorns.push({ mesh: ac, bonus: 15 });
    }

    // Копия волны на дороге соперника (та же карта, вторая копия мира)
    if (mpState.active) {
      const tr2 = createSapsan(len);
      tr2.position.set(RIVAL_TRACK_X + LANES[li], 0, z0 - len / 2);
      rivalTrack.add(tr2);
      rivalObstacles.push({ mesh: tr2, type: 'sapsan', lane: li, len, h: 3.3, bonus: 15 });
    }
  }

  for (let li = 0; li < 3; li++) {
    if (busy.has(li)) continue;
    if (rnd() < 0.65) {
      const high = rnd() < 0.42;
      const bar = createBarrier(high);
      bar.position.set(LANES[li], 0.3, z0);
      scene.add(bar);
      obstacles.push({ mesh: bar, type: high ? 'high' : 'low', lane: li, len: 1.0, h: high ? 2.45 : 1.2, bonus: 0, z0 });
      if (mpState.active) {
        const bar2 = createBarrier(high);
        bar2.position.set(RIVAL_TRACK_X + LANES[li], 0.3, z0);
        rivalTrack.add(bar2);
        rivalObstacles.push({ mesh: bar2, type: high ? 'high' : 'low', lane: li, len: 1.0, h: high ? 2.45 : 1.2, bonus: 0 });
      }
    } else if (rnd() < 0.65) {
      for (let k = 0; k < 2; k++) {
        const ac = createAcorn();
        ac.position.set(LANES[li], 1.0, z0 - k * 3.2);
        scene.add(ac);
        acorns.push({ mesh: ac, bonus: 15 });
      }
    }
  }
}

const goLeft = () => { if (playing && lane > 0) { lane--; vib(12); sfx.step(); } };
const goRight = () => { if (playing && lane < 2) { lane++; vib(12); sfx.step(); } };
const doJump = () => { if (playing && !jumping) { vy = 18.5; jumping = true; sliding = false; vib(18); sfx.oinkJump(); } };
const doSlide = () => { if (playing) { if (jumping) vy = -28; sliding = true; slideT = 0.62; vib(15); sfx.slide(); } };

addEventListener('keydown', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') goLeft();
  if (e.code === 'ArrowRight' || e.code === 'KeyD') goRight();
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') doJump();
  if (e.code === 'ArrowDown' || e.code === 'KeyS') doSlide();
});

let tx = 0, ty = 0, swiped = false;
addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; swiped = false; }, { passive: true });
addEventListener('touchmove', e => {
  if (!playing || swiped) return;
  const dx = e.touches[0].clientX - tx;
  const dy = e.touches[0].clientY - ty;
  if (Math.abs(dx) > 28 || Math.abs(dy) > 28) {
    swiped = true;
    Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? goRight() : goLeft()) : (dy > 0 ? doSlide() : doJump());
  }
}, { passive: true });

document.getElementById('fs-btn').addEventListener('click', () => {
  !document.fullscreenElement ? document.documentElement.requestFullscreen().catch(() => {}) : document.exitFullscreen().catch(() => {});
});

function start() {
  obstacles.forEach(o => scene.remove(o.mesh)); obstacles.length = 0;
  rivalObstacles.forEach(o => rivalTrack.remove(o.mesh)); rivalObstacles.length = 0;
  acorns.forEach(a => scene.remove(a.mesh || a)); acorns.length = 0;
  dustList.forEach(d => scene.remove(d.mesh)); dustList.length = 0;
  lane = 1; player.position.set(0, 0.3, 0);
  py = 0.3; vy = 0; jumping = false; sliding = false; onRoof = false;
  score = 0; coins = 0; speed = 25; spawnT = 0; shake = 0;
  // В дуэли карта идёт от сида комнаты (обе стороны одинаковы), в одиночке — рандомный
  mapSeed = mpState.active ? getRoomSeed() : (Math.random() * 0xffffffff) >>> 0;
  waveNo = 0;
  waveDist = 0;
  scEl.textContent = '0'; coEl.textContent = '0';
  boostBar.classList.remove('active');
  overlay.style.display = 'none';
  playing = true;
  // Бонусы:
  if (runShield) { invulnTimer = 999; runShield = false; }
  else invulnTimer = 0;
  if (runMagnet) { cheats.magnet = true; runMagnet = false; }
  else cheats.magnet = false;
  // Если куплен питбайк — чуть быстрее старт
  if (ownedItems().includes('pitbike')) speed = 32;

  // Сброс дуэли
  duelOver = false;
  if (mpState.active) { setMyAlive(true, 0); mpState.rival.alive = true; }
  clock.getDelta();
}

// Финал дуэли: когда оба умерли — сравниваем счёт. Вызывается каждый кадр,
// пока оба мертвы (устойчиво к порядку прихода пакетов о смерти).
let duelOver = false;
function checkDuelResult() {
  if (duelOver || !mpState.active) return;
  if (mpState.myAlive || mpState.rival.alive) return;
  duelOver = true;
  const myScore = Math.floor(score);
  const rivalScore = Math.floor(mpState.rival.score || 0);
  // Небольшая пауза, чтобы дать проиграться анимации смерти, затем итог
  setTimeout(() => {
    overlay.style.display = 'flex';
    if (myScore > rivalScore) {
      titleEl.innerHTML = iconize('🏆 ПОБЕДА!');
      subEl.innerHTML = `Ты обошёл <b>${mpState.rival.nick}</b>: <b>${myScore}</b> против <b>${rivalScore}</b>`;
    } else if (myScore < rivalScore) {
      titleEl.innerHTML = iconize('💀 ПОРАЖЕНИЕ');
      subEl.innerHTML = `<b>${mpState.rival.nick}</b> добежал дальше: <b>${rivalScore}</b> против твоих <b>${myScore}</b>`;
    } else {
      titleEl.innerHTML = iconize('🤝 НИЧЬЯ!');
      subEl.innerHTML = `Оба упали на <b>${myScore}</b> — синхрон как на учениях!`;
    }
    sfx.coin();
  }, 1500);
}

function gameOver() {
  setMyAlive(false, Math.floor(score));
  playing = false; shake = 0.6; vib([80, 40, 120]);
  boostBar.classList.remove('active');
  const final = Math.floor(score);
  if (final > best) { best = final; localStorage.setItem('piggy_hi', best); hiEl.textContent = best; }
  submitOnlineScore(final);
  bankRunCoins(coins);
  titleEl.innerHTML = iconize('💥 ВРЕЗАЛСЯ!');
  subEl.innerHTML = `Счёт: <b>${final}</b> &nbsp;•&nbsp; Жёлуди: <b>${coins} ${icon('acorn')}</b>`;
  if (mpState.active && !mpState.rival.alive) {
    subEl.innerHTML += `<br>${icon('duel')} Соперник тоже упал — считаем итог...`;
  } else if (mpState.active) {
    subEl.innerHTML += `<br>${icon('duel')} Соперник ещё бежит!`;
  }
  startBtn.textContent = 'ИГРАТЬ СНОВА';
  overlay.style.display = 'flex';
  checkDuelResult();
}

const boostText = document.getElementById('boost-text');
const setBoostText = (txt, icon) => {
  if (boostText) boostText.textContent = txt;
  const use = boostBar.querySelector('use');
  if (use && icon) use.setAttribute('href', icon);
};

const sndBtn = document.getElementById('snd-btn');
const setSndIcon = (on) => {
  if (!sndBtn) return;
  const use = sndBtn.querySelector('use');
  if (use) use.setAttribute('href', on ? '#i-volume' : '#i-mute');
  else sndBtn.textContent = on ? '🔊' : '🔇';
};
if (sndBtn) {
  sndBtn.addEventListener('click', () => {
    sfx.muted = !sfx.muted;
    setSndIcon(!sfx.muted);
  });
}

const swineherd = createSwineherd();
swineherd.position.set(1.3, 0.3, 1.8);
scene.add(swineherd);
let chaseTimer = 0, railTimer = 0;

let windGust = 0, windTimer = 0, windCooldown = 1.5, shattered = false;
const debris = [];

function shatterPiggy() {
  setMyAlive(false, Math.floor(score));
  shattered = true; playing = false; player.visible = false;
  shake = 0.85; vib([120, 40, 150]); sfx.shatter();
  boostBar.classList.remove('active');

  const colors = [0xff9eb5, 0xff9eb5, 0xf06292, 0x2563eb, 0x3e2723];
  for (let i = 0; i < 22; i++) {
    const geo = i % 3 === 0 ? new THREE.BoxGeometry(0.32, 0.32, 0.32) : new THREE.SphereGeometry(0.22, 8, 8);
    const part = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.4 }));
    part.position.copy(player.position);
    part.position.y += 0.6 + Math.random() * 0.6;
    scene.add(part);
    debris.push({
      mesh: part,
      vx: (Math.random() - 0.5) * 16 + windGust * 8,
      vy: 6 + Math.random() * 11,
      vz: (Math.random() - 0.5) * 14 + 6,
      rx: (Math.random() - 0.5) * 14, ry: (Math.random() - 0.5) * 14
    });
  }

  setTimeout(() => {
    const final = Math.floor(score);
    if (final > best) { best = final; localStorage.setItem('piggy_hi', best); hiEl.textContent = best; }
  submitOnlineScore(final);
  bankRunCoins(coins);
    titleEl.innerHTML = iconize('💥 СДУЛО С САПСАНА!');
    subEl.innerHTML = `Свинка разлетелась на части!<br>Счёт: <b>${final}</b> &nbsp;•&nbsp; Жёлуди: <b>${coins} ${icon('acorn')}</b>`;
    if (mpState.active && !mpState.rival.alive) subEl.innerHTML += `<br>${icon('duel')} Соперник тоже упал — считаем итог...`;
    startBtn.textContent = 'СОБРАТЬСЯ И ИГРАТЬ';
    overlay.style.display = 'flex';
    checkDuelResult();
  }, 1150);
}

startBtn.addEventListener('click', () => {
  debris.forEach(d => scene.remove(d.mesh)); debris.length = 0;
  shattered = false; player.visible = true; windGust = 0; windTimer = 0; windCooldown = 0.45;
  boostBar.style.background = ''; setBoostText('ЗАЦЕП НА САПСАНЕ • x2 ОЧКИ', '#i-train');
  start(); chaseTimer = 5.5;
  swineherd.position.set(player.position.x, 0.3, 3.2);
  sfx.whistle();
});
const clearWind = () => {
  if (windGust !== 0) {
    windGust = 0; windCooldown = 2.0;
    boostBar.style.background = ''; setBoostText('УДЕРЖАЛСЯ! • x2 ОЧКИ', '#i-train');
  }
};
addEventListener('keydown', clearWind);
addEventListener('touchmove', clearWind, { passive: true });
const clock = new THREE.Clock();
const demoTrain = createSapsan(30);
demoTrain.position.set(LANES[2], 0, -160);
scene.add(demoTrain);
let menuT = 0;

function updatePigAnim(dt, spd, isRoof) {
  runT += dt * spd * 0.65;
  const { legs, headG, tail, ears } = player.userData;
  if (!jumping && !sliding) {
    legs[0].rotation.x = Math.sin(runT) * 0.85;
    legs[1].rotation.x = -Math.sin(runT) * 0.85;
    legs[2].rotation.x = -Math.sin(runT) * 0.85;
    legs[3].rotation.x = Math.sin(runT) * 0.85;
    headG.position.y = 1.18 + Math.abs(Math.cos(runT)) * 0.06;
    dustTimer -= dt;
    if (dustTimer <= 0) { spawnDust(); dustTimer = 0.08; }
  } else {
    legs.forEach(l => l.rotation.x = 0.45);
  }
  tail.rotation.z = Math.sin(runT * 1.6) * 0.35;
  ears.forEach((e, idx) => e.rotation.x = -0.3 - (isRoof ? 0.35 : 0) + Math.sin(runT + idx) * 0.1);
}

function updateSwineherdAnim() {
  const t = runT * 1.1;
  const { legs, rightArm, leftArm, headG, dog, dogLegs } = swineherd.userData;
  legs[0].rotation.x = Math.sin(t) * 0.95;
  legs[1].rotation.x = -Math.sin(t) * 0.95;
  rightArm.rotation.x = -0.6 + Math.sin(t * 1.4) * 0.7;
  leftArm.rotation.x = Math.sin(t) * 0.8;
  headG.position.y = 1.95 + Math.abs(Math.cos(t)) * 0.07;
  dog.position.y = Math.abs(Math.sin(t * 1.3)) * 0.14;
  dogLegs[0].rotation.x = Math.sin(t * 1.3) * 0.9;
  dogLegs[1].rotation.x = -Math.sin(t * 1.3) * 0.9;
  dogLegs[2].rotation.x = -Math.sin(t * 1.3) * 0.9;
  dogLegs[3].rotation.x = Math.sin(t * 1.3) * 0.9;
}

function enterBonusScene(sc) {
  document.body.classList.add('in-cutscene');
  activeCutscene = 'bonus';
  cutTimer = 2.6;
  cutStage.visible = true;
  const { schoolProps, banyaProps, touristProps } = cutStage.userData;
  schoolProps.visible = false; banyaProps.visible = false; touristProps.visible = (sc.id === 'shawarma' || sc.id === 'club');
  cutBratan.visible = false; cutTouristGroup.visible = false;

  player.visible = true;
  player.scale.set(1, 1, 1);
  player.position.set(80, 0.3, -1.2);
  player.rotation.set(0, Math.PI, 0);

  if (sc.msg.includes('🌰')) { coins += 3; coEl.textContent = coins; }
  else { score += 100; }
  showSubtitle(sc.msg, false);
  vib([25, 25, 40]);
}

function enterCutscene(id) {
  document.body.classList.add('in-cutscene');
  activeCutscene = id;
  cutTimer = 3.2;
  cutStage.visible = true;
  const { schoolProps, banyaProps, touristProps } = cutStage.userData;
  schoolProps.visible = (id === 'school');
  banyaProps.visible = (id === 'banya');
  touristProps.visible = (id === 'tourist');
  cutBratan.visible = (id === 'banya');
  cutTouristGroup.visible = (id === 'tourist');

  player.visible = true;
  player.scale.set(1, 1, 1);
  player.rotation.set(0, Math.PI, 0);
  if (id === 'school') {
    applySkin('black');
    player.position.set(80, 0.3, -1.2);
    score += 100;
    showSubtitle('🏫 [ШКОЛА • ОДИНЦОВО]: «Пизда тебе, ГАЛДАА!» (+100)', false);
  } else if (id === 'banya') {
    player.position.set(79.6, 1.55, -1.5);
    player.rotation.set(0, Math.PI / 2, Math.PI / 2); // лежит на массажном столе!
    cutBratan.position.set(80.6, 0.2, -1.2);
    cutBratan.rotation.y = Math.PI / 2;
    score += 150;
    showSubtitle('♨ [БРАТАН ИЗ БАНИ]: «КООЧЧ БРАТИШКА!» (+150)', false);
  } else if (id === 'tourist') {
    player.position.set(78.5, 0.3, -1.2);
    player.rotation.y = Math.PI * 0.75;
    coins += 5; coEl.textContent = coins;
    showSubtitle('📻 [ТУРИСТ]: «ПОЗЫВНОЙ ТУРИСТ! НА СВЯЗИ, ПРИЁМ!» (+5 🌰)', true);
  }
  vib([30, 30, 50]);
}

function exitCutscene() {
  document.body.classList.remove('in-cutscene');
  activeCutscene = null;
  cutStage.visible = false;
  cutBratan.visible = false;
  cutTouristGroup.visible = false;
  player.position.set(LANES[lane], 0.3, 0);
  player.rotation.set(0, 0, 0);
  py = 0.3; vy = 0; jumping = false; sliding = false;
  invulnTimer = 5.0;
  for (let i = obstacles.length - 1; i >= 0; i--) {
    if (obstacles[i].mesh.position.z > -60) {
      scene.remove(obstacles[i].mesh);
      obstacles.splice(i, 1);
    }
  }
}

const modalWrap = document.getElementById('modal-wrap');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');

// Иконка SVG для динамических строк (заголовки модалок, подписи)
// icon('trophy', 'Таблица лидеров') → '<svg …><use href="#i-trophy"/></svg> Таблица лидеров'
function icon(name, cls = '') {
  return `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}
// Замена эмодзи в тексте на инлайн-SVG (для подзаголовков, событий, тостов)
// Порядок важен: составные последовательности (с ️) идут раньше одиночных.
const EMOJI_ICON = {
  '⚔️': 'duel', '♨️': 'steam',
  '🏆': 'trophy', '💀': 'skull', '💥': 'boom', '🤝': 'shield', '⌛': 'clock',
  '🏫': 'school', '♨': 'steam', '📻': 'radio', '🥙': 'kebab', '⑤': 'store',
  '🔧': 'wrench', '🚉': 'station', '📡': 'tower', '🏢': 'building', '💦': 'water',
  '🪩': 'disco', '🚄': 'train', '🌰': 'acorn', '🏁': 'flag', '👤': 'user'
};
function iconize(text) {
  if (!text) return text;
  let out = String(text);
  for (const [emo, name] of Object.entries(EMOJI_ICON)) {
    if (out.includes(emo)) out = out.split(emo).join(icon(name));
  }
  return out;
}
const setModalTitle = (name, text) => {
  modalTitle.innerHTML = icon(name) + ' ' + text;
};
document.getElementById('close-modal').addEventListener('click', () => modalWrap.classList.add('hidden'));

const SKINS = [
  { id: 'blue', name: 'Классик', icon: 'piggy', color: 0x2563eb, pig: 0xff9eb5 },
  { id: 'black', name: 'Одинцово', icon: 'glasses', color: 0x111827, pig: 0xfacc15 },
  { id: 'gold', name: 'Золотой', icon: 'crown', color: 0xfacc15, pig: 0xfde047 },
  { id: 'cyber', name: 'Кибер-Свин', icon: 'chip', color: 0xec4899, pig: 0xf472b6 }
];

function applySkin(id) {
  const s = SKINS.find(x => x.id === id) || SKINS[0];
  const isGoldBody = (id === 'black' || id === 'gold');
  player.children[0].material.color.setHex(s.pig);
  player.children[0].material.metalness = isGoldBody ? 0.75 : 0.0;
  player.children[0].material.roughness = isGoldBody ? 0.25 : 0.45;
  player.children[1].material.color.setHex(s.color);
  player.children[2].material.color.setHex(s.color);
}
applySkin(cfg.skin);

sfx.muted = !cfg.sound;
if (sndBtn) setSndIcon(cfg.sound);
renderer.shadowMap.enabled = cfg.highGfx;

document.getElementById('open-top').addEventListener('click', async () => {
  setModalTitle('trophy', 'Таблица лидеров');
  modalBody.innerHTML = '<p style="text-align:center;color:#94a3b8">Загрузка рекордов...</p>';
  modalWrap.classList.remove('hidden');
  const list = await getLeaderboard();
  modalBody.innerHTML = list.map((r, i) => `
    <div class="lb-row ${r.nick === cfg.nick ? 'me' : ''}">
      <span>${i + 1}. ${r.nick}</span>
      <span>${r.score} ${icon('flag')}</span>
    </div>
  `).join('');
});

document.getElementById('open-skins').addEventListener('click', () => {
  setModalTitle('palette', 'Выбор образа');
  const owned = ownedItems();
  modalBody.innerHTML = '<div class="skin-grid">' + SKINS.map(s => `
    <div class="skin-item ${cfg.skin === s.id ? 'active' : ''}" data-skin="${s.id}">
      <svg class="icon sk-ic"><use href="#i-${s.icon}"/></svg>
      <div>${s.name}</div>
      ${owned.includes('skin_' + s.id) ? '' : '<div style="font-size:11px;color:#fbbf24;font-weight:800">В магазине</div>'}
    </div>
  `).join('') + '</div>';
  modalWrap.classList.remove('hidden');
  modalBody.querySelectorAll('.skin-item').forEach(el => {
    el.addEventListener('click', () => {
      if (!ownedItems().includes('skin_' + el.dataset.skin)) return;
      cfg.skin = el.dataset.skin;
      saveCfg();
      applySkin(cfg.skin);
      modalBody.querySelectorAll('.skin-item').forEach(x => x.classList.remove('active'));
      el.classList.add('active');
    });
  });
});

// ── Магазин за жёлуди ────────────────────────────────────────────────────────
// Баланс и покупки хранятся в профиле аккаунта (JSONBin). Гостям магазин недоступен.
const SHOP_ITEMS = [
  { id: 'shield',    name: 'Щит',            cost: 1500, icon: 'shield', desc: 'Один удар не смертелен. Активируется перед забегом.', consumable: true },
  { id: 'magnet',    name: 'Магнит',         cost: 2000, icon: 'magnet', desc: 'Жёлуди сами летят в рот весь забег. Активируется перед забегом.', consumable: true },
  { id: 'pitbike',   name: 'Питбайк',        cost: 5000, icon: 'zap',    desc: 'Старт забега верхом на питбайке. Покупается навсегда.' },
  { id: 'trail_blue',  name: 'След: Синий',   cost: 1000,  icon: 'water', desc: 'Синий дым из-под копыт.' },
  { id: 'trail_green', name: 'След: Газон',   cost: 2500,  icon: 'water', desc: 'Зелёный след «газонокосилка».' },
  { id: 'trail_fire',  name: 'След: Огонь',   cost: 5000,  icon: 'water', desc: 'Огненный след из ада.' },
  { id: 'trail_rainbow', name: 'След: Радуга', cost: 10000, icon: 'water', desc: 'Хромированный перелив. Флекс.' }
];
const TRAIL_COLORS = { trail_blue: 0x38bdf8, trail_green: 0x4ade80, trail_fire: 0xf97316, trail_rainbow: -1 };

function wallet() {
  try { return JSON.parse(localStorage.getItem('piggy_wallet') || '{"coins":0,"inv":[],"trail":null}'); }
  catch (e) { return { coins: 0, inv: [], trail: null }; }
}
function saveWallet(w) { localStorage.setItem('piggy_wallet', JSON.stringify(w)); }
function ownedItems() { return wallet().inv; }

// Синхронизация кошелька с сервером: читает users, правит своего юзера, пишет назад
async function syncWallet(patchFn) {
  const sess = currentAccount();
  if (!sess) return wallet(); // гость — только локально
  try {
    const src = await import('./social.js');
    const store = await src.fetchStoreForShop();
    const user = store.users.find(u => u.nick.toLowerCase() === sess.nick.toLowerCase());
    if (!user) return wallet();
    const w = { coins: user.coins || 0, inv: user.inv || [], trail: user.trail || null };
    const result = patchFn(w);
    if (result === false) return w; // отказ (не хватило денег и т.п.)
    user.coins = w.coins; user.inv = w.inv; user.trail = w.trail;
    await src.putStoreForShop(store);
    saveWallet(w);
    updateCoinHud();
    return w;
  } catch (e) {
    return wallet(); // сеть лежит — работаем с локальной копией
  }
}

function updateCoinHud() {
  const w = wallet();
  coEl.textContent = coins; // счёт забега
  const balEl = document.getElementById('coin-balance');
  if (balEl) balEl.textContent = w.coins;
}

let runShield = false, runMagnet = false; // расходники на текущий забег

document.getElementById('open-shop').addEventListener('click', () => {
  setModalTitle('store', 'Магазин');
  const sess = currentAccount();
  if (!sess) {
    modalBody.innerHTML = `<p style="text-align:center;color:#94a3b8;font-weight:700">Магазин только для залогиненных.<br>Гость — бегай и копи, но тратить нельзя!</p>`;
    modalWrap.classList.remove('hidden');
    return;
  }
  const renderShop = (w, notice) => {
    modalBody.innerHTML = `
      <div class="shop-balance">${icon('acorn')} <b>${w.coins}</b> желудей</div>
      ${notice ? `<div class="acct-msg ${notice.ok ? 'ok' : 'err'}">${notice.text}</div>` : ''}
      <div class="shop-grid">
        ${SHOP_ITEMS.map(it => {
          const owned = w.inv.includes(it.id);
          return `<div class="shop-item ${owned ? 'owned' : ''}">
            <svg class="icon sk-ic"><use href="#i-${it.icon}"/></svg>
            <b>${it.name}</b>
            <div class="shop-desc">${it.desc}</div>
            ${owned
              ? (TRAIL_COLORS[it.id] !== undefined
                  ? `<button class="shop-btn equip" data-equip="${it.id}">${w.trail === it.id ? 'НАДЕТО' : 'НАДЕТЬ'}</button>`
                  : (it.consumable ? `<button class="shop-btn equip" data-use="${it.id}">ВЗЯТЬ В ЗАБЕГ</button>` : '<div class="shop-owned-tag">КУПЛЕНО</div>'))
              : `<button class="shop-btn buy" data-buy="${it.id}">${it.cost} ${icon('acorn')}</button>`}
          </div>`;
        }).join('')}
      </div>
      <div style="margin-top:10px;font-size:11px;color:#64748b">Жёлуди копятся за забеги и достопримечательности. Гость не может покупать.</div>
    `;
    modalBody.querySelectorAll('[data-buy]').forEach(btn => btn.addEventListener('click', async () => {
      const item = SHOP_ITEMS.find(x => x.id === btn.dataset.buy);
      btn.disabled = true; btn.textContent = '...';
      const after = await syncWallet(w => {
        if (w.coins < item.cost) return false;
        w.coins -= item.cost;
        w.inv.push(item.id);
        return w;
      });
      if (after.coins === undefined || !after.inv?.includes(item.id)) {
        renderShop(after, { ok: false, text: 'Не хватает жёлудей!' });
      } else {
        renderShop(after, { ok: true, text: `Куплено: ${item.name}!` });
      }
    }));
    modalBody.querySelectorAll('[data-equip]').forEach(btn => btn.addEventListener('click', async () => {
      const after = await syncWallet(w => { w.trail = w.trail === btn.dataset.equip ? null : btn.dataset.equip; return w; });
      renderShop(after);
    }));
    modalBody.querySelectorAll('[data-use]').forEach(btn => btn.addEventListener('click', async () => {
      // расходник: списываем 1 шт из inv при старте забега — помечаем
      runShield = btn.dataset.use === 'shield';
      runMagnet = btn.dataset.use === 'magnet';
      renderShop(wallet(), { ok: true, text: (runShield ? 'Щит' : 'Магнит') + ' будет активен в следующем забеге!' });
    }));
  };
  renderShop(wallet());
  modalWrap.classList.remove('hidden');
});

// Применение следов к частицам пыли
function trailColorFor() {
  const t = wallet().trail;
  return t && TRAIL_COLORS[t] !== undefined ? TRAIL_COLORS[t] : null;
}

// Заработанные за забег жёлуди → баланс (после смерти)
async function bankRunCoins(earned) {
  if (earned <= 0) return;
  await syncWallet(w => { w.coins += earned; return w; });
}

// HUD баланса рядом со счётчиком жёлудей забега
const balBadge = document.createElement('div');
balBadge.className = 'badge';
balBadge.innerHTML = `${icon('store')} <span id="coin-balance">${wallet().coins}</span>`;
document.querySelector('.hud-left').appendChild(balBadge);

document.getElementById('open-cfg').addEventListener('click', () => {
  setModalTitle('gear', 'Настройки');
  const acc = currentAccount();
  const acctBlock = acc ? `
    <div class="acct-box">
      <div class="acct-title"><span>${icon('user')} Аккаунт</span><span class="acct-user">${acc.nick}</span></div>
      <p style="margin:0 0 8px;font-size:13px;color:#94a3b8;font-weight:700">Ты вошёл. Счёт сохраняется в таблицу лидеров под этим ником.</p>
      <div class="acct-btns"><button class="acct-btn ghost" id="acct-logout">Выйти</button></div>
    </div>
  ` : `
    <div class="acct-box">
      <div class="acct-title"><span>${icon('user')} Аккаунт</span></div>
      <div class="acct-field">
        <input id="acct-nick" class="acct-in" placeholder="Ник (3-16)" maxlength="16">
        <input id="acct-pass" class="acct-in" type="password" placeholder="Пароль (от 4)">
      </div>
      <div class="acct-btns">
        <button class="acct-btn primary" id="acct-reg">${icon('plus')} Регистрация</button>
        <button class="acct-btn ghost" id="acct-login">Вход</button>
      </div>
      <div class="acct-msg" id="acct-msg"></div>
    </div>
  `;
  modalBody.innerHTML = `
    ${acctBlock}
    <div class="cfg-row"><span>Никнейм</span><input id="cfg-nick" class="cfg-input" value="${cfg.nick}" maxlength="16"></div>
    <div class="cfg-row"><span>Звуки игры</span><input id="cfg-snd" type="checkbox" ${cfg.sound ? 'checked' : ''}></div>
    <div class="cfg-row"><span>Озвучка фраз</span><input id="cfg-voc" type="checkbox" ${cfg.voice ? 'checked' : ''}></div>
    <div class="cfg-row"><span>Вибрация</span><input id="cfg-vib" type="checkbox" ${cfg.vibro ? 'checked' : ''}></div>
    <div class="cfg-row"><span>Тени (графика)</span><input id="cfg-gfx" type="checkbox" ${cfg.highGfx ? 'checked' : ''}></div>
  `;
  modalWrap.classList.remove('hidden');
  document.getElementById('cfg-nick').addEventListener('input', e => { cfg.nick = e.target.value.trim() || 'Свин'; saveCfg(); });
  document.getElementById('cfg-snd').addEventListener('change', e => { cfg.sound = e.target.checked; sfx.muted = !cfg.sound; setSndIcon(cfg.sound); saveCfg(); });
  document.getElementById('cfg-voc').addEventListener('change', e => { cfg.voice = e.target.checked; saveCfg(); });
  document.getElementById('cfg-vib').addEventListener('change', e => { cfg.vibro = e.target.checked; saveCfg(); });
  document.getElementById('cfg-gfx').addEventListener('change', e => { cfg.highGfx = e.target.checked; renderer.shadowMap.enabled = cfg.highGfx; saveCfg(); });

  // ── Аккаунт: обработчики ──
  const msg = document.getElementById('acct-msg');
  const setMsg = (text, ok) => { if (msg) { msg.textContent = text; msg.className = 'acct-msg ' + (ok ? 'ok' : 'err'); } };
  const reopenCfg = () => document.getElementById('open-cfg').click();

  if (acc) {
    document.getElementById('acct-logout').addEventListener('click', () => {
      logoutAccount();
      reopenCfg();
    });
  } else {
    const nickEl = document.getElementById('acct-nick');
    const passEl = document.getElementById('acct-pass');
    const doAuth = async (mode) => {
      const nick = nickEl.value.trim();
      const pass = passEl.value;
      if (!nick || !pass) { setMsg('Введи ник и пароль', false); return; }
      setMsg('Подключаюсь...', true);
      try {
        const r = mode === 'reg' ? await registerAccount(nick, pass) : await loginAccount(nick, pass);
        if (r.ok) {
          cfg.nick = r.nick; saveCfg();
          setMsg(mode === 'reg' ? 'Аккаунт создан!' : 'С возвращением!', true);
          setTimeout(reopenCfg, 600);
        } else {
          setMsg(r.error || 'Ошибка', false);
        }
      } catch (e) {
        setMsg('Нет связи с сервером', false);
      }
    };
    document.getElementById('acct-reg').addEventListener('click', () => doAuth('reg'));
    document.getElementById('acct-login').addEventListener('click', () => doAuth('login'));
  }
});

const rivalPig = createPiggy();
rivalPig.visible = false;
scene.add(rivalPig);

const rivalTagCanvas = document.createElement('canvas');
rivalTagCanvas.width = 256; rivalTagCanvas.height = 64;
const rivalTagCtx = rivalTagCanvas.getContext('2d');
const rivalTagTex = new THREE.CanvasTexture(rivalTagCanvas);
const rivalTagSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: rivalTagTex, transparent: true }));
rivalTagSprite.position.set(0, 2.35, 0);
rivalTagSprite.scale.set(2.2, 0.55, 1);
rivalPig.add(rivalTagSprite);

let lastTagNick = '';
function updateRivalAppearance() {
  const r = mpState.rival;
  const s = SKINS.find(x => x.id === r.skin) || SKINS[3];
  const isGold = (r.skin === 'black' || r.skin === 'gold');
  rivalPig.children[0].material.color.setHex(s.pig);
  rivalPig.children[0].material.metalness = isGold ? 0.75 : 0.0;
  rivalPig.children[1].material.color.setHex(s.color);
  rivalPig.children[2].material.color.setHex(s.color);

  if (r.nick !== lastTagNick) {
    lastTagNick = r.nick;
    rivalTagCtx.clearRect(0, 0, 256, 64);
    rivalTagCtx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    rivalTagCtx.beginPath(); rivalTagCtx.roundRect(16, 10, 224, 44, 14); rivalTagCtx.fill();
    rivalTagCtx.fillStyle = '#c4b5fd';
    rivalTagCtx.font = 'bold 24px sans-serif';
    rivalTagCtx.textAlign = 'center';
    rivalTagCtx.fillText(r.nick.slice(0, 14), 128, 40);
    rivalTagTex.needsUpdate = true;
  }
}

const rivalHud = document.getElementById('rival-hud');
const rivalNameEl = document.getElementById('rival-name');
const rivalScoreEl = document.getElementById('rival-score');

window.startMultiplayerRun = () => {
  modalWrap.classList.add('hidden');
  if (playing) return; // уже бежим — не перезапускаем из-за позднего пакета
  startBtn.click();
};
// multiplayer.js спрашивает: не идёт ли уже забег, чтобы не рестартить
mpState._isPlaying = () => playing;
// События от соперника: смерть / дисконнект
mpState._onRivalEvent = (type) => {
  if (type === 'death') {
    showSubtitle(`💥 ${mpState.rival.nick} врезался! (${Math.floor(mpState.rival.score || 0)})`, false);
    sfx.crash();
    checkDuelResult();
  } else if (type === 'disconnect' && mpState.active) {
    showSubtitle(`⌛ ${mpState.rival.nick} потерялся...`, false);
  }
};

document.getElementById('open-mp').addEventListener('click', () => {
  setIdentity(cfg.nick, cfg.skin);
  setModalTitle('duel', 'Дуэль онлайн (1 на 1)');
  modalBody.innerHTML = `
    <p style="font-size:13px;color:#cbd5e1;margin-top:0">Создай комнату и скинь код другу (<b>${cfg.nick}</b>) — побежите параллельно на двух трассах!</p>
    <button id="mp-host-btn" style="width:100%;padding:12px;border-radius:12px;border:none;background:#22c55e;color:#fff;font-weight:900;font-size:15px;cursor:pointer;margin-bottom:12px">${icon('server')} Создать комнату</button>
    <div id="mp-status" style="text-align:center;font-weight:800;color:#fde047;margin-bottom:12px;min-height:20px"></div>
    <div style="display:flex;gap:8px">
      <input id="mp-code-in" class="cfg-input" style="flex:1;text-transform:uppercase" placeholder="Код (напр. PIG-482)" maxlength="8">
      <button id="mp-join-btn" style="padding:10px 16px;border-radius:12px;border:none;background:#8b5cf6;color:#fff;font-weight:900;cursor:pointer">Войти</button>
    </div>
    <details style="margin-top:10px;font-size:12px;color:#94a3b8">
      <summary style="cursor:pointer;font-weight:800">${icon('server')} Свой сервер (опционально)</summary>
      <div style="display:flex;gap:8px;margin-top:8px">
        <input id="mp-server-in" class="cfg-input" style="flex:1" placeholder="wss://адрес:порт/mqtt" value="${(localStorage.getItem('piggy_mqtt_url')||'')}">
        <button id="mp-server-btn" style="padding:10px 14px;border-radius:12px;border:none;background:#334155;color:#fff;font-weight:900;cursor:pointer">${icon('check')}</button>
      </div>
      <div style="margin-top:6px">Плавная синхронизация через свой MQTT (Mosquitto+Caddy на VPS). Пусто = публичный брокер.</div>
    </details>
  `;
  modalWrap.classList.remove('hidden');

  const stEl = document.getElementById('mp-status');
  // Ход подключения к серверам (свой → публичные) виден прямо в статусе
  mpState._onStatus = (text) => { if (!mpState.active) stEl.textContent = text; };
  document.getElementById('mp-server-btn').addEventListener('click', () => {
    const v = document.getElementById('mp-server-in').value.trim();
    if (v) localStorage.setItem('piggy_mqtt_url', v); else localStorage.removeItem('piggy_mqtt_url');
    stEl.textContent = v ? 'Сервер сохранён: ' + v + ' — теперь создай комнату' : 'Возврат к публичному серверу';
  });
  document.getElementById('mp-host-btn').addEventListener('click', () => {
    stEl.textContent = 'Создание комнаты...';
    hostRoom(
      code => { stEl.innerHTML = `Код комнаты: <span style="font-size:20px;background:#0f172a;padding:4px 10px;border-radius:8px;user-select:text">${code}</span><br><span style="font-size:12px;color:#94a3b8">Ждём подключения друга...</span>`; },
      () => { window.startMultiplayerRun(); },
      () => { rivalHud.classList.remove('active'); rivalPig.visible = false; },
      err => { stEl.textContent = 'Ошибка: ' + err; }
    );
  });

  document.getElementById('mp-join-btn').addEventListener('click', () => {
    const val = document.getElementById('mp-code-in').value;
    if (!val) return;
    stEl.textContent = 'Подключение к другу...';
    joinRoom(
      val,
      () => { window.startMultiplayerRun(); },
      err => { stEl.textContent = 'Ошибка: ' + err; },
      () => { rivalHud.classList.remove('active'); rivalPig.visible = false; }
    );
  });
});

let mpSyncTimer = 0;
const aaaCtrl = setupAAAGraphics(renderer, scene);
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const dayPhase = (clock.elapsedTime * 0.1) % (Math.PI * 2); // полный цикл ~62 сек
  const sunHeight = Math.sin(dayPhase); // от 1 (полдень) до -1 (полночь)
  const dayFactor = THREE.MathUtils.clamp((sunHeight + 0.35) / 1.35, 0, 1);
  const sunsetFactor = Math.max(0, 1 - Math.abs(sunHeight) * 3.2);

  const skyColor = new THREE.Color(0x090d16).lerp(new THREE.Color(0x7dd3fc), dayFactor);
  if (sunsetFactor > 0.01) skyColor.lerp(new THREE.Color(0xf97316), sunsetFactor * 0.55);

  scene.background.copy(skyColor);
  scene.fog.color.copy(skyColor);
  ambLight.intensity = 0.28 + dayFactor * 0.45;
  sun.intensity = 0.25 + dayFactor * 1.05;
  sun.color.setHex(sunsetFactor > 0.25 ? 0xfdba74 : (dayFactor > 0.2 ? 0xfffbeb : 0x60a5fa));
  sun.position.set(Math.cos(dayPhase) * 30, 15 + Math.abs(sunHeight) * 30, 22);
  if (subHideT > 0) { subHideT -= dt; if (subHideT <= 0 && subBox) subBox.style.display = 'none'; }

  if (activeCutscene) {
    cutTimer -= dt;
    runT += dt * 8;
    player.userData.headG.rotation.z = Math.sin(runT) * 0.15;
    player.userData.tail.rotation.z = Math.sin(runT * 2) * 0.4;

    if (activeCutscene === 'banya') {
      if (cutBratan.children[4]) cutBratan.children[4].rotation.x = Math.sin(runT * 2.5) * 0.8;
      if (Math.random() < 0.45) {
        const steam = new THREE.Mesh(dustGeo, dustMat.clone());
        steam.position.set(80 + (Math.random() - 0.5) * 4, 1 + Math.random() * 2, -1.5);
        steam.scale.setScalar(2.4);
        scene.add(steam);
        dustList.push({ mesh: steam, life: 0.7, vy: 1.8 });
      }
    } else if (activeCutscene === 'tourist') {
      cutTouristGroup.position.y = 0.2 + Math.abs(Math.sin(runT)) * 0.12;
      cutStage.userData.fire.scale.y = 0.9 + Math.sin(runT * 3) * 0.2;
    }

    for (let i = dustList.length - 1; i >= 0; i--) {
      const p = dustList[i]; p.life -= dt; p.mesh.position.y += p.vy * dt;
      p.mesh.material.opacity = Math.max(0, p.life * 1.4);
      if (p.life <= 0) { scene.remove(p.mesh); dustList.splice(i, 1); }
    }

    camera.position.set(80 + Math.sin(cutTimer) * 1.2, 3.2, 4.8);
    camera.lookAt(80, 1.4, -1.5);

    if (cutTimer <= 0) exitCutscene();
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (cfg.highGfx && !isMobile) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
    return;
  }

  if (playing) {
    demoTrain.visible = false;
    speed = Math.min(52, 25 + score * 0.015);
    if (cheats.speedMul !== 1) speed = Math.max(12, Math.min(70, speed * cheats.speedMul));
    score += dt * speed * 0.5 * (onRoof ? 2 : 1);
    scEl.textContent = Math.floor(score);

    // Пока оба живы, синк идёт в блоке ниже; если я умер — результат дуэли проверяется тут
  } else if (mpState.active) {
    // Между смертью и оверлеем/финалом: ждём смерть соперника и считаем итог
    checkDuelResult();
  }

  if (playing) {
    railTimer -= dt * speed;
    if (railTimer <= 0) { sfx.railClack(); railTimer = 18; }

    sleepers.forEach(s => { s.position.z += speed * dt; if (s.position.z > 20) s.position.z -= 220; });
    if (mpState.active) rivalSleepers.forEach(s => { s.position.z += speed * dt; if (s.position.z > 20) s.position.z -= 220; });
    aaaCtrl.updateAAA(dt, speed, onRoof, player.position);
    trees.forEach(t => { t.position.z += speed * dt; if (t.position.z > 20) t.position.z -= 220; });
    scenicActive.forEach(sc => {
      sc.mesh.position.z += speed * dt;
      sc.portal.position.z = sc.mesh.position.z;
      sc.portal.children[0].rotation.z += dt * 3;

      if (!sc.shouted && sc.mesh.position.z > -15 && sc.mesh.position.z < 5) {
        sc.shouted = true;
        showSubtitle(sc.msg.replace(/\s*\(\+.*?\)/, ''), false);
      }

      if (Math.abs(player.position.x - LANES[sc.lane]) < 1.1 && Math.abs(sc.portal.position.z) < 1.5 && py < 2.2) {
        sc.mesh.position.z = -560 - Math.random() * 140;
        sc.portal.position.z = sc.mesh.position.z;
        sc.shouted = false;
        enterBonusScene(sc);
        return;
      }

      if (sc.mesh.position.z > 35) {
        scene.remove(sc.mesh, sc.portal);
        const next = scenicPool[Math.floor(Math.random() * scenicPool.length)];
        const nm = next.fn();
        if (next.side === 1) nm.rotation.y = Math.PI;
        const nz = -540 - Math.random() * 150;
        nm.position.set(next.x, 0, nz);
        const np = createPortalZone(next.color);
        np.position.set(LANES[next.lane], 0.3, nz);
        scene.add(nm, np);
        Object.assign(sc, next, { mesh: nm, portal: np, shouted: false });
      }
    });
    if (subHideT > 0) { subHideT -= dt; if (subHideT <= 0 && subBox) subBox.style.display = 'none'; }
    landmarks.forEach(lm => {
      lm.mesh.position.z += speed * dt;
      if (lm.portal) {
        lm.portal.position.z = lm.mesh.position.z;
        lm.portal.children[0].rotation.z += dt * 3;
      }

      if (!lm.shouted && lm.mesh.position.z > -18 && lm.mesh.position.z < 5) {
        lm.shouted = true;
        showSubtitle(lm.msg, lm.radio);
      }

      if (lm.portal && Math.abs(player.position.x - LANES[lm.lane]) < 1.1 && Math.abs(lm.portal.position.z) < 1.5 && py < 2.2) {
        lm.mesh.position.z -= lm.zStep;
        lm.portal.position.z = lm.mesh.position.z;
        lm.shouted = false;
        enterCutscene(lm.id);
        return;
      }

      if (lm.mesh.position.z > 30) {
        lm.mesh.position.z -= lm.zStep;
        if (lm.portal) lm.portal.position.z = lm.mesh.position.z;
        lm.shouted = false;
      }
    });

    const targetX = LANES[lane] + (windGust * 0.65);
    player.position.x += (targetX - player.position.x) * Math.min(1, dt * 16);
    player.rotation.z = (player.position.x - LANES[lane]) * 0.25 + (windGust * 0.35);

    if (sliding) {
      slideT -= dt;
      player.scale.y += (0.42 - player.scale.y) * dt * 22;
      if (slideT <= 0) sliding = false;
    } else {
      player.scale.y += (1.0 - player.scale.y) * dt * 16;
    }

    spawnT -= dt * speed;
    if (spawnT <= 0) { spawnWave(); spawnT = WAVE_STEP + rngFor(waveNo - 1)() * 20; }

    let floor = 0.3, roofNow = false;
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.mesh.position.z += (speed + o.bonus) * dt;
      const zF = o.mesh.position.z + o.len / 2;
      const zB = o.mesh.position.z - o.len / 2;

      if (Math.abs(player.position.x - LANES[o.lane]) < 1.15 && zF > -0.7 && zB < 0.7) {
        if (o.type === 'ramp') {
          const progress = THREE.MathUtils.clamp(zF / o.len, 0, 1);
          const rampY = 0.3 + progress * 3.0;
          if (py < rampY + 0.5) { floor = rampY; py = Math.max(py, rampY); jumping = false; vy = 0; }
        } else if (o.type === 'sapsan') {
          if (py >= o.h - 0.5) { floor = o.h; roofNow = true; }
          else if (!cheats.god) { sfx.crash(); gameOver(); return; }
        } else if (o.type === 'low' && py < o.h - 0.15 && !cheats.god) { sfx.crash(); gameOver(); return; }
        else if (o.type === 'high' && !sliding && py < o.h && !cheats.god) { sfx.crash(); gameOver(); return; }
      }
      if (zB > 25) { scene.remove(o.mesh); obstacles.splice(i, 1); }
    }

    // Препятствия на дороге соперника двигаются вместе с миром (визуальная копия)
    for (let i = rivalObstacles.length - 1; i >= 0; i--) {
      const ro = rivalObstacles[i];
      ro.mesh.position.z += (speed + ro.bonus) * dt;
      if (ro.mesh.position.z - ro.len / 2 > 25) { rivalTrack.remove(ro.mesh); rivalObstacles.splice(i, 1); }
    }

    if (roofNow !== onRoof) {
      onRoof = roofNow;
      boostBar.classList.toggle('active', onRoof);
      if (onRoof) {
        shake = 0.25; vib(35); sfx.sapsanHorn();
        windCooldown = 0.45; windGust = 0;
        boostBar.style.background = ''; setBoostText('ЗАЦЕП НА САПСАНЕ • x2 ОЧКИ', '#i-train');
      } else { windGust = 0; }
    }

    if (onRoof) {
      if (windGust === 0) {
        windCooldown -= dt;
        if (windCooldown <= 0) {
          if (cheats.nowind) { windCooldown = 0.6; }
          else if (Math.random() < 0.8) {
            windGust = Math.random() > 0.5 ? 1 : -1;
            windTimer = 1.15; shake = 0.35; vib([40, 30, 40]); sfx.windWarn();
            boostBar.style.background = 'linear-gradient(90deg, #d97706, #b45309)';
            setBoostText(windGust > 0 ? 'СНОСИТ ВПРАВО! СВАЙП!' : 'СНОСИТ ВЛЕВО! СВАЙП!', '#i-wind');
          } else { windCooldown = 0.6; }
        }
      } else {
        windTimer -= dt; shake = 0.15;
        if (windTimer <= 0) { if (!cheats.nowind) shatterPiggy(); windTimer = 99; return; }
      }
    }

    if (py > floor || vy > 0) {
      py += vy * dt; vy -= (cheats.moon ? 16 : 50) * dt;
      if (py <= floor) {
        if (jumping && vy < -12) shake = 0.18;
        py = floor; vy = 0; jumping = false;
      }
    } else { py = floor; jumping = false; }
    player.position.y = py;

    updatePigAnim(dt, speed, onRoof);
    if (mpState.active) {
      rivalTrack.visible = true;
      rivalHud.classList.add('active');
      rivalNameEl.textContent = mpState.rival.nick;
      rivalScoreEl.textContent = Math.floor(mpState.rival.score || 0);

      mpSyncTimer -= dt;
      if (mpSyncTimer <= 0) {
        setMyState({ x: player.position.x, y: player.position.y, scaleY: player.scale.y }, Math.floor(score));
        sendSync({});
        // Свой сервер держит частый поток (плавно, 20/сек). Публичный брокер надёжен
        // только при ~0.5 msg/s — чаще теряет пакеты.
        mpSyncTimer = mpState.fastSync ? 0.05 : 1.5;
      }

      if (mpState.rival.alive) {
        rivalPig.visible = true;
        updateRivalAppearance();
        // Соперник бежит на СВОЕЙ дороге: его x (полоса −1/0/+1) переносится на вторую трассу
        const rivalTargetX = RIVAL_TRACK_X + mpState.rival.x;
        rivalPig.position.x += (rivalTargetX - rivalPig.position.x) * Math.min(1, dt * 15);
        rivalPig.position.y += (mpState.rival.y - rivalPig.position.y) * Math.min(1, dt * 15);
        rivalPig.position.z = -0.35;
        rivalPig.scale.y = mpState.rival.scaleY || 1;
        const rLegs = rivalPig.userData.legs;
        rLegs[0].rotation.x = Math.sin(runT) * 0.85;
        rLegs[1].rotation.x = -Math.sin(runT) * 0.85;
        rLegs[2].rotation.x = -Math.sin(runT) * 0.85;
        rLegs[3].rotation.x = Math.sin(runT) * 0.85;
      } else {
        rivalPig.visible = false;
      }
    } else {
      rivalHud.classList.remove('active');
      rivalPig.visible = false;
      rivalTrack.visible = false;
    }

    if (chaseTimer > 0) {
      chaseTimer -= dt;
      swineherd.visible = true;
      swineherd.position.x += (player.position.x - swineherd.position.x) * dt * 8;
      swineherd.position.y = 0.3;
      swineherd.position.z += ((chaseTimer > 1.5 ? 2.6 : 12.0) - swineherd.position.z) * dt * 3;
      updateSwineherdAnim();
    } else { swineherd.visible = false; }

    for (let i = acorns.length - 1; i >= 0; i--) {
      const item = acorns[i];
      const a = item.mesh || item;
      const bns = item.bonus || 0;
      a.position.z += (speed + bns) * dt; a.rotation.y += dt * 3.5;
      // чит «магнит»: жёлуди сами летят к свинье
      if (cheats.magnet) {
        a.position.x += (player.position.x - a.position.x) * dt * 9;
        a.position.y += (player.position.y + 0.8 - a.position.y) * dt * 9;
        a.position.z += (player.position.z - a.position.z + 1.2) * dt * 4;
      }
      const dx = player.position.x - a.position.x, dy = (player.position.y + 0.8) - a.position.y, dz = player.position.z - a.position.z;
      const r2 = cheats.magnet ? 9 : 1.8;
      if (dx * dx + dy * dy + dz * dz < r2) {
        coins++; score += 25; coEl.textContent = coins; vib(15); sfx.coin();
        scene.remove(a); acorns.splice(i, 1); continue;
      }
      if (a.position.z > 20) { scene.remove(a); acorns.splice(i, 1); }
    }

    // В дуэли камера отъезжает и сдвигается влево, чтобы в кадре были обе дороги
    const targetFov = mpState.active ? 78 : (onRoof ? 72 : 60);
    if (Math.abs(camera.fov - targetFov) > 0.1) { camera.fov += (targetFov - camera.fov) * dt * 5; camera.updateProjectionMatrix(); }

    const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0, sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    if (shake > 0) shake = Math.max(0, shake - dt * 2.2);
    const camShiftX = mpState.active ? RIVAL_TRACK_X * 0.42 : 0;
    const camZ = mpState.active ? 20 : 11;
    const camY = mpState.active ? 8.2 : 6.2;
    const lookX = mpState.active ? RIVAL_TRACK_X * 0.5 : player.position.x * 0.25;
    camera.position.y += (camY + (py - 0.3) * 0.78 - camera.position.y) * dt * 7 + sy;
    camera.position.x += (player.position.x * 0.45 + camShiftX - camera.position.x) * dt * 7 + sx;
    camera.position.z += (camZ - camera.position.z) * dt * 7;
    camera.lookAt(lookX, 2 + (py - 0.3) * 0.5, -10);
  } else if (!shattered) {
    menuT += dt; const demoSpd = 22;
    sleepers.forEach(s => { s.position.z += demoSpd * dt; if (s.position.z > 20) s.position.z -= 220; });
    trees.forEach(t => { t.position.z += demoSpd * dt; if (t.position.z > 20) t.position.z -= 220; });
    player.visible = true; player.position.x += (-0.5 - player.position.x) * dt * 5; player.position.y = 0.3;
    player.rotation.z = Math.sin(menuT * 2) * 0.05; player.scale.y = 1;
    updatePigAnim(dt, demoSpd, false);
    swineherd.visible = true; swineherd.position.set(1.15, 0.3, 1.4); updateSwineherdAnim();
    demoTrain.visible = true; demoTrain.position.z += 48 * dt;
    if (demoTrain.position.z > 45) { demoTrain.position.z = -180; demoTrain.position.x = LANES[2]; }
    const camAngle = Math.sin(menuT * 0.65) * 0.55 - 0.25;
    camera.position.x += (Math.sin(camAngle) * 5.8 - camera.position.x) * dt * 3;
    camera.position.y += (2.9 - camera.position.y) * dt * 3;
    camera.position.z += (Math.cos(camAngle) * 5.8 - camera.position.z) * dt * 3;
    camera.lookAt(0.2, 1.4, 0.2);
  }

  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i];
    d.mesh.position.x += d.vx * dt; d.mesh.position.y += d.vy * dt; d.mesh.position.z += d.vz * dt;
    d.vy -= 32 * dt; d.mesh.rotation.x += d.rx * dt; d.mesh.rotation.y += d.ry * dt;
    if (d.mesh.position.y < 0.45) { d.mesh.position.y = 0.45; d.vy = Math.abs(d.vy) * 0.45; d.vx *= 0.75; d.vz *= 0.75; }
  }

  for (let i = dustList.length - 1; i >= 0; i--) {
    const p = dustList[i]; p.life -= dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += 14 * dt;
    p.mesh.scale.multiplyScalar(1.03); p.mesh.material.opacity = Math.max(0, p.life * 2);
    if (p.life <= 0) { scene.remove(p.mesh); dustList.splice(i, 1); }
  }

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (cfg.highGfx && !isMobile) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); });

// ── Скрытая консоль разработчика с читами ───────────────────────────────────
// Открывается: Ctrl+Shift+7 (или Ctrl+Shift+Backquote) на клавиатуре,
// либо 3 быстрых тапа по бейджу счёта на телефоне.
const devWrap = document.createElement('div');
devWrap.id = 'dev-panel';
devWrap.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) scale(0.85);opacity:0;pointer-events:none;z-index:99998;background:rgba(8,12,20,0.96);border:2px solid #22c55e;border-radius:18px;padding:16px 18px;min-width:280px;max-width:92vw;color:#e2e8f0;font:700 13px/1.45 system-ui,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,0.8);transition:all .18s ease;user-select:text;-webkit-user-select:text;touch-action:auto';
devWrap.innerHTML = `
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
    <b style="color:#4ade80;font-size:14px">${icon('chip')} DEV CONSOLE</b>
    <button id="dev-close" style="background:rgba(255,255,255,0.12);border:none;color:#fff;width:26px;height:26px;border-radius:8px;cursor:pointer">${icon('x')}</button>
  </div>
  <div id="dev-toggles" style="display:flex;flex-direction:column;gap:7px;margin-bottom:10px"></div>
  <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">
    <span>Скорость</span>
    <input id="dev-speed" type="range" min="0.3" max="2.5" step="0.1" value="1" style="flex:1">
    <b id="dev-speed-val" style="min-width:34px;text-align:right">x1</b>
  </div>
  <div style="display:flex;gap:8px">
    <button id="dev-coin" style="flex:1;background:rgba(250,204,21,0.18);border:1px solid #facc15;color:#fde047;padding:8px;border-radius:10px;font-weight:800;cursor:pointer">+25 ${icon('acorn')}</button>
    <button id="dev-score" style="flex:1;background:rgba(34,197,94,0.18);border:1px solid #22c55e;color:#86efac;padding:8px;border-radius:10px;font-weight:800;cursor:pointer">+500 очк.</button>
  </div>
  <div style="margin-top:10px;font-size:11px;color:#64748b">Читы не влияют на дуэль у соперника: он видит только твой счёт.</div>
`;
document.body.appendChild(devWrap);

const DEV_CHEATS = [
  { key: 'god', label: 'Неуязвимость', hint: 'препятствия не убивают' },
  { key: 'moon', label: 'Лунная гравитация', hint: 'прыжок в 3 раза выше' },
  { key: 'nowind', label: 'Нет ветра', hint: 'с Сапсана не сдувает' },
  { key: 'magnet', label: 'Магнит жёлудей', hint: 'сами летят в рот' }
];
const devToggles = document.getElementById('dev-toggles');
DEV_CHEATS.forEach(c => {
  const row = document.createElement('label');
  row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;background:rgba(255,255,255,0.05);border-radius:10px;padding:8px 10px;cursor:pointer';
  row.innerHTML = `<span>${c.label} <span style="color:#64748b;font-weight:600;font-size:11px">— ${c.hint}</span></span>`;
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.dataset.cheat = c.key;
  cb.style.cssText = 'width:18px;height:18px;accent-color:#22c55e;flex-shrink:0';
  cb.addEventListener('change', () => { cheats[c.key] = cb.checked; });
  row.appendChild(cb);
  devToggles.appendChild(row);
});

// Вспомогательная проверка админа
const isAdmin = () => {
  const acc = currentAccount();
  return acc && (acc.nick.toLowerCase() === 'kiruksaq');
};

// ... внутри dev-панели ...
let devOpen = false;
function toggleDevPanel(force) {
  if (!isAdmin()) { console.log('Не админ!'); return; }
  devOpen = force !== undefined ? force : !devOpen;
  devWrap.style.opacity = devOpen ? '1' : '0';
  devWrap.style.transform = `translate(-50%,-50%) scale(${devOpen ? 1 : 0.85})`;
  devWrap.style.pointerEvents = devOpen ? 'auto' : 'none';
}
document.getElementById('dev-close').addEventListener('click', () => toggleDevPanel(false));

document.getElementById('dev-speed').addEventListener('input', e => {
  cheats.speedMul = parseFloat(e.target.value);
  document.getElementById('dev-speed-val').textContent = 'x' + cheats.speedMul.toFixed(1);
});
document.getElementById('dev-coin').addEventListener('click', () => {
  coins += 25; coEl.textContent = coins; sfx.coin();
});
document.getElementById('dev-score').addEventListener('click', () => {
  score += 500; scEl.textContent = Math.floor(score);
});

// Комбо: Ctrl+Shift+7 или Ctrl+Shift+Backquote
addEventListener('keydown', e => {
  if (e.ctrlKey && e.shiftKey && (e.code === 'Digit7' || e.code === 'Backquote')) {
    e.preventDefault();
    toggleDevPanel();
  }
  if (e.code === 'Escape' && devOpen) toggleDevPanel(false);
});
// Мобильный вход: 3 тапа по бейджу счёта за 1.2 сек
let devTapT = 0, devTaps = 0;
document.querySelector('.badge .ic-score')?.closest('.badge')?.addEventListener('click', () => {
  const now = Date.now();
  if (now - devTapT > 1200) devTaps = 0;
  devTaps++; devTapT = now;
  if (devTaps >= 3) { devTaps = 0; toggleDevPanel(); }
});

function showAuthModal(onSuccess) {
  setModalTitle('user', 'Вход в Piggy Surfers');
  modalBody.innerHTML = `
    <div class="acct-box">
      <div class="acct-title"><span>${icon('user')} Авторизация</span></div>
      <p style="font-size:12px;color:#94a3b8;margin-bottom:10px;font-weight:700">Войди, чтобы сохранять рекорды и покупать предметы в магазине.</p>
      <div class="acct-field">
        <input id="auth-nick" class="acct-in" placeholder="Никнейм" maxlength="16">
        <input id="auth-pass" class="acct-in" type="password" placeholder="Пароль">
      </div>
      <div class="acct-btns">
        <button class="acct-btn primary" id="auth-reg">${icon('plus')} Регистрация</button>
        <button class="acct-btn ghost" id="auth-login">Вход</button>
      </div>
      <button class="acct-btn" style="background:#475569;margin-top:8px" id="auth-guest">Играть как Гость</button>
      <div class="acct-msg" id="auth-msg"></div>
    </div>
  `;
  modalWrap.classList.remove('hidden');
  document.getElementById('auth-guest').onclick = () => { modalWrap.classList.add('hidden'); if(onSuccess) onSuccess(); };

  const msg = document.getElementById('auth-msg');
  const setMsg = (t, ok) => { msg.textContent = t; msg.className = 'acct-msg ' + (ok ? 'ok' : 'err'); };
  const doAuth = async (mode) => {
    const nick = document.getElementById('auth-nick').value.trim();
    const pass = document.getElementById('auth-pass').value;
    if (!nick || !pass) { setMsg('Введи ник и пароль', false); return; }
    setMsg('Подключение...', true);
    try {
      const r = mode === 'reg' ? await registerAccount(nick, pass) : await loginAccount(nick, pass);
      if (r.ok) {
        cfg.nick = r.nick; saveCfg();
        setMsg(mode === 'reg' ? 'Аккаунт создан!' : 'С возвращением!', true);
        setTimeout(() => { modalWrap.classList.add('hidden'); if(onSuccess) onSuccess(); }, 600);
      } else {
        setMsg(r.error || 'Ошибка', false);
      }
    } catch(e) {
      setMsg('Сервер не отвечает', false);
    }
  };
  document.getElementById('auth-reg').onclick = () => doAuth('reg');
  document.getElementById('auth-login').onclick = () => doAuth('login');
}

// Показываем окно входа при загрузке, если нет сессии
if (!currentAccount()) {
  setTimeout(() => showAuthModal(), 500);
}

animate();