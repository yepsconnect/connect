// Test-only synthetic devices. This file is not served by the production app.
const regressionMode = new URLSearchParams(location.search).has('regression');
const canvas = document.createElement('canvas');
canvas.width = 640; canvas.height = 360;
const context = canvas.getContext('2d');
let frame = 0;
function paint() {
  context.fillStyle = frame % 2 ? '#24562f' : '#244f62'; context.fillRect(0, 0, 640, 360);
  context.fillStyle = '#d1ff80'; context.font = '32px sans-serif'; context.fillText(`connect test frame ${frame++}`, 30, 180);
}
paint(); setInterval(paint, 100);
const video = canvas.captureStream(10);
const audioContext = new AudioContext();
const destination = audioContext.createMediaStreamDestination();
const oscillator = audioContext.createOscillator(); oscillator.frequency.value = 440; oscillator.connect(destination); oscillator.start();
document.addEventListener('click', () => audioContext.resume(), { once: true });
Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { configurable: true, value: async constraints => {
  window.testMediaConstraints = constraints;
  if (!regressionMode) await audioContext.resume();
  return new MediaStream([
    ...(constraints.video ? video.getVideoTracks().map(t => t.clone()) : []),
    ...(constraints.audio ? destination.stream.getAudioTracks().map(t => t.clone()) : []),
  ]);
} });
let copiedInvitation = '';
Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
  writeText: async text => { copiedInvitation=text; },
  write: async items => { copiedInvitation=await (await items[0].getType('text/plain')).text(); }
} });
if (regressionMode) delete navigator.clipboard.write;
const NativePeer = RTCPeerConnection;
const peers = [];
window.RTCPeerConnection = class extends NativePeer { constructor(config) { super(config); peers.push(this); } };
document.addEventListener('DOMContentLoaded', () => {
  new MutationObserver(() => document.querySelectorAll('.peer-tile video').forEach(v => { if (!v.dataset.testMuted) { v.muted = true; v.dataset.testMuted = 'true'; } })).observe(document.body,{childList:true,subtree:true});
  const output = document.createElement('output'); output.id = 'rtc-test-status';
  output.style.cssText = 'position:fixed;top:0;left:0;z-index:1000;background:#111;color:#fff;font:12px monospace;padding:4px;max-width:100%;overflow-wrap:anywhere;';
  output.textContent = 'Synthetic media test: waiting'; document.body.append(output);
  setInterval(async () => {
    const active = peers.filter(p => p.signalingState !== 'closed'); const peer = active.at(-1); if (!peer) return;
    const videoSender = peer.getSenders().find(s => s.track?.kind === 'video');
    const videoParams = videoSender?.getParameters();
    const values = { copiedInvitation, videoEncoding: videoParams?.encodings?.[0], degradationPreference: videoParams?.degradationPreference, connections: active.length, state: peer.connectionState, audioIn: 0, videoIn: 0, audioOut: 0, videoOut: 0, framesDecoded: 0, audioDirection: '', videoDirection: '', transceivers: peer.getTransceivers().length };
    for (const t of peer.getTransceivers()) values[t.receiver.track.kind + 'Direction'] = t.currentDirection;
    for (const activePeer of active) for (const stat of (await activePeer.getStats()).values()) {
      if (stat.type === 'inbound-rtp') { values[stat.kind + 'In'] += stat.bytesReceived || 0; values.framesDecoded += stat.framesDecoded || 0; }
      if (stat.type === 'outbound-rtp') values[stat.kind + 'Out'] += stat.bytesSent || 0;
    }
    output.textContent = JSON.stringify(values);
  }, 500);
});
