// Motor da apresentação: navegação, escala do palco, progresso, tela cheia, visão geral e cópia de comandos.
(function () {
  'use strict';

  const deck = document.querySelector('.deck');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const progress = document.querySelector('.progress');
  const countEl = document.querySelector('.hud .count');
  const titleEl = document.querySelector('.hud .title');
  const overview = document.getElementById('overview');
  let current = 0;

  // ---------- Escala do palco 1280×720 ----------
  function fit() {
    const narrow = window.matchMedia('(max-width: 820px), (max-height: 430px)').matches;
    if (narrow) { deck.style.transform = ''; return; }
    const s = Math.min(window.innerWidth / 1280, (window.innerHeight - 8) / 720);
    deck.style.transform = `scale(${s})`;
  }
  window.addEventListener('resize', fit);

  // ---------- Navegação ----------
  function titleOf(slide) {
    return slide.dataset.title || (slide.querySelector('h1, h2') || {}).textContent || '';
  }

  function go(index, { fromHash = false } = {}) {
    index = Math.max(0, Math.min(slides.length - 1, index));
    const prev = slides[current];
    slides.forEach((s, i) => {
      s.classList.toggle('is-active', i === index);
      s.classList.toggle('is-past', i < index);
      s.setAttribute('aria-hidden', i === index ? 'false' : 'true');
    });
    if (prev !== slides[index]) prev.dispatchEvent(new CustomEvent('slide:leave'));
    current = index;
    const slide = slides[index];
    slide.dispatchEvent(new CustomEvent('slide:enter'));
    progress.style.width = `${((index + 1) / slides.length) * 100}%`;
    countEl.textContent = `${index + 1} / ${slides.length}`;
    titleEl.textContent = titleOf(slide).trim();
    if (!fromHash) {
      try { history.replaceState(null, '', `#slide-${index + 1}`); } catch (e) { /* ambiente sem history */ }
    }
    if (window.matchMedia('(max-width: 820px)').matches) window.scrollTo(0, 0);
  }
  const next = () => go(current + 1);
  const prev = () => go(current - 1);

  function fromHash() {
    const m = /^#slide-(\d+)$/.exec(location.hash);
    if (m) go(Number(m[1]) - 1, { fromHash: true });
  }
  window.addEventListener('hashchange', fromHash);

  // ---------- Tela cheia ----------
  function toggleFullscreen() {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      (el.requestFullscreen ? el.requestFullscreen() : Promise.reject()).catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  // ---------- Visão geral ----------
  function buildOverview() {
    const list = overview.querySelector('ol');
    list.innerHTML = slides.map((s, i) =>
      `<li><button type="button" data-go="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${titleOf(s).trim()}</button></li>`).join('');
  }
  function toggleOverview(force) {
    const open = typeof force === 'boolean' ? force : overview.hidden;
    overview.hidden = !open;
    if (open) {
      overview.querySelectorAll('button').forEach((b) => b.classList.toggle('cur', Number(b.dataset.go) === current));
      const cur = overview.querySelector('button.cur');
      if (cur) cur.focus();
    }
  }
  overview.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) { go(Number(b.dataset.go)); toggleOverview(false); }
    else if (e.target === overview) toggleOverview(false);
  });

  // ---------- Teclado ----------
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, select, textarea')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case ' ': e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp': e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); go(0); break;
      case 'End': e.preventDefault(); go(slides.length - 1); break;
      case 'f': case 'F': toggleFullscreen(); break;
      case 'o': case 'O': toggleOverview(); break;
      case 'Escape': toggleOverview(false); break;
      default: break;
    }
  });

  // ---------- Toque (deslizar) ----------
  let touchX = null;
  document.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60 && !e.target.closest('.sim, .term, .tbl-wrap, .diagram-wrap')) (dx < 0 ? next : prev)();
    touchX = null;
  }, { passive: true });

  // ---------- Botões da barra ----------
  document.getElementById('btn-prev').addEventListener('click', prev);
  document.getElementById('btn-next').addEventListener('click', next);
  document.getElementById('btn-full').addEventListener('click', toggleFullscreen);
  document.getElementById('btn-overview').addEventListener('click', () => toggleOverview());

  // ---------- Copiar comandos ----------
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.copy');
    if (!btn) return;
    const target = document.getElementById(btn.dataset.copy);
    const text = target.innerText.split('\n').map((l) => l.replace(/^\$ /, '')).filter((l) => !l.trim().startsWith('#')).join('\n').trim();
    const done = () => { btn.textContent = 'copiado'; btn.classList.add('done'); setTimeout(() => { btn.textContent = 'copiar'; btn.classList.remove('done'); }, 1600); };
    const fallback = () => {
      const r = document.createRange(); r.selectNodeContents(target);
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      btn.textContent = 'selecionado';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  });

  // ---------- Fundo animado da capa ----------
  function coverCanvas() {
    const canvas = document.getElementById('cover-canvas');
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    let w, h, nodes, raf = null;
    function size() {
      w = canvas.width = canvas.offsetWidth * 1.5; h = canvas.height = canvas.offsetHeight * 1.5;
      nodes = Array.from({ length: 34 }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 }));
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (const n of nodes) {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 230) { ctx.strokeStyle = `rgba(154,183,255,${(1 - d / 230) * .35})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
      }
      for (const n of nodes) { ctx.fillStyle = 'rgba(154,183,255,.8)'; ctx.fillRect(n.x - 5, n.y - 5, 10, 10); }
      raf = requestAnimationFrame(frame);
    }
    const slide = canvas.closest('.slide');
    slide.addEventListener('slide:enter', () => { if (!raf) { size(); frame(); } });
    slide.addEventListener('slide:leave', () => { cancelAnimationFrame(raf); raf = null; });
  }

  // ---------- Barra inferior: aparece ao mover o mouse e some após 2,5 s ----------
  let hudTimer = null;
  function pokeHud() {
    document.body.classList.add('show-hud');
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => document.body.classList.remove('show-hud'), 2500);
  }
  document.addEventListener('mousemove', pokeHud);
  document.addEventListener('keydown', pokeHud);

  // ---------- Início ----------
  buildOverview();
  coverCanvas();
  fit();
  go(0, { fromHash: true });
  fromHash();
  window.Deck = { go, next, prev };
})();
