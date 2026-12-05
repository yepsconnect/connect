import { videoProfile, qualityChoices, resolutionChoices } from '/video-settings.js';
const $ = id => document.getElementById(id);
const paths = {
  connect: '<circle cx="9" cy="12" r="6"/><circle cx="16" cy="12" r="6"/>',
  volume: '<path d="M4 9h4l5-4v14l-5-4H4zM17 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  'volume-off': '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6m0-6-5 6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  chat: '<path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2z"/><path d="M7 9h10M7 13h7"/>',
  video: '<rect x="3" y="6" width="12" height="12" rx="3"/><path d="m15 10 6-4v12l-6-4z"/>',
  'video-off': '<path d="m3 3 18 18M10 6h2a3 3 0 0 1 3 3v1l6-4v12l-6-4M6 6a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',
  'mic-off': '<path d="m3 3 18 18M9 9v3a3 3 0 0 0 5 2M9 5a3 3 0 0 1 6 0v5M5 10v2a7 7 0 0 0 12 5m2-5v-2M12 19v3m-4 0h8"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',
  link: '<path d="m10 13 4-4M8 15l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 3 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 1)"/>',
  screen: '<rect x="2" y="3" width="20" height="14" rx="3"/><path d="M8 21h8m-4-4v4m-3-12 3-3 3 3m-3-3v7"/>',
  fit: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 3v18M16 3v18"/>',
  pip: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><rect x="12" y="12" width="7" height="5" rx="1"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',
  phone: '<path d="M3 10c5-5 13-5 18 0l1 5a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-3a13 13 0 0 0-8 0v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>',
  hangup: '<path transform="translate(12 12) rotate(135) scale(.78) translate(-12 -12)" d="M13.83 16.57a1 1 0 0 0 1.21-.3l.36-.47A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.47.35a1 1 0 0 0-.29 1.23 14 14 0 0 0 6.39 6.39"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m10 3-.7 3-2.5 1-2.7-.9-2 3.8 2.2 2.1v2.8L2 17l2 3.8 2.8-.9 2.5 1 .7 3h4l.7-3 2.5-1 2.8.9 2-3.8-2.2-2.2V12L22 9.9 20 6l-2.8.9-2.5-1L14 3z" transform="translate(1 0) scale(.92)"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>'
};
function icon(name) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.video}</svg>`; }
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
const lowPower = navigator.userAgentData?.mobile === true || matchMedia('(pointer: coarse)').matches || matchMedia('(max-width: 820px)').matches;
const videoPreferences = { quality:'auto', resolution:'auto' };
try {
  const saved = JSON.parse(localStorage.getItem('connect-video-settings') || '{}');
  if (qualityChoices.includes(saved.quality)) videoPreferences.quality = saved.quality;
  if (resolutionChoices.includes(saved.resolution)) videoPreferences.resolution = saved.resolution;
} catch {}
function currentVideoProfile(extra = {}) { return videoProfile({...videoPreferences,lowPower,group:peers.size>1,...extra}); }
function cameraConstraints() {
  const profile = currentVideoProfile();
  return { width:{ideal:profile.width,max:profile.width}, height:{ideal:profile.height,max:profile.width}, frameRate:{ideal:profile.frameRate,max:profile.frameRate}, facingMode:'user' };
}
let config, socket, room, shareStream, startedAt, timerInterval, toastTimeout;
let stream = new MediaStream();
const peers = new Map();
let inCall = false, acquiring = false, micOn = true, cameraOn = true, callGeneration = 0;
let expanded = false;
let fullscreenOperation = 0;
let chatOpen = false, unreadChat = 0;
const chatIdentity = crypto.randomUUID();
const chatMessages = [], seenChat = new Set();
let chatRoom;
function routeRoom() { return location.pathname.match(/^\/room\/([\w-]{24})\/?$/)?.[1] || null; }
let inviteRoom = routeRoom();
const legacyRoom = new URLSearchParams(location.hash.slice(1)).get('room');
if (!inviteRoom && /^[\w-]{24}$/.test(legacyRoom || '')) {
  inviteRoom = legacyRoom;
  history.replaceState(null, '', `/room/${inviteRoom}`);
}
// Installed PWAs always launch at start_url "/", so reopen the last room instead.
const lastRoomKey = 'connect-last-room';
function rememberRoom(id) {
  try { if (id) localStorage.setItem(lastRoomKey, id); } catch {}
  document.querySelector('link[rel="manifest"]')?.setAttribute('href', id ? `/manifest.webmanifest?room=${id}` : '/manifest.webmanifest');
}
let routeGeneration = 0;
function navigate(path) {
  if (location.pathname !== path) history.pushState(null, '', path);
  renderRoute();
}
function renderRoute() {
  routeGeneration++;
  if (inCall) endCall();
  inviteRoom = routeRoom(); room = inviteRoom; rememberRoom(inviteRoom);
  document.documentElement.classList.toggle('route-room', !!inviteRoom);
  $('lobby').hidden = false; $('call').hidden = true; $('ended').hidden = true;
  $('invite-fallback').hidden = true;
  $('lobby-error').hidden = true;
  $('waiting-description').textContent = 'Отправьте приглашение друзьям.';
  $('start-label').textContent = inviteRoom ? 'Присоединиться к звонку' : 'Создать звонок';
  $('setup-label').lastChild.textContent = inviteRoom ? ' Вас пригласили' : ' Готовы к разговору';
  $('setup-title').textContent = inviteRoom ? 'Войти в комнату' : 'Новый звонок';
  $('setup-description').textContent = inviteRoom ? 'Проверьте камеру и микрофон перед входом.' : 'Приглашение скопируется сразу после создания комнаты.';
  $('setup-note').lastElementChild.textContent = inviteRoom ? 'Повторный вход по той же ссылке' : 'Вход по приглашению';
  renderMedia();
}
window.addEventListener('popstate', renderRoute);
window.addEventListener('pageshow',event=>{ if(event.persisted) renderRoute(); });
document.querySelector('.brand').addEventListener('click', event => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault(); navigate('/');
});
try { $('name').value = localStorage.getItem('connect-name') || localStorage.getItem('telemost-name') || ''; } catch {}
function updateName() {
  const name = $('name').value.trim();
  $('preview-name').textContent = name ? `· ${name}` : '';
  $('local-name-text').textContent = name ? `${name} · вы` : 'Вы';
  $('preview-avatar').textContent = $('local-avatar').textContent = (name || 'Вы')[0].toUpperCase();
  try { localStorage.setItem('connect-name', name); } catch {}
}
updateName(); $('name').addEventListener('input', updateName);
$('name').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('start').disabled) $('start').click(); });
function toast(message) { clearTimeout(toastTimeout); $('toast').textContent = message; $('toast').hidden = false; toastTimeout = setTimeout(() => { $('toast').hidden = true; }, 5500); }
function setStatus(text, connected = false) { $('connection-text').textContent = text; $('connection').classList.toggle('connected', connected); }
function send(data) { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data)); }
function mediaMessage(to) { send({ type: 'media', ...(to ? { to } : {}), camera: cameraOn && stream.getVideoTracks().some(t => t.readyState === 'live'), mic: micOn && stream.getAudioTracks().some(t => t.readyState === 'live'), screen: !!shareStream }); }
function liveTrack(kind) { return (kind === 'video' && shareStream ? shareStream : stream).getTracks().find(t => t.kind === kind && t.readyState === 'live') || null; }
function renderMedia() {
  const video = cameraOn && stream.getVideoTracks().some(t => t.readyState === 'live');
  $('preview').classList.toggle('has-video', video);
  $('ambient').hidden = video || inCall;
  if (video || inCall) $('ambient').__fx?.pause();
  else if (!document.querySelector('.ambient .loop-pause.is-paused')) $('ambient').__fx?.resume();
  $('local-video').srcObject = inCall ? shareStream || stream : null;
  const tile = document.querySelector('.local-tile');
  tile.classList.toggle('has-video', video || !!shareStream); tile.classList.toggle('is-sharing', !!shareStream);
  $('local-avatar').hidden = video || !!shareStream;
  $('preview-video').srcObject = inCall ? null : stream;
  $('preview-message').textContent = stream.getTracks().length ? 'Камера выключена' : 'Камера ещё не включена';
  $('preview-enable').hidden = stream.getTracks().length > 0;
  for (const [kind, ids] of [['audio', ['mic', 'preview-mic']], ['video', ['camera', 'preview-camera']]]) {
    const on = kind === 'audio' ? micOn && stream.getAudioTracks().some(t => t.readyState === 'live') : video;
    for (const id of ids) {
      const button = $(id), label = kind === 'audio' ? 'микрофон' : 'камеру';
      button.innerHTML = icon(kind === 'audio' ? on ? 'mic' : 'mic-off' : on ? 'video' : 'video-off');
      button.classList.toggle('off', !on); button.setAttribute('aria-label', `${on ? 'Выключить' : 'Включить'} ${label}`); button.setAttribute('aria-pressed', String(on));
    }
  }
  $('local-muted').hidden = micOn && stream.getAudioTracks().some(t => t.readyState === 'live');
  renderMediaSession();
  $('screen').classList.toggle('active', !!shareStream); $('screen').setAttribute('aria-pressed', String(!!shareStream));
  $('screen').setAttribute('aria-label', shareStream ? 'Остановить показ экрана' : 'Показать экран');
}
function mediaError(error) {
  return ({NotAllowedError:'Разрешите камеру и микрофон в настройках браузера. Пока можно подключиться без них.',NotFoundError:'Камера или микрофон не найдены. Можно подключиться без них.',NotReadableError:'Камера или микрофон заняты другим приложением.'})[error.name] || 'Не удалось включить устройства. Проверьте настройки браузера.';
}
async function acquireMedia() {
  if (acquiring || stream.getTracks().some(t => t.readyState === 'live')) return;
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Для камеры нужен HTTPS или localhost.');
  acquiring = true;
  try {
    try { stream = await navigator.mediaDevices.getUserMedia({ audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:cameraConstraints() }); }
    catch (e) {
      if (!['NotFoundError','NotReadableError','OverconstrainedError'].includes(e.name)) throw e;
      stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
      toast('Камера недоступна. Вы подключитесь с микрофоном.');
    }
    stream.getAudioTracks().forEach(t => { t.enabled = micOn; });
    stream.getVideoTracks().forEach(t => { t.enabled = cameraOn; t.contentHint = 'motion'; });
    renderMedia();
  } finally { acquiring = false; }
}
$('preview-enable').onclick = async () => { $('preview-enable').disabled = true; try { await acquireMedia(); } catch(e) { toast(mediaError(e)); } finally { $('preview-enable').disabled = false; } };
async function replaceOutgoing(kind, track) {
  const results = await Promise.allSettled([...peers.values()].map(async peer => {
    const sender = peer.pc.getTransceivers().find(t => t.receiver.track.kind === kind)?.sender;
    if (sender) await sender.replaceTrack(track);
  }));
  if (results.some(r => r.status === 'rejected')) toast('Для одного из участников не удалось обновить видео. Переподключитесь к комнате.');
}
async function toggle(kind) {
  if (acquiring) return;
  const track = stream.getTracks().find(t => t.kind === kind && t.readyState === 'live');
  if (track && kind === 'video') {
    cameraOn = false; stream.removeTrack(track); track.stop();
    if (!shareStream) await replaceOutgoing('video', null);
  }
  else if (track) { if (kind === 'audio') micOn = !micOn; else cameraOn = !cameraOn; track.enabled = kind === 'audio' ? micOn : cameraOn; }
  else {
    try {
      const next = await navigator.mediaDevices.getUserMedia({audio:kind === 'audio',video:kind === 'video' ? cameraConstraints() : false});
      const added = next.getTracks()[0]; stream.addTrack(added);
      if (kind === 'audio') micOn = true; else { cameraOn = true; added.contentHint = 'motion'; }
      if (!(kind === 'video' && shareStream)) await replaceOutgoing(kind, added);
      await tuneSenders();
    } catch(e) { toast(mediaError(e)); return; }
  }
  renderMedia(); mediaMessage();
}
for (const id of ['mic','preview-mic']) $(id).onclick = () => toggle('audio');
for (const id of ['camera','preview-camera']) $(id).onclick = () => toggle('video');
async function loadConfig() { const response = await fetch('/api/config'); if (!response.ok) throw new Error('Сервер недоступен.'); return response.json(); }
function inviteUrl() { return `${(config.publicUrl || location.origin).replace(/\/$/,'')}/room/${room}`; }
async function writeInvitation(url) {
  try { await navigator.clipboard.writeText(url); return true; }
  catch {
    // Older browsers may support copy only through a selection.
    const field = document.createElement('textarea'); field.value = url; field.className = 'clipboard-helper'; field.setAttribute('aria-hidden','true'); document.body.append(field); field.select();
    let copied = false; try { copied = document.execCommand('copy'); } catch {} field.remove(); return copied;
  }
}
function showInvitation(url) {
  $('invite-link').value = url; $('invite-fallback').hidden = false;
  if (!$('call-settings').open) $('call-settings').showModal();
  $('invite-link').focus(); $('invite-link').select(); toast('Автокопирование недоступно. Скопируйте выделенную ссылку.');
}
$('start').onclick = async () => {
  if ($('start').disabled) return;
  if (acquiring) return toast('Дождитесь доступа к устройствам.');
  $('start').disabled = true; $('lobby-error').hidden = true;
  const navigation = routeGeneration, joiningRoom = inviteRoom;
  let fulfillCopy, eagerCopy;
  // Safari requires clipboard.write to start inside the click, before network/media awaits.
  if (!inviteRoom && navigator.clipboard?.write && window.ClipboardItem) {
    const invitation = new Promise(resolve => { fulfillCopy = resolve; });
    try { eagerCopy = navigator.clipboard.write([new ClipboardItem({'text/plain':invitation})]).then(()=>true,()=>false); } catch { eagerCopy = null; }
  }
  try {
    config = await loadConfig();
    if (config.protocol !== 2) throw new Error('Сервер обновляется для групповых звонков. Попробуйте чуть позже.');
    $('room-limit').textContent = `До ${config.maxParticipants} участников`;
    if (!stream.getTracks().length) { try { await acquireMedia(); } catch(e) { toast(mediaError(e)); } }
    if (navigation !== routeGeneration) { stream.getTracks().forEach(t=>t.stop()); stream = new MediaStream(); renderMedia(); return; }
    if (joiningRoom) room = joiningRoom;
    else {
      const response = await fetch('/api/rooms',{method:'POST'});
      if (!response.ok) throw new Error('Не удалось создать комнату.');
      const created = (await response.json()).id;
      if (navigation !== routeGeneration) return;
      room = created; history.pushState(null, '', `/room/${room}`); inviteRoom = room; rememberRoom(room);
    }
    const url = inviteUrl(); fulfillCopy?.(new Blob([url],{type:'text/plain'}));
    join();
    if (!joiningRoom) {
      const generation = callGeneration;
      const copied = eagerCopy ? await eagerCopy : await writeInvitation(url);
      if (!inCall || generation !== callGeneration) return;
      if (copied) { toast('Приглашение скопировано. Отправьте его друзьям.'); $('waiting-description').textContent = 'Приглашение уже в буфере обмена. Отправьте его друзьям.'; }
      else showInvitation(url);
    }
  } catch(e) { fulfillCopy?.(new Blob([''],{type:'text/plain'})); if(navigation === routeGeneration) { $('lobby-error').textContent = e.message; $('lobby-error').hidden = false; } }
  finally { fulfillCopy?.(new Blob([''],{type:'text/plain'})); $('start').disabled = false; }
};
function join() {
  if (chatRoom !== room) {
    chatMessages.length = 0; seenChat.clear(); unreadChat = 0;
    $('chat-messages').replaceChildren(); $('chat-empty').hidden = false; $('chat-unread').hidden = true;
    $('chat-input').value = ''; $('chat-error').hidden = true;
    chatRoom = room;
  }
  inCall = true; document.body.classList.add('in-call'); const generation = ++callGeneration;
  setupMediaSession();
  $('lobby').hidden = true; $('ended').hidden = true; $('call').hidden = false;
  startedAt = Date.now(); updateTimer(); clearInterval(timerInterval); timerInterval = setInterval(updateTimer,1000);
  renderMedia(); renderRoom();
  $('call-title').setAttribute('tabindex','-1'); $('call-title').focus(); setStatus('Подключение');
  socket = new WebSocket(`${location.protocol === 'https:'?'wss:':'ws:'}//${location.host}/signal?room=${encodeURIComponent(room)}`);
  socket.onmessage = event => {
    let msg; try { msg = JSON.parse(event.data); } catch { return; }
    if (!inCall || generation !== callGeneration) return;
    const key = msg.peerId || msg.from;
    if (msg.type === 'joined') { setStatus('Ожидание'); renderRoom(); return; }
    if (msg.type === 'peer-left') { removePeer(msg.peerId); return; }
    let peer = peers.get(key);
    if (msg.type === 'ready') { if (peer) return; peer = makePeer(key,msg.initiator); }
    if (!peer) return;
    peer.queue = peer.queue.then(async () => { if (peers.get(key) === peer && inCall && generation === callGeneration) await onPeerSignal(peer,msg); }).catch(e => { console.error(e); peer.hint.textContent = 'Ошибка соединения. Перезайдите в комнату.'; });
  };
  socket.onerror = () => {};
  socket.onclose = () => { if (inCall && generation === callGeneration) endCall('Сервер отключён, комната заполнена или приглашение устарело.'); };
}
function createTile(peer) {
  const tile = document.createElement('article'); tile.className = 'peer-tile'; tile.dataset.peerId = peer.id;
  tile.innerHTML = '<video autoplay playsinline autopictureinpicture></video><div class="peer-placeholder"><span class="peer-avatar"></span><span class="peer-hint">Подключаемся…</span></div><span class="peer-name"></span><button class="btn btn--secondary peer-menu-toggle" aria-expanded="false"></button><div class="peer-controls" hidden><button class="btn btn--secondary peer-control peer-audio"></button><button class="btn btn--secondary peer-control peer-video"></button><button class="btn btn--secondary peer-control peer-fit"></button><button class="btn btn--secondary peer-control peer-pip" hidden></button></div>';
  peer.tile = tile; peer.video = tile.querySelector('video'); peer.hint = tile.querySelector('.peer-hint');
  peer.video.controls = false; peer.video.setAttribute('aria-label','Видео участника'); peer.video.srcObject = peer.remoteStream;
  const menu = tile.querySelector('.peer-controls'), toggle = tile.querySelector('.peer-menu-toggle');
  menu.id = `peer-options-${peer.id}`; toggle.setAttribute('aria-controls',menu.id); toggle.innerHTML = icon('more');
  toggle.onclick = () => {
    const opening = menu.hidden; closePeerMenus();
    menu.hidden = !opening; toggle.setAttribute('aria-expanded',String(opening));
    if (opening) { placePeerMenu(menu, toggle); if (matchMedia('(pointer: fine)').matches) menu.querySelector('button').focus({preventScroll:true}); }
  };
  tile.querySelector('.peer-audio').onclick = () => { peer.localMuted = !peer.localMuted; peer.video.muted = peer.localMuted; if (!peer.localMuted) playPeer(peer); renderPeer(peer); closePeerMenus(); };
  tile.querySelector('.peer-video').onclick = () => {
    peer.localHidden = !peer.localHidden; peer.remoteStream.getVideoTracks().forEach(t => { t.enabled = !peer.localHidden; }); renderPeer(peer); closePeerMenus();
  };
  tile.querySelector('.peer-fit').onclick = () => { peer.cover = !peer.cover; renderPeer(peer); closePeerMenus(); };
  // Picture-in-picture keeps the other person's video (and its audio) in a floating window over other apps.
  const pip = tile.querySelector('.peer-pip');
  pip.hidden = !pipSupported(peer.video);
  pip.onclick = async () => {
    closePeerMenus();
    try { await togglePip(peer.video); } catch { toast('Не удалось открыть видео в отдельном окне.'); }
  };
  for (const event of ['enterpictureinpicture','leavepictureinpicture','webkitpresentationmodechanged','loadedmetadata']) peer.video.addEventListener(event, () => renderPeer(peer));
  $('participants').append(tile); renderPeer(peer);
}
// WebKit answers for the element itself: on iPhone a call video reports no PiP support even though the
// standard API exists (it then fails with NotSupportedError), so WebKit's answer wins where it is present.
function pipSupported(video) {
  if (typeof video.webkitSupportsPresentationMode === 'function') return video.webkitSupportsPresentationMode('picture-in-picture');
  return !!document.pictureInPictureEnabled && typeof video.requestPictureInPicture === 'function' && !video.disablePictureInPicture;
}
function renderPipButton() {
  $('pip').hidden = canShareScreen || ![...peers.values()].some(p => pipSupported(p.video));
}
function inPip(video) { return document.pictureInPictureElement === video || video.webkitPresentationMode === 'picture-in-picture'; }
async function togglePip(video) {
  if (inPip(video)) {
    if (document.pictureInPictureElement === video) await document.exitPictureInPicture();
    else video.webkitSetPresentationMode('inline');
    return;
  }
  // WebKit's own call is synchronous, so it keeps the tap that iOS requires; the standard API is the fallback.
  if (video.webkitSupportsPresentationMode?.('picture-in-picture')) {
    video.webkitSetPresentationMode('picture-in-picture');
    await new Promise(resolve => setTimeout(resolve, 400));
    if (inPip(video)) return;
  }
  if (typeof video.requestPictureInPicture === 'function' && document.pictureInPictureEnabled) await video.requestPictureInPicture();
  else throw new Error(video.webkitSupportsPresentationMode ? 'webkit presentation mode did not switch' : 'picture-in-picture is not available');
}
// Automatic picture-in-picture. Chrome offers it to calls through the Media Session API when you switch
// tab or app (its PiP window then also gets mic, camera and hang-up buttons); Safari may start it by itself
// for the large playing video, which is why remote videos carry autopictureinpicture.
function pipCandidate() {
  const live = [...peers.values()].filter(p => p.pc.connectionState === 'connected' && !p.localHidden);
  return live.find(p => p.screen) || live.find(p => p.camera) || live[0];
}
function setupMediaSession() {
  const session = navigator.mediaSession; if (!session) return;
  const handlers = {
    enterpictureinpicture: async () => { const peer = pipCandidate(); if (peer && !inPip(peer.video)) await togglePip(peer.video).catch(() => {}); },
    togglemicrophone: () => toggle('audio'),
    togglecamera: () => toggle('video'),
    hangup: () => endCall(),
  };
  for (const [action, handler] of Object.entries(handlers)) { try { session.setActionHandler(action, inCall ? handler : null); } catch {} }
  try { session.metadata = inCall && typeof MediaMetadata === 'function' ? new MediaMetadata({ title: 'Звонок connect' }) : null; } catch {}
  renderMediaSession();
}
function renderMediaSession() {
  const session = navigator.mediaSession; if (!session || !inCall) return;
  try { session.setMicrophoneActive?.(micOn && stream.getAudioTracks().some(t => t.readyState === 'live')); } catch {}
  try { session.setCameraActive?.(cameraOn && stream.getVideoTracks().some(t => t.readyState === 'live')); } catch {}
}
// The menu lives in a fixed layer so a small video tile cannot clip it.
function placePeerMenu(menu, toggle) {
  const r = toggle.getBoundingClientRect(), gap = 8, margin = 12;
  const below = innerHeight - r.bottom - gap - margin, above = r.top - gap - margin;
  const up = below < Math.min(menu.scrollHeight, 220) && above > below;
  Object.assign(menu.style, { position: 'fixed', left: 'auto', right: `${Math.max(margin, innerWidth - r.right)}px`,
    top: up ? 'auto' : `${r.bottom + gap}px`, bottom: up ? `${innerHeight - r.top + gap}px` : 'auto',
    maxHeight: `${Math.max(120, up ? above : below)}px`, overflowY: 'auto' });
}
addEventListener('resize', () => closePeerMenus());
function renderPeer(peer) {
  const showVideo = !peer.localHidden && (peer.camera || peer.screen) && peer.remoteStream.getVideoTracks().some(t => !t.muted && t.readyState === 'live');
  peer.tile.classList.toggle('has-video',showVideo); peer.tile.classList.toggle('is-sharing',peer.screen);
  peer.tile.querySelector('.peer-name').textContent = peer.name;
  peer.tile.querySelector('.peer-avatar').textContent = peer.name[0].toUpperCase();
  peer.video.setAttribute('aria-label',`Видео: ${peer.name}`);
  if (peer.pc.connectionState === 'connected') peer.hint.textContent = peer.localHidden ? 'Видео скрыто у вас' : peer.camera || peer.screen ? 'Ожидаем видео…' : 'Камера выключена';
  const audio = peer.tile.querySelector('.peer-audio'), video = peer.tile.querySelector('.peer-video'), fit = peer.tile.querySelector('.peer-fit');
  audio.innerHTML = icon(peer.localMuted?'volume-off':'volume') + `<span>${peer.localMuted?'Включить':'Выключить'} звук у себя</span>`; audio.classList.toggle('off',peer.localMuted); audio.setAttribute('aria-pressed',String(peer.localMuted));
  audio.setAttribute('aria-label',`${peer.localMuted?'Включить':'Выключить'} звук ${peer.name} для себя`); audio.title = `${peer.localMuted?'Включить':'Выключить'} звук для себя`;
  video.innerHTML = icon(peer.localHidden?'video-off':'video') + `<span>${peer.localHidden?'Показать':'Скрыть'} видео у себя</span>`; video.classList.toggle('off',peer.localHidden); video.setAttribute('aria-pressed',String(peer.localHidden));
  video.setAttribute('aria-label',`${peer.localHidden?'Показать':'Скрыть'} видео ${peer.name} для себя`); video.title = `${peer.localHidden?'Показать':'Скрыть'} видео для себя`;
  peer.tile.classList.toggle('video-cover',!!peer.cover);
  const fitLabel = peer.cover ? 'Вписать видео целиком' : 'Заполнить окно видео';
  fit.innerHTML = icon('fit') + `<span>${fitLabel}</span>`; fit.setAttribute('aria-label',`${fitLabel}: ${peer.name}`); fit.setAttribute('aria-pressed',String(!!peer.cover));
  renderPipButton();
  const pip = peer.tile.querySelector('.peer-pip'), pipLabel = inPip(peer.video) ? 'Вернуть видео в окно звонка' : 'Картинка в картинке';
  pip.hidden = !pipSupported(peer.video); pip.innerHTML = icon('pip') + `<span>${pipLabel}</span>`; pip.setAttribute('aria-label',`${pipLabel}: ${peer.name}`); pip.setAttribute('aria-pressed',String(inPip(peer.video)));
  peer.tile.querySelector('.peer-menu-toggle').setAttribute('aria-label',`Настройки участника ${peer.name}`);
}
function closePeerMenus() {
  for (const peer of peers.values()) { peer.tile.querySelector('.peer-controls').hidden = true; peer.tile.querySelector('.peer-menu-toggle').setAttribute('aria-expanded','false'); }
}
document.addEventListener('pointerdown', e => { if (!e.target.closest('.peer-controls, .peer-menu-toggle')) closePeerMenus(); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || $('call-settings').open) return;
  const menu = [...peers.values()].find(p => !p.tile.querySelector('.peer-controls').hidden);
  if (menu) { closePeerMenus(); menu.tile.querySelector('.peer-menu-toggle').focus(); e.stopImmediatePropagation(); }
  else if (chatOpen) { setChatOpen(false); e.stopImmediatePropagation(); }
});
function renderRoom() {
  const connected = [...peers.values()].filter(p => p.pc.connectionState === 'connected').length;
  $('waiting').hidden = peers.size > 0; $('participants').hidden = peers.size === 0;
  $('participant-count').textContent = `${peers.size+1} из ${config?.maxParticipants || 6} участников`;
  $('call-title').textContent = 'Комната';
  setStatus(peers.size ? connected ? 'На связи' : 'Соединяемся' : 'Ожидание',connected > 0);
  // The own video always stays a floating thumbnail; only the other participants share the grid.
  $('stage').classList.toggle('is-group',peers.size > 1); $('participants').dataset.count = String(peers.size);
  renderChatStatus(); renderPipButton();
}
function makePeer(id,offerer) {
  const peer = {id,pc:new RTCPeerConnection({iceServers:config.iceServers}),queue:Promise.resolve(),candidates:[],remoteStream:new MediaStream(),name:'Участник',camera:true,screen:false,localMuted:false,localHidden:false};
  peers.set(id,peer); createTile(peer);
  if (offerer) for (const kind of ['audio','video']) peer.pc.addTransceiver(liveTrack(kind) || kind,{direction:'sendrecv',streams:[stream]});
  peer.pc.ondatachannel = event => {
    if (event.channel.label === 'connect-chat') attachChatChannel(peer,event.channel);
    else event.channel.close();
  };
  if (offerer) attachChatChannel(peer,peer.pc.createDataChannel('connect-chat',{ordered:true}));
  peer.pc.onicecandidate = event => { if(event.candidate) send({type:'candidate',to:id,candidate:event.candidate}); };
  peer.pc.ontrack = event => {
    if (peers.get(id) !== peer) return;
    if (!peer.remoteStream.getTracks().includes(event.track)) peer.remoteStream.addTrack(event.track);
    if (event.track.kind === 'video') event.track.enabled = !peer.localHidden;
    event.track.onunmute = () => renderPeer(peer); event.track.onmute = () => renderPeer(peer);
    renderPeer(peer); playPeer(peer);
  };
  peer.pc.onconnectionstatechange = () => {
    if (peers.get(id) !== peer) return;
    if (peer.pc.connectionState === 'connected') { renderPeer(peer); tuneSenders(); }
    if (peer.pc.connectionState === 'failed') peer.hint.textContent = 'Нет связи. Проверьте сеть или TURN.';
    if (peer.pc.connectionState === 'disconnected') peer.hint.textContent = 'Восстанавливаем связь…';
    renderRoom();
  };
  renderRoom(); tuneSenders(); return peer;
}
function playPeer(peer) {
  if (peer.localMuted) return;
  peer.video.play().catch(error => {
    if(error.name === 'NotAllowedError') { peer.localMuted = true; peer.video.muted = true; peer.video.play().catch(()=>{}); renderPeer(peer); }
  });
}
// Retry blocked autoplay on a normal interaction, without a separate "enable sound" button.
document.addEventListener('pointerdown',() => { for(const peer of peers.values()) if(!peer.localMuted) playPeer(peer); });
async function onPeerSignal(peer,msg) {
  const pc = peer.pc;
  if (msg.type === 'ready') {
    send({type:'profile',to:peer.id,name:$('name').value.trim().slice(0,40) || 'Участник',lowPower}); mediaMessage(peer.id);
    if(msg.initiator) { await pc.setLocalDescription(await pc.createOffer()); send({type:'offer',to:peer.id,description:pc.localDescription}); }
  } else if(msg.type === 'offer') {
    await pc.setRemoteDescription(msg.description);
    for(const transceiver of pc.getTransceivers()) { transceiver.direction='sendrecv'; transceiver.sender.setStreams(stream); await transceiver.sender.replaceTrack(liveTrack(transceiver.receiver.track.kind)); }
    for(const c of peer.candidates) await pc.addIceCandidate(c); peer.candidates=[];
    await pc.setLocalDescription(await pc.createAnswer()); send({type:'answer',to:peer.id,description:pc.localDescription}); await tuneSenders();
  } else if(msg.type === 'answer') { await pc.setRemoteDescription(msg.description); for(const c of peer.candidates) await pc.addIceCandidate(c); peer.candidates=[]; await tuneSenders(); }
  else if(msg.type === 'candidate' && msg.candidate) { if(pc.remoteDescription) await pc.addIceCandidate(msg.candidate); else peer.candidates.push(msg.candidate); }
  else if(msg.type === 'profile') { peer.name = typeof msg.name === 'string' ? msg.name.slice(0,40) || 'Участник' : 'Участник'; peer.lowPower = msg.lowPower === true; renderPeer(peer); await tuneSenders(); }
  else if(msg.type === 'media') { peer.camera=!!msg.camera; peer.screen=!!msg.screen; renderPeer(peer); }
}
const cameraProfiles = new WeakMap();
let cameraTuning = Promise.resolve(), senderTuning = Promise.resolve();
function tuneSenders() {
  const next = senderTuning.then(applySenderTuning);
  senderTuning = next.catch(()=>{});
  return next;
}
async function applySenderTuning() {
  const group = peers.size > 1;
  const frameRate = currentVideoProfile().frameRate;
  const qualityLabel = {auto:'Авто',economy:'Экономное',balanced:'Сбалансированное',high:'Высокое'}[videoPreferences.quality];
  $('call-quality').textContent = `${qualityLabel} · до ${frameRate} fps`;
  // Serialize camera changes: peer events often arrive together during negotiation.
  const track = stream.getVideoTracks().find(track => track.readyState === 'live');
  const profile = JSON.stringify(cameraConstraints());
  if (track && cameraProfiles.get(track) !== profile) {
    cameraProfiles.set(track,profile);
    cameraTuning = cameraTuning.then(async () => {
      if (track.readyState !== 'live') return;
      try { await track.applyConstraints(cameraConstraints()); } catch {
        cameraProfiles.delete(track); $('settings-feedback').textContent = 'Камера не поддерживает эти параметры. Продолжаем с доступным качеством.';
      }
    });
  }
  await cameraTuning;
  await Promise.allSettled([...peers.values()].map(async peer => {
    const sender = peer.pc.getTransceivers().find(t => t.receiver.track.kind === 'video')?.sender;
    if(!sender?.track || peer.pc.signalingState !== 'stable') return;
    const params = sender.getParameters(); if(!params.encodings?.length) return;
    const profile = currentVideoProfile({receiverLowPower:peer.lowPower,screen:!!shareStream});
    const settings = sender.track.getSettings();
    const shortSide = Math.min(settings.width || 1280, settings.height || 720);
    for(const encoding of params.encodings) {
      encoding.maxBitrate = profile.maxBitrate;
      encoding.maxFramerate = profile.frameRate;
      encoding.scaleResolutionDownBy = shareStream ? 1 : Math.max(1,shortSide/profile.height);
    }
    params.degradationPreference = shareStream ? 'maintain-resolution' : 'balanced';
    await sender.setParameters(params);
  }));
}

function removePeer(id) {
  const peer=peers.get(id); if(!peer) return;
  if (inPip(peer.video)) togglePip(peer.video).catch(()=>{});
  peer.pc.onconnectionstatechange=null; peer.pc.ontrack=null; peer.pc.onicecandidate=null; peer.pc.close(); peer.video.srcObject=null; peer.tile.remove(); peers.delete(id);
  renderRoom(); tuneSenders();
}
function updateTimer() { const seconds=Math.floor((Date.now()-startedAt)/1000); $('timer').textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':'); }
async function copyInvite() {
  try { config=await loadConfig(); const url=inviteUrl(); if(await writeInvitation(url)) { $('settings-feedback').textContent='Приглашение скопировано.'; if (!$('call-settings').open) toast('Приглашение скопировано.'); } else showInvitation(url); } catch { toast('Не удалось получить приглашение. Проверьте сервер.'); }
}
$('invite').onclick=copyInvite;
$('settings').onclick=()=>{ renderZenActions(); closePeerMenus(); $('settings-feedback').textContent=''; $('call-settings').showModal(); };
$('close-settings').onclick=()=>$('call-settings').close();
$('video-quality').value=videoPreferences.quality;
$('video-resolution').value=videoPreferences.resolution;
let preferenceGeneration = 0;
for (const [id,key] of [['video-quality','quality'],['video-resolution','resolution']]) $(id).addEventListener('change',async()=>{
  const generation = ++preferenceGeneration;
  videoPreferences[key] = $(id).value;
  try { localStorage.setItem('connect-video-settings',JSON.stringify(videoPreferences)); } catch {}
  $('settings-feedback').textContent = '';
  await tuneSenders();
  if (generation !== preferenceGeneration || $('settings-feedback').textContent) return;
  const camera = stream.getVideoTracks().find(track=>track.readyState==='live');
  const size = camera?.getSettings();
  $('settings-feedback').textContent = size?.width && size?.height ? `Настройки применены. Камера: ${size.width} × ${size.height}.` : 'Настройки сохранены. Применятся при включении камеры.';
});
async function stopScreen() {
  const old=shareStream; shareStream=undefined; old?.getTracks().forEach(t=>t.stop());
  await replaceOutgoing('video',liveTrack('video')); await tuneSenders(); renderMedia(); mediaMessage();
}
$('screen').onclick=async()=>{
  $('call-settings').close();
  if(shareStream) return stopScreen();
  if(!navigator.mediaDevices?.getDisplayMedia) return toast('Показ экрана доступен в поддерживаемом браузере на компьютере.');
  if(!peers.size) return toast('Сначала дождитесь участников.');
  const generation=callGeneration;
  try {
    const next=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:15,max:15}},audio:false});
    if(!inCall || generation!==callGeneration) { next.getTracks().forEach(t=>t.stop()); return; }
    shareStream=next; const track=next.getVideoTracks()[0]; track.contentHint='detail';
    await replaceOutgoing('video',track); track.onended=stopScreen; await tuneSenders(); renderMedia(); mediaMessage();
  } catch(e) { if(shareStream) await stopScreen(); if(e.name!=='NotAllowedError') toast('Не удалось показать экран.'); }
};
function renderFullscreen() {
  $('call').classList.toggle('is-expanded',expanded); $('fullscreen').classList.toggle('active',expanded);
  $('fullscreen').querySelector('span:last-child').textContent=expanded?'Выйти из полноэкранного режима':'На весь экран';
  $('fullscreen').setAttribute('aria-label',expanded?'Выйти из полноэкранного режима':'На весь экран'); $('fullscreen').setAttribute('aria-pressed',String(expanded));
  document.body.classList.toggle('room-expanded',expanded);
}
async function enterFullscreen() {
  const operation = ++fullscreenOperation;
  expanded=true; renderFullscreen();
  try {
    if(!document.fullscreenElement && document.querySelector('.call-wrap').requestFullscreen) await document.querySelector('.call-wrap').requestFullscreen();
    if (operation !== fullscreenOperation && document.fullscreenElement) await document.exitFullscreen();
  } catch { /* The full-window fallback is already active. */ }
}
async function exitFullscreen() {
  ++fullscreenOperation;
  expanded=false; renderFullscreen(); renderRoom();
  if(document.fullscreenElement) { try { await document.exitFullscreen(); } catch {} }
  expanded=false; renderFullscreen();
}
// Phones and tablets cannot capture the screen from a browser, so the button is hidden there.
const canShareScreen = !!navigator.mediaDevices?.getDisplayMedia && !/Android|iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
$('screen').hidden = !canShareScreen;
$('pip').hidden = true;
$('pip').innerHTML = icon('pip');
$('pip').onclick = async () => {
  const peer = [...peers.values()].find(p => inPip(p.video)) || pipCandidate();
  if (!peer) return toast('Картинка в картинке появится, когда собеседник подключится.');
  try { await togglePip(peer.video); } catch { toast('Не удалось открыть видео в отдельном окне.'); }
};
// Measures safe-area insets. A home-screen app on iPhone can get a viewport that starts under the status
// bar yet stops short of the screen bottom; the home indicator is then outside it, so drop the bottom inset.
function safeAreas() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
  document.body.append(probe); const cs = getComputedStyle(probe);
  const result = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 }; probe.remove(); return result;
}
function screenHeight() { return matchMedia('(orientation: landscape)').matches ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height); }
function fitViewport() {
  const safe = safeAreas(), standaloneApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const short = standaloneApp && /iPhone/.test(navigator.userAgent) && safe.top > 0 && screenHeight() - innerHeight > 20;
  document.documentElement.classList.toggle('short-viewport', short);
}
fitViewport(); addEventListener('resize', fitViewport); addEventListener('orientationchange', fitViewport);
function renderZenActions() {
  const group = $('zen-actions');
  group.hidden = !$('call').classList.contains('zen-mode');
  group.replaceChildren();
  if (group.hidden) return;
  for (const id of ['mic','camera','screen','pip','chat-toggle','hangup']) {
    const source = $(id), button = document.createElement('button');
    if (source.hidden) continue;
    button.className = 'btn btn--secondary zen-action'; button.dataset.action = id;
    if (source.classList.contains('hangup')) button.classList.add('hangup');
    const label = source.getAttribute('aria-label');
    button.innerHTML = source.querySelector('svg')?.outerHTML || '';
    const text = document.createElement('span'); text.textContent = label; button.append(text);
    if (source.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed',source.getAttribute('aria-pressed'));
    button.onclick=()=>{ $('call-settings').close(); source.click(); };
    group.append(button);
  }
}
function setZenMode(enabled) {
  $('call').classList.toggle('zen-mode',enabled);
  renderZenActions();
  $('zen-mode').setAttribute('aria-checked',String(enabled));
  $('zen-mode').querySelector('.toggle-state').textContent=enabled ? 'Включён' : 'Выключен';
  try { localStorage.setItem('connect-zen-mode',enabled?'1':'0'); } catch {}
}
$('zen-mode').onclick=()=>setZenMode($('zen-mode').getAttribute('aria-checked')!=='true');
try { setZenMode(localStorage.getItem('connect-zen-mode')==='1'); } catch {}
$('fullscreen').onclick=()=>{ $('call-settings').close(); expanded?exitFullscreen():enterFullscreen(); };
document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement && expanded) { expanded=false; renderFullscreen(); renderRoom(); } });
document.addEventListener('keydown',e=>{if(e.key==='Escape' && expanded && !$('call-settings').open) exitFullscreen();});
function endCall(description) {
  $('call-settings').close(); $('hangup-dialog').close();
  inCall=false; document.body.classList.remove('in-call'); callGeneration++; socket?.close();
  setupMediaSession();
  for(const id of [...peers.keys()]) removePeer(id);
  stream.getTracks().forEach(t=>t.stop()); shareStream?.getTracks().forEach(t=>t.stop()); shareStream=undefined;
  stream = new MediaStream();
  clearInterval(timerInterval); startedAt = undefined; renderMedia(); exitFullscreen(); $('call').hidden=true; $('lobby').hidden=true; $('ended').hidden=false;
  $('ended-title').setAttribute('tabindex','-1'); $('ended-title').focus(); $('ended-description').textContent=description || 'Вы можете снова войти в эту комнату по той же ссылке.';
}
// Leaving asks first; Escape, the backdrop or «Остаться» keep the call going.
$('hangup').onclick=()=>{ closePeerMenus(); $('hangup-dialog').showModal(); };
$('hangup-cancel').onclick=()=>$('hangup-dialog').close();
$('hangup-dialog').onclick=event=>{ if (event.target===$('hangup-dialog')) $('hangup-dialog').close(); };
$('hangup-confirm').onclick=()=>endCall(); $('restart').onclick=()=>navigate('/');
$('rejoin').onclick=()=>{ renderRoute(); $('start').click(); };
$('info-button').onclick=async()=>{ $('turn-info').textContent='Проверяем настройки…'; $('info').showModal(); try {const c=await loadConfig(); $('turn-info').textContent=c.hasTurn?'TURN настроен для соединений через закрытые сети.':'В некоторых мобильных и корпоративных сетях для связи потребуется TURN-сервер.';}catch{$('turn-info').textContent='Сервер недоступен.';} };
$('close-info').onclick=()=>$('info').close();
$('info').addEventListener('click',e=>{if(e.target===$('info')){const r=$('info').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('info').close();}});
window.addEventListener('pagehide',()=>{socket?.close();for(const peer of peers.values())peer.pc.close();stream.getTracks().forEach(t=>t.stop());shareStream?.getTracks().forEach(t=>t.stop());});
renderRoute();

// Room chat travels over the same encrypted peer connections as media.
// History stays in the browsers and is exchanged with newly connected participants.
function renderChatStatus() {
  const ready = [...peers.values()].filter(p => p.chatChannel?.readyState === 'open').length;
  $('chat-status').textContent = ready ? 'Видно всем в комнате' : 'Отправятся после подключения';
}
function setChatOpen(open) {
  chatOpen = open; $('chat-panel').hidden = !open; $('call-workspace').classList.toggle('chat-open',open);
  $('chat-toggle').setAttribute('aria-expanded',String(open)); $('chat-toggle').classList.toggle('active',open);
  $('chat-toggle').setAttribute('aria-label',open?'Закрыть чат':'Открыть чат');
  if (open) { unreadChat = 0; $('chat-unread').hidden = true; if (matchMedia('(pointer: fine)').matches) $('chat-input').focus(); else $('chat-heading').focus({preventScroll:true}); $('chat-scroll').scrollTop = $('chat-scroll').scrollHeight; }
  else $('chat-toggle').focus();
}
$('chat-toggle').onclick = () => setChatOpen(!chatOpen);
$('close-chat').onclick = () => setChatOpen(false);
function appendChat(message, incoming = false) {
  if (!message || typeof message.id !== 'string' || message.id.length > 80 || typeof message.sender !== 'string' || message.sender.length > 80 || typeof message.text !== 'string' || !message.text.trim() || message.text.length > 2000 || typeof message.name !== 'string' || !Number.isFinite(message.at)) return;
  if (seenChat.has(message.id)) return;
  seenChat.add(message.id); if (seenChat.size > 800) seenChat.delete(seenChat.values().next().value);
  const item = {id:message.id,sender:message.sender,name:message.name.slice(0,40) || 'Участник',text:message.text,at:message.at};
  chatMessages.push(item); if (chatMessages.length > 100) chatMessages.shift();
  const own = item.sender === chatIdentity;
  const scroll = $('chat-scroll'), nearEnd = scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight < 80;
  const row = document.createElement('li'); row.className = `chat-message${own?' is-own':''}`; row.dataset.messageId = item.id;
  const meta = document.createElement('div'); meta.className = 'chat-message-meta';
  const name = document.createElement('span'); name.textContent = own?'Вы':item.name;
  const time = document.createElement('time'); const date = new Date(item.at);
  if (!Number.isNaN(date.getTime())) { time.dateTime = date.toISOString(); time.textContent = date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}); }
  const text = document.createElement('p'); text.textContent = item.text;
  meta.append(name,time); row.append(meta,text); $('chat-messages').append(row);
  while ($('chat-messages').children.length > 100) $('chat-messages').firstElementChild.remove();
  $('chat-empty').hidden = true;
  if (own || nearEnd) scroll.scrollTop = scroll.scrollHeight;
  if (incoming && !own && !chatOpen) { unreadChat++; $('chat-unread').textContent = unreadChat > 99?'99+':String(unreadChat); $('chat-unread').hidden = false; }
}
function flushChat(peer) {
  const channel = peer.chatChannel;
  if (channel?.readyState !== 'open') return;
  while (peer.chatQueue.length && channel.bufferedAmount < 65536) {
    try { channel.send(peer.chatQueue[0]); peer.chatQueue.shift(); }
    catch { break; }
  }
}
function queueChat(peer,message) {
  if (!peer.chatQueuedIds || peer.chatQueuedIds.has(message.id)) return;
  peer.chatQueuedIds.add(message.id);
  if (peer.chatQueuedIds.size > 800) peer.chatQueuedIds.delete(peer.chatQueuedIds.values().next().value);
  peer.chatQueue.push(JSON.stringify({type:'chat',message}));
  if (peer.chatQueue.length > 200) peer.chatQueue.shift();
  flushChat(peer);
}
function attachChatChannel(peer,channel) {
  if (peer.chatChannel && peer.chatChannel.readyState !== 'closed') { channel.close(); return; }
  peer.chatChannel = channel; peer.chatQueue = []; peer.chatQueuedIds = new Set();
  channel.bufferedAmountLowThreshold = 16384;
  channel.onbufferedamountlow = () => flushChat(peer);
  channel.onopen = () => {
    if (peers.get(peer.id) !== peer) return;
    for (const message of chatMessages) queueChat(peer,message);
    flushChat(peer); renderChatStatus();
  };
  channel.onmessage = event => {
    if (peers.get(peer.id) !== peer || typeof event.data !== 'string' || event.data.length > 16000) return;
    try { const data = JSON.parse(event.data); if (data.type === 'chat') appendChat(data.message,true); } catch { /* Ignore malformed remote messages. */ }
  };
  channel.onclose = renderChatStatus; channel.onerror = renderChatStatus;
  if (channel.readyState === 'open') channel.onopen();
}
$('chat-form').addEventListener('submit',event => {
  event.preventDefault(); const text = $('chat-input').value.trim();
  $('chat-error').hidden = true;
  if (!text || text.length > 2000) { $('chat-error').textContent = !text?'Напишите сообщение.':'Сообщение должно быть не длиннее 2000 символов.'; $('chat-error').hidden = false; $('chat-input').focus(); return; }
  if (!inCall) return;
  const message = {id:crypto.randomUUID(),sender:chatIdentity,name:$('name').value.trim().slice(0,40) || 'Участник',text,at:Date.now()};
  appendChat(message); for (const peer of peers.values()) queueChat(peer,message);
  $('chat-input').value = ''; $('chat-input').focus();
});
$('chat-input').addEventListener('keydown',event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); $('chat-form').requestSubmit(); }
});
