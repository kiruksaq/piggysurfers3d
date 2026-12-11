import Peer from 'https://esm.sh/peerjs@1.5.4';
import { cfg } from './social.js';

export const mpState = {
  active: false,
  peer: null,
  conn: null,
  roomCode: '',
  rival: { nick: 'Соперник', x: 0, y: 0.3, scaleY: 1, skin: 'cyber', score: 0, alive: true, lastSeen: 0 }
};

export function hostRoom(onCode, onConnected, onDisconnect) {
  cleanupMp();
  const code = 'PIG-' + Math.floor(100 + Math.random() * 899);
  mpState.roomCode = code;
  mpState.peer = new Peer(code);

  mpState.peer.on('open', id => onCode(id));
  mpState.peer.on('connection', conn => {
    setupConn(conn, onConnected, onDisconnect);
  });
}

export function joinRoom(code, onConnected, onError, onDisconnect) {
  cleanupMp();
  const clean = code.trim().toUpperCase();
  mpState.roomCode = clean;
  mpState.peer = new Peer();

  mpState.peer.on('open', () => {
    const conn = mpState.peer.connect(clean, { reliable: false });
    setupConn(conn, onConnected, onDisconnect);
  });
  mpState.peer.on('error', err => onError(err.message));
}

function setupConn(conn, onConnected, onDisconnect) {
  mpState.conn = conn;
  conn.on('open', () => {
    mpState.active = true;
    mpState.rival.alive = true;
    mpState.rival.lastSeen = performance.now();
    sendSync({ x: 0, y: 0.3, scaleY: 1, score: 0, alive: true, start: true });
    onConnected();
  });
  conn.on('data', data => {
    if (!data || typeof data !== 'object') return;
    Object.assign(mpState.rival, data, { lastSeen: performance.now() });
    if (data.start && window.startMultiplayerRun) window.startMultiplayerRun();
  });
  conn.on('close', () => {
    mpState.active = false;
    if (onDisconnect) onDisconnect();
  });
}

export function sendSync(payload) {
  if (mpState.active && mpState.conn && mpState.conn.open) {
    mpState.conn.send({ nick: cfg.nick, skin: cfg.skin, ...payload });
  }
}

export function cleanupMp() {
  mpState.active = false;
  if (mpState.conn) try { mpState.conn.close(); } catch (e) {}
  if (mpState.peer) try { mpState.peer.destroy(); } catch (e) {}
  mpState.conn = null;
  mpState.peer = null;
}