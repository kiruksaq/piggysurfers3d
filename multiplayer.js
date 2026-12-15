// ─────────────────────────────────────────────────────────────────────────────
// Piggy Surfers 3D — онлайн-дуэль 1 на 1 (MQTT, без своего сервера)
// ─────────────────────────────────────────────────────────────────────────────
// Связь идёт через публичный MQTT-брокер по WebSocket (EMQX/HiveMQ), а не через
// PeerJS/WebRTC: облачный сигналинг PeerJS часто недоступен, а тут один TLS-канал.
//
// Особенность бесплатных публичных брокеров (проверено на EMQX public):
//   • у клиента с активной подпиской исходящие сообщения могут теряться;
//   • второй SUBSCRIBE подряд может «потеряться».
// Поэтому у каждого игрока ДВА соединения и ровно ОДНА подписка:
//   sub-клиент  — только слушает «свою» стену;
//   pub-клиент  — только публикует (без единой подписки).
// Стены фиксированы ролью (host/guest), так что peerId и «стук» не нужны:
//   host   слушает  piggy-duel/<КОД>/host   и пишет в  piggy-duel/<КОД>/guest
//   guest  слушает  piggy-duel/<КОД>/guest  и пишет в  piggy-duel/<КОД>/host
// Это схема «4 клиента», проверенная вживую: доставка двусторонняя, RTT ~80-100 мс.
//
// mqtt.js подключается как глобальный `mqtt` в index.html:
//   <script src="https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js"></script>
// ─────────────────────────────────────────────────────────────────────────────

// Свой релей в приоритете (если задан), публичные брокеры — фолбэк.
// URL задаётся через localStorage: localStorage.setItem('piggy_mqtt_url','wss://my.server:443/mqtt')
function ownBrokerUrl() {
  try { return normalizeBrokerUrl(localStorage.getItem('piggy_mqtt_url') || ''); } catch (e) { return ''; }
}

// Чиним частые ошибки ввода: http→ws, https→wss, добавляем /mqtt если путь пустой
function normalizeBrokerUrl(raw) {
  let u = (raw || '').trim();
  if (!u) return '';
  if (u.startsWith('https://')) u = 'wss://' + u.slice(8);
  else if (u.startsWith('http://')) u = 'ws://' + u.slice(7);
  else if (!/^wss?:\/\//i.test(u)) u = 'wss://' + u; // без схемы считаем wss
  // Если путь пустой — добавляем /mqtt (стандартный путь Caddy/Mosquitto)
  try {
    const url = new URL(u);
    if (!url.pathname || url.pathname === '/') url.pathname = '/mqtt';
    return url.toString();
  } catch (e) { return u; }
}

const FALLBACK_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt'
];

function brokerList() {
  const own = ownBrokerUrl();
  // Свой первым, затем публичные. Дубликаты убираем.
  const list = own ? [own, ...FALLBACK_BROKERS] : [...FALLBACK_BROKERS];
  return list.filter((v, i) => list.indexOf(v) === i);
}

const ROOM_PREFIX = 'piggy-duel';
const HEARTBEAT_MS = 5000;   // «я жив», чтобы соперник не считал нас вышедшими
const RIVAL_TIMEOUT = 20000; // молчание дольше этого — соперник вышел
const CONNECT_TIMEOUT = 9000;
const OWN_CONNECT_TIMEOUT = 4000; // свой сервер проверяем быстрее — чтобы шустро уйти в фолбэк

export const mpState = {
  active: false,
  subClient: null,        // слушает свою стену
  pubClient: null,        // публикует в стену соперника
  role: null,             // 'host' | 'guest'
  roomCode: '',
  myWall: '',             // что слушаю
  peerWall: '',           // куда пишу
  partnerFound: false,
  lastRivalRx: 0,
  myAlive: true,          // МОЁ реальное состояние — шлётся в каждом пакете
  myScore: 0,
  myPos: { x: 0, y: 0.3, scaleY: 1 },
  rivalDeadNotified: false,
  fastSync: false,        // true, если подключились к своему серверу (можно частый синк)
  _onConnected: null,
  _onDisconnect: null,
  _onError: null,
  _onRivalEvent: null,    // (type) => void, type: 'death' | 'disconnect'
  _onStatus: null,        // (text) => void, статус подключения для UI
  _isPlaying: null,       // хук от game.js: идёт ли уже забег
  rival: {
    nick: 'Соперник', skin: 'cyber',
    x: 0, y: 0.3, scaleY: 1,
    score: 0, alive: true, lastSeen: 0
  }
};

function mqttLib() {
  if (typeof window !== 'undefined' && window.mqtt) return window.mqtt;
  if (typeof mqtt !== 'undefined') return mqtt; // eslint-disable-line no-undef
  return null;
}

function wallFor(code, role) { return ROOM_PREFIX + '/' + code + '/' + role; }

// Детерминированный 32-битный хеш строки → общий сид генерации карты для комнаты.
// Оба игрока считают его из одного кода комнаты, поэтому мир у них совпадает.
function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function getRoomSeed() {
  if (!mpState.roomCode) return 0;
  return hashStr(mpState.roomCode) || 1;
}

function playingNow() {
  return typeof mpState._isPlaying === 'function' ? !!mpState._isPlaying() : false;
}

// Соперник найден: представляемся и стартуем забег
function setStatusFound() {
  if (mpState.partnerFound) return;
  mpState.partnerFound = true;
  mpState.active = true;
  mpState.rival.alive = true;
  mpState.rival.lastSeen = performance.now();
  sendSync({ x: 0, y: 0.3, scaleY: 1, score: 0, alive: true, start: true });
  if (mpState._onConnected) mpState._onConnected();
}

// ── Подключение одного клиента к брокеру ─────────────────────────────────────
function openClient(url, kind, timeoutMs, onReady) {
  const lib = mqttLib();
  if (!lib) { onReady(null); return; }
  let client;
  try {
    client = lib.connect(url, {
      clientId: 'piggy_' + kind + '_' + Math.random().toString(16).slice(2, 10),
      clean: true,
      connectTimeout: timeoutMs,
      reconnectPeriod: 0,
      keepalive: 30,
      protocolVersion: 4
    });
  } catch (e) {
    onReady(null); return;
  }
  let settled = false;
  const finish = (val) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    if (!val) { try { client.end(true); } catch (e) {} }
    onReady(val);
  };
  const timer = setTimeout(() => finish(null), timeoutMs + 2000);
  client.on('connect', () => finish(client));
  client.on('error', () => finish(null));
  // 'close' до 'connect' — тоже неудача (сервер отказал/сбросил)
  client.on('close', () => { if (!settled) finish(null); });
}

// Пара клиентов (sub + pub) к одному брокеру; при неудаче — следующий
function connectPair(onReady, onFail) {
  const lib = mqttLib();
  if (!lib) { onFail('Библиотека MQTT не загрузилась (проверь интернет)'); return; }

  let brokerIdx = 0;
  const BROKERS = brokerList();
  const own = ownBrokerUrl();
  const attempt = () => {
    if (brokerIdx >= BROKERS.length) { onFail('Не удалось связаться ни с одним сервером дуэли'); return; }
    const url = BROKERS[brokerIdx++];
    const isOwn = url === own;
    const timeout = isOwn ? OWN_CONNECT_TIMEOUT : CONNECT_TIMEOUT;
    try { mpState._onStatus && mpState._onStatus(isOwn ? 'Подключаюсь к своему серверу…' : 'Свой сервер недоступен, пробую публичный…'); } catch (e) {}
    openClient(url, 'sub', timeout, subClient => {
      if (!subClient) { attempt(); return; }
      openClient(url, 'pub', timeout, pubClient => {
        if (!pubClient) { try { subClient.end(true); } catch (e) {} attempt(); return; }
        mpState.fastSync = isOwn;
        try { mpState._onStatus && mpState._onStatus(isOwn ? 'Подключено к своему серверу ⚡' : 'Подключено к публичному серверу'); } catch (e) {}
        onReady(subClient, pubClient);
      });
    });
  };
  attempt();
}

function bindSub(client) {
  client.on('message', (topic, payload) => {
    let data;
    try { data = JSON.parse(payload.toString()); } catch (e) { return; }
    if (!data) return;

    mpState.lastRivalRx = performance.now();
    const rival = mpState.rival;
    rival.lastSeen = performance.now();
    if (data.nick) rival.nick = data.nick;
    if (data.skin) rival.skin = data.skin;
    if (typeof data.x === 'number') rival.x = data.x;
    if (typeof data.y === 'number') rival.y = data.y;
    if (typeof data.scaleY === 'number') rival.scaleY = data.scaleY;
    if (typeof data.score === 'number') rival.score = data.score;

    // Смерть: событие однократное, с подтверждением сопернику
    if (typeof data.alive === 'boolean') {
      if (data.alive) {
        rival.alive = true;
      } else if (rival.alive) {
        rival.alive = false;
        if (mpState._onRivalEvent) mpState._onRivalEvent('death');
        // Подтверждаем приём (retained-стайл): шлём ack обратно, чтобы он перестал ретраить
        sendRaw({ ack: true, __ackFor: 'death' });
      }
    }
    if (data.start && !playingNow()) { if (window.startMultiplayerRun) window.startMultiplayerRun(); }
    if (data.ack) mpState._ackReceived = true;

    if (!mpState.partnerFound) setStatusFound();
  });
  client.on('close', () => {
    if (mpState._onRivalEvent) mpState._onRivalEvent('disconnect');
    if (mpState._onDisconnect) mpState._onDisconnect();
  });
  client.on('error', () => {});
}

// ── Создать комнату (host) ───────────────────────────────────────────────────
export function hostRoom(onCode, onConnected, onDisconnect, onError) {
  cleanupMp();
  mpState.role = 'host';
  mpState.roomCode = 'PIG-' + Math.floor(100 + Math.random() * 899);
  mpState.myWall = wallFor(mpState.roomCode, 'host');
  mpState.peerWall = wallFor(mpState.roomCode, 'guest');
  mpState._onConnected = onConnected;
  mpState._onDisconnect = onDisconnect;
  mpState._onError = onError;

  connectPair((sub, pub) => {
    mpState.subClient = sub;
    mpState.pubClient = pub;
    bindSub(sub);
    sub.subscribe(mpState.myWall, { qos: 0 }, err => {
      if (err) { if (onError) onError('Не удалось подписаться на комнату'); return; }
      startWatchdog();
      if (onCode) onCode(mpState.roomCode);
    });
  }, msg => { if (onError) onError(msg); });
}

// ── Войти в комнату (guest) ──────────────────────────────────────────────────
export function joinRoom(code, onConnected, onError, onDisconnect) {
  cleanupMp();
  mpState.role = 'guest';
  mpState.roomCode = (code || '').trim().toUpperCase();
  mpState.myWall = wallFor(mpState.roomCode, 'guest');
  mpState.peerWall = wallFor(mpState.roomCode, 'host');
  mpState._onConnected = onConnected;
  mpState._onDisconnect = onDisconnect;
  mpState._onError = onError;

  connectPair((sub, pub) => {
    mpState.subClient = sub;
    mpState.pubClient = pub;
    bindSub(sub);
    sub.subscribe(mpState.myWall, { qos: 0 }, err => {
      if (err) { if (onError) onError('Не удалось подписаться на комнату'); return; }
      startWatchdog();
      // Представляемся хосту и повторяем, пока он не ответит.
      const hello = setInterval(() => {
        if (mpState.partnerFound) { clearInterval(hello); return; }
        sendSync({ x: 0, y: 0.3, scaleY: 1, score: 0, alive: true, start: true });
      }, 900);
      sendSync({ x: 0, y: 0.3, scaleY: 1, score: 0, alive: true, start: true });
      setTimeout(() => clearInterval(hello), 30000);
    });
  }, msg => { if (onError) onError(msg); });

  // Если никто не ответил за 15 сек — говорим об ошибке
  setTimeout(() => {
    if (!mpState.partnerFound && mpState._onError) {
      mpState._onError('Соперник не найден. Проверь код комнаты.');
    }
  }, 15000);
}

// ── Watchdog: тишина от соперника дольше RIVAL_TIMEOUT = выход ───────────────
let watchTimer = null, hbTimer = null, retryTimer = null;
function startWatchdog() {
  stopWatchdog();
  hbTimer = setInterval(() => {
    if (mpState.active) sendSync({ keepalive: true });
  }, HEARTBEAT_MS);
  watchTimer = setInterval(() => {
    if (!mpState.active || !mpState.lastRivalRx) return;
    if (performance.now() - mpState.lastRivalRx > RIVAL_TIMEOUT) {
      mpState.active = false;
      mpState.partnerFound = false;
      if (mpState._onRivalEvent) mpState._onRivalEvent('disconnect');
      if (mpState._onDisconnect) mpState._onDisconnect();
    }
  }, 3000);
}
function stopWatchdog() {
  if (hbTimer) clearInterval(hbTimer);
  if (watchTimer) clearInterval(watchTimer);
  if (retryTimer) clearInterval(retryTimer);
  hbTimer = null; watchTimer = null; retryTimer = null;
}

// ── Отправка состояния сопернику ─────────────────────────────────────────────
// alive берётся из mpState.myAlive (реальное состояние), а не из payload:
// после смерти КАЖДЫЙ пакет несёт alive:false — потерянный пакет не «оживит» нас.
export function sendSync(payload) {
  const client = mpState.pubClient;
  if (!client || !client.connected || !mpState.peerWall) return;
  const msg = {
    __from: mpState.role,
    nick: mpState.myNick,
    skin: mpState.mySkin,
    alive: mpState.myAlive,
    x: mpState.myPos.x,
    y: mpState.myPos.y,
    scaleY: mpState.myPos.scaleY,
    score: mpState.myScore,
    ...payload
  };
  try { client.publish(mpState.peerWall, JSON.stringify(msg), { qos: 0 }); } catch (e) {}
}

function sendRaw(payload) {
  const client = mpState.pubClient;
  if (!client || !client.connected || !mpState.peerWall) return;
  try { client.publish(mpState.peerWall, JSON.stringify({ __from: mpState.role, ...payload }), { qos: 0 }); } catch (e) {}
}

// «Я умер»: фиксируем состояние и ретраим смерть, пока соперник не подтвердит
export function setMyAlive(alive, finalScore) {
  mpState.myAlive = !!alive;
  if (typeof finalScore === 'number') mpState.myScore = finalScore;
  if (!alive) {
    mpState._ackReceived = false;
    let tries = 0;
    if (retryTimer) clearInterval(retryTimer);
    retryTimer = setInterval(() => {
      tries++;
      if (mpState._ackReceived || tries > 20 || !mpState.active) {
        clearInterval(retryTimer); retryTimer = null;
        return;
      }
      sendSync({ death: true });
    }, 700);
    sendSync({ death: true });
  }
}

export function setMyState(pos, score) {
  if (pos) mpState.myPos = { x: pos.x ?? mpState.myPos.x, y: pos.y ?? mpState.myPos.y, scaleY: pos.scaleY ?? mpState.myPos.scaleY };
  if (typeof score === 'number') mpState.myScore = score;
}

export function setIdentity(nick, skin) {
  if (nick) mpState.myNick = nick;
  if (skin) mpState.mySkin = skin;
}

// Диагностика для тестов/отладки
if (typeof window !== 'undefined') window.__mp = mpState;

export function cleanupMp() {
  mpState.active = false;
  mpState.partnerFound = false;
  stopWatchdog();
  for (const key of ['subClient', 'pubClient']) {
    const c = mpState[key];
    mpState[key] = null;
    if (c) { try { c.end(true); } catch (e) {} }
  }
  mpState._onConnected = null;
  mpState._onDisconnect = null;
  mpState._onError = null;
  mpState._onRivalEvent = null;
  mpState.myAlive = true;
}
