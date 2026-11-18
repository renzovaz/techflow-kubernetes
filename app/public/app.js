// TechFlow Portal — front-end. Consulta /api/info periodicamente e mostra
// qual Pod respondeu, para tornar visível o balanceamento feito pelo Service.
'use strict';

const $ = (id) => document.getElementById(id);
const state = { timer: null, interval: 1000, running: true, ok: 0, fail: 0, perPod: new Map(), trail: [], lastPod: null };

const RELEASE_NOTES = {
  blue: ['<strong>v1.0.0</strong> — versão inicial do portal em contêiner.', 'Exibe o Pod, a configuração e o status dos segredos.'],
  green: ['<strong>v2.0.0</strong> — nova identidade visual (verde).', 'Indicador de latência por requisição.', 'Publicada com <em>rolling update</em>, sem indisponibilidade.'],
  red: ['<strong>v3.0.0-bug</strong> — versão com defeito proposital.', 'A <em>readinessProbe</em> falha: o Kubernetes não envia tráfego a este Pod.', 'Se você está vendo esta tela, abriu o Pod diretamente (port-forward).'],
  gray: ['Versão de desenvolvimento.'],
};

// Cor estável por nome de Pod (hash simples → matiz HSL).
function podColor(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `hsl(${h % 360} 65% 48%)`;
}
function shortPod(name) {
  // techflow-portal-6c9f7d8b5-x2kq9 → …6c9f7d8b5-x2kq9 (hash do ReplicaSet + sufixo do Pod)
  const parts = name.split('-');
  return parts.length > 2 ? parts.slice(-2).join('-') : name;
}
function fmtUptime(s) {
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${s % 60} s`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}
function escapeHtml(v) {
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function render(info, latency) {
  document.body.dataset.themeVersion = info.theme;
  $('company').textContent = info.config.companyName;
  $('env-pill').textContent = `ambiente: ${info.config.environment}`;
  $('version-pill').textContent = `v${info.version}`;
  document.title = `TechFlow Portal v${info.version}`;

  const h1 = $('pod-name');
  if (state.lastPod !== info.pod.name) {
    h1.textContent = info.pod.name;
    h1.classList.remove('flash'); void h1.offsetWidth; h1.classList.add('flash');
    state.lastPod = info.pod.name;
  }
  $('pod-ip').textContent = info.pod.ip;
  $('pod-node').textContent = info.pod.node;
  $('pod-ns').textContent = info.pod.namespace;
  $('pod-uptime').textContent = fmtUptime(info.uptimeSeconds);
  $('pod-requests').textContent = info.requestsServed;
  $('latency').textContent = `${latency} ms`;
  $('welcome').textContent = info.config.welcomeMessage;

  $('config-table').innerHTML = [
    ['COMPANY_NAME', info.config.companyName],
    ['APP_ENVIRONMENT', info.config.environment],
    ['WELCOME_MESSAGE', info.config.welcomeMessage],
    ['LOG_LEVEL', info.config.logLevel],
  ].map(([k, v]) => `<tr><th>${k}</th><td>${escapeHtml(v)}</td></tr>`).join('');

  $('secret-table').innerHTML = Object.entries(info.secrets).map(([k, s]) => {
    const cell = s.configured
      ? `<span class="ok">configurado</span> · ${s.length} caracteres · sha256:${s.fingerprint}…`
      : '<span class="no">não configurado</span>';
    return `<tr><th>${k}</th><td>${cell}</td></tr>`;
  }).join('');

  $('release-notes').innerHTML = '<ul>' + (RELEASE_NOTES[info.theme] || RELEASE_NOTES.gray).map((n) => `<li>${n}</li>`).join('') + '</ul>';
}

function renderStats() {
  $('count-ok').textContent = state.ok;
  $('count-fail').textContent = state.fail;
  $('count-pods').textContent = state.perPod.size;

  const max = Math.max(1, ...[...state.perPod.values()].map((p) => p.count));
  $('bars').innerHTML = [...state.perPod.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .map(([name, p]) => `
      <div class="bar" title="${escapeHtml(name)} · v${escapeHtml(p.version)}">
        <span class="name"><span class="dot" style="background:${podColor(name)}"></span>${escapeHtml(shortPod(name))} <small>v${escapeHtml(p.version)}</small></span>
        <span class="track"><span class="fill" style="width:${(p.count / max) * 100}%;background:${podColor(name)}"></span></span>
        <span class="num">${p.count}</span>
      </div>`).join('');

  $('trail').innerHTML = state.trail.map((t) => t.fail
    ? '<i class="fail" title="sem resposta"></i>'
    : `<i style="background:${podColor(t.pod)}" title="${escapeHtml(t.pod)}"></i>`).join('');
}

function record(entry) {
  state.trail.push(entry);
  if (state.trail.length > 40) state.trail.shift();
}

async function poll() {
  const t0 = performance.now();
  try {
    const res = await fetch('/api/info', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const info = await res.json();
    const latency = Math.round(performance.now() - t0);
    state.ok += 1;
    const p = state.perPod.get(info.pod.name) || { count: 0, version: info.version };
    p.count += 1; p.version = info.version;
    state.perPod.set(info.pod.name, p);
    record({ pod: info.pod.name });
    render(info, latency);
  } catch (err) {
    state.fail += 1;
    record({ fail: true });
  }
  renderStats();
}

function schedule() {
  clearInterval(state.timer);
  if (state.running) state.timer = setInterval(poll, state.interval);
}

$('btn-toggle').addEventListener('click', () => {
  state.running = !state.running;
  $('btn-toggle').textContent = state.running ? 'Pausar' : 'Retomar';
  schedule();
});
$('interval').addEventListener('change', (e) => { state.interval = Number(e.target.value); schedule(); });
$('btn-reset').addEventListener('click', () => {
  state.ok = 0; state.fail = 0; state.perPod.clear(); state.trail = [];
  renderStats();
});
$('btn-crash').addEventListener('click', async () => {
  const out = $('crash-result');
  out.textContent = 'Enviando…';
  try {
    const res = await fetch('/api/crash', { method: 'POST' });
    const data = await res.json();
    out.textContent = `Pod ${data.crashed} vai encerrar o processo. Acompanhe no terminal: kubectl get pods -n techflow -w`;
  } catch {
    out.textContent = 'Não foi possível enviar a requisição.';
  }
});

poll();
schedule();
