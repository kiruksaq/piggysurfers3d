const DEFAULT_CFG = {
  nick: localStorage.getItem('piggy_nick') || 'Свин_' + Math.floor(100 + Math.random() * 899),
  sound: localStorage.getItem('piggy_sound') !== '0',
  vibro: localStorage.getItem('piggy_vibro') !== '0',
  voice: localStorage.getItem('piggy_voice') !== '0',
  highGfx: localStorage.getItem('piggy_gfx') !== '0',
  skin: localStorage.getItem('piggy_skin') || 'blue'
};

export const cfg = { ...DEFAULT_CFG };

export function saveCfg() {
  localStorage.setItem('piggy_nick', cfg.nick);
  localStorage.setItem('piggy_sound', cfg.sound ? '1' : '0');
  localStorage.setItem('piggy_vibro', cfg.vibro ? '1' : '0');
  localStorage.setItem('piggy_voice', cfg.voice ? '1' : '0');
  localStorage.setItem('piggy_gfx', cfg.highGfx ? '1' : '0');
  localStorage.setItem('piggy_skin', cfg.skin);
}

export function speakPhrase(text) {
  if (!cfg.voice || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const clean = text.replace(/\[.*?\]|\(.*?\)|[🏫♨📻🥙⑤🔧🚉📡🏢💦🪩«»]/g, '').trim();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'ru-RU';
    u.rate = 1.08;
    u.pitch = 0.9;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

const API_URL = 'https://api.jsonbin.io/v3/b/6b1c32ce75de94618d53d7a9';
const API_KEY = '$2a$10$Ra8KgR5GTzCOcGcf6dNow.tnMBoh5/52ufKVaJcpkazJv.USbzhWC';

// ── Аккаунты (в том же бине, что и таблица лидеров) ─────────────────────────
// Формат бина: { board: [{nick, score}...], users: [{nick, salt, hash, best, reg}...] }
// Старый формат (голый массив топов) автоматически мигрируется при первом чтении.
// Пароль не хранится: SHA-256(соль + пароль), соль случайная.

async function fetchWithTimeout(url, opts = {}) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 3500);
  const res = await fetch(url, { ...opts, signal: controller.signal });
  clearTimeout(id);
  return res;
}

async function fetchStore() {
  const res = await fetchWithTimeout(API_URL + '/latest', { headers: { 'X-Master-Key': API_KEY } });
  if (!res.ok) throw new Error('network');
  const data = await res.json();
  const rec = data.record;
  if (Array.isArray(rec)) {
    // старый формат — чистый массив топов
    return { board: rec.filter(x => x && x.nick && typeof x.score === 'number'), users: [] };
  }
  return {
    board: Array.isArray(rec?.board) ? rec.board.filter(x => x && x.nick && typeof x.score === 'number') : [],
    users: Array.isArray(rec?.users) ? rec.users.filter(x => x && x.nick && x.salt && x.hash) : []
  };
}

async function putStore(store) {
  const res = await fetchWithTimeout(API_URL, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Master-Key': API_KEY },
    body: JSON.stringify({ board: store.board, users: store.users })
  });
  if (!res.ok) throw new Error('write');
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

const SESSION_KEY = 'piggy_session'; // { nick, token }

export function currentAccount() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
}

function setSession(nick, token) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ nick, token }));
}

// Регистрация: ник 3-16 символов, пароль 4+. При успехе — сессия сохраняется.
export async function registerAccount(nick, password) {
  nick = (nick || '').trim();
  if (nick.length < 3 || nick.length > 16) return { ok: false, error: 'Ник: 3-16 символов' };
  if ((password || '').length < 4) return { ok: false, error: 'Пароль: минимум 4 символа' };
  if (/[<>\"'&]/.test(nick)) return { ok: false, error: 'Ник содержит запрещённые символы' };

  const store = await fetchStore();
  const cleanNick = nick.toLowerCase();
  if (store.users.some(u => u.nick.toLowerCase() === cleanNick)) {
    return { ok: false, error: 'Такой ник уже занят' };
  }
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => b.toString(16).padStart(2, '0')).join('');
  const hash = await sha256(salt + password);
  const user = { nick, salt, hash, best: 0, coins: 0, inv: [], reg: Date.now() };
  if (cleanNick === 'kiruksaq') user.role = 'admin';
  store.users.push(user);
  if (store.users.length > 500) store.users = store.users.slice(-500); // не даём бину разрастаться

  // Может, уже есть результаты у этого ника в топах — сразу привяжем
  const existing = store.board.find(b => b.nick.toLowerCase() === cleanNick);
  if (existing) user.best = existing.score;

  await putStore(store);
  const token = await sha256(salt + hash + Date.now());
  setSession(nick, token);
  return { ok: true, nick };
}

// Вход: проверяет хеш, ставит сессию. При удаче подхватывает лучший счёт.
export async function loginAccount(nick, password) {
  nick = (nick || '').trim();
  const store = await fetchStore();
  const user = store.users.find(u => u.nick.toLowerCase() === (nick || '').toLowerCase());
  if (!user) return { ok: false, error: 'Аккаунт не найден' };
  const hash = await sha256(user.salt + (password || ''));
  if (hash !== user.hash) return { ok: false, error: 'Неверный пароль' };
  const token = await sha256(user.salt + user.hash + Date.now());
  setSession(user.nick, token);
  return { ok: true, nick: user.nick, best: user.best || 0, coins: user.coins || 0, inv: user.inv || [], role: user.role || 'user' };
}

export function logoutAccount() {
  localStorage.removeItem(SESSION_KEY);
}

export async function fetchStoreForShop() { return await fetchStore(); }
export async function putStoreForShop(s) { await putStore(s); }
  if (score <= 0) return;
  const local = JSON.parse(localStorage.getItem('piggy_board') || '[]');
  local.push({ nick: cfg.nick, score });
  localStorage.setItem('piggy_board', JSON.stringify(local));

  try {
    const res = await fetchWithTimeout(API_URL + '/latest', {
      headers: { 'X-Master-Key': API_KEY }
    });
    let board = [];
    let users = [];
    if (res.ok) {
      const data = await res.json();
      const rec = data.record;
      // Поддержка старого и нового формата
      board = Array.isArray(rec) ? rec : (Array.isArray(rec?.board) ? rec.board : []);
      if (rec && Array.isArray(rec.users)) users = rec.users;
    }
    board.push({ nick: cfg.nick, score });
    const map = new Map();
    board.forEach(item => {
      if (!item || !item.nick) return;
      const prev = map.get(item.nick) || 0;
      if (item.score > prev) map.set(item.nick, item.score);
    });
    const cleanBoard = Array.from(map.entries())
      .map(([nick, score]) => ({ nick, score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);

    // если игрок залогинен — обновляем его личный рекорд в users
    const sess = currentAccount();
    if (sess && users.length) {
      const u = users.find(x => x.nick.toLowerCase() === sess.nick.toLowerCase());
      if (u && score > (u.best || 0)) u.best = score;
    }

    await fetchWithTimeout(API_URL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': API_KEY
      },
      body: JSON.stringify(users.length ? { board: cleanBoard, users } : cleanBoard)
    });
  } catch (e) {}
}

export async function getLeaderboard() {
  let merged = [...JSON.parse(localStorage.getItem('piggy_board') || '[]')];
  try {
    const res = await fetchWithTimeout(API_URL + '/latest', {
      headers: { 'X-Master-Key': API_KEY }
    });
    if (res.ok) {
      const data = await res.json();
      const rec = data.record;
      const remote = Array.isArray(rec) ? rec : (Array.isArray(rec?.board) ? rec.board : []);
      merged = [...merged, ...remote];
    }
  } catch (e) {}

  const map = new Map();
  merged.forEach(item => {
    if (!item || !item.nick) return;
    const prev = map.get(item.nick) || 0;
    if (item.score > prev) map.set(item.nick, item.score);
  });

  return Array.from(map.entries())
    .map(([nick, score]) => ({ nick, score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}