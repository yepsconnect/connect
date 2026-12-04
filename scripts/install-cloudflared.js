import { mkdir, writeFile, chmod, mkdtemp, rm, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const targets = { 'darwin-arm64': 'cloudflared-darwin-arm64.tgz', 'darwin-x64': 'cloudflared-darwin-amd64.tgz', 'linux-arm64': 'cloudflared-linux-arm64', 'linux-x64': 'cloudflared-linux-amd64', 'win32-x64': 'cloudflared-windows-amd64.exe' };
const assetName = targets[`${process.platform}-${process.arch}`];
if (!assetName) throw new Error('Для этой платформы установите cloudflared по инструкции https://developers.cloudflare.com/tunnel/downloads/');
async function request(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'telemost-installer', Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error(`Ошибка загрузки: HTTP ${response.status}`);
  return response;
}
const release = await (await request('https://api.github.com/repos/cloudflare/cloudflared/releases/latest')).json();
const asset = release.assets.find(item => item.name === assetName);
if (!asset || !asset.browser_download_url.startsWith('https://github.com/cloudflare/cloudflared/releases/download/')) throw new Error('Не найден официальный выпуск cloudflared');
const checksum = asset.digest?.replace(/^sha256:/, '') || release.body?.match(new RegExp(`${assetName.replaceAll('.', '\\.')}:[ \\t]*([a-f0-9]{64})`))?.[1];
if (!checksum || !/^[a-f0-9]{64}$/.test(checksum)) throw new Error('Не найдена контрольная сумма SHA256 выпуска');
console.log(`Загрузка cloudflared ${release.tag_name} (${process.platform}/${process.arch})…`);
const buffer = Buffer.from(await (await request(asset.browser_download_url)).arrayBuffer());
if (createHash('sha256').update(buffer).digest('hex') !== checksum) throw new Error('Контрольная сумма cloudflared не совпадает. Установка отменена.');
const binDir = fileURLToPath(new URL('../.bin/', import.meta.url));
await mkdir(binDir, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'telemost-cloudflared-'));
try {
  const archive = join(temporary, assetName);
  await writeFile(archive, buffer);
  const executableName = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared';
  let executable = archive;
  if (assetName.endsWith('.tgz')) {
    execFileSync('tar', ['-xzf', archive, '-C', temporary, 'cloudflared']);
    executable = join(temporary, 'cloudflared');
  }
  await chmod(executable, 0o755);
  const installed = join(binDir, executableName);
  await copyFile(executable, installed);
  await chmod(installed, 0o755);
  console.log(execFileSync(join(binDir, executableName), ['--version'], { encoding: 'utf8' }).trim());
  console.log('Установлено в .bin/. Для запуска: npm run share');
} finally { await rm(temporary, { recursive: true, force: true }); }
