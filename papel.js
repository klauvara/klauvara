// =========================================================
// KLAUVARA · el cuaderno, versión 2 (papel)
// La vela pintada se enciende, su luz revela el cuaderno
// y las cosas aparecen (y se tachan) al bajar.
// =========================================================
(() => {
  const html = document.documentElement;
  const body = document.body;
  html.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  // ---------- música ----------
  // Primero intenta musica.mp3 (pista libre de derechos). Si todavía no
  // existe, toca un piano suave generado en el navegador. Nunca suena sola.
  const boton = $('#musica');
  const pista = new Audio();
  pista.loop = true; pista.volume = 0.3;
  let modo = null, sonando = false;
  // Se mira al cargar si existe musica.mp3, para que al tocar la vela el sonido
  // arranque en ese mismo toque (si se espera, el móvil lo bloquea).
  fetch('musica.mp3', { method: 'HEAD' }).then(r => { if (r.ok) { modo = 'pista'; pista.src = 'musica.mp3'; pista.preload = 'auto'; } }).catch(() => {});

  let ac = null, maestro = null, siguiente = 0, compas = 0, reloj = null;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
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
    const pulso = 60 / 58;
    while (siguiente < ac.currentTime + 1.5) {
      const a = ACORDES[compas % ACORDES.length], t = siguiente;
      tecla(a[0], t, pulso * 4.5, 0.13);
      [1, 2, 3, 4].forEach((n, k) => tecla(a[n], t + pulso * (0.5 + k * 0.75), pulso * 3, 0.07));
      if (Math.random() < 0.7) tecla(MELODIA[Math.floor(Math.random() * MELODIA.length)], t + pulso * (2 + Math.floor(Math.random() * 2)), pulso * 3, 0.035);
      siguiente += pulso * 4; compas++;
    }
  }
  function piano(si) {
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
      const mudo = ac.createBuffer(1, 1, 22050), src = ac.createBufferSource(); src.buffer = mudo; src.connect(ac.destination); src.start(0);
    }
    if (!ac) return;
    const t = ac.currentTime;
    maestro.gain.cancelScheduledValues(t);
    maestro.gain.setValueAtTime(Math.max(maestro.gain.value, 0.0001), t);
    if (si) {
      ac.resume();
      if (siguiente < ac.currentTime) siguiente = ac.currentTime + 0.1;
      programar(); clearInterval(reloj); reloj = setInterval(programar, 400);
      maestro.gain.exponentialRampToValueAtTime(0.42, t + 2);
    } else {
      maestro.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      setTimeout(() => { if (!sonando) { clearInterval(reloj); ac.suspend(); } }, 1100);
    }
  }
  function musica(si) {
    sonando = si;
    boton.setAttribute('aria-pressed', String(si));
    // en iPhone, que suene aunque el interruptor de silencio esté puesto
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (modo === 'pista') {
      if (si) pista.play().catch(() => { modo = 'piano'; if (sonando) piano(true); });
      else pista.pause();
      return;
    }
    modo = 'piano';
    piano(si);
  }
  boton.addEventListener('click', () => musica(!sonando));

  // ---------- sonidos de papel (solo si la música está puesta) ----------
  let sfx = null;
  function sfxListo() {
    if (!sfx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; sfx = new AC(); }
    if (sfx.state === 'suspended') sfx.resume();
    return sfx;
  }
  function ruido(dur, filtro, f1, f2, vol) {
    const c = sfxListo(); if (!c) return;
    const t = c.currentTime, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.random());
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = b; f.type = filtro; f.Q.value = 0.8;
    f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(c.destination); src.start(t); src.stop(t + dur + 0.02);
  }
  const pasarPagina = () => { if (sonando) { ruido(0.42, 'bandpass', 900, 3800, 0.16); setTimeout(() => ruido(0.18, 'highpass', 2500, 1800, 0.06), 260); } };
  const clic = () => { if (sonando) ruido(0.035, 'highpass', 3200, 2600, 0.12); };
  document.addEventListener('click', ev => { if (ev.target.closest('a, button, .objeto, label')) clic(); });

  // ---------- 0 · la vela ----------
  const entrada = $('#entrada'), vela = $('#vela');
  let abierta = false;
  function centroLlama() {
    const r = vela.getBoundingClientRect();
    entrada.style.setProperty('--x', (r.left + r.width / 2) + 'px');
    entrada.style.setProperty('--y', (r.top + r.height * 0.18) + 'px');
  }
  const tapa = $('#tapa');
  function terminar(conTapa) {
    entrada.hidden = true;
    vigilar();
    if (!conTapa || reduce) { tapa.hidden = true; body.classList.remove('cerrado'); return; }
    // el cuaderno cerrado ya está a la luz: se abre la tapa
    setTimeout(() => tapa.classList.add('abre'), 450);
    setTimeout(() => { tapa.hidden = true; body.classList.remove('cerrado'); }, 1750);
  }
  function revelar() { // la luz de la vela abre un agujero en el negro
    body.classList.add('revelando');
    vigilar();
    const fin = Math.hypot(innerWidth, innerHeight) * 1.1, dur = 1300, t0 = performance.now();
    function paso(t) {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      entrada.style.setProperty('--r', (e * fin) + 'px');
      if (k < 1) requestAnimationFrame(paso); else terminar(true);
    }
    requestAnimationFrame(paso);
  }
  function encender(conMusica) {
    if (abierta) return;
    abierta = true;
    if (conMusica) musica(true);
    if (reduce) { body.classList.add('encendida'); terminar(); return; }
    centroLlama();
    body.classList.add('encendida');
    setTimeout(revelar, 1150);
  }
  vela.addEventListener('click', () => encender(true));
  $('#saltar').addEventListener('click', () => { abierta = true; terminar(); });
  addEventListener('resize', () => { if (!abierta) centroLlama(); });
  centroLlama();

  // ---------- aparecer al bajar ----------
  let vigilando = false;
  function vigilar() {
    if (vigilando) return; vigilando = true;
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 }) : null;
    $$('.aparece').forEach(el => io ? io.observe(el) : el.classList.add('visto'));
  }

  // ---------- objetos de la mesa: al pulsar se levantan, como al cogerlos ----------
  $$('.objeto').forEach(o => {
    o.addEventListener('pointerdown', () => o.classList.add('cogido'));
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => o.addEventListener(t, () => setTimeout(() => o.classList.remove('cogido'), 450)));
    if (o.hasAttribute('data-rellenar')) o.addEventListener('click', ev => ev.preventDefault()); // enlace pendiente
  });


  // ---------- índice y número de página ----------
  const btnIndice = $('#indice-btn'), indice = $('#indice'), numero = $('#pagina-n');
  function verIndice(si) { indice.hidden = !si; btnIndice.setAttribute('aria-expanded', String(si)); }
  btnIndice.addEventListener('click', ev => { ev.stopPropagation(); verIndice(indice.hidden); });
  indice.addEventListener('click', ev => { if (ev.target.closest('a')) verIndice(false); });
  document.addEventListener('click', ev => { if (!indice.hidden && !indice.contains(ev.target)) verIndice(false); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !indice.hidden) { verIndice(false); btnIndice.focus(); } });
  const hojas = [...$$('.pagina')];
  function hojaActual() {
    let i = 0;
    hojas.forEach((h, k) => { if (h.getBoundingClientRect().top < innerHeight * 0.45) i = k; });
    if (hojaActual.i !== undefined && hojaActual.i !== i) pasarPagina();
    hojaActual.i = i;
    numero.textContent = '[' + String(i + 1).padStart(2, '0') + ']';
    $$('.indice a').forEach((a, k) => a.classList.toggle('actual', k === i));
  }
  addEventListener('scroll', hojaActual, { passive: true });

  // fecha de hoy en la entrada, como la primera línea de un diario
  const fh = $('#fecha-hoy');
  if (fh) fh.textContent = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // el rotulador amarillo se pasa cuando la frase entra en pantalla
  const marcas = [...$$('mark.subraya')];
  if ('IntersectionObserver' in window) {
    const om = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('pintado'); om.unobserve(e.target); } }), { threshold: 0.6, rootMargin: '0px 0px -10% 0px' });
    marcas.forEach(m => om.observe(m));
  } else marcas.forEach(m => m.classList.add('pintado'));
  hojaActual();

  // ---------- [05] el muro ----------
  // Las notas van a mi Apps Script (pestaña "huellas" de la Google Sheet) y solo
  // salen para todos cuando marco "sí" en la columna "publicar". Quien la escribe
  // la ve al momento en su navegador, con "en revisión".
  const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzCTZfRRaJlV7nxEwrXbvGVRRazoh9c5JnbhbXm2FHeEonAOWoL7Sx1vDzSeyhmRzRG/exec';
  const muro = $('#muro-notas'), form = $('#form-nota'), aviso = $('#aviso');
  const COLORES = ['amarillo', 'rosa', 'crema'];
  const giro = () => (Math.round((Math.random() * 12 - 6) * 10) / 10) + 'deg';
  function avisar(t) { aviso.textContent = t; aviso.classList.add('ver'); clearTimeout(avisar.t); avisar.t = setTimeout(() => aviso.classList.remove('ver'), 3200); }
  function postit(n, propia) {
    const a = document.createElement('article');
    a.className = 'postit postit--' + (COLORES.includes(n.color) ? n.color : 'amarillo');
    a.style.setProperty('--g', giro());
    const p = document.createElement('p'); p.textContent = n.nota; a.appendChild(p);
    const f = document.createElement('footer'); f.textContent = n.nombre || 'anónimo';
    if (propia) { const r = document.createElement('span'); r.className = 'revision'; r.textContent = 'la ves tú · en revisión'; f.appendChild(r); }
    a.appendChild(f);
    return a;
  }
  const mias = (() => { try { return JSON.parse(localStorage.getItem('klv-notas') || '[]'); } catch (e) { return []; } })();
  mias.forEach(n => muro.prepend(postit(n, true)));
  fetch(SCRIPT_URL + '?huellas=1').then(r => r.json()).then(lista => {
    if (!Array.isArray(lista)) return;
    lista.slice(0, 40).forEach(n => { if (n && n.nota) muro.appendChild(postit({ nota: String(n.nota), nombre: String(n.nombre || n.usuario || ''), color: n.color }, false)); });
  }).catch(() => {});

  const quedan = $('#quedan'), area = form.elements.nota;
  area.addEventListener('input', () => { quedan.textContent = 180 - area.value.length; });
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const msg = form.querySelector('.msg');
    const nota = area.value.trim(), nombre = form.elements.nombre.value.trim(), color = form.elements.color.value;
    if (form.elements.k_trap.value) return;
    if (nota.length < 2) { msg.textContent = 'Escribe algo en el post-it.'; area.focus(); return; }
    if (!form.elements.acepto.checked) { msg.textContent = 'Marca la casilla para poder pegarla.'; return; }
    msg.textContent = '';
    const datos = new URLSearchParams({ tipo: 'huella', nota, nombre, usuario: '', color });
    fetch(SCRIPT_URL, { method: 'POST', mode: 'no-cors', body: datos }).catch(() => {});
    const n = { nota, nombre, color };
    mias.unshift(n); try { localStorage.setItem('klv-notas', JSON.stringify(mias.slice(0, 5))); } catch (e) {}
    const nuevo = postit(n, true);
    nuevo.classList.add('pegando');
    muro.prepend(nuevo);
    form.reset(); quedan.textContent = '180';
    avisar('Pegada. La verás publicada cuando la lea.');
    if (window.goatcounter && goatcounter.count) goatcounter.count({ path: 'muro-nota', event: true });
  });
})();
