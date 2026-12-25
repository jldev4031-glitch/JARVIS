const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');

const token = crypto.randomBytes(32).toString('hex');
const root = path.join(__dirname, 'public');
const files = new Map([['/', ['index.html', 'text/html; charset=utf-8']], ['/style.css', ['style.css', 'text/css; charset=utf-8']], ['/app.js', ['app.js', 'text/javascript; charset=utf-8']]]);
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const apps = {
  calculadora: ['calc.exe'], bloco: ['notepad.exe'], notas: ['notepad.exe'],
  explorador: ['explorer.exe'], arquivos: ['explorer.exe'],
  configuracoes: ['explorer.exe', 'ms-settings:'], navegador: ['browser'],
  internet: ['browser'], google: ['browser'], paint: ['mspaint.exe'], terminal: ['wt.exe']
};
function calculate(input) {
  let s = normalize(input).replace(/^(?:jarvis[,\s]+)?(?:quanto (?:e|sao)|calcule|calcular)\s+/, '')
    .replace(/[?=]+$/, '').replace(/,/g, '.').replace(/\bmais\b/g, '+')
    .replace(/\bmenos\b/g, '-').replace(/\bvezes\b/g, '*').replace(/\bdividido por\b/g, '/')
    .replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/\s/g, '');
  if (!/^[\d.+*/()-]+$/.test(s) || !/[+*/-]/.test(s) || s.length > 100) return null;
  const tokens = s.match(/\d*\.?\d+|[()+*/-]/g);
  if (!tokens || tokens.join('') !== s) return null;
  let i = 0;
  function factor() {
    const t = tokens[i++];
    if (t === '-') return -factor();
    if (t === '+') return factor();
    if (t === '(') { const v = sum(); if (tokens[i++] !== ')') throw Error(); return v; }
    if (t === undefined || !/^\d*\.?\d+$/.test(t)) throw Error();
    return Number(t);
  }
  function product() { let v = factor(); while (tokens[i] === '*' || tokens[i] === '/') { const op = tokens[i++], n = factor(); v = op === '*' ? v * n : v / n; } return v; }
  function sum() { let v = product(); while (tokens[i] === '+' || tokens[i] === '-') { const op = tokens[i++], n = product(); v = op === '+' ? v + n : v - n; } return v; }
  try { const v = sum(); if (i !== tokens.length) return null; return Number.isFinite(v) ? String(Number(v.toPrecision(12))).replace('.', ',') : 'indefinido'; } catch { return null; }
}
function launch(program, args = []) {
  const child = spawn(program, args, { detached: true, stdio: 'ignore', windowsHide: true, shell: false });
  child.on('error', () => {});
  child.unref();
}
function openUrl(url) { launch('rundll32.exe', ['url.dll,FileProtocolHandler', url]); }
function classify(input) {
  const result = calculate(input.replace(/^jarvis[,\s]+/i, ''));
  if (result !== null) return { type: 'calculation', result };
  const n = normalize(input).replace(/[.!?]+$/, '');
  const cleaned = n.replace(/^(jarvis[,\s]+|por favor[,\s]+)/, '').replace(/\s+por favor$/, '');
  if (/^(ajuda|help|comandos|o que voce faz)$/.test(cleaned)) return { type: 'help' };
  if (/^(que horas (sao|e)|horas|hora|horario|qual (e )?a hora)$/.test(cleaned)) return { type: 'time' };
  if (/^(data|que dia e hoje|qual (e )?a data( de hoje)?|data de hoje)$/.test(cleaned)) return { type: 'date' };
  const op = cleaned.match(/^(?:abra|abrir|abre|inicie|iniciar|inicia)\s+(?:o |a |os |as )?(.+)$/);
  if (op) {
    const key = op[1].replace(/^(bloco de notas)$/, 'bloco').replace(/^(explorador de arquivos)$/, 'explorador');
    return apps[key] ? { type: 'app', key } : { type: 'unknownApp' };
  }
  const search = cleaned.match(/^(?:pesquise|pesquisar|pesquisa|busque|buscar|procure|procurar|google)\s+(?:por\s+)?(.+)$/);
  if (search) {
    const original = input.replace(/^jarvis[,\s]+/i, '').replace(/^por favor[,\s]+/i, '').replace(/\s+por favor[.!?]*$/i, '');
    const match = original.match(/^(?:pesquise|pesquisar|pesquisa|busque|buscar|procure|procurar|google)\s+(?:por\s+)?(.+)$/i);
    return { type: 'search', query: match?.[1] || search[1] };
  }
  if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai|hello)$/.test(cleaned)) return { type: 'hello' };
  return { type: 'question', query: input.replace(/^jarvis[,\s]+/i, '').trim() };
}
async function answerQuestion(query) {
  if (query.length > 300) return { text: 'Faça uma pergunta mais curta para consultar a Wikipédia.' };
  try {
    const term = query.replace(/^(?:o que (?:é|e)|quem (?:é|e|foi)|qual (?:é|e))\s+/i, '').replace(/[?!.]+$/, '').trim() || query;
    const params = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: term, gsrlimit: '1', prop: 'extracts|info', exintro: '1', explaintext: '1', exsentences: '3', inprop: 'url', redirects: '1', format: 'json' });
    const response = await fetch('https://pt.wikipedia.org/w/api.php?' + params, { headers: { 'User-Agent': 'JarvisLocal/1.0 (personal desktop assistant)' }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('network');
    const data = await response.json();
    const page = Object.values(data.query?.pages || {})[0];
    if (!page?.extract) return { text: 'Não encontrei uma resposta na Wikipédia. Tente pesquisar no Google.', search: query };
    return { text: page.extract.slice(0, 1100), source: /^https:\/\/pt\.wikipedia\.org\//.test(page.fullurl || '') ? page.fullurl : null, sourceTitle: page.title };
  } catch { return { text: 'Não consegui consultar a Wikipédia. Verifique a conexão ou tente uma pesquisa no Google.', search: query }; }
}
async function execute(input) {
  const cmd = classify(input);
  switch (cmd.type) {
    case 'calculation': return { text: 'O resultado é ' + cmd.result + '.' };
    case 'help': return { text: 'Posso abrir calculadora, bloco de notas, arquivos, configurações, navegador, Paint e terminal. Diga “pesquise sobre Saturno”, “que horas são” ou faça uma pergunta.' };
    case 'hello': return { text: 'Olá! Estou pronto. Como posso ajudar?' };
    case 'time': return { text: 'Agora são ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + '.' };
    case 'date': return { text: 'Hoje é ' + new Date().toLocaleDateString('pt-BR', { dateStyle: 'full' }) + '.' };
    case 'unknownApp': return { text: 'Esse programa ainda não está na lista. Diga “ajuda” para ver os disponíveis.' };
    case 'app': {
      const [program, ...args] = apps[cmd.key];
      if (program === 'browser') openUrl('https://www.google.com/'); else launch(program, args);
      return { text: 'Solicitei a abertura de ' + cmd.key + '.' };
    }
    case 'search': {
      const url = 'https://www.google.com/search?q=' + encodeURIComponent(cmd.query);
      openUrl(url); return { text: 'Abri a pesquisa no Google.', source: url, sourceTitle: 'Pesquisa no Google' };
    }
    default: return answerQuestion(cmd.query);
  }
}
const server = http.createServer(async (req, res) => {
  const send = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
  const port = server.address()?.port;
  if (req.headers.host !== `127.0.0.1:${port}`) return send(403, { error: 'Acesso recusado.' });
  const pathname = new URL(req.url, `http://127.0.0.1:${port}`).pathname;
  if (req.method === 'GET' && files.has(pathname)) {
    const [name, type] = files.get(pathname);
    try {
      let body = fs.readFileSync(path.join(root, name), 'utf8');
      if (name === 'index.html') body = body.replace('__TOKEN__', token);
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'" });
      return res.end(body);
    } catch { return send(500, { error: 'Arquivo indisponível.' }); }
  }
  if (pathname !== '/api/command' || req.method !== 'POST') return send(404, { error: 'Não encontrado.' });
  if (req.headers['x-jarvis-token'] !== token || (req.headers.origin && req.headers.origin !== `http://127.0.0.1:${port}`)) return send(403, { error: 'Acesso recusado.' });
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 4096) return send(413, { error: 'Comando muito longo.' }); }
  try {
    const input = JSON.parse(body).text;
    if (typeof input !== 'string' || !input.trim() || input.length > 500) return send(400, { error: 'Comando inválido.' });
    return send(200, await execute(input.trim()));
  } catch { return send(500, { error: 'Não foi possível executar o comando.' }); }
});
if (require.main === module) server.listen(0, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${server.address().port}/`;
  console.log('JARVIS ativo em ' + url + '\nMantenha esta janela aberta. Pressione Ctrl+C para encerrar.');
  openUrl(url);
});
module.exports = { classify, execute, server };
