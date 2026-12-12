// Signaling (the few-second "introduction") goes through several public Nostr relays at once via Trystero, so no single server can take the app down.
// Video itself flows directly phone → computer over the local network.
import { joinRoom } from './trystero.js';

const $ = s => document.querySelector(s);
const ls = localStorage;
const q = new URLSearchParams(location.search);
const say = (el, t) => { $(el).textContent = t; };
// identity 'none': devices are recognised by the secret phone code, not by browser profile (OBS and Chrome are different profiles)
const join = (room, secret) => joinRoom({ appId: 'originrazor-webcam', password: secret, identity: 'none', relayConfig: { redundancy: 8 } }, room);
// 16 chars from a 31-letter alphabet ≈ 79 random bits; no look-alike letters so it can be typed from the phone screen
const newCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');

// Phone and PC behind the same router share one public IPv4; both services answer over IPv4 only, so an IPv6 phone still matches an IPv4 PC.
async function lobbyId() {
  let ip;
  try { ip = (await (await fetch('https://api.ipify.org?format=json')).json()).ip; }
  catch { ip = (await (await fetch('https://ipv4.icanhazip.com')).text()).trim(); }
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('wcam:' + ip)));
  return 'lobby-' + [...h.slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// LAN has bandwidth to spare; browsers default to a low WebRTC bitrate. Under load, drop detail rather than frames: stutter reads as lag.
const boost = pc => pc?.getSenders().forEach(s => {
  const p = s.getParameters();
  if (s.track?.kind !== 'video' || !p.encodings?.[0]) return;
  Object.assign(p.encodings[0], { maxBitrate: 20e6, maxFramerate: 30 });
  p.degradationPreference = 'maintain-framerate';
  s.setParameters(p).catch(() => {});
});
// The receiver normally buffers frames to smooth over internet jitter; a LAN barely has any, so play them as soon as they arrive.
const noBuffer = pc => pc?.getReceivers().forEach(r => { r.jitterBufferTarget = 0; r.playoutDelayHint = 0; });

function camera() {
  $('#cam').hidden = false;
  const code = ls['wcam-code'] ||= newCode();
  const facing = () => ls['wcam-facing'] || 'environment';
  const showCode = () => { $('#cam-code-row').hidden = !!ls['wcam-paired']; say('#cam-code', code); };
  showCode();
  let stream, lobby;
  const end = () => { stream?.then(s => s.getTracks().forEach(t => t.stop())).catch(() => {}); stream = null; say('#cam-status', 'Waiting for computer…'); };
  end();

  const room = join(code, code);
  room.onPeerJoin(async ({ peerId }) => {
    if (!ls['wcam-paired']) { ls['wcam-paired'] = 1; lobby?.leave(); showCode(); } // first computer in = paired; stop advertising on the network
    stream ||= navigator.mediaDevices.getUserMedia({ audio: false, video: {
      facingMode: facing(), width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } });
    try {
      await room.addStream(await stream, { target: peerId });
      boost(room.getPeers()[peerId]?.connection);
      say('#cam-status', 'Streaming to computer');
    } catch (e) { say('#cam-status', 'Camera blocked: ' + e.message); stream = null; }
  });
  // camera only stays on while at least one computer is watching
  room.onPeerLeave(() => Object.keys(room.getPeers()).length || end());

  if (!ls['wcam-paired']) lobbyId().then(id => {
    if (ls['wcam-paired']) return;
    lobby = join(id, id);
    const pair = lobby.makeAction('pair');
    lobby.onPeerJoin(({ peerId }) => pair.send(code, { target: peerId }));
  }).catch(() => say('#cam-status', 'Auto-discovery unavailable. Type the phone code on the computer.'));

  $('#flip').onclick = () => { ls['wcam-facing'] = facing() === 'user' ? 'environment' : 'user'; location.reload(); };
  // OLED: drift the dim text so nothing burns in on an always-on screen
  setInterval(() => { $('#cam').style.transform = `translate(${Math.random() * 40 - 20}px,${Math.random() * 200}px)`; }, 60000);
  const wake = () => navigator.wakeLock?.request('screen').catch(() => {});
  wake();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && wake());
}

function computer(obs) {
  let phone = q.get('phone') || ls['wcam-phone'];
  const video = obs ? $('#view') : $('#preview');
  const status = t => obs || say('#pc-status', t);
  if (obs) video.hidden = false; else $('#pc').hidden = false;
  video.onplaying = () => status('Live');

  const watch = () => {
    if (!obs) { $('#obs').hidden = false; $('#obs-link').value = `${location.origin}${location.pathname}?phone=${phone}`; }
    status('Connecting to phone…');
    const room = join(phone, phone);
    room.onPeerStream((s, peerId) => { video.srcObject = s; noBuffer(room.getPeers()[peerId]?.connection); });
    room.onPeerLeave(() => { video.srcObject = null; status('Phone went away. Waiting for it to come back…'); });
  };

  if (phone) watch();
  else {
    status('Looking for the phone on this network…');
    lobbyId().then(id => {
      const lobby = join(id, id);
      lobby.makeAction('pair').onMessage(code => {
        if (phone) return;
        phone = ls['wcam-phone'] = code;
        lobby.leave();
        watch();
      });
    }).catch(() => status('Auto-discovery unavailable. Enter the phone code below.'));
  }

  if (obs) return;
  $('#copy').onclick = () => navigator.clipboard.writeText($('#obs-link').value);
  $('#use-code').onclick = () => { ls['wcam-phone'] = $('#code').value.trim().toLowerCase(); location.reload(); };
}

document.querySelectorAll('.reset').forEach(b => b.onclick = () => { ls.clear(); location.reload(); });
document.querySelectorAll('[data-role]').forEach(b => b.onclick = () => { ls['wcam-role'] = b.dataset.role; location.reload(); });

const role = q.has('phone') ? 'obs' : ls['wcam-role'];
if (role === 'cam') camera();
else if (role === 'pc') computer(false);
else if (role === 'obs') computer(true);
else $('#pick').hidden = false;
