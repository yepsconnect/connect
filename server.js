import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/video-settings.js', ['video-settings.js', 'text/javascript']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/boot.js', ['boot.js', 'text/javascript']],
  ['/entrance.js', ['entrance.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']],
  ['/favicon.svg', ['favicon.svg', 'image/svg+xml']],
  ['/manifest.webmanifest', ['manifest.webmanifest', 'application/manifest+json']],
  ['/icons/icon-192.png', ['icons/icon-192.png', 'image/png']],
  ['/icons/icon-512.png', ['icons/icon-512.png', 'image/png']],
  ['/icons/apple-touch-icon.png', ['icons/apple-touch-icon.png', 'image/png']],
  ['/share.jpg', ['share.jpg', 'image/jpeg']],
  ['/assets/system.js', ['assets/system.js', 'text/javascript']],
  ['/assets/ui/ui.js', ['assets/ui/ui.js', 'text/javascript']],
  ['/assets/effects/fx.js', ['assets/effects/fx.js', 'text/javascript']],
  ['/assets/effects/gradient-mesh/effect.js', ['assets/effects/gradient-mesh/effect.js', 'text/javascript']],
  ['/assets/system.css', ['assets/system.css', 'text/css']],
  ['/assets/motion/motion.css', ['assets/motion/motion.css', 'text/css']],
  ['/assets/motion/motion.js', ['assets/motion/motion.js', 'text/javascript']],
  ['/assets/fonts/onest-400.ttf', ['assets/fonts/onest-400.ttf', 'font/ttf']],
  ['/assets/fonts/onest-500.ttf', ['assets/fonts/onest-500.ttf', 'font/ttf']],
]);

// Lobby text for /room/:id, matching renderRoute() in public/app.js.
const joinScreenText = [
  ['Готовы к разговору', 'Вас пригласили'],
  ['>Новый звонок<', '>Войти в комнату<'],
  ['Приглашение скопируется сразу после создания комнаты.', 'Проверьте камеру и микрофон перед входом.'],
  ['<span>Вход по приглашению</span>', '<span>Повторный вход по той же ссылке</span>'],
  ['>Создать звонок<', '>Присоединиться к звонку<'],
  ['<html lang="ru" ', '<html lang="ru" class="route-room" '],
];

export function createApp({ publicUrl = process.env.PUBLIC_URL || '', iceServers, maxParticipants = Number(process.env.MAX_PARTICIPANTS) || 6, roomStorePath = process.env.ROOM_STORE_PATH || fileURLToPath(new URL('./.data/rooms.json', import.meta.url)) } = {}) {
  maxParticipants = Math.max(2, Math.min(12, Math.floor(maxParticipants)));
  const rooms = new Map();
  const roomIdPattern = /^[\w-]{24}$/;
  let savedRooms = new Set();
  if (roomStorePath) {
    try {
      const ids = JSON.parse(readFileSync(roomStorePath, 'utf8'));
      if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string' && roomIdPattern.test(id))) throw new Error('Invalid room registry');
      savedRooms = new Set(ids);
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  function saveRoom(id) {
    if (roomStorePath) {
      mkdirSync(dirname(roomStorePath), { recursive: true });
      const temporaryPath = `${roomStorePath}.tmp`;
      writeFileSync(temporaryPath, JSON.stringify([...savedRooms, id]), { mode: 0o600 });
      renameSync(temporaryPath, roomStorePath);
    }
    savedRooms.add(id);
  }
  const configuredIce = iceServers || [{ urls: 'stun:stun.cloudflare.com:3478' }];
  if (!iceServers && process.env.TURN_URL) configuredIce.push({ urls: process.env.TURN_URL.split(','), username: process.env.TURN_USERNAME || '', credential: process.env.TURN_CREDENTIAL || '' });
  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'self' ws: wss:; media-src 'self' blob:; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'");
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/api/config' && req.method === 'GET') return json(res, 200, { protocol: 2, maxParticipants, iceServers: configuredIce, publicUrl, hasTurn: configuredIce.some(s => (Array.isArray(s.urls) ? s.urls : [s.urls]).some(u => /^turns?:/.test(u))) });
    if (path === '/api/rooms' && req.method === 'POST') {
      if (rooms.size >= 100) return json(res, 503, { error: 'Слишком много комнат. Попробуйте позже.' });
      const id = randomBytes(18).toString('base64url');
      try { saveRoom(id); } catch { return json(res, 500, { error: 'Не удалось сохранить комнату.' }); }
      rooms.set(id, { peers: new Set(), created: Date.now() });
      return json(res, 201, { id });
    }
    if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { error: 'Method not allowed' });
    const asset = /^\/room\/[\w-]{24}\/?$/.test(path) ? assets.get('/') : assets.get(path);
    if (!asset) return json(res, 404, { error: 'Not found' });
    try {
      let data = await readFile(new URL(`./public/${asset[0]}`, import.meta.url));
      // Installed apps launch at start_url, so point it at the room the app was installed from.
      const pageRoom = path.match(/^\/room\/([\w-]{24})\/?$/)?.[1];
      if (pageRoom) {
        // Render the join screen on the server so the create-call text never flashes before app.js runs.
        let html = data.toString();
        for (const [from, to] of joinScreenText) html = html.replace(from, to);
        if (savedRooms.has(pageRoom)) html = html.replace('href="/manifest.webmanifest"', `href="/manifest.webmanifest?room=${pageRoom}"`);
        data = Buffer.from(html);
      }
      const manifestRoom = path === '/manifest.webmanifest' && new URL(req.url, 'http://localhost').searchParams.get('room');
      if (manifestRoom && savedRooms.has(manifestRoom)) data = Buffer.from(JSON.stringify({ ...JSON.parse(data), start_url: `/room/${manifestRoom}` }));
      res.writeHead(200, { 'Content-Type': /^(text\/|application\/(?:json|manifest\+json))/.test(asset[1]) ? `${asset[1]}; charset=utf-8` : asset[1] });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch { json(res, 500, { error: 'Не удалось загрузить приложение' }); }
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 65536 });
  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url, 'http://localhost');
    const id = url.searchParams.get('room');
    if (url.pathname !== '/signal' || !savedRooms.has(id)) return socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
    if (!rooms.has(id)) {
      if (rooms.size >= 100) return socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
      rooms.set(id, { peers: new Set(), created: Date.now() });
    }
    const room = rooms.get(id);
    if (!room) return socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
    if (room.peers.size >= maxParticipants) return socket.end('HTTP/1.1 409 Conflict\r\nConnection: close\r\n\r\n');
    wss.handleUpgrade(req, socket, head, ws => {
      // Capacity must be checked again after the asynchronous upgrade handshake.
      if (room.peers.size >= maxParticipants) return ws.close(1008, 'Комната заполнена');
      ws.alive = true;
      ws.id = randomBytes(9).toString('base64url');
      const existing = [...room.peers];
      room.peers.add(ws);
      ws.on('pong', () => { ws.alive = true; });
      send(ws, { type: 'joined', id: ws.id, maxParticipants });
      for (const peer of existing) {
        send(peer, { type: 'ready', peerId: ws.id, initiator: true });
        send(ws, { type: 'ready', peerId: peer.id, initiator: false });
      }
      let windowStart = Date.now(), messages = 0;
      ws.on('message', data => {
        if (Date.now() - windowStart > 1000) { windowStart = Date.now(); messages = 0; }
        if (++messages > 600) return ws.close(1008, 'Too many messages');
        try {
          const msg = JSON.parse(data.toString());
          if (!['offer', 'answer', 'candidate', 'profile', 'media'].includes(msg.type)) return;
          if (['offer', 'answer', 'candidate'].includes(msg.type) && typeof msg.to !== 'string') return;
          for (const peer of room.peers) {
            if (peer !== ws && (!msg.to || msg.to === peer.id)) send(peer, { ...msg, from: ws.id, to: peer.id });
          }
        } catch { ws.close(1007, 'Invalid JSON'); }
      });
      ws.on('error', () => {});
      ws.on('close', () => {
        room.peers.delete(ws);
        for (const peer of room.peers) send(peer, { type: 'peer-left', peerId: ws.id });
        room.created = Date.now();
      });
    });
  });
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false; ws.ping();
    }
    for (const [id, room] of rooms) if (!room.peers.size && Date.now() - room.created > 60 * 60 * 1000) rooms.delete(id);
  }, 30000);
  heartbeat.unref();
  server.on('close', () => clearInterval(heartbeat));
  return { server, setPublicUrl(url) { publicUrl = url; }, async close() { for (const ws of wss.clients) ws.terminate(); wss.close(); await new Promise(resolve => server.close(resolve)); } };
}
function send(ws, data) { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data)); }
function json(res, status, data) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(data)); }
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { server } = createApp();
  server.listen(Number(process.env.PORT) || 3001, process.env.HOST || '127.0.0.1', () => console.log(`\n  connect → http://localhost:${server.address().port}\n  Для ссылки другу: npm run share\n`));
}
