// shortcut: signaling uses the free public PeerJS cloud server; self-host peerjs-server and pass {host, port, path} to new Peer() if it gets unreliable
const $ = s => document.querySelector(s);
const ls = localStorage;
const q = new URLSearchParams(location.search);
const newId = () => 'wcam-' + crypto.randomUUID().slice(-12);
const say = (el, t) => { $(el).textContent = t; };

// Phone and PC behind the same router share one public IPv4. ipify answers over IPv4 only, so an IPv6 phone still matches an IPv4 PC.
async function lobbyId() {
  const { ip } = await (await fetch('https://api.ipify.org?format=json')).json();
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('wcam:' + ip)));
  return 'wcam-lobby-' + [...h.slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// Keeps a peer registered under a fixed id: reconnects after drops, re-creates it if destroyed (e.g. id still held by a closed tab).
function keepPeer(id, setup, alive = () => true) {
  const peer = new Peer(id);
  peer.once('open', () => setup(peer));
  peer.on('disconnected', () => setTimeout(() => peer.destroyed || !alive() || peer.reconnect(), 3000));
  peer.on('close', () => alive() && setTimeout(() => keepPeer(id, setup, alive), 3000));
  peer.on('error', e => console.warn('peer', id, e.type));
}

// LAN has bandwidth to spare; browsers default to a low WebRTC bitrate.
const boost = pc => pc.addEventListener('connectionstatechange', () => pc.connectionState === 'connected' &&
  pc.getSenders().forEach(s => {
    const p = s.getParameters();
    if (p.encodings?.[0]) { p.encodings[0].maxBitrate = 8e6; s.setParameters(p).catch(() => {}); }
  }));

function camera() {
  $('#cam').hidden = false;
  const me = ls['wcam-id'] ||= newId();
  say('#cam-code', me);
  const facing = () => ls['wcam-facing'] || 'environment';
  const stop = s => s?.getTracks().forEach(t => t.stop());
  let active, stream, lobby;
  const end = () => { stop(stream); stream = active = null; say('#cam-status', 'Waiting for computer…'); };

  keepPeer(me, peer => {
    end();
    peer.on('connection', conn => {
      if (!ls['wcam-trusted']) { ls['wcam-trusted'] = conn.peer; lobby?.destroy(); } // trust the first computer that connects
      if (conn.peer !== ls['wcam-trusted']) return conn.close();
      conn.on('open', async () => {
        end();
        active = conn;
        let s;
        try {
          s = await navigator.mediaDevices.getUserMedia({ audio: false, video: {
            facingMode: facing(), width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } });
        } catch (e) { say('#cam-status', 'Camera blocked: ' + e.message); return conn.close(); }
        if (active !== conn) return stop(s); // a newer connection took over while we waited
        stream = s;
        const pc = peer.call(conn.peer, s).peerConnection;
        boost(pc);
        // PeerJS doesn't notice a vanished computer; free the camera ourselves (the computer re-dials after blips)
        pc.addEventListener('connectionstatechange', () => ['disconnected', 'failed', 'closed'].includes(pc.connectionState) && conn.close());
        say('#cam-status', 'Streaming to computer');
      });
      conn.on('close', () => active === conn && end());
    });
  });

  if (!ls['wcam-trusted']) lobbyId()
    .then(id => keepPeer(id, p => { lobby = p; p.on('connection', c => c.on('open', () => c.send(me))); }, () => !ls['wcam-trusted']))
    .catch(() => say('#cam-status', 'Auto-discovery unavailable. Type the phone code on the computer.'));

  $('#flip').onclick = () => { ls['wcam-facing'] = facing() === 'user' ? 'environment' : 'user'; location.reload(); };
  // OLED: drift the dim text so nothing burns in on an always-on screen
  setInterval(() => { $('#cam').style.transform = `translate(${Math.random() * 40 - 20}px,${Math.random() * 200}px)`; }, 60000);
  const wake = () => navigator.wakeLock?.request('screen').catch(() => {});
  wake();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && wake());
}

function computer(obs) {
  const pcId = q.get('pc') || (ls['wcam-pc'] ||= newId());
  let phone = q.get('phone') || ls['wcam-phone'];
  const video = obs ? $('#view') : $('#preview');
  const status = t => obs || say('#pc-status', t);
  const showLink = () => {
    $('#obs').hidden = false;
    $('#obs-link').value = `${location.origin}${location.pathname}?phone=${phone}&pc=${pcId}`;
  };
  if (obs) video.hidden = false; else { $('#pc').hidden = false; if (phone) showLink(); }
  video.onplaying = () => status('Live');

  let peer, conn, since = 0;
  const lobby = phone ? null : lobbyId().catch(() => null);
  keepPeer(pcId, p => {
    peer = p;
    p.on('call', call => {
      call.answer();
      call.on('stream', s => { video.srcObject = s; });
      call.on('close', () => { video.srcObject = null; });
    });
    p.on('error', e => { if (e.type === 'peer-unavailable') since = 0; });
  });

  // Retry forever: the phone may be asleep, reloading, or not set up yet.
  setInterval(async () => {
    if (!peer || peer.disconnected || conn?.open || Date.now() - since < 10000) return;
    conn?.close();
    since = Date.now();
    const target = phone || await lobby;
    if (!target) return status('Auto-discovery unavailable. Enter the phone code below.');
    status(phone ? 'Connecting to phone…' : 'Looking for the phone on this network…');
    conn = peer.connect(target);
    conn.on('data', id => {
      if (phone) return;
      phone = ls['wcam-phone'] = id;
      showLink();
      conn.close();
      since = 0;
    });
  }, 2000);

  if (obs) return;
  $('#copy').onclick = () => navigator.clipboard.writeText($('#obs-link').value);
  $('#use-code').onclick = () => { ls['wcam-phone'] = $('#code').value.trim(); location.reload(); };
}

document.querySelectorAll('.reset').forEach(b => b.onclick = () => { ls.clear(); location.reload(); });
document.querySelectorAll('[data-role]').forEach(b => b.onclick = () => { ls['wcam-role'] = b.dataset.role; location.reload(); });

const role = q.has('phone') ? 'obs' : ls['wcam-role'];
if (role === 'cam') camera();
else if (role === 'pc') computer(false);
else if (role === 'obs') computer(true);
else $('#pick').hidden = false;
