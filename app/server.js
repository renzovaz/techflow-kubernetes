// TechFlow Portal — aplicação de demonstração para o laboratório Kubernetes.
// Usa somente módulos nativos do Node.js (sem npm install), para manter a imagem pequena.
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT || 8080);
const STARTED_AT = new Date();
let requestsServed = 0;
let shuttingDown = false;

// ---------------------------------------------------------------------------
// Dados vindos do Kubernetes
// ---------------------------------------------------------------------------
// Versão: gravada na imagem durante o docker build (ARG/ENV no Dockerfile).
const APP_VERSION = process.env.APP_VERSION || '0.0.0-dev';
// Defeito proposital (imagem 3.0.0-bug): a readinessProbe falha.
const APP_BROKEN = process.env.APP_BROKEN === 'true';

// Downward API: o Kubernetes injeta informações do próprio Pod.
const pod = {
  name: process.env.POD_NAME || os.hostname(),
  namespace: process.env.POD_NAMESPACE || 'local',
  node: process.env.NODE_NAME || 'local',
  ip: process.env.POD_IP || '127.0.0.1',
};

// ConfigMap: configuração não sensível (envFrom: configMapRef).
const config = {
  companyName: process.env.COMPANY_NAME || 'TechFlow Solutions',
  environment: process.env.APP_ENVIRONMENT || 'local',
  welcomeMessage: process.env.WELCOME_MESSAGE || 'Configuração padrão embutida (ConfigMap não carregado)',
  logLevel: process.env.LOG_LEVEL || 'info',
};

// Secret: o valor NUNCA é exibido. Mostramos apenas se existe e uma impressão
// digital (SHA-256 truncado), para provar que o valor mudou sem revelá-lo.
function describeSecret(value) {
  if (!value) return { configured: false };
  const fingerprint = crypto.createHash('sha256').update(value).digest('hex').slice(0, 8);
  return { configured: true, length: value.length, fingerprint };
}
const secrets = {
  DATABASE_PASSWORD: describeSecret(process.env.DATABASE_PASSWORD),
  API_TOKEN: describeSecret(process.env.API_TOKEN),
};

// Cor por versão principal: v1 azul, v2 verde, v3 vermelho.
const major = APP_VERSION.split('.')[0];
const theme = { '1': 'blue', '2': 'green', '3': 'red' }[major] || 'gray';

// ---------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------
function log(level, msg, extra = {}) {
  const order = { debug: 10, info: 20, warn: 30, error: 40 };
  if ((order[level] || 20) < (order[config.logLevel] || 20)) return;
  // Logs em JSON na saída padrão: lidos com "kubectl logs".
  console.log(JSON.stringify({ time: new Date().toISOString(), level, pod: pod.name, version: APP_VERSION, msg, ...extra }));
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    // Cada requisição abre uma conexão nova. Assim o Service (kube-proxy)
    // pode escolher outro Pod a cada chamada e o balanceamento fica visível.
    'Connection': 'close',
    'X-Served-By': pod.name,
    'X-App-Version': APP_VERSION,
  });
  res.end(payload);
}

const STATIC = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
};
const PUBLIC_DIR = path.join(__dirname, 'public');
const staticCache = {};
for (const [route, [file]] of Object.entries(STATIC)) {
  staticCache[route] = fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8');
}

// ---------------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------------
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const route = url.pathname;

  // Probe de liveness: "o processo está vivo?"
  if (route === '/healthz') return send(res, 200, { status: 'alive', pod: pod.name });

  // Probe de readiness: "posso receber tráfego?"
  if (route === '/readyz') {
    if (shuttingDown) return send(res, 503, { status: 'shutting-down', pod: pod.name });
    if (APP_BROKEN) {
      log('error', 'readiness falhou: defeito proposital da versão ' + APP_VERSION);
      return send(res, 503, { status: 'not-ready', reason: 'defeito proposital da versão ' + APP_VERSION });
    }
    return send(res, 200, { status: 'ready', pod: pod.name });
  }

  if (route === '/api/info' && req.method === 'GET') {
    requestsServed += 1;
    log('debug', 'GET /api/info');
    return send(res, 200, {
      pod,
      version: APP_VERSION,
      theme,
      broken: APP_BROKEN,
      config,
      secrets,
      startedAt: STARTED_AT.toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      requestsServed,
      serverTime: new Date().toISOString(),
    });
  }

  // Simula uma falha grave: o processo termina com código 1.
  // O kubelet detecta o contêiner encerrado e o reinicia (RESTARTS + 1).
  if (route === '/api/crash' && req.method === 'POST') {
    log('error', 'falha simulada solicitada: encerrando o processo');
    send(res, 202, { crashed: pod.name, message: 'Processo será encerrado em 300 ms' });
    setTimeout(() => process.exit(1), 300);
    return;
  }

  if (STATIC[route] && req.method === 'GET') {
    return send(res, 200, staticCache[route], STATIC[route][1]);
  }

  return send(res, 404, { error: 'rota não encontrada', path: route });
});

server.listen(PORT, () => {
  log('info', `TechFlow Portal ${APP_VERSION} ouvindo na porta ${PORT}`, { node: pod.node, broken: APP_BROKEN });
});

// Encerramento gracioso: o Kubernetes envia SIGTERM antes de remover o Pod
// (scale down, rolling update, kubectl delete). Paramos de aceitar tráfego e saímos.
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  log('info', `${signal} recebido: encerrando com segurança`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
