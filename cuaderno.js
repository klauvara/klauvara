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
  const aviso = $('#aviso');

  // ---------- música de fondo: piano suave generado aquí mismo ----------
  // No hay archivo ni derechos de autor: el navegador toca unos acordes lentos
  // con eco. Nunca empieza sola: solo al tocar la vela o el botón.
  const botonMusica = $('#musica-btn');
  let ac = null, maestro = null, sonando = false, siguiente = 0, compas = 0, relojMusica = null;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // la menor · fa · do · sol, en voces graves y cálidas
  const ACORDES = [[45, 57, 60, 64, 69], [41, 53, 57, 60, 64], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]];
  const MELODIA = [69, 72, 74, 76, 79, 81];
  function eco() {
    const largo = ac.sampleRate * 3.2, buf = ac.createBuffer(2, largo, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let k = 0; k < largo; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / largo, 2.6); }
    const conv = ac.createConvolver(); conv.buffer = buf; return conv;
  }
  function tecla(midi, t, dur, vol) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine';
    o.frequency.value = hz(midi); o2.frequency.value = hz(midi) * 2.001;
    g2.gain.value = 0.18; f.type = 'lowpass'; f.frequency.value = 1800;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    o.connect(g); o2.connect(g2).connect(g); g.connect(f).connect(maestro);
    o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
  }
  function programar() {
    const pulso = 60 / 58; // muy lento
    while (siguiente < ac.currentTime + 1.5) {
      const ac0 = ACORDES[compas % ACORDES.length], t = siguiente;
      tecla(ac0[0], t, pulso * 4.5, 0.11);
      [1, 2, 3, 4].forEach((n, k) => tecla(ac0[n], t + pulso * (0.5 + k * 0.75), pulso * 3, 0.05));
      if (Math.random() < 0.7) tecla(MELODIA[Math.floor(Math.random() * MELODIA.length)], t + pulso * (2 + Math.floor(Math.random() * 2)), pulso * 3, 0.035);
      siguiente += pulso * 4; compas++;
    }
  }
  function musica(si) {
    if (si && !ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      maestro = ac.createGain(); maestro.gain.value = 0.0001;
      const seco = ac.createGain(), mojado = ac.createGain(), rev = eco();
      seco.gain.value = 0.55; mojado.gain.value = 0.6;
      maestro.connect(seco).connect(ac.destination);
      maestro.connect(rev).connect(mojado).connect(ac.destination);
      siguiente = ac.currentTime + 0.2;
    }
    if (!ac) return;
    sonando = si;
    botonMusica.setAttribute('aria-pressed', String(si));
    const t = ac.currentTime;
    maestro.gain.cancelScheduledValues(t);
    maestro.gain.setValueAtTime(Math.max(maestro.gain.value, 0.0001), t);
    if (si) {
      ac.resume();
      if (siguiente < ac.currentTime) siguiente = ac.currentTime + 0.1;
      programar(); clearInterval(relojMusica); relojMusica = setInterval(programar, 400);
      maestro.gain.exponentialRampToValueAtTime(0.22, t + 3);
    } else {
      maestro.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      setTimeout(() => { if (!sonando) { clearInterval(relojMusica); ac.suspend(); } }, 1100);
    }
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
    if (indice) indice.textContent = actual ? `[${actual}] / ${String(paginas.length).padStart(2, '0')}` : '';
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
  $$('a[href^="mailto:"]').forEach(a => a.addEventListener('click', async () => {
    const email = a.getAttribute('href').slice(7).split('?')[0];
    try { await navigator.clipboard.writeText(email); aviso.textContent = `Abriendo tu correo… y ya tienes ${email} copiado.`; }
    catch (e) { aviso.textContent = `Escríbeme a ${email}`; }
    aviso.classList.add('ver');
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => aviso.classList.remove('ver'), 4200);
  }));

  // ---------- el muro: deja tu huella ----------
  const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzCTZfRRaJlV7nxEwrXbvGVRRazoh9c5JnbhbXm2FHeEonAOWoL7Sx1vDzSeyhmRzRG/exec';
  const muro = $('#muro-notas');
  const cuenta = $('#muro-cuenta');
  const giros = ['-2deg', '1.5deg', '-1deg', '2.5deg', '-2.5deg', '1deg'];
  function postit(n, propia) {
    const a = document.createElement('article');
    a.className = 'postit' + (n.color === 'oro' ? ' postit--oro' : n.color === 'blanco' ? ' postit--blanco' : '');
    a.style.setProperty('--g', giros[Math.floor(Math.random() * giros.length)]);
    const p = document.createElement('p'); p.textContent = n.nota;
    const f = document.createElement('footer'); f.textContent = n.nombre + (n.usuario ? ' · @' + n.usuario : '');
    a.append(p, f);
    if (propia) { const r = document.createElement('span'); r.className = 'revision'; r.textContent = 'la ves tú · en revisión'; a.append(r); }
    return a;
  }
  let propias = [];
  try { propias = JSON.parse(localStorage.getItem('klv-huellas') || '[]'); } catch (e) {}
  function contar() { if (cuenta) cuenta.textContent = muro.children.length + ' notas'; }
  propias.forEach(n => muro.prepend(postit(n, true)));
  contar();
  fetch(SCRIPT_URL + '?huellas=1').then(r => r.json()).then(d => {
    (d.huellas || []).slice().reverse().forEach(n => {
      if (propias.some(x => x.nota === n.nota && x.nombre === n.nombre)) return;
      muro.insertBefore(postit(n, false), muro.children[propias.length] || null);
    });
    contar();
  }).catch(() => {});

  const dialogo = $('#dialogo-nota');
  const formNota = $('#form-nota');
  const quedan = $('#quedan');
  $('#abrir-nota').addEventListener('click', () => { if (dialogo.showModal) dialogo.showModal(); else dialogo.setAttribute('open', ''); formNota.nota.focus(); });
  $('#cerrar-nota').addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', e => { if (e.target === dialogo) dialogo.close(); });
  formNota.nota.addEventListener('input', () => { quedan.textContent = 180 - formNota.nota.value.length; });
  formNota.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = formNota.querySelector('.msg');
    const d = new FormData(formNota);
    const n = { nota: String(d.get('nota') || '').trim(), nombre: String(d.get('nombre') || '').trim(), usuario: String(d.get('usuario') || '').replace(/[^a-z0-9._]/gi, ''), color: d.get('color') || 'crema' };
    if (n.nota.length < 2) { msg.textContent = 'Escribe tu nota.'; formNota.nota.focus(); return; }
    if (!n.nombre) { msg.textContent = 'Dime tu nombre.'; formNota.nombre.focus(); return; }
    if (!d.get('acepto')) { msg.textContent = 'Marca la casilla para poder pegarla.'; return; }
    msg.textContent = '';
    if (d.get('k_trap')) { dialogo.close(); return; }
    const boton = formNota.querySelector('button[type=submit]');
    boton.disabled = true;
    try { await fetch(SCRIPT_URL, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ tipo: 'huella', ...n }) }); } catch (err) {}
    boton.disabled = false;
    propias.unshift(n);
    try { localStorage.setItem('klv-huellas', JSON.stringify(propias.slice(0, 20))); } catch (err) {}
    const nueva = postit(n, true); nueva.classList.add('nueva'); muro.prepend(nueva); contar();
    muro.scrollTop = 0;
    formNota.reset(); quedan.textContent = '180';
    dialogo.close();
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'muro-nota', title: 'Nota en el muro', event: true });
    aviso.textContent = '¡Pegada! Saldrá para todos en cuanto la revise.';
    aviso.classList.add('ver'); clearTimeout(aviso.t); aviso.t = setTimeout(() => aviso.classList.remove('ver'), 4200);
  });

  $('#anio').textContent = new Date().getFullYear();
  html.classList.add('listo');
})();
