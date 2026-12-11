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

export async function submitOnlineScore(score) {
  if (score <= 0) return;
  const local = JSON.parse(localStorage.getItem('piggy_board') || '[]');
  local.push({ nick: cfg.nick, score });
  localStorage.setItem('piggy_board', JSON.stringify(local));

  try {
    const res = await fetch(API_URL + '/latest', {
      headers: { 'X-Master-Key': API_KEY }
    });
    let board = [];
    if (res.ok) {
      const data = await res.json();
      board = Array.isArray(data.record) ? data.record : [];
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

    await fetch(API_URL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': API_KEY
      },
      body: JSON.stringify(cleanBoard)
    });
  } catch (e) {}
}

export async function getLeaderboard() {
  let merged = [...JSON.parse(localStorage.getItem('piggy_board') || '[]')];
  try {
    const res = await fetch(API_URL + '/latest', {
      headers: { 'X-Master-Key': API_KEY }
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.record)) merged = [...merged, ...data.record];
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