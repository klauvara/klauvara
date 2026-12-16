/* El cuaderno de Klauvara · versión librito (prueba)
   Se hojea: doble página en el ordenador, una página en el móvil. */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mqMovil = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)');
  const guardado = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };

  /* =====================================================
     SONIDO. Si existen los archivos de sonidos/ y musica.mp3
     se usan esos; si no, se generan en el navegador.
     Nada suena hasta abrir el cuaderno. La preferencia se recuerda.
     ===================================================== */
  const botonSonido = $('#sonido');
  let sonando = false, ac = null, maestro = null, efectos = null;
  const archivos = { clic: 'sonidos/click.mp3', pagina: 'sonidos/pagina.mp3', secreto: 'sonidos/secreto.mp3', examinar: 'sonidos/examinar.mp3' };
  const hay = {};
  Object.entries(archivos).forEach(([k, url]) => fetch(url, { method: 'HEAD' }).then(r => { if (r.ok) { hay[k] = new Audio(url); hay[k].preload = 'auto'; hay[k].volume = .5; } }).catch(() => {}));
  const pista = new Audio(); pista.loop = true; pista.volume = .28; let hayPista = false;
  fetch('musica.mp3', { method: 'HEAD' }).then(r => { if (r.ok) { hayPista = true; pista.src = 'musica.mp3'; pista.preload = 'auto'; } }).catch(() => {});

  function contexto() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = new AC();
      efectos = ac.createGain(); efectos.gain.value = 1; efectos.connect(ac.destination);
      const mudo = ac.createBuffer(1, 1, 22050), src = ac.createBufferSource(); src.buffer = mudo; src.connect(ac.destination); src.start(0);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function ruido(t0, dur, tipo, f1, f2, vol, q = .8) {
    const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * (.55 + .45 * Math.random());
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = tipo; f.Q.value = q;
    f.frequency.setValueAtTime(f1, t0); f.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * .3); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f).connect(g).connect(efectos); s.start(t0); s.stop(t0 + dur + .02);
  }
  function campanita(t0, f, vol, dur = 1.2) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 3.01;
    const g2 = ac.createGain(); g2.gain.value = .12;
    g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); o2.connect(g2).connect(g); g.connect(efectos); o.start(t0); o2.start(t0); o.stop(t0 + dur); o2.stop(t0 + dur);
  }
  const SINTE = {
    clic() { const t = ac.currentTime; ruido(t, .03, 'highpass', 3400, 2600, .13); ruido(t + .012, .05, 'bandpass', 900, 700, .06, 2); },
    pagina() { const t = ac.currentTime; ruido(t, .5, 'bandpass', 700, 3600, .2); ruido(t + .32, .2, 'highpass', 2600, 1800, .08); ruido(t + .48, .08, 'lowpass', 600, 300, .1); },
    examinar() { const t = ac.currentTime; ruido(t, .35, 'bandpass', 1800, 600, .09, .6); },
    secreto() { const t = ac.currentTime; campanita(t, 1046.5, .12); campanita(t + .12, 1568, .1); campanita(t + .26, 2093, .07, 1.6); },
    tapa() { const t = ac.currentTime; ruido(t, .09, 'lowpass', 500, 200, .25); ruido(t + .1, .7, 'bandpass', 500, 2200, .16); }
  };
  function sonar(nombre) {
    if (!sonando) return;
    const a = hay[nombre];
    if (a) { const c = a.cloneNode(); c.volume = a.volume; c.play().catch(() => {}); return; }
    if (contexto() && SINTE[nombre]) SINTE[nombre]();
  }

  // Música: musica.mp3 si existe; si no, un piano suave generado aquí (propio, sin derechos de nadie).
  let siguiente = 0, compas = 0, reloj = null;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const ACORDES = [[45, 57, 60, 64, 69], [41, 53, 57, 60, 64], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]];
  const MELODIA = [69, 72, 74, 76, 79, 81];
  function tecla(midi, t, dur, vol) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = hz(midi); o2.frequency.value = hz(midi) * 2.001;
    g2.gain.value = .18; f.type = 'lowpass'; f.frequency.value = 1800;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0006, t + dur);
    o.connect(g); o2.connect(g2).connect(g); g.connect(f).connect(maestro);
    o.start(t); o2.start(t); o.stop(t + dur + .1); o2.stop(t + dur + .1);
  }
  function programar() {
    const pulso = 60 / 58;
    while (siguiente < ac.currentTime + 1.5) {
      const a = ACORDES[compas % ACORDES.length], t = siguiente;
      tecla(a[0], t, pulso * 4.5, .13);
      [1, 2, 3, 4].forEach((n, k) => tecla(a[n], t + pulso * (.5 + k * .75), pulso * 3, .07));
      if (Math.random() < .7) tecla(MELODIA[Math.floor(Math.random() * MELODIA.length)], t + pulso * (2 + Math.floor(Math.random() * 2)), pulso * 3, .035);
      siguiente += pulso * 4; compas++;
    }
  }
  function piano(si) {
    if (!contexto()) return;
    if (!maestro) {
      maestro = ac.createGain(); maestro.gain.value = .0001;
      const largo = ac.sampleRate * 3.2, buf = ac.createBuffer(2, largo, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let k = 0; k < largo; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / largo, 2.6); }
      const rev = ac.createConvolver(); rev.buffer = buf;
      const seco = ac.createGain(), mojado = ac.createGain(); seco.gain.value = .55; mojado.gain.value = .6;
      maestro.connect(seco).connect(ac.destination); maestro.connect(rev).connect(mojado).connect(ac.destination);
    }
    const t = ac.currentTime;
    maestro.gain.cancelScheduledValues(t); maestro.gain.setValueAtTime(Math.max(maestro.gain.value, .0001), t);
    if (si) {
      if (siguiente < t) siguiente = t + .2;
      programar(); clearInterval(reloj); reloj = setInterval(programar, 400);
      maestro.gain.exponentialRampToValueAtTime(.36, t + 2.5);
    } else {
      maestro.gain.exponentialRampToValueAtTime(.0001, t + .8);
      setTimeout(() => { if (!sonando) clearInterval(reloj); }, 900);
    }
  }
  function sonido(si, guardar) {
    sonando = si;
    botonSonido.setAttribute('aria-pressed', String(si));
    botonSonido.querySelector('.sonido__txt').textContent = si ? 'sonido' : 'sin sonido';
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (si) contexto();
    if (hayPista) { if (si) pista.play().catch(() => piano(true)); else { pista.pause(); piano(false); } }
    else piano(si);
    if (guardar) guardado('klv-sonido', si ? 'si' : 'no');
  }
  botonSonido.addEventListener('click', () => { sonido(!sonando, true); sonar('clic'); });

  /* =====================================================
     EL LIBRO
     ===================================================== */
  const libro = $('#libro'), tapa = $('#tapa'), almacen = $('#almacen');
  const izq = $('#ranura-izq'), der = $('#ranura-der');
  const btnSig = $('#esquina-sig'), btnAnt = $('#esquina-ant');
  const todas = $$('.hoja', almacen);
  let abierto = false, ocupado = false, pos = 0;
  const movil = () => mqMovil.matches;
  const lista = () => movil() ? todas.filter(h => !h.dataset.soloEscritorio) : todas;
  const total = () => movil() ? lista().length : Math.ceil(lista().length / 2);
  const visibles = p => movil() ? [null, lista()[p]] : [lista()[p * 2], lista()[p * 2 + 1]];

  function guardar(h) { if (h && h.parentNode !== almacen) { h.classList.remove('izq', 'der'); h.hidden = true; almacen.appendChild(h); } }
  function poner(ranura, h, lado) {
    [...ranura.children].forEach(c => { if (c !== h) guardar(c); });
    if (!h) return;
    h.hidden = false; h.classList.remove('izq', 'der'); h.classList.add(lado);
    h.style.cssText = ''; ranura.appendChild(h); h.removeAttribute('inert');
  }
  function marcarVistas() {
    $$('.hoja', libro).forEach(h => {
      if (h.closest('.vuela')) return;
      if (!h.classList.contains('vista')) { h.classList.add('vista'); escribir(h); if (h.classList.contains('op')) llenarBarra(); }
    });
  }
  function pintar() {
    const [a, b] = visibles(pos);
    poner(izq, a, 'izq'); poner(der, b, 'der');
    btnAnt.hidden = !abierto || pos === 0;
    btnSig.hidden = !abierto || pos >= total() - 1;
    actualizarMarcas();
    if (abierto && tapa.hidden) setTimeout(marcarVistas, 60);
  }
  function seccionActual() { const [a, b] = visibles(pos); return (b || a)?.dataset.seccion || (a || b)?.dataset.seccion; }
  function actualizarMarcas() {
    const s = seccionActual();
    $$('.pestana, .indice button').forEach(x => x.classList.toggle('actual', x.dataset.ir === s));
  }

  // la hoja que vuela al pasar página (ordenador)
  function hojaVolando(frente, dorso, lado) {
    const v = document.createElement('div');
    v.className = 'vuela'; v.setAttribute('aria-hidden', 'true'); v.inert = true;
    v.style.left = lado === 'der' ? 'var(--pw)' : '0';
    v.style.transformOrigin = lado === 'der' ? 'left center' : 'right center';
    const f = frente ? frente.cloneNode(true) : document.createElement('div');
    const d = dorso ? dorso.cloneNode(true) : document.createElement('div');
    [f, d].forEach(x => { x.removeAttribute('id'); x.hidden = false; x.classList.add('hoja'); });
    f.classList.add(lado); d.classList.add(lado === 'der' ? 'izq' : 'der', 'dorso', 'vista');
    const sf = document.createElement('i'); sf.className = 'sombra'; sf.style.background = `linear-gradient(${lado === 'der' ? 90 : 270}deg, rgba(0,0,0,.28), transparent 60%)`; f.appendChild(sf);
    const sd = document.createElement('i'); sd.className = 'sombra'; sd.style.background = `linear-gradient(${lado === 'der' ? 270 : 90}deg, rgba(0,0,0,.3), transparent 55%)`; d.appendChild(sd);
    v.append(f, d); libro.appendChild(v);
    return { v, sf, sd };
  }
  function pasar(dir) {
    if (!abierto || ocupado) return;
    const dest = pos + dir;
    if (dest < 0 || dest >= total()) return;
    sonar('pagina');
    if (quieto) { pos = dest; pintar(); return; }
    ocupado = true;
    const dur = 760, easing = 'cubic-bezier(.45,.05,.3,1)';
    if (movil()) {
      const actual = visibles(pos)[1], nueva = visibles(dest)[1];
      if (dir > 0) {
        // la página actual se levanta hacia la izquierda y deja ver la siguiente
        actual.style.zIndex = 3; actual.style.transformOrigin = 'left center';
        nueva.hidden = false; nueva.classList.add('der'); nueva.style.zIndex = 1; der.appendChild(nueva);
        const an = actual.animate([
          { transform: 'rotateY(0)', filter: 'brightness(1)' },
          { transform: 'rotateY(-60deg)', filter: 'brightness(.9)', offset: .5 },
          { transform: 'rotateY(-100deg)', filter: 'brightness(.75)', opacity: .2 }
        ], { duration: dur, easing });
        an.onfinish = () => { pos = dest; ocupado = false; pintar(); };
      } else {
        nueva.hidden = false; nueva.classList.add('der'); nueva.style.zIndex = 3; nueva.style.transformOrigin = 'left center'; der.appendChild(nueva);
        actual.style.zIndex = 1;
        const an = nueva.animate([
          { transform: 'rotateY(-100deg)', filter: 'brightness(.75)', opacity: .2 },
          { transform: 'rotateY(-40deg)', filter: 'brightness(.9)', offset: .5 },
          { transform: 'rotateY(0)', filter: 'brightness(1)', opacity: 1 }
        ], { duration: dur, easing });
        an.onfinish = () => { pos = dest; ocupado = false; pintar(); };
      }
      return;
    }
    const [aI, aD] = visibles(pos), [nI, nD] = visibles(dest);
    if (dir > 0) {
      const { v, sf, sd } = hojaVolando(aD, nI, 'der');
      poner(der, nD, 'der');
      const an = v.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(-180deg)' }], { duration: dur, easing });
      sf.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur / 2, fill: 'forwards' });
      sd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur / 2, delay: dur / 2, fill: 'forwards' });
      an.onfinish = () => { pos = dest; v.remove(); ocupado = false; pintar(); };
    } else {
      const { v, sf, sd } = hojaVolando(aI, nD, 'izq');
      poner(izq, nI, 'izq');
      const an = v.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(180deg)' }], { duration: dur, easing });
      sf.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur / 2, fill: 'forwards' });
      sd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur / 2, delay: dur / 2, fill: 'forwards' });
      an.onfinish = () => { pos = dest; v.remove(); ocupado = false; pintar(); };
    }
  }
  function irA(seccion) {
    const i = lista().findIndex(h => h.dataset.seccion === seccion);
    if (i < 0) return;
    const dest = movil() ? i : Math.floor(i / 2);
    if (dest === pos) return;
    if (Math.abs(dest - pos) === 1) { pasar(dest - pos); return; }
    sonar('pagina'); pos = dest; pintar();
  }

  // abrir el cuaderno
  function abrir() {
    if (abierto) return;
    abierto = true;
    contexto();
    if (guardado('klv-sonido') !== 'no') sonido(true, false);
    sonar('tapa');
    libro.classList.add('abierto');
    libro.classList.remove('cerrado');
    const fin = () => { tapa.hidden = true; izq.style.visibility = ''; pintar(); $('#esquina-sig').focus({ preventScroll: true }); };
    if (quieto) fin(); else setTimeout(fin, 1150);
    pintar();
  }
  tapa.addEventListener('click', abrir);

  btnSig.addEventListener('click', () => pasar(1));
  btnAnt.addEventListener('click', () => pasar(-1));
  addEventListener('keydown', e => {
    if (e.target.closest('input, textarea') || !$('#examen').hidden || !$('#dialogo-nota').hidden) { if (e.key === 'Escape') cerrarDialogos(); return; }
    if (!abierto && (e.key === 'Enter' || e.key === ' ') && document.activeElement === document.body) { e.preventDefault(); abrir(); return; }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); pasar(1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); pasar(-1); }
    if (e.key === 'Escape') { verIndice(false); cerrarDialogos(); }
  });

  // deslizar (móvil) o arrastrar la esquina (ordenador)
  let ini = null, arrastrado = false;
  libro.addEventListener('pointerdown', e => { ini = { x: e.clientX, y: e.clientY }; arrastrado = false; });
  libro.addEventListener('pointermove', e => { if (ini && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 12) arrastrado = true; });
  libro.addEventListener('pointerup', e => {
    if (!ini) return;
    const dx = e.clientX - ini.x, dy = e.clientY - ini.y; ini = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) pasar(dx < 0 ? 1 : -1);
  });
  libro.addEventListener('click', e => { if (arrastrado) { e.stopPropagation(); e.preventDefault(); arrastrado = false; } }, true);

  // marcapáginas e índice
  $$('.pestana').forEach(p => p.addEventListener('click', () => irA(p.dataset.ir)));
  const indice = $('#indice'), btnIndice = $('#indice-btn');
  function verIndice(si) { indice.hidden = !si; btnIndice.setAttribute('aria-expanded', String(si)); }
  btnIndice.addEventListener('click', e => { e.stopPropagation(); if (!abierto) abrir(); verIndice(indice.hidden); });
  $$('#indice button').forEach(b => b.addEventListener('click', () => { verIndice(false); irA(b.dataset.ir); }));
  document.addEventListener('click', e => { if (!indice.hidden && !indice.contains(e.target)) verIndice(false); });

  mqMovil.addEventListener('change', () => {
    const s = seccionActual();
    const i = lista().findIndex(h => h.dataset.seccion === s);
    pos = Math.max(0, movil() ? i : Math.floor(i / 2));
    if (abierto) pintar();
  });

  /* =====================================================
     DETALLES QUE SE TOCAN
     ===================================================== */
  // frases que se escriben solas (solo titulares cortos)
  $$('[data-escribir]').forEach(el => {
    const txt = el.textContent; el.setAttribute('aria-label', txt); el.textContent = '';
    [...txt].forEach(ch => { const s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); if (ch === ' ') s.className = 'esp'; s.textContent = ch; el.appendChild(s); });
  });
  function escribir(hoja) {
    $$('[data-escribir]', hoja).forEach(el => {
      $$('span', el).forEach((s, k) => setTimeout(() => s.classList.add('sale'), quieto ? 0 : 250 + k * 85));
    });
  }

  // polaroids que se dan la vuelta
  document.addEventListener('click', e => {
    const p = e.target.closest('.polaroid');
    if (!p || p.closest('.vuela')) return;
    p.classList.toggle('girada');
    p.setAttribute('aria-pressed', String(p.classList.contains('girada')));
    sonar('examinar');
  });

  // secretos escondidos
  const TOTAL_SECRETOS = 4;
  let hallados = []; try { hallados = JSON.parse(guardado('klv-secretos') || '[]'); } catch (e) {}
  const contador = $('#secretos');
  function verContador() { contador.textContent = `secretos ${hallados.length}/${TOTAL_SECRETOS}`; contador.classList.toggle('ver', hallados.length > 0); }
  verContador();
  $$('.secreto').forEach(s => { if (hallados.includes(s.dataset.secreto)) s.classList.add('hallado'); });
  document.addEventListener('click', e => {
    const s = e.target.closest('.secreto');
    if (!s || s.closest('.vuela')) return;
    e.stopPropagation();
    const id = s.dataset.secreto;
    if (hallados.includes(id)) { avisar('este ya lo tenías'); return; }
    hallados.push(id); guardado('klv-secretos', JSON.stringify(hallados));
    $$(`.secreto[data-secreto="${id}"]`).forEach(x => x.classList.add('hallado'));
    sonar('secreto'); verContador();
    avisar(`${s.dataset.msg || 'secreto encontrado'} · ${hallados.length}/${TOTAL_SECRETOS}`);
  }, true);

  const aviso = $('#aviso');
  function avisar(t) { aviso.textContent = t; aviso.classList.add('ver'); clearTimeout(avisar.t); avisar.t = setTimeout(() => aviso.classList.remove('ver'), 3400); }

  // clic suave en todo lo que se pulsa
  document.addEventListener('click', e => {
    if (e.target.closest('#sonido, #tapa, .esquina, .polaroid, .secreto, [data-examinar]')) return;
    if (e.target.closest('a, button')) sonar('clic');
  });

  /* =====================================================
     CURSOR: un punto de luz (solo con ratón)
     ===================================================== */
  const cursor = $('#cursor');
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    document.body.classList.add('con-cursor');
    cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    const t = e.target;
    cursor.classList.toggle('lupa', !!t.closest('.polaroid, [data-examinar]'));
    cursor.classList.toggle('sobre', !!t.closest('a, button, .tapa, .polaroid, [data-examinar]'));
  }, { passive: true });
  document.addEventListener('mouseleave', () => document.body.classList.remove('con-cursor'));


  /* =====================================================
     OPERACIÓN 100K: lee data/stats.json (lo actualiza la Action)
     ===================================================== */
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const miles = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  let pct = parseFloat($('#op-pct').dataset.pct) || 0;
  function llenarBarra() {
    const r = $('#op-relleno'); if (!r) return;
    const ancho = Math.max(1.5, 292 * pct / 100);
    if (quieto || !r.animate) { r.setAttribute('width', ancho); return; }
    const t0 = performance.now(), dur = 1600;
    const paso = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); r.setAttribute('width', ancho * e); if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }
  fetch('data/stats.json', { cache: 'no-cache' }).then(r => r.json()).then(d => {
    if (!d || !d.suscriptores) return;
    const meta = d.meta || 100000;
    pct = d.suscriptores / meta * 100;
    $$('#op-subs').forEach(x => x.textContent = miles(d.suscriptores));
    $$('#op-pct').forEach(x => x.textContent = pct.toFixed(1).replace('.', ',') + ' %');
    if (d.actualizado) { const [y, m, dd] = d.actualizado.split('-').map(Number); $$('#op-fecha').forEach(x => x.textContent = `${dd} de ${MESES[m - 1]} de ${y}`); }
    const ep = d.ultimo_episodio;
    if (ep && ep.id) {
      $$('.episodio').forEach(b => { b.dataset.titulo = ep.titulo; b.dataset.href = 'https://www.youtube.com/watch?v=' + ep.id; });
      $$('#op-ep-t').forEach(x => x.textContent = ep.titulo);
      $$('#op-ep-img').forEach(x => x.src = 'yt-' + ep.id + '.webp');
    }
  }).catch(() => {});

  /* =====================================================
     EXAMINAR: el objeto se acerca, con su nota y su enlace
     ===================================================== */
  const examen = $('#examen'), dialogoNota = $('#dialogo-nota');
  let vuelta = null;
  function abrirDialogo(d) { vuelta = document.activeElement; d.hidden = false; const f = d.querySelector('textarea, a, button'); if (f) f.focus({ preventScroll: true }); }
  function cerrarDialogos() {
    if (examen.hidden && dialogoNota.hidden) return;
    examen.hidden = true; dialogoNota.hidden = true;
    if (vuelta && vuelta.focus) vuelta.focus({ preventScroll: true });
  }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-examinar]');
    if (!o || o.closest('.vuela') || o.closest('#almacen')) return;
    const fig = o.querySelector('[data-ex-fig]');
    $('#examen-fig').innerHTML = fig ? fig.innerHTML : '';
    $('#examen-t').textContent = o.dataset.titulo || '';
    $('#examen-nota').textContent = o.dataset.nota || '';
    const ir = $('#examen-ir');
    ir.hidden = !o.dataset.href; ir.href = o.dataset.href || '#'; ir.textContent = o.dataset.boton || 'abrir ↗';
    sonar('examinar');
    abrirDialogo(examen);
  });
  [examen, dialogoNota].forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cerrar]')) { cerrarDialogos(); sonar('clic'); } }));

  /* =====================================================
     EL MURO: las notas van al Apps Script y solo se publican
     las que Claudia marca con "sí"
     ===================================================== */
  const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzCTZfRRaJlV7nxEwrXbvGVRRazoh9c5JnbhbXm2FHeEonAOWoL7Sx1vDzSeyhmRzRG/exec';
  const muro = $('#muro-notas'), formNota = $('#form-nota'), hueco = $('#abrir-nota');
  const COLORES = ['amarillo', 'rosa', 'crema'];
  const giro = () => (Math.round((Math.random() * 10 - 5) * 10) / 10) + 'deg';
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
  const mias = (() => { try { return JSON.parse(guardado('klv-notas') || '[]'); } catch (e) { return []; } })();
  mias.slice(0, 2).forEach(n => muro.insertBefore(postit(n, true), muro.firstChild));
  fetch(SCRIPT_URL + '?huellas=1').then(r => r.json()).then(lista => {
    if (!Array.isArray(lista)) return;
    lista.slice(0, 3).forEach(n => { if (n && n.nota) muro.insertBefore(postit({ nota: String(n.nota), nombre: String(n.nombre || n.usuario || ''), color: n.color }, false), hueco); });
  }).catch(() => {});
  hueco.addEventListener('click', () => { sonar('clic'); abrirDialogo(dialogoNota); });
  const quedan = $('#quedan'), area = formNota.elements.nota;
  area.addEventListener('input', () => { quedan.textContent = 180 - area.value.length; });
  formNota.addEventListener('submit', ev => {
    ev.preventDefault();
    const msg = formNota.querySelector('.msg');
    const nota = area.value.trim(), nombre = formNota.elements.nombre.value.trim(), color = formNota.elements.color.value;
    if (formNota.elements.k_trap.value) return;
    if (nota.length < 2) { msg.textContent = 'Escribe algo en el post-it.'; area.focus(); return; }
    if (!formNota.elements.acepto.checked) { msg.textContent = 'Marca la casilla para poder pegarla.'; return; }
    msg.textContent = '';
    fetch(SCRIPT_URL, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ tipo: 'huella', nota, nombre, usuario: '', color }) }).catch(() => {});
    const n = { nota, nombre, color };
    mias.unshift(n); guardado('klv-notas', JSON.stringify(mias.slice(0, 5)));
    const nuevo = postit(n, true); nuevo.classList.add('pegando');
    muro.insertBefore(nuevo, muro.firstChild);
    // si no cabe, se cae la nota más antigua (no la tuya)
    const todasNotas = $$('.postit:not(.postit--vacio)', muro);
    if (todasNotas.length > 5) todasNotas[todasNotas.length - 1].remove();
    formNota.reset(); quedan.textContent = '180';
    cerrarDialogos(); sonar('secreto');
    avisar('pegada. la verás publicada cuando la lea');
    if (window.goatcounter && goatcounter.count) goatcounter.count({ path: 'muro-nota', event: true });
  });

  /* =====================================================
     CERRAR EL CUADERNO (última página)
     ===================================================== */
  $('#cerrar').addEventListener('click', () => {
    if (!abierto || ocupado) return;
    sonar('tapa');
    tapa.hidden = false;
    btnAnt.hidden = btnSig.hidden = true;
    void tapa.offsetWidth;
    libro.classList.remove('abierto');
    libro.classList.add('cerrado');
    setTimeout(() => { abierto = false; pos = 0; izq.style.visibility = 'hidden'; $$('.hoja.vista').forEach(h => h.classList.remove('vista')); pintar(); tapa.focus({ preventScroll: true }); }, quieto ? 0 : 1150);
  });

  // estado inicial: cuaderno cerrado sobre la mesa
  izq.style.visibility = 'hidden';
  pintar();
})();
