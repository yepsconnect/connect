import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server.js';
const port = Number(process.env.PORT) || 3001;
const app = createApp();
app.server.on('error', error => { console.error(`Не удалось запустить сервер: ${error.message}`); process.exitCode = 1; });
app.server.listen(port, '127.0.0.1', () => {
  console.log(`\n  connect → http://localhost:${port}\n  Открываем Cloudflare Tunnel…\n`);
  const localBinary = fileURLToPath(new URL(`../.bin/cloudflared${process.platform === 'win32' ? '.exe' : ''}`, import.meta.url));
  const binary = existsSync(localBinary) ? localBinary : 'cloudflared';
  const tunnel = spawn(binary, ['tunnel', '--url', `http://127.0.0.1:${port}`], { stdio: ['ignore', 'pipe', 'pipe'] });
  let found = false, buffer = '';
  function log(chunk) {
    buffer = (buffer + chunk.toString()).slice(-16000);
    const url = buffer.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (url && !found) {
      found = true; app.setPublicUrl(url[0]);
      console.log(`  Ваша публичная ссылка: ${url[0]}\n  Откройте приложение, создайте звонок и скопируйте приглашение.\n  Держите это окно открытым до конца разговора.\n`);
    }
  }
  tunnel.stdout.on('data', log); tunnel.stderr.on('data', log);
  tunnel.on('error', async error => {
    console.error(error.code === 'ENOENT' ? 'Не установлен cloudflared. Выполните: npm run tunnel:install\nПосле установки повторите npm run share.' : error.message);
    await app.close(); process.exitCode = 1;
  });
  tunnel.on('exit', async code => {
    if (code !== 0 && code !== null) { console.error(`Туннель завершился (${code}).\n${buffer}`); process.exitCode = 1; }
    await app.close();
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { tunnel.kill('SIGTERM'); app.close(); });
});
