// Local browser regression harness: production UI/signaling, synthetic camera and audio only.
import { readFile } from 'node:fs/promises';
import { createApp } from '../../server.js';
const app = createApp({ iceServers: [] });
const handler = app.server.listeners('request')[0];
app.server.removeListener('request', handler);
app.server.on('request', async (req, res) => {
  if (req.url === '/' || req.url === '/?listen') {
    const html = await readFile(new URL('../../public/index.html', import.meta.url), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(html.replace('<script src="/entrance.js">', '<script src="/test-media.js"></script><script src="/entrance.js">'));
  }
  if (req.url === '/test-media.js') {
    let source = await readFile(new URL('./media-fixture.js', import.meta.url), 'utf8');
    if (req.headers.referer?.includes('?listen')) source += '\nObject.defineProperty(navigator.mediaDevices, "getUserMedia", {value: async () => { throw new DOMException("Test without devices", "NotAllowedError"); }});';
    res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(source);
  }
  return handler(req, res);
});
app.server.listen(3002, '127.0.0.1', () => console.log('Synthetic WebRTC regression harness: http://127.0.0.1:3002'));
process.on('SIGINT', async () => { await app.close(); process.exit(); });
