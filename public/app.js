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
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',
  phone: '<path d="M3 10c5-5 13-5 18 0l1 5a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-3a13 13 0 0 0-8 0v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>'
};
function icon(name) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.video}</svg>`; }
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
let config, socket, room, shareStream, startedAt, timerInterval, toastTimeout;
let stream = new MediaStream();
const peers = new Map();
let inCall = false, acquiring = false, micOn = true, cameraOn = true, callGeneration = 0;
let focusedPeer = null, expanded = false;
let fullscreenOperation = 0;
let chatOpen = false, unreadChat = 0;
const chatIdentity = crypto.randomUUID();
const chatMessages = [], seenChat = new Set();
const inviteRoom = new URLSearchParams(location.hash.slice(1)).get('room');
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
  $('local-video').srcObject = shareStream || stream;
  const tile = document.querySelector('.local-tile');
  tile.classList.toggle('has-video', video || !!shareStream); tile.classList.toggle('is-sharing', !!shareStream);
  $('local-avatar').hidden = video || !!shareStream;
  $('preview-video').srcObject = stream;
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
    try { stream = await navigator.mediaDevices.getUserMedia({ audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:30},facingMode:'user'} }); }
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
  if (track) { if (kind === 'audio') micOn = !micOn; else cameraOn = !cameraOn; track.enabled = kind === 'audio' ? micOn : cameraOn; }
  else {
    try {
      const next = await navigator.mediaDevices.getUserMedia({audio:kind === 'audio',video:kind === 'video' ? {width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:30}} : false});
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
if (inviteRoom) {
  $('start-label').textContent = 'Присоединиться к звонку'; $('setup-label').textContent = 'Вас пригласили';
  $('setup-title').textContent = 'Войти в комнату'; $('setup-description').textContent = 'Проверьте камеру и микрофон перед входом.';
  $('setup-note').lastElementChild.textContent = 'Групповое приглашение';
}
async function loadConfig() { const response = await fetch('/api/config'); if (!response.ok) throw new Error('Сервер недоступен.'); return response.json(); }
function inviteUrl() { return `${(config.publicUrl || location.origin).replace(/\/$/,'')}/#room=${room}`; }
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
  $('invite-link').focus(); $('invite-link').select(); toast('Автокопирование недоступно. Скопируйте выделенную ссылку.');
}
$('start').onclick = async () => {
  if (acquiring) return toast('Дождитесь доступа к устройствам.');
  $('start').disabled = true; $('lobby-error').hidden = true;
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
    if (inviteRoom) room = inviteRoom;
    else {
      const response = await fetch('/api/rooms',{method:'POST'});
      if (!response.ok) throw new Error('Не удалось создать комнату.');
      room = (await response.json()).id; history.replaceState(null,'',`#room=${room}`);
    }
    const url = inviteUrl(); fulfillCopy?.(new Blob([url],{type:'text/plain'}));
    join();
    if (!inviteRoom) {
      const copied = eagerCopy ? await eagerCopy : await writeInvitation(url);
      if (copied) { toast('Приглашение скопировано. Отправьте его друзьям.'); $('waiting-description').textContent = 'Приглашение уже в буфере обмена. Отправьте его друзьям.'; }
      else showInvitation(url);
    }
  } catch(e) { fulfillCopy?.(new Blob([''],{type:'text/plain'})); $('lobby-error').textContent = e.message; $('lobby-error').hidden = false; }
  finally { $('start').disabled = false; }
};
function join() {
  inCall = true; const generation = ++callGeneration;
  $('lobby').hidden = true; $('call').hidden = false; renderMedia(); renderRoom();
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
  tile.innerHTML = '<video autoplay playsinline disablepictureinpicture></video><div class="peer-placeholder"><span class="peer-avatar"></span><span class="peer-hint">Подключаемся…</span></div><span class="peer-name"></span><button class="btn btn--secondary peer-menu-toggle" aria-expanded="false"></button><div class="peer-controls" hidden><button class="btn btn--secondary peer-control peer-audio"></button><button class="btn btn--secondary peer-control peer-video"></button><button class="btn btn--secondary peer-control peer-expand"></button></div>';
  peer.tile = tile; peer.video = tile.querySelector('video'); peer.hint = tile.querySelector('.peer-hint');
  peer.video.controls = false; peer.video.setAttribute('aria-label','Видео участника'); peer.video.srcObject = peer.remoteStream;
  const menu = tile.querySelector('.peer-controls'), toggle = tile.querySelector('.peer-menu-toggle');
  menu.id = `peer-options-${peer.id}`; toggle.setAttribute('aria-controls',menu.id); toggle.innerHTML = icon('more');
  toggle.onclick = () => {
    const opening = menu.hidden; closePeerMenus();
    menu.hidden = !opening; toggle.setAttribute('aria-expanded',String(opening));
    if (opening) menu.querySelector('button').focus();
  };
  tile.querySelector('.peer-audio').onclick = () => { peer.localMuted = !peer.localMuted; peer.video.muted = peer.localMuted; if (!peer.localMuted) playPeer(peer); renderPeer(peer); closePeerMenus(); };
  tile.querySelector('.peer-video').onclick = () => {
    peer.localHidden = !peer.localHidden; peer.remoteStream.getVideoTracks().forEach(t => { t.enabled = !peer.localHidden; }); renderPeer(peer); closePeerMenus();
  };
  tile.querySelector('.peer-expand').onclick = () => { closePeerMenus(); focusedPeer = focusedPeer === peer.id ? null : peer.id; renderRoom(); if (!expanded && !document.fullscreenElement) enterFullscreen(); };
  $('participants').append(tile); renderPeer(peer);
}
function renderPeer(peer) {
  const showVideo = !peer.localHidden && (peer.camera || peer.screen) && peer.remoteStream.getVideoTracks().some(t => !t.muted && t.readyState === 'live');
  peer.tile.classList.toggle('has-video',showVideo); peer.tile.classList.toggle('is-sharing',peer.screen);
  peer.tile.querySelector('.peer-name').textContent = peer.name;
  peer.tile.querySelector('.peer-avatar').textContent = peer.name[0].toUpperCase();
  peer.video.setAttribute('aria-label',`Видео: ${peer.name}`);
  if (peer.pc.connectionState === 'connected') peer.hint.textContent = peer.localHidden ? 'Видео скрыто у вас' : peer.camera || peer.screen ? 'Ожидаем видео…' : 'Камера выключена';
  const audio = peer.tile.querySelector('.peer-audio'), video = peer.tile.querySelector('.peer-video'), expand = peer.tile.querySelector('.peer-expand');
  audio.innerHTML = icon(peer.localMuted?'volume-off':'volume') + `<span>${peer.localMuted?'Включить':'Выключить'} звук у себя</span>`; audio.classList.toggle('off',peer.localMuted); audio.setAttribute('aria-pressed',String(peer.localMuted));
  audio.setAttribute('aria-label',`${peer.localMuted?'Включить':'Выключить'} звук ${peer.name} для себя`); audio.title = `${peer.localMuted?'Включить':'Выключить'} звук для себя`;
  video.innerHTML = icon(peer.localHidden?'video-off':'video') + `<span>${peer.localHidden?'Показать':'Скрыть'} видео у себя</span>`; video.classList.toggle('off',peer.localHidden); video.setAttribute('aria-pressed',String(peer.localHidden));
  video.setAttribute('aria-label',`${peer.localHidden?'Показать':'Скрыть'} видео ${peer.name} для себя`); video.title = `${peer.localHidden?'Показать':'Скрыть'} видео для себя`;
  expand.innerHTML = icon('expand') + '<span>Развернуть участника</span>'; expand.setAttribute('aria-label',`Развернуть видео ${peer.name}`); expand.title = 'Развернуть участника';
  peer.tile.querySelector('.peer-menu-toggle').setAttribute('aria-label',`Настройки участника ${peer.name}`);
}
function closePeerMenus() {
  for (const peer of peers.values()) { peer.tile.querySelector('.peer-controls').hidden = true; peer.tile.querySelector('.peer-menu-toggle').setAttribute('aria-expanded','false'); }
}
document.addEventListener('pointerdown', e => { if (!e.target.closest('.peer-controls, .peer-menu-toggle')) closePeerMenus(); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const menu = [...peers.values()].find(p => !p.tile.querySelector('.peer-controls').hidden);
  if (menu) { closePeerMenus(); menu.tile.querySelector('.peer-menu-toggle').focus(); e.stopImmediatePropagation(); }
  else if (chatOpen) { setChatOpen(false); e.stopImmediatePropagation(); }
});
function renderRoom() {
  const connected = [...peers.values()].filter(p => p.pc.connectionState === 'connected').length;
  $('waiting').hidden = peers.size > 0; $('participants').hidden = peers.size === 0;
  $('participant-count').textContent = `${peers.size+1} из ${config?.maxParticipants || 6} участников`;
  $('call-title').textContent = peers.size ? 'Все в одной комнате' : 'Пригласите друзей';
  setStatus(peers.size ? connected ? 'На связи' : 'Соединяемся' : 'Ожидание',connected > 0);
  $('stage').classList.toggle('is-group',peers.size > 1); $('participants').dataset.count = String(peers.size + (peers.size > 1 ? 1 : 0));
  const local = document.querySelector('.local-tile');
  if (peers.size > 1) $('participants').append(local); else $('stage').append(local);
  if (focusedPeer && !peers.has(focusedPeer)) focusedPeer = null;
  $('stage').classList.toggle('has-focus',!!focusedPeer);
  for (const peer of peers.values()) peer.tile.classList.toggle('is-focused',peer.id === focusedPeer);
  if (connected && !startedAt) { startedAt = Date.now(); timerInterval = setInterval(updateTimer,1000); }
  renderChatStatus();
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
    send({type:'profile',to:peer.id,name:$('name').value.trim().slice(0,40) || 'Участник'}); mediaMessage(peer.id);
    if(msg.initiator) { await pc.setLocalDescription(await pc.createOffer()); send({type:'offer',to:peer.id,description:pc.localDescription}); }
  } else if(msg.type === 'offer') {
    await pc.setRemoteDescription(msg.description);
    for(const transceiver of pc.getTransceivers()) { transceiver.direction='sendrecv'; transceiver.sender.setStreams(stream); await transceiver.sender.replaceTrack(liveTrack(transceiver.receiver.track.kind)); }
    for(const c of peer.candidates) await pc.addIceCandidate(c); peer.candidates=[];
    await pc.setLocalDescription(await pc.createAnswer()); send({type:'answer',to:peer.id,description:pc.localDescription}); await tuneSenders();
  } else if(msg.type === 'answer') { await pc.setRemoteDescription(msg.description); for(const c of peer.candidates) await pc.addIceCandidate(c); peer.candidates=[]; await tuneSenders(); }
  else if(msg.type === 'candidate' && msg.candidate) { if(pc.remoteDescription) await pc.addIceCandidate(msg.candidate); else peer.candidates.push(msg.candidate); }
  else if(msg.type === 'profile') { peer.name = typeof msg.name === 'string' ? msg.name.slice(0,40) || 'Участник' : 'Участник'; renderPeer(peer); }
  else if(msg.type === 'media') { peer.camera=!!msg.camera; peer.screen=!!msg.screen; renderPeer(peer); }
}
async function tuneSenders() {
  const group = peers.size > 1;
  $('call-quality').textContent = group ? 'Плавность: 360p · до 30 fps' : 'Качество: авто · до 30 fps';
  await Promise.allSettled([...peers.values()].map(async peer => {
    const sender = peer.pc.getTransceivers().find(t => t.receiver.track.kind === 'video')?.sender;
    if(!sender?.track || peer.pc.signalingState !== 'stable') return;
    const params = sender.getParameters(); if(!params.encodings?.length) return;
    const height = sender.track.getSettings().height || 720;
    for(const encoding of params.encodings) { encoding.maxBitrate=shareStream ? 1200000 : group ? 600000 : 1600000; encoding.maxFramerate=30; encoding.scaleResolutionDownBy=shareStream ? 1 : group ? Math.max(1,height/360) : 1; }
    params.degradationPreference = shareStream ? 'maintain-resolution' : 'maintain-framerate';
    await sender.setParameters(params);
  }));
}
function removePeer(id) {
  const peer=peers.get(id); if(!peer) return;
  peer.pc.onconnectionstatechange=null; peer.pc.ontrack=null; peer.pc.onicecandidate=null; peer.pc.close(); peer.video.srcObject=null; peer.tile.remove(); peers.delete(id);
  renderRoom(); tuneSenders();
}
function updateTimer() { const seconds=Math.floor((Date.now()-startedAt)/1000); $('timer').textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':'); }
async function copyInvite() {
  try { config=await loadConfig(); const url=inviteUrl(); if(await writeInvitation(url)) toast('Приглашение скопировано.'); else showInvitation(url); } catch { toast('Не удалось получить приглашение. Проверьте сервер.'); }
}
$('invite').onclick=$('copy-invite').onclick=copyInvite;
async function stopScreen() {
  const old=shareStream; shareStream=undefined; old?.getTracks().forEach(t=>t.stop());
  await replaceOutgoing('video',liveTrack('video')); await tuneSenders(); renderMedia(); mediaMessage();
}
$('screen').onclick=async()=>{
  if(shareStream) return stopScreen();
  if(!navigator.mediaDevices?.getDisplayMedia) return toast('Показ экрана доступен в поддерживаемом браузере на компьютере.');
  if(!peers.size) return toast('Сначала дождитесь участников.');
  const generation=callGeneration;
  try {
    const next=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:15,max:30}},audio:false});
    if(!inCall || generation!==callGeneration) { next.getTracks().forEach(t=>t.stop()); return; }
    shareStream=next; const track=next.getVideoTracks()[0]; track.contentHint='detail';
    await replaceOutgoing('video',track); track.onended=stopScreen; await tuneSenders(); renderMedia(); mediaMessage();
  } catch(e) { if(shareStream) await stopScreen(); if(e.name!=='NotAllowedError') toast('Не удалось показать экран.'); }
};
function renderFullscreen() {
  $('call').classList.toggle('is-expanded',expanded); $('fullscreen').classList.toggle('active',expanded);
  $('fullscreen').setAttribute('aria-label',expanded?'Выйти из полноэкранного режима':'На весь экран'); $('fullscreen').setAttribute('aria-pressed',String(expanded));
  $('exit-fullscreen').hidden=!expanded; document.body.classList.toggle('room-expanded',expanded);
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
  expanded=false; focusedPeer=null; renderFullscreen(); renderRoom();
  if(document.fullscreenElement) { try { await document.exitFullscreen(); } catch {} }
  expanded=false; renderFullscreen();
}
$('fullscreen').onclick=()=>expanded?exitFullscreen():enterFullscreen(); $('exit-fullscreen').onclick=exitFullscreen;
document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement && expanded) { expanded=false; focusedPeer=null; renderFullscreen(); renderRoom(); } });
document.addEventListener('keydown',e=>{if(e.key==='Escape' && expanded) exitFullscreen();});
function endCall(description) {
  inCall=false; callGeneration++; socket?.close();
  for(const id of [...peers.keys()]) removePeer(id);
  stream.getTracks().forEach(t=>t.stop()); shareStream?.getTracks().forEach(t=>t.stop()); shareStream=undefined;
  clearInterval(timerInterval); exitFullscreen(); $('call').hidden=true; $('lobby').hidden=true; $('ended').hidden=false;
  $('ended-title').setAttribute('tabindex','-1'); $('ended-title').focus(); $('ended-description').textContent=description || 'Чтобы поговорить снова, создайте новый звонок.';
}
$('hangup').onclick=()=>endCall(); $('restart').onclick=()=>{location.href='/';};
$('info-button').onclick=async()=>{ $('turn-info').textContent='Проверяем настройки…'; $('info').showModal(); try {const c=await loadConfig(); $('turn-info').textContent=c.hasTurn?'TURN настроен для соединений через закрытые сети.':'В некоторых мобильных и корпоративных сетях для связи потребуется TURN-сервер.';}catch{$('turn-info').textContent='Сервер недоступен.';} };
$('close-info').onclick=()=>$('info').close();
$('info').addEventListener('click',e=>{if(e.target===$('info')){const r=$('info').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('info').close();}});
window.addEventListener('pagehide',()=>{socket?.close();for(const peer of peers.values())peer.pc.close();stream.getTracks().forEach(t=>t.stop());shareStream?.getTracks().forEach(t=>t.stop());});
renderMedia();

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
  if (open) { unreadChat = 0; $('chat-unread').hidden = true; $('chat-input').focus(); $('chat-scroll').scrollTop = $('chat-scroll').scrollHeight; }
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
