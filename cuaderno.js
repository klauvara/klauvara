// =========================================================
// KLAUVARA · el cuaderno (dic. 2026)
// Vela de entrada, tapa que se abre, tinta que aparece al bajar,
// espiral y laurel que se dibujan, bitácora que se llena,
// moodboard que se puede mover y un huevo de pascua.
// =========================================================
(() => {
  const html = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  // ---------- música (solo si existe musica.mp3 y tras tocar la vela) ----------
  const audio = $('#musica');
  const botonMusica = $('#musica-btn');
  let hayPista = false;
  let sonando = false;
  fetch('musica.mp3', { method: 'HEAD' }).then(r => { hayPista = r.ok; if (hayPista) botonMusica.hidden = false; }).catch(() => {});
  function musica(si) {
    if (!hayPista) return;
    sonando = si;
    botonMusica.setAttribute('aria-pressed', String(si));
    botonMusica.querySelector('span').textContent = si ? 'sonido' : 'silencio';
    if (si) { audio.volume = 0.22; audio.play().catch(() => {}); } else audio.pause();
  }
  botonMusica.addEventListener('click', () => musica(!sonando));

  // ---------- chispas que suben de la vela ----------
  const lienzo = $('#chispas');
  const ctx = lienzo.getContext('2d');
  let chispas = [];
  let animando = false;
  function medir() { lienzo.width = innerWidth * devicePixelRatio; lienzo.height = innerHeight * devicePixelRatio; }
  function soltarChispas() {
    const llama = $('.vela__llama').getBoundingClientRect();
    const x = (llama.left + llama.width / 2) * devicePixelRatio;
    const y = (llama.top + llama.height * 0.3) * devicePixelRatio;
    for (let i = 0; i < 3; i++) {
      chispas.push({ x: x + (Math.random() - 0.5) * 14 * devicePixelRatio, y, vx: (Math.random() - 0.5) * 0.7, vy: -(0.6 + Math.random() * 1.6), vida: 1, r: (0.8 + Math.random() * 1.8) * devicePixelRatio });
    }
  }
  function pintar() {
    if (!animando) return;
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    if (Math.random() < 0.7) soltarChispas();
    chispas = chispas.filter(c => c.vida > 0);
    for (const c of chispas) {
      c.x += c.vx * devicePixelRatio + Math.sin(c.y / 40) * 0.3;
      c.y += c.vy * devicePixelRatio;
      c.vida -= 0.008;
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, ${200 + Math.floor(c.vida * 40)}, ${150 + Math.floor(c.vida * 60)}, ${c.vida})`;
      ctx.shadowColor = 'rgba(255, 190, 120, .9)';
      ctx.shadowBlur = 8 * devicePixelRatio;
      ctx.arc(c.x, c.y, c.r * c.vida, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(pintar);
  }

  // ---------- 0 · encender la vela y abrir el cuaderno ----------
  function abrir(animado) {
    if (body.classList.contains('abierto')) return;
    body.classList.add('abierto');
    if (!animado || reduce) {
      body.classList.add('dentro');
      body.classList.remove('cerrado');
      return;
    }
    body.classList.add('encendida');
    musica(true); // nunca suena sin que la persona haya tocado la vela
    medir();
    animando = true;
    pintar();
    setTimeout(() => body.classList.add('tapa-visible'), 1700);
    setTimeout(() => body.classList.add('tapa-abierta'), 2600);
    setTimeout(() => {
      body.classList.add('dentro');
      body.classList.remove('cerrado');
      animando = false;
      ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    }, 4200);
  }
  $('#vela').addEventListener('click', () => abrir(true));
  $('#saltar').addEventListener('click', () => abrir(false));

  // ---------- espiral dibujada a mano ----------
  const espiral = $('#espiral-trazo');
  if (espiral) {
    let d = '';
    for (let t = 0; t <= 6.4 * Math.PI; t += 0.07) {
      const r = 3 + t * 4.6 + Math.sin(t * 3) * 0.6;
      d += (d ? ' L ' : 'M ') + (100 + r * Math.cos(t)).toFixed(1) + ' ' + (100 + r * Math.sin(t)).toFixed(1);
    }
    espiral.setAttribute('d', d);
  }
  $$('.dibujo path').forEach(p => p.style.setProperty('--l', Math.ceil(p.getTotalLength()) + 1));

  // ---------- lo que aparece al bajar ----------
  const vigia = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visto');
    if (e.target.dataset.cuenta) contar(e.target);
    vigia.unobserve(e.target);
  }), { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
  $$('.tinta, .dibujo, .tachar, .ficha, .pieza, [data-cuenta]').forEach(el => vigia.observe(el));
  // las fichas de vídeo que pone el script automático
  $$('#fichas .video').forEach((v, i) => { v.classList.add('ficha'); v.style.setProperty('--giro', ['-2deg', '1.5deg', '-1deg'][i % 3]); vigia.observe(v); });

  function contar(el) {
    const hasta = Number(el.dataset.cuenta);
    const fin = el.textContent;
    if (reduce) return;
    const t0 = performance.now();
    const paso = t => {
      const k = Math.min(1, (t - t0) / 1800);
      const v = Math.round(hasta * (1 - Math.pow(1 - k, 4)));
      el.textContent = k < 1 ? '+' + v.toLocaleString('es-ES') : fin;
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  // ---------- bitácora: la línea se llena con el scroll ----------
  const bitacora = $('.bitacora');
  const indice = $('#pagina-actual');
  const paginas = $$('.pagina');
  let pendiente = false;
  function alBajar() {
    pendiente = false;
    if (bitacora) {
      const r = bitacora.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / r.height));
      bitacora.style.setProperty('--p', p.toFixed(3));
      $$('.bitacora li').forEach(li => { const b = li.getBoundingClientRect(); li.classList.toggle('pasado', b.top < innerHeight * 0.7); });
    }
    let actual = '';
    paginas.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.45) actual = s.dataset.n; });
    if (indice) indice.textContent = actual ? `[${actual}] / 07` : '';
  }
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(alBajar); } }, { passive: true });
  alBajar();

  // ---------- último episodio: copia la primera ficha automática ----------
  const primera = $('#fichas .video');
  const hueco = $('#ultimo');
  if (primera && hueco) {
    const copia = primera.cloneNode(true);
    copia.classList.remove('ficha', 'visto');
    copia.classList.add('ultimo');
    copia.querySelectorAll('img').forEach(i => i.removeAttribute('loading'));
    hueco.appendChild(copia);
  }

  // ---------- moodboard: las piezas se pueden mover (con ratón) ----------
  if (fino && !reduce) {
    $$('.pieza').forEach(p => {
      let x = 0, y = 0, ox = 0, oy = 0, moviendo = false;
      p.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; moviendo = true; ox = e.clientX - x; oy = e.clientY - y; p.setPointerCapture(e.pointerId); p.classList.add('cogida'); });
      p.addEventListener('pointermove', e => { if (!moviendo) return; x = e.clientX - ox; y = e.clientY - oy; p.style.translate = `${x}px ${y}px`; });
      const soltar = () => { moviendo = false; p.classList.remove('cogida'); };
      p.addEventListener('pointerup', soltar);
      p.addEventListener('pointercancel', soltar);
    });
  }

  // ---------- cursor: un punto de luz ----------
  const luz = $('#luz');
  if (fino && !reduce && luz) {
    addEventListener('pointermove', e => { luz.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; }, { passive: true });
    $$('a, button, .pieza').forEach(el => {
      el.addEventListener('pointerenter', () => luz.classList.add('grande'));
      el.addEventListener('pointerleave', () => luz.classList.remove('grande'));
    });
  }

  // ---------- huevo de pascua: tres toques en la "k." del final ----------
  let toques = 0;
  let reloj;
  const firma = $('#firma');
  const sorpresa = $('#sorpresa');
  if (firma && sorpresa) {
    firma.addEventListener('click', () => {
      toques++;
      clearTimeout(reloj);
      reloj = setTimeout(() => { toques = 0; }, 900);
      if (toques >= 3) { toques = 0; sorpresa.hidden = false; requestAnimationFrame(() => sorpresa.classList.add('ver')); }
    });
    sorpresa.addEventListener('click', () => { sorpresa.classList.remove('ver'); setTimeout(() => { sorpresa.hidden = true; }, 600); });
  }

  // ---------- email: si no hay app de correo, al menos se copia ----------
  const aviso = $('#aviso');
  $$('a[href^="mailto:"]').forEach(a => a.addEventListener('click', async () => {
    const email = a.getAttribute('href').slice(7).split('?')[0];
    try { await navigator.clipboard.writeText(email); aviso.textContent = `Abriendo tu correo… y ya tienes ${email} copiado.`; }
    catch (e) { aviso.textContent = `Escríbeme a ${email}`; }
    aviso.classList.add('ver');
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => aviso.classList.remove('ver'), 4200);
  }));

  $('#anio').textContent = new Date().getFullYear();
  html.classList.add('listo');
})();
