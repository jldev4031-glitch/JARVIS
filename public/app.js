const $ = id => document.getElementById(id);
const token = document.querySelector('meta[name="jarvis-token"]').content;
let sound = true, busy = false, listening = false, recognition;
function addMessage(who, text, source, title, search) {
  const box = document.createElement('div');
  box.className = 'message' + (who === 'VOCÊ' ? ' user' : '');
  const label = document.createElement('span'); label.className = 'label'; label.textContent = who; box.append(label);
  const content = document.createElement('span'); content.textContent = text; box.append(content);
  if (source || search) {
    const link = document.createElement('a');
    link.href = source || 'https://www.google.com/search?q=' + encodeURIComponent(search);
    link.textContent = title || 'Pesquisar no Google'; link.target = '_blank'; link.rel = 'noopener noreferrer'; box.append(link);
  }
  $('messages').append(box); $('messages').scrollTop = $('messages').scrollHeight;
}
function speak(text) {
  if (!sound || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'pt-BR';
  const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase() === 'pt-br');
  if (voice) utterance.voice = voice;
  speechSynthesis.speak(utterance);
}
function status(text) { $('status').textContent = text; }
async function send(text) {
  text = text.trim(); if (!text || busy) return;
  busy = true; $('input').value = ''; addMessage('VOCÊ', text); status('PROCESSANDO');
  try {
    const response = await fetch('/api/command', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Jarvis-Token': token }, body: JSON.stringify({ text }) });
    if (!response.ok) throw new Error();
    const result = await response.json();
    addMessage('JARVIS', result.text, result.source, result.sourceTitle, result.search); speak(result.text);
  } catch { addMessage('JARVIS', 'Não consegui conectar ao assistente local. Verifique se a janela do JARVIS está aberta.'); }
  finally { busy = false; status('AGUARDANDO COMANDO'); }
}
$('form').addEventListener('submit', e => { e.preventDefault(); send($('input').value); });
document.querySelectorAll('[data-command]').forEach(button => button.addEventListener('click', () => send(button.dataset.command)));
$('clear').addEventListener('click', () => { $('messages').replaceChildren(); addMessage('JARVIS', 'Conversa limpa. Como posso ajudar?'); });
$('sound').addEventListener('click', () => {
  sound = !sound; $('sound').setAttribute('aria-pressed', String(sound)); $('sound-state').textContent = sound ? 'ON' : 'OFF';
  if (!sound && 'speechSynthesis' in window) speechSynthesis.cancel();
});
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
function stopListening() {
  listening = false; $('mic').classList.remove('active'); $('mic').setAttribute('aria-label', 'Ativar microfone'); status(busy ? 'PROCESSANDO' : 'AGUARDANDO COMANDO');
}
$('mic').addEventListener('click', () => {
  if (listening) { recognition?.stop(); stopListening(); return; }
  if (!SpeechRecognition) { addMessage('JARVIS', 'Este navegador não oferece reconhecimento de voz. Experimente Chrome ou Edge, ou digite seu comando.'); return; }
  if (busy) return;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  recognition = new SpeechRecognition(); recognition.lang = 'pt-BR'; recognition.interimResults = false; recognition.continuous = false;
  recognition.onstart = () => { listening = true; $('mic').classList.add('active'); $('mic').setAttribute('aria-label', 'Parar microfone'); status('OUVINDO'); };
  recognition.onresult = e => { const transcript = e.results[0][0].transcript; stopListening(); send(transcript); };
  recognition.onerror = e => {
    stopListening();
    const message = e.error === 'not-allowed' ? 'Permita o acesso ao microfone nas configurações do navegador.' : 'Não consegui reconhecer a voz. Confira o microfone e a conexão do navegador.';
    addMessage('JARVIS', message);
  };
  recognition.onend = stopListening;
  try { recognition.start(); } catch { stopListening(); addMessage('JARVIS', 'Não consegui iniciar o microfone.'); }
});
function updateClock() { $('clock').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
updateClock(); setInterval(updateClock, 1000);
addMessage('JARVIS', 'Olá! Sou seu assistente. Posso abrir programas, pesquisar na web e consultar informações. Digite “ajuda” para conhecer os comandos.');

// A rotating wireframe sphere, projected onto the canvas.
const canvas = $('orb'), ctx = canvas.getContext('2d');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let angle = 0;
function draw() {
  const rect = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = rect.width, h = rect.height;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * .34;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.65);
  glow.addColorStop(0, '#4ce2d438'); glow.addColorStop(.55, '#36c3bb18'); glow.addColorStop(1, '#36c3bb00');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  function project(x, y, z) {
    const xx = x * Math.cos(angle) - z * Math.sin(angle), zz = x * Math.sin(angle) + z * Math.cos(angle);
    const yy = y * .96 - zz * .28, depth = y * .28 + zz * .96;
    return [cx + xx, cy + yy, depth];
  }
  function line(points) {
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  }
  ctx.lineWidth = .8; ctx.strokeStyle = '#65e8dba0';
  for (let j = 1; j < 12; j++) {
    const lat = Math.PI * j / 12 - Math.PI / 2, pts = [];
    for (let i = 0; i <= 80; i++) { const a = i * Math.PI / 40; pts.push(project(r * Math.cos(lat) * Math.cos(a), r * Math.sin(lat), r * Math.cos(lat) * Math.sin(a))); }
    line(pts);
  }
  ctx.strokeStyle = '#55d5cb75';
  for (let j = 0; j < 18; j++) {
    const lon = j * Math.PI / 9, pts = [];
    for (let i = 0; i <= 48; i++) { const a = i * Math.PI / 24; pts.push(project(r * Math.sin(a) * Math.cos(lon), r * Math.cos(a), r * Math.sin(a) * Math.sin(lon))); }
    line(pts);
  }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-.24);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(0, 0, r * (1.34 + i * .13), r * (.41 + i * .1), 0, 0, Math.PI * 2);
    ctx.strokeStyle = i === 1 ? '#79f3e9a0' : '#45c4ba50'; ctx.stroke();
  }
  const a = angle * 2;
  ctx.fillStyle = '#a5fff3'; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.47, Math.sin(a) * r * .51, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  if (!reduced) { angle += .004; requestAnimationFrame(draw); }
}
draw(); window.addEventListener('resize', () => { if (reduced) draw(); });
