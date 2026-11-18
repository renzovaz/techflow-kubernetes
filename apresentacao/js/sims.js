// Simulações VISUAIS dos slides. Elas ilustram conceitos e NÃO se conectam a um cluster.
// As operações reais são feitas ao vivo com kubectl/Minikube (slides de demonstração).
(function () {
  'use strict';

  const rand = (n) => Math.random().toString(36).slice(2, 2 + n);
  const VERSIONS = {
    v1: { label: 'v1.0.0', cls: 'v1', broken: false },
    v2: { label: 'v2.0.0', cls: 'v2', broken: false },
    v3: { label: 'v3.0.0-bug', cls: 'v3', broken: true },
  };

  // ======================================================================
  // ClusterSim: Deployment → ReplicaSet → Pods, com escala, falhas, rollout e tráfego.
  // ======================================================================
  class ClusterSim {
    constructor(root) {
      this.root = root;
      this.box = root.querySelector('.cluster');
      this.logEl = root.querySelector('.sim-log');
      this.statusEl = root.querySelector('[data-status]');
      this.initial = Number(root.dataset.replicas || 1);
      this.timers = new Set();
      this.reset();
      root.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-act]');
        if (btn) { this.act(btn.dataset.act); return; }
        const podEl = e.target.closest('.pod');
        if (podEl && root.dataset.clickKill !== 'false') this.kill(podEl.dataset.id);
      });
      const slide = root.closest('.slide');
      if (slide) slide.addEventListener('slide:leave', () => this.stopTraffic());
    }

    later(fn, ms) { const t = setTimeout(() => { this.timers.delete(t); fn(); }, ms); this.timers.add(t); return t; }

    reset() {
      this.timers.forEach(clearTimeout); this.timers.clear();
      this.stopTraffic();
      this.revisions = [{ rev: 1, ver: 'v1', rs: rand(5) }];
      this.current = this.revisions[0];
      this.desired = this.initial;
      this.pods = [];
      this.rolling = false;
      if (this.logEl) this.logEl.innerHTML = '';
      for (let i = 0; i < this.desired; i++) this.pods.push(this.newPod(this.current, 'running'));
      this.log(`deployment/techflow-portal: ${this.desired} réplica(s) ${VERSIONS.v1.label}`, 'g');
      this.render();
    }

    newPod(revision, status = 'pending') {
      return { id: `${revision.rs}-${rand(5)}`, ver: revision.ver, rs: revision.rs, status, hits: 0 };
    }

    log(msg, cls = '') {
      if (!this.logEl) return;
      const line = document.createElement('div');
      if (cls) line.className = cls;
      const t = new Date().toLocaleTimeString('pt-BR');
      line.textContent = `${t}  ${msg}`;
      this.logEl.appendChild(line);
      this.logEl.scrollTop = this.logEl.scrollHeight;
    }

    ready() { return this.pods.filter((p) => p.status === 'running'); }

    render() {
      this.box.querySelectorAll('.pod').forEach((el) => { if (!this.pods.find((p) => p.id === el.dataset.id) && !el.classList.contains('dying')) el.remove(); });
      for (const p of this.pods) {
        let el = this.box.querySelector(`.pod[data-id="${p.id}"]`);
        if (!el) {
          el = document.createElement('button');
          el.type = 'button';
          el.className = 'pod';
          el.dataset.id = p.id;
          el.innerHTML = '<span class="ver"></span><span class="nm"></span><span class="st"></span>';
          this.box.appendChild(el);
        }
        const v = VERSIONS[p.ver];
        el.className = `pod ${v.cls} ${p.status === 'pending' ? 'pending' : ''} ${p.status === 'notready' ? 'notready' : ''}`;
        el.querySelector('.ver').textContent = v.label;
        el.querySelector('.nm').textContent = p.id;
        el.querySelector('.st').textContent = { running: p.hits ? `pronto · ${p.hits} req` : 'pronto', pending: 'criando…', notready: 'não pronto' }[p.status];
        el.setAttribute('aria-label', `Pod ${p.id}, ${v.label}, ${p.status}. Clique para excluir.`);
      }
      if (this.statusEl) {
        const r = this.ready().length;
        this.statusEl.textContent = `desejado: ${this.desired} · prontos: ${r} · revisão: ${this.current.rev} (${VERSIONS[this.current.ver].label})`;
      }
      const down = this.root.querySelector('[data-act="scale-"]');
      if (down) down.disabled = this.desired <= 1;
      const up = this.root.querySelector('[data-act="scale+"]');
      if (up) up.disabled = this.desired >= 6;
    }

    // ReplicaSet controller: compara desejado × atual e corrige
    reconcile() {
      if (this.rolling) return;
      const mine = this.pods.filter((p) => p.rs === this.current.rs);
      const diff = this.desired - mine.length;
      if (diff > 0) {
        for (let i = 0; i < diff; i++) {
          const p = this.newPod(this.current);
          this.pods.push(p);
          this.log(`ReplicaSet: ${mine.length + i}/${this.desired} → criando Pod ${p.id}`, 'w');
          this.later(() => { p.status = VERSIONS[p.ver].broken ? 'notready' : 'running'; this.log(`kubelet: Pod ${p.id} Running, readiness OK`, 'g'); this.render(); }, 900 + i * 250);
        }
      } else if (diff < 0) {
        mine.slice(diff).forEach((p) => this.remove(p, 'scale down: SIGTERM'));
      }
      this.render();
    }

    remove(p, why) {
      const el = this.box.querySelector(`.pod[data-id="${p.id}"]`);
      this.pods = this.pods.filter((x) => x !== p);
      this.log(`Pod ${p.id} removido (${why})`, 'r');
      if (el) { el.classList.add('dying'); setTimeout(() => el.remove(), 320); }
    }

    kill(id) {
      const p = this.pods.find((x) => x.id === id);
      if (!p || p.status === 'pending') return;
      this.remove(p, 'falha simulada');
      this.render();
      this.later(() => this.reconcile(), 500);
    }

    act(a) {
      if (a === 'scale+') { this.desired = Math.min(6, this.desired + 1); this.log(`kubectl scale --replicas=${this.desired}`); this.reconcile(); }
      if (a === 'scale-') { this.desired = Math.max(1, this.desired - 1); this.log(`kubectl scale --replicas=${this.desired}`); this.reconcile(); }
      if (a === 'scale3') { this.desired = 3; this.log('kubectl scale --replicas=3'); this.reconcile(); }
      if (a === 'kill') { const r = this.ready(); if (r.length) this.kill(r[Math.floor(Math.random() * r.length)].id); }
      if (a === 'v2' || a === 'v3') this.rollout(a);
      if (a === 'undo') this.undo();
      if (a === 'traffic') this.toggleTraffic();
      if (a === 'reset') this.reset();
    }

    // Rolling update com maxSurge=1 e maxUnavailable=0
    rollout(ver, isUndo = false) {
      if (this.rolling || this.current.ver === ver) return;
      const rev = isUndo
        ? { rev: this.revisions.length + 1, ver, rs: this.revisions.slice().reverse().find((r) => r.ver === ver).rs }
        : { rev: this.revisions.length + 1, ver, rs: rand(5) };
      this.revisions.push(rev);
      const old = this.current;
      this.current = rev;
      this.rolling = true;
      this.log(`${isUndo ? 'kubectl rollout undo' : 'kubectl set image'} → ${VERSIONS[ver].label} (revisão ${rev.rev})`, 'w');
      const step = () => {
        const oldPods = this.pods.filter((p) => p.rs !== rev.rs);
        const newPods = this.pods.filter((p) => p.rs === rev.rs);
        if (!oldPods.length && newPods.length >= this.desired) { this.rolling = false; this.log(`rollout concluído: ${this.desired}/${this.desired} em ${VERSIONS[ver].label}`, 'g'); this.render(); return; }
        // surge: cria 1 Pod novo
        const p = this.newPod(rev);
        this.pods.push(p);
        this.log(`novo ReplicaSet ${rev.rs}: criando Pod ${p.id}`);
        this.render();
        this.later(() => {
          if (VERSIONS[ver].broken) {
            p.status = 'notready';
            this.log(`readinessProbe falhou em ${p.id}: sem tráfego`, 'r');
            this.render();
            this.later(() => { this.rolling = 'stuck'; this.log('ProgressDeadlineExceeded: rollout parado. Pods antigos continuam atendendo.', 'r'); this.render(); }, 1800);
            return;
          }
          p.status = 'running';
          const victim = this.pods.find((x) => x.rs !== rev.rs);
          if (victim) this.remove(victim, 'substituído pela nova versão');
          this.render();
          this.later(step, 700);
        }, 1100);
      };
      void old;
      step();
    }

    undo() {
      const prev = this.revisions.slice(0, -1).reverse().find((r) => r.ver !== this.current.ver && !VERSIONS[r.ver].broken);
      if (!prev) return;
      // descarta Pods da versão problemática
      this.timers.forEach(clearTimeout); this.timers.clear();
      this.pods.filter((p) => p.rs === this.current.rs).forEach((p) => this.remove(p, 'rollback'));
      this.rolling = false;
      const ver = prev.ver;
      const healthyOld = this.pods.filter((p) => p.ver === ver);
      if (healthyOld.length >= this.desired) {
        this.revisions.push({ rev: this.revisions.length + 1, ver, rs: healthyOld[0].rs });
        this.current = this.revisions[this.revisions.length - 1];
        this.log(`kubectl rollout undo → ${VERSIONS[ver].label} (Pods antigos já estavam prontos)`, 'g');
        this.render();
      } else {
        this.rollout(ver, true);
      }
    }

    // Service: envia requisições a Pods prontos (seleção aleatória, como o kube-proxy em modo iptables)
    toggleTraffic() {
      const btn = this.root.querySelector('[data-act="traffic"]');
      if (this.trafficTimer) { this.stopTraffic(); return; }
      if (btn) btn.textContent = 'Parar tráfego';
      this.trafficTimer = setInterval(() => {
        const r = this.ready();
        const counter = this.root.querySelector('[data-fail]');
        if (!r.length) { if (counter) counter.textContent = Number(counter.textContent) + 1; return; }
        const p = r[Math.floor(Math.random() * r.length)];
        p.hits += 1;
        const el = this.box.querySelector(`.pod[data-id="${p.id}"]`);
        if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 260); }
        const ok = this.root.querySelector('[data-ok]');
        if (ok) ok.textContent = Number(ok.textContent) + 1;
        this.render();
      }, 380);
    }
    stopTraffic() {
      clearInterval(this.trafficTimer); this.trafficTimer = null;
      const btn = this.root.querySelector('[data-act="traffic"]');
      if (btn) btn.textContent = 'Enviar tráfego';
    }
  }

  // ======================================================================
  // Sem orquestração × com Kubernetes
  // ======================================================================
  function versus(root) {
    const left = root.querySelectorAll('[data-side="manual"] .ctr');
    const right = root.querySelectorAll('[data-side="k8s"] .ctr');
    const lStatus = root.querySelector('[data-side="manual"] .status-line');
    const rStatus = root.querySelector('[data-side="k8s"] .status-line');
    let manualTimer = null;
    function update() {
      const ld = root.querySelectorAll('[data-side="manual"] .ctr.down').length;
      const rd = root.querySelectorAll('[data-side="k8s"] .ctr.down').length;
      lStatus.className = `status-line ${ld ? 'bad' : 'ok'}`;
      lStatus.textContent = ld ? `${ld} contêiner(es) fora do ar: aguardando alguém perceber…` : 'todos os contêineres no ar';
      rStatus.className = `status-line ${rd ? 'bad' : 'ok'}`;
      rStatus.textContent = rd ? 'ReplicaSet detectou a falha: recriando…' : 'estado desejado = estado atual (3/3)';
    }
    root.querySelector('[data-act="fail"]').addEventListener('click', () => {
      const i = Math.floor(Math.random() * left.length);
      left[i].classList.add('down');
      right[i].classList.add('down');
      update();
      setTimeout(() => { right[i].classList.remove('down'); update(); }, 1600);
    });
    root.querySelector('[data-act="manual"]').addEventListener('click', () => {
      clearTimeout(manualTimer);
      lStatus.textContent = 'operador acessando o servidor via SSH…';
      manualTimer = setTimeout(() => { left.forEach((c) => c.classList.remove('down')); update(); }, 2200);
    });
    update();
  }

  // ======================================================================
  // Diagrama de arquitetura: componentes clicáveis + fluxo do "kubectl apply"
  // ======================================================================
  function flow(root) {
    const caption = root.querySelector('[data-caption]');
    const steps = Array.from(root.querySelectorAll('[data-step]'));
    const hots = Array.from(root.querySelectorAll('.dg-hot'));
    const STEP_TEXT = [
      '1 · kubectl envia o Deployment ao API Server, que valida e grava no etcd.',
      '2 · O Controller Manager percebe o novo Deployment e cria o ReplicaSet e os Pods.',
      '3 · O Scheduler escolhe um nó para cada Pod sem nó atribuído.',
      '4 · O kubelet do nó vê o Pod e pede ao runtime (containerd) para iniciar o contêiner.',
      '5 · O kubelet informa o status ao API Server; o kube-proxy passa a encaminhar o tráfego do Service.',
    ];
    let timer = null;
    function lightAll(on) { steps.forEach((s) => s.classList.toggle('lit', on)); }
    lightAll(true);
    hots.forEach((h) => {
      const show = () => { hots.forEach((x) => x.classList.toggle('on', x === h)); caption.innerHTML = `<strong>${h.dataset.name}</strong>: ${h.dataset.desc}`; };
      h.addEventListener('click', show);
      h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
    });
    root.querySelector('[data-act="play"]').addEventListener('click', () => {
      clearInterval(timer);
      lightAll(false);
      let i = 0;
      const tick = () => {
        const n = i + 1;
        steps.forEach((s) => { if (Number(s.dataset.step) <= n) s.classList.add('lit'); });
        caption.textContent = STEP_TEXT[i];
        i += 1;
        if (i >= STEP_TEXT.length) clearInterval(timer);
      };
      tick();
      timer = setInterval(tick, 2300);
    });
  }

  // ======================================================================
  // Laço de reconciliação (slide "O que é Kubernetes")
  // ======================================================================
  function loop(root) {
    const cells = Array.from(root.querySelectorAll('.panel'));
    let i = 0, timer = null;
    const slide = root.closest('.slide');
    slide.addEventListener('slide:enter', () => {
      clearInterval(timer);
      timer = setInterval(() => {
        cells.forEach((c, k) => { c.style.borderColor = k === i ? 'var(--cobalt)' : ''; c.style.boxShadow = k === i ? '0 0 0 3px var(--cobalt-soft)' : ''; });
        i = (i + 1) % cells.length;
      }, 1100);
    });
    slide.addEventListener('slide:leave', () => clearInterval(timer));
  }

  document.querySelectorAll('[data-sim="cluster"]').forEach((el) => new ClusterSim(el));
  document.querySelectorAll('[data-sim="versus"]').forEach(versus);
  document.querySelectorAll('[data-sim="flow"]').forEach(flow);
  document.querySelectorAll('[data-sim="loop"]').forEach(loop);
})();
