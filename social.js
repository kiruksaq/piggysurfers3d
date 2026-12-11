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
    const clean = text.replace(/\[.*?\]|\(.*?\)|[🏫♨📻«»]/g, '').trim();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'ru-RU';
    u.rate = 1.08;
    u.pitch = 0.9;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

// Онлайн-таблица лидеров (с облачной синхронизацией + локальным кэшем)
const API_URL = 'https://kvdb.io';
const BOT_SCORES = [
  { nick: 'Позывной Турист', score: 8450 },
  { nick: 'Братан из Бани', score: 6200 },
  { nick: 'Галда Одинцово', score: 4800 },
  { nick: 'Машинист Сапсана', score: 3100 },
  { nick: 'Свинопас Петрович', score: 1950 }
];

export async function submitOnlineScore(score) {
  if (score <= 0) return;
  const local = JSON.parse(localStorage.getItem('piggy_board') || '[]');
  local.push({ nick: cfg.nick, score });
  local.sort((a, b) => b.score - a.score);
  localStorage.setItem('piggy_board', JSON.stringify(local.slice(0, 15)));

  try {
    const res = await fetch(API_URL);
    let board = res.ok ? await res.json() : [];
    if (!Array.isArray(board)) board = [];
    board.push({ nick: cfg.nick, score });
    board.sort((a, b) => b.score - a.score);
    board = board.slice(0, 20);
    await fetch(API_URL, { method: 'POST', body: JSON.stringify(board) });
  } catch (e) {}
}

export async function getLeaderboard() {
  let merged = [...BOT_SCORES, ...JSON.parse(localStorage.getItem('piggy_board') || '[]')];
  try {
    const res = await fetch(API_URL);
    if (res.ok) {
      const cloud = await res.json();
      if (Array.isArray(cloud)) merged = [...merged, ...cloud];
    }
  } catch (e) {}

  // Оставляем лучший результат каждого игрока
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