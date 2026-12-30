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
    espiral() {
      // remolino que crece y se corta, como una cinta que se rebobina: ruido que gira de lado a lado
      // y unas campanitas que suenan "al revés" (suben de volumen en vez de apagarse)
      const t = ac.currentTime, d = 1.05;
      const pan = ac.createStereoPanner ? ac.createStereoPanner() : null, lfo = ac.createOscillator(), lg = ac.createGain();
      const salida = ac.createGain(); salida.gain.value = 1;
      if (pan) { lfo.frequency.setValueAtTime(2.2, t); lfo.frequency.linearRampToValueAtTime(7, t + d); lg.gain.value = .8; lfo.connect(lg).connect(pan.pan); lfo.start(t); lfo.stop(t + d + .1); salida.connect(pan).connect(efectos); } else salida.connect(efectos);
      const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), dd = b.getChannelData(0);
      for (let k = 0; k < n; k++) dd[k] = Math.random() * 2 - 1;
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = b; f.type = 'bandpass'; f.Q.value = 5;
      f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(320, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + d * .92); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      src.connect(f).connect(g).connect(salida); src.start(t); src.stop(t + d + .02);
      [1568, 1318.5, 1046.5, 880, 659.3].forEach((fr, k) => {
        const o = ac.createOscillator(), og = ac.createGain(), t0 = t + k * .12, fin = t + d;
        o.type = 'sine'; o.frequency.setValueAtTime(fr, t0); o.frequency.exponentialRampToValueAtTime(fr * .94, fin);
        og.gain.setValueAtTime(.0001, t0); og.gain.exponentialRampToValueAtTime(.05, fin - .02); og.gain.exponentialRampToValueAtTime(.0001, fin + .05);
        o.connect(og).connect(salida); o.start(t0); o.stop(fin + .1);
      });
    },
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
  // «encendiendo la vela…» mientras carga (como mínimo un momento, para que no parpadee)
  const carga = $('#carga');
  if (carga) {
    const quitar = () => setTimeout(() => { carga.classList.add('fuera'); setTimeout(() => carga.remove(), 700); }, Math.max(0, 700 - performance.now()));
    if (document.readyState === 'complete') quitar(); else addEventListener('load', quitar, { once: true });
  }
  const libro = $('#libro'), tapa = $('#tapa'), almacen = $('#almacen');
  const izq = $('#ranura-izq'), der = $('#ranura-der');
  const btnSig = $('#esquina-sig'), btnAnt = $('#esquina-ant');
  const todas = $$('.hoja', almacen);
  let abierto = false, ocupado = false, pos = 0;
  const movil = () => mqMovil.matches;
  const tieneHazlo = () => { try { return JSON.parse(guardado('klv-secretos3') || '[]').length >= 5; } catch (e) { return false; } };
  const lista = () => todas.filter(h => (!movil() || !h.dataset.soloEscritorio) && (!h.dataset.soloHazlo || tieneHazlo()));
  const total = () => movil() ? lista().length : Math.ceil(lista().length / 2);
  const visibles = p => movil() ? [null, lista()[p]] : [lista()[p * 2], lista()[p * 2 + 1]];

  function guardar(h) { if (h && h.parentNode !== almacen) { h.classList.remove('izq', 'der'); h.hidden = true; almacen.appendChild(h); } }
  function poner(ranura, h, lado) {
    [...ranura.children].forEach(c => { if (c !== h) guardar(c); });
    if (!h) return;
    h.hidden = false; h.classList.remove('izq', 'der'); h.classList.add(lado);
    h.style.cssText = ''; if (h.parentNode !== ranura) ranura.appendChild(h); h.removeAttribute('inert');
  }
  function marcarVistas() {
    $$('.hoja', libro).forEach(h => {
      if (h.closest('.vuela')) return;
      if (!h.classList.contains('vista')) { h.classList.add('vista'); escribir(h); if (h.classList.contains('op')) llenarBarra(); if (h.classList.contains('diario')) recorrerCamino(h); if (h.querySelector('.mapa')) pintarMapa(h); }
    });
  }
  const numeradas = todas.filter(h => !h.classList.contains('hoja--guarda') && !h.dataset.soloHazlo);
  numeradas.forEach((h, k) => { const n = h.querySelector('.hoja__n'); if (n) n.textContent = `página ${k + 1} de ${numeradas.length}`; });
  $$('.indice button').forEach(b => { const k = numeradas.findIndex(h => h.dataset.seccion === b.dataset.ir); const n = b.querySelector('b'); if (n && k >= 0) n.textContent = k + 1; });
  function pintar() {
    const [a, b] = visibles(pos);
    poner(izq, a, 'izq'); poner(der, b, 'der');
    const btnReb = $('#rebobinar'); if (btnReb) btnReb.hidden = !abierto || pos === 0;
    btnAnt.hidden = !abierto || pos === 0;
    btnSig.hidden = !abierto || pos >= total() - 1;
    actualizarMarcas();
    if (abierto && tapa.hidden) setTimeout(marcarVistas, 60);
    setTimeout(() => visibles(pos).forEach(h => h && h.classList.contains('diario') && moverMarca(h)), 700);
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
  let pillado = false; // «Sabía que la pasarías»: una vez por visita
  function pasar(dir) {
    if (!abierto || ocupado) return;
    if (aviso.classList.contains('ver') && aviso.textContent === 'Sabía que la pasarías.') aviso.classList.remove('ver');
    const dest = pos + dir;
    if (dest < 0 || dest >= total()) return;
    // el juego de la primera página: si la pasas, te pillo
    if (dir > 0 && visibles(pos).some(h => h && h.classList.contains('pag1'))) {
      if (!pillado) { pillado = true; setTimeout(() => { if (pos > 0 || movil()) avisar('Sabía que la pasarías.', 2600); }, quieto ? 100 : 900); }
    }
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
        ], { duration: dur, easing, fill: 'forwards' });
        an.onfinish = () => { pos = dest; ocupado = false; pintar(); an.cancel(); };
      } else {
        nueva.hidden = false; nueva.classList.add('der'); nueva.style.zIndex = 3; nueva.style.transformOrigin = 'left center'; der.appendChild(nueva);
        actual.style.zIndex = 1;
        const an = nueva.animate([
          { transform: 'rotateY(-100deg)', filter: 'brightness(.75)', opacity: .2 },
          { transform: 'rotateY(-40deg)', filter: 'brightness(.9)', offset: .5 },
          { transform: 'rotateY(0)', filter: 'brightness(1)', opacity: 1 }
        ], { duration: dur, easing, fill: 'forwards' });
        an.onfinish = () => { pos = dest; ocupado = false; pintar(); an.cancel(); };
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
  // la etiqueta del interior de la tapa se pega una sola vez
  document.addEventListener('animationend', e => { if (e.animationName === 'aparece2') { const g = e.target.closest('.guarda--inicio'); if (g) g.classList.add('pegada'); } });

  btnSig.addEventListener('click', () => pasar(1));
  btnAnt.addEventListener('click', () => pasar(-1));
  addEventListener('keydown', e => {
    if (e.target.closest('input, textarea') || !$('#examen').hidden || !$('#dialogo-nota').hidden) { if (e.key === 'Escape') cerrarDialogos(); return; }
    if (!abierto && (e.key === 'Enter' || e.key === ' ') && document.activeElement === document.body) { e.preventDefault(); abrir(); return; }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); pasar(1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); rebobinar(); }
    if (e.key === 'Escape') { verIndice(false); cerrarDialogos(); }
  });

  // deslizar (móvil) o arrastrar la esquina (ordenador)
  let ini = null, arrastrado = false;
  libro.addEventListener('pointerdown', e => { ini = { x: e.clientX, y: e.clientY }; arrastrado = false; });
  libro.addEventListener('pointermove', e => { if (ini && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 12) arrastrado = true; });
  libro.addEventListener('pointercancel', () => { ini = null; });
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

  /* =====================================================
     SECRETOS: 5 secretos, 5 letras (H A Z L O).
     Para cambiar o añadir uno, toca solo SECRETOS_CFG: el orden es la posición de la letra.
     ===================================================== */
  const fig = (src, alt, cap = '', cls = '') => `<figure class="sec-fig ${cls}"><img src="${src}" alt="${alt}">${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
  const SECRETOS_CFG = [
    { id: 'vela', letra: 'H', donde: 'la vela',
      pistas: ['algunas cosas solo se ven con luz.', 'enciende la vela de la primera página.'],
      contenido: el => ({ et: 'secreto · la vela', fig: fig('secreto-reels.webp', 'Un proyector de cine encendido: portada de la playlist', '', 'sec-fig--disco'), titulo: 'mi banda sonora', lineas: ['De aquí sale la música de mis vídeos.', 'Pink Floyd. Ludwig Göransson. Succession.', '*Ponte los cascos, mira por la ventana y ya estás en una peli.'], href: el.dataset.href || '', boton: 'escucharla en Spotify ↗' }) },
    { id: 'espiral', letra: 'A', donde: 'la espiral',
      pistas: ['cada decisión cambia la historia.', 'busca una espiral en el margen de «el camino».'],
      contenido: el => ({ et: 'secreto · la espiral', fig: `<span class="sec-espiral" aria-hidden="true">${el.innerHTML || ''}</span><div class="sec-duo">${fig('verano-mesa.webp', 'Claudia dormida sobre la mesa de clase', '', 'sec-fig--polaroid')}${fig('verano-campo.webp', 'Claudia sentada en el campo, verano de 2024', '', 'sec-fig--polaroid')}</div>`, titulo: 'verano de 2024', clase: 'verano', ritmo: 1.5, lineas: ['Mi vida iba en piloto automático.', 'Un día me pregunté cuándo dejé de querer lo que quería de pequeña.', 'Ese verano empecé. Y me cambió la vida.', 'Ahí aprendí que', '*cada acción tiene consecuencias.', 'No lo olvides.'] }) },
    { id: 'manzana', letra: 'Z', donde: 'la manzana',
      pistas: ['no todo lo que brilla por fuera es lo que importa.', 'hay una manzana mordida en «lo que no te cuentan».'],
      contenido: () => ({ et: 'secreto · te recomiendo una peli', fig: `<div class="sec-peli"><img class="sec-peli__fotos" src="secreto-shrek.webp" alt="Tres escenas de la película Shrek" width="900" height="560">
        <video class="sec-peli__v" controls playsinline preload="none" poster="secreto-shrek-poster.webp" width="960" height="540"><source src="secreto-shrek.mp4" type="video/mp4"><track kind="captions" src="secreto-shrek.vtt" srclang="es" label="Español" default></video></div>`,
        titulo: 'Shrek. Sí, Shrek.', lineas: ['Mi película favorita desde pequeña.', 'Me enseñó que lo bonito no siempre es lo verdadero.', '*Antes de que te rías, dale al play.'],
        ir: 'muro', boton: '¿y la tuya? déjamela en el muro →' }) },
    { id: 'laurel', letra: 'L', donde: 'el laurel',
      pistas: ['la victoria todavía no se puede ver.', 'busca un laurel entre mis cosas, en «mis esenciales».'],
      contenido: () => ({ et: 'secreto · un vídeo', fig: videoHTML(), titulo: '', nota: '' }) },
    { id: 'firma', letra: 'O', donde: 'la firma',
      pistas: ['quien llega al final, firma.', 'mantén pulsada la «k.» de la última página.'],
      contenido: () => ({ et: 'página escondida', fig: $('#pagina-escondida').innerHTML, titulo: 'a la Claudia que empezaba', clase: 'consejo', ritmo: 1.4, lineas: ['Ese día no sabía si esto iba a salir bien.', 'Si pudiera darle un solo consejo, sería el mismo que te doy a ti:', '*No pares.', 'Aunque creas que te equivocas.', 'Aunque no parezca real.', 'Da igual cuántos te digan que no.', '*Sigue adelante.'] }) },
  ];
  // el vídeo para la Claudia de los 100.000: pega aquí SOLO el código del vídeo (lo que va detrás de youtu.be/).
  // Este archivo es público: déjalo en «Privado» en YouTube y pásalo a «Oculto» el día que llegues.
  const VIDEO_100K = 'KzMfzuw00aA';
  const SECRETOS = SECRETOS_CFG.map(x => x.id);
  const CLAVE_SECRETOS = 'klv-secretos3', CLAVE_PISTAS = 'klv-pistas3';
  const leer = k => { try { return JSON.parse(guardado(k) || '[]'); } catch (e) { return []; } };
  let hallados = leer(CLAVE_SECRETOS).filter(x => SECRETOS.includes(x));
  let pistasClaras = leer(CLAVE_PISTAS).filter(x => SECRETOS.includes(x));
  const palabra = () => SECRETOS_CFG.map(x => hallados.includes(x.id) ? x.letra : '_').join(' ');
  function verCuenta() {
    $$('[data-cuenta]').forEach(x => x.textContent = `secretos ${hallados.length}/${SECRETOS.length} · ${palabra()}`);
    $$('[data-cuenta-corta]').forEach(x => x.textContent = palabra());
    $$('.color-dorado').forEach(x => x.hidden = hallados.length < SECRETOS.length);
  }
  verCuenta();
  hallados.forEach(id => $$(`[data-secreto="${id}"]`).forEach(x => x.classList.add('hallado')));
  function hallar(id) {
    $$(`[data-secreto="${id}"]`).forEach(x => x.classList.add('hallado'));
    if (hallados.includes(id)) return false;
    hallados.push(id); guardado(CLAVE_SECRETOS, JSON.stringify(hallados)); verCuenta(); sonar('secreto');
    if (hallados.length === SECRETOS.length) {
      // el mensaje final espera a que cierres lo que esté abierto
      cargarFirmas();
      const t = setInterval(() => { if (examen.hidden && dialogoNota.hidden && !ocupado) { clearInterval(t); pintar(); todosLosSecretos(); } }, 600);
    }
    return true;
  }
  function abrirSecreto(id, el) {
    const k = SECRETOS.indexOf(id), cfg = SECRETOS_CFG[k];
    const nuevo = hallar(id);
    // se abre como una confesión: todo se apaga, aparece la letra, se deshace, y solo queda lo que cuenta
    const c = cfg.contenido(el || {});
    examen.style.setProperty('--ini', nuevo ? '2.5s' : '.9s');
    mostrar({ ...c, clase: `secreta confesion ${nuevo ? 'nueva ' : ''}${c.clase || ''}`.trim(), et: '', letra: cfg.letra, letraPos: palabra() });
  }
  function todosLosSecretos() {
    const firmado = guardado('klv-firmado');
    const regalo = `<p class="regalo__t">esto es tuyo. para los días raros.</p>
      <div class="regalo__fondos">
        <a class="regalo__fondo" href="fondo-atardecer.jpg" download="klauvara-haz-cosas-dificiles.jpg"><img src="fondo-atardecer-mini.webp" alt="Fondo de pantalla: atardecer en el mar con «haz cosas difíciles.»" width="240" height="520"><span>descargar ↓</span></a>
        <a class="regalo__fondo" href="fondo-pagina.jpg" download="klauvara-para-los-dias-raros.jpg"><img src="fondo-pagina-mini.webp" alt="Fondo de pantalla: página de cuaderno «para los días raros»" width="240" height="520"><span>descargar ↓</span></a>
      </div>` + (firmado ? firmadoHTML(firmado) : `
      <form class="firmar" id="form-firmar" novalidate>
        <label for="firmar-nombre">¿quieres que tu nombre se quede en este cuaderno? deja tu @</label>
        <div class="firmar__fila"><input id="firmar-nombre" name="nombre" maxlength="31" placeholder="@tu_nombre" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit">firmar el cuaderno</button></div>
        <input class="hp" type="text" name="k_trap" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="firmar__msg" aria-live="polite">se verá en una página escondida del cuaderno.</p>
      </form>`);
    mostrar({ clase: 'secreta final', et: `${SECRETOS.length}/${SECRETOS.length}`, titulo: SECRETOS_CFG.map(x => x.letra).join('') + '.', nota: 'ya me conoces demasiado.', extra: regalo, href: 'https://ig.me/m/klauvara', boton: 'escribirme por Instagram ↗' });
  }
  const limpiaNombre = n => String(n || '').replace(/[<>&"']/g, '');
  const firmadoHTML = n => `<p class="firmar__hecho">firmado ✓ <b>@${limpiaNombre(n)}</b> ya está en la última página. <button type="button" class="firmar__ver">verla →</button></p>`;
  document.addEventListener('submit', e => {
    if (e.target.id !== 'form-firmar') return;
    e.preventDefault();
    const f = e.target, msg = f.querySelector('.firmar__msg');
    if (f.elements.k_trap.value) return;
    const nombre = f.elements.nombre.value.trim().replace(/^@+/, '');
    if (!/^[\p{L}\p{N}._]{2,30}$/u.test(nombre)) { msg.textContent = 'solo letras, números, puntos y guiones bajos (de 2 a 30).'; f.elements.nombre.focus(); return; }
    if (guardado('klv-firmado')) return;
    mandarFirma(nombre).catch(() => {});
    guardado('klv-firmado', nombre);
    f.outerHTML = firmadoHTML(nombre);
    const bf = $('#firmas-firmar'); if (bf) bf.hidden = true;
    ponerFirmas([{ nombre, fecha: new Date().toISOString().slice(0, 10), propia: true }]);
    sonar('secreto');
    if (window.goatcounter && goatcounter.count) goatcounter.count({ path: 'hazlo-firma', event: true });
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.firmar__ver')) return;
    cerrarDialogos(); setTimeout(() => irA('firmas'), 150);
  });
  // "los que lo leyeron todo": las firmas vienen del Apps Script (pestaña "hazlo")
  function ponerFirmas(fs) {
    const ol = $('#firmas-lista'); if (!ol) return;
    const ya = new Set($$('li', ol).map(li => li.dataset.n));
    fs.forEach(f => {
      const n = String(f.nombre || '').replace(/^@+/, '').slice(0, 30); if (!n || ya.has(n.toLowerCase())) return; ya.add(n.toLowerCase());
      const li = document.createElement('li'); li.dataset.n = n.toLowerCase(); li.style.setProperty('--g', (Math.random() * 6 - 3).toFixed(1) + 'deg');
      const b = document.createElement('span'); b.className = 'firmas__n'; b.textContent = '@' + n; li.appendChild(b);
      const [y, m, d] = String(f.fecha || '').split('-').map(Number);
      if (d) { const s = document.createElement('small'); s.textContent = `${d} ${MESES_CORTOS[m - 1]} ${y}`; li.appendChild(s); }
      if (f.propia) li.classList.add('propia');
      ol.appendChild(li);
    });
    const v = $('#firmas-vacio'); if (v) v.hidden = !!ol.children.length;
  }
  const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  // Google a veces se queda colgado: si no contesta en unos segundos, se corta y se vuelve a pedir
  function pedirGoogle(consulta, intentos = 4) {
    const corte = new AbortController(), t = setTimeout(() => corte.abort(), 7000);
    return fetch(`${SCRIPT_URL}?${consulta}&n=${Date.now()}`, { signal: corte.signal }).then(r => r.json())
      .finally(() => clearTimeout(t))
      .catch(e => { if (intentos <= 1) throw e; return new Promise(ok => setTimeout(ok, 800)).then(() => pedirGoogle(consulta, intentos - 1)); });
  }
  const mandarFirma = nombre => fetch(SCRIPT_URL, { method: 'POST', mode: 'no-cors', keepalive: true, body: new URLSearchParams({ tipo: 'hazlo', nombre }) });
  let firmasPedidas = false;
  function cargarFirmas() {
    if (firmasPedidas || !tieneHazlo()) return; firmasPedidas = true;
    const mia = guardado('klv-firmado'), vacio = $('#firmas-vacio'), boton = $('#firmas-firmar');
    if (boton) boton.hidden = !!mia;
    if (mia) ponerFirmas([{ nombre: mia, propia: true }]);
    try { ponerFirmas(JSON.parse(guardado('klv-firmas') || '[]')); } catch (e) { /* sin copia */ }
    if (vacio) vacio.textContent = 'buscando las firmas…';
    pedirGoogle('hazlo=1').then(d => {
      if (!d || !Array.isArray(d.firmas)) throw new Error('sin lista');
      guardado('klv-firmas', JSON.stringify(d.firmas));
      const ol = $('#firmas-lista'), ahora = guardado('klv-firmado'); if (ol) ol.textContent = '';
      if (ahora) ponerFirmas([{ ...(d.firmas.find(f => String(f.nombre).toLowerCase() === ahora.toLowerCase()) || { nombre: ahora }), propia: true }]);
      if (vacio) vacio.textContent = 'todavía no ha firmado nadie. puedes ser el primero.';
      ponerFirmas(d.firmas);
      if (!mia || guardado('klv-firma-ok')) return;
      // si tu firma no llegó a guardarse se manda otra vez (3 como mucho); cuando sale en la lista, no se vuelve a mandar
      if (d.firmas.some(f => String(f.nombre).toLowerCase() === mia.toLowerCase())) { guardado('klv-firma-ok', '1'); return; }
      const veces = Number(guardado('klv-firma-veces') || 0);
      if (veces < 3) { guardado('klv-firma-veces', String(veces + 1)); mandarFirma(mia).catch(() => {}); }
    }).catch(() => {
      firmasPedidas = false;
      if (vacio) vacio.textContent = 'ahora mismo no puedo enseñarte las firmas. vuelve en un rato.';
    });
  }
  document.addEventListener('click', e => { if (e.target.closest('#firmas-firmar')) todosLosSecretos(); });
  const enCuaderno = e => !e.target.closest('.vuela') && !e.target.closest('#almacen');

  // 1 · la vela: la llama prende y una luz cálida se extiende por la página
  document.addEventListener('click', e => {
    const v = e.target.closest('.vela-margen'); if (!v || !enCuaderno(e)) return;
    v.classList.add('encendida');
    const hoja = v.closest('.hoja');
    if (hoja && !quieto) {
      const r = v.getBoundingClientRect(), h = hoja.getBoundingClientRect();
      const luz = document.createElement('i'); luz.className = 'luz-vela'; luz.setAttribute('aria-hidden', 'true');
      luz.style.setProperty('--x', (r.left + r.width / 2 - h.left) + 'px'); luz.style.setProperty('--y', (r.top + r.height * .15 - h.top) + 'px');
      hoja.appendChild(luz); setTimeout(() => luz.remove(), 3200);
    }
    setTimeout(() => abrirSecreto('vela', v), quieto ? 0 : 1500);
  });
  // 2 · la espiral del margen de «el camino»
  document.addEventListener('click', e => {
    const sp = e.target.closest('.espiral-margen'); if (!sp || !enCuaderno(e)) return;
    sp.classList.remove('gira'); void sp.offsetWidth; sp.classList.add('gira');
    setTimeout(() => abrirSecreto('espiral', sp), quieto ? 0 : 700);
  });
  // 3 · la manzana: un mordisco
  document.addEventListener('click', e => {
    const m = e.target.closest('.manzana-margen'); if (!m || !enCuaderno(e)) return;
    m.classList.remove('muerde'); void m.offsetWidth; m.classList.add('muerde'); sonar('examinar');
    setTimeout(() => abrirSecreto('manzana', m), quieto ? 0 : 650);
  });
  // 4 · el laurel: un vídeo bloqueado hasta los 100.000
  const CANDADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="v100__arco" d="M7 11V7.5a5 5 0 0 1 10 0V11"/><rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path class="v100__ojo" d="M12 14.6v2.6"/></svg>';
  function videoHTML() {
    const subs = subsActuales(), abierto = subs >= 100000, pct = Math.min(100, subs / 1000), listo = abierto && VIDEO_100K;
    const dentro = `<img src="video-100k.webp" alt="" width="960" height="540"><span class="v100__nieve" aria-hidden="true"></span>
      <span class="v100__cab" aria-hidden="true"><b>k.</b><span>para la Claudia de los 100.000<small>grabado el 17 de junio de 2026</small></span></span>
      <span class="v100__centro" aria-hidden="true"><span class="v100__boton">${listo ? '▶' : CANDADO}</span><span class="v100__estado">${listo ? 'dale al play' : abierto ? 'está al caer' : 'vídeo bloqueado'}</span></span>
      <span class="v100__ctrl" aria-hidden="true"><span class="v100__barra"><i style="width:${pct.toFixed(2)}%"></i></span><span class="v100__fila"><span>▶&ensp;0:00 / ?:??</span><span>${subs ? miles(subs) : '…'} / 100.000</span></span></span>`;
    const pantalla = listo
      ? `<a class="v100__pantalla" href="https://youtu.be/${VIDEO_100K}" target="_blank" rel="noopener" aria-label="Ver el vídeo en YouTube">${dentro}</a>`
      : `<button class="v100__pantalla" type="button" aria-label="Vídeo bloqueado hasta los 100.000 suscriptores">${dentro}</button>`;
    return `<div class="v100${abierto ? ' abierto' : ''}">${pantalla}
      <p class="v100__aviso" aria-live="polite">${abierto ? 'lo hemos conseguido.' : '«no es una manifestación. es un contrato conmigo misma.»'}</p>
    </div>`;
  }
  document.addEventListener('click', e => {
    const l = e.target.closest('.laurel-margen'); if (!l || !enCuaderno(e)) return;
    setTimeout(() => abrirSecreto('laurel', l), quieto ? 0 : 300);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button.v100__pantalla'); if (!b) return;
    const c = b.closest('.v100'); if (c.classList.contains('abierto')) return;
    if (c.classList.contains('cargando')) return;
    // parece que va a arrancar… y se corta
    const subs = subsActuales(), est = c.querySelector('.v100__estado'), av = c.querySelector('.v100__aviso');
    c.classList.remove('falla'); c.classList.add('cargando'); est.textContent = 'abriendo…'; sonar('clic');
    setTimeout(() => {
      c.classList.remove('cargando'); void c.offsetWidth; c.classList.add('falla'); sonar('examinar');
      est.textContent = 'todavía no'; av.textContent = subs ? `casi. solo faltan ${miles(100000 - subs)}.` : 'casi.';
    }, quieto ? 200 : 1500);
  });
  // 5 · la firma: mantener pulsada la «k.» de la última página (2 s), se rellena de tinta
  let firmando = null;
  function empezarFirma(k) {
    if (firmando) return;
    const t0 = performance.now(), dur = quieto ? 600 : 2000;
    k.classList.add('firmando'); k.style.setProperty('--tinta-k', '0%');
    firmando = { k, raf: 0, fin: 0 };
    const pinta = () => {
      if (!firmando) return;
      k.style.setProperty('--tinta-k', (Math.min(1, (performance.now() - t0) / dur) * 100).toFixed(1) + '%');
      firmando.raf = requestAnimationFrame(pinta);
    };
    firmando.raf = requestAnimationFrame(pinta);
    firmando.fin = setTimeout(() => {
      cancelAnimationFrame(firmando.raf); firmando = null;
      k.style.setProperty('--tinta-k', '100%'); k.classList.remove('firmando'); k.classList.add('firmada');
      if (navigator.vibrate) navigator.vibrate(30);
      abrirSecreto('firma', k);
      setTimeout(() => { k.classList.remove('firmada'); k.style.removeProperty('--tinta-k'); }, 1600);
    }, dur);
  }
  function soltarFirma() {
    if (!firmando) return;
    cancelAnimationFrame(firmando.raf); clearTimeout(firmando.fin); const k = firmando.k; firmando = null;
    k.classList.remove('firmando'); k.style.removeProperty('--tinta-k');
  }
  document.addEventListener('pointerdown', e => { const k = e.target.closest('.firma-k'); if (!k || !enCuaderno(e)) return; e.preventDefault(); empezarFirma(k); });
  ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, soltarFirma));
  document.addEventListener('pointerout', e => { if (firmando && e.target.closest('.firma-k') === firmando.k && !firmando.k.contains(e.relatedTarget)) soltarFirma(); });
  document.addEventListener('contextmenu', e => { if (e.target.closest('.firma-k')) e.preventDefault(); });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.firma-k')) { e.preventDefault(); if (!e.repeat) empezarFirma(e.target); } });
  document.addEventListener('keyup', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.firma-k')) soltarFirma(); });

  /* =====================================================
     REBOBINAR (la espiral). Tocar: una página atrás. Mantener: sigue rebobinando.
     En operación 100k, la historia se rebobina antes de pasar la página.
     ===================================================== */
  const btnReb = $('#rebobinar'), notaReb = $('#rebobinar-nota');
  let rebobinando = false, mantenido = false, relojMantener = null;
  const colaNotas = []; let notaVisible = false;
  function notaRebobinar(t, ms = 4800) { colaNotas.push([t, ms]); if (!notaVisible) siguienteNota(); }
  function siguienteNota() {
    const n = colaNotas.shift(); if (!n) { notaVisible = false; return; }
    notaVisible = true;
    notaReb.innerHTML = n[0].split('\n').map(l => `<span>${l}</span>`).join('');
    notaReb.classList.remove('ver'); void notaReb.offsetWidth; notaReb.classList.add('ver');
    setTimeout(() => { notaReb.classList.remove('ver'); setTimeout(siguienteNota, 600); }, n[1]);
  }
  const esperarLibre = () => new Promise(res => { const t = setInterval(() => { if (!ocupado) { clearInterval(t); res(); } }, 40); });
  const pausa = ms => new Promise(res => setTimeout(res, ms));
  async function rebobinarHistoria(hoja) {
    const items = $$('li', hoja).reverse();
    for (const li of items) { li.classList.add('atras'); moverMarca(hoja); await pausa(130); }
    setTimeout(() => { items.forEach(li => li.classList.remove('atras')); moverMarca(hoja); }, 1400);
  }
  async function rebobinar() {
    if (!abierto || ocupado || rebobinando || pos === 0) return;
    rebobinando = true;
    sonar('espiral');
    btnReb.classList.remove('gira'); void btnReb.offsetWidth; btnReb.classList.add('gira');
    document.body.classList.add('rebobina');
    if (!guardado('klv-rebobinado')) { guardado('klv-rebobinado', 'si'); notaRebobinar('en la vida real no se puede rebobinar.\npiensa bien tus decisiones.', 5200); }
    const diario = visibles(pos).find(h => h && h.classList.contains('diario'));
    if (diario && !quieto) await rebobinarHistoria(diario);
    pasar(-1);
    await esperarLibre();
    setTimeout(() => document.body.classList.remove('rebobina'), 250);
    rebobinando = false;
    if (pos === 0) { notaRebobinar('ojalá fuera así de fácil.', 3600); return; }
    if (mantenido) rebobinar();
  }
  btnReb.addEventListener('pointerdown', () => { clearTimeout(relojMantener); relojMantener = setTimeout(() => { mantenido = true; rebobinar(); }, 450); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btnReb.addEventListener(ev, () => { clearTimeout(relojMantener); setTimeout(() => { mantenido = false; }, 0); }));
  btnReb.addEventListener('click', e => { if (mantenido) { mantenido = false; return; } rebobinar(); });

  const aviso = $('#aviso');
  function avisar(t, ms = 2600) { aviso.textContent = t; aviso.classList.add('ver'); clearTimeout(avisar.t); avisar.t = setTimeout(() => aviso.classList.remove('ver'), ms); }

  // clic suave en todo lo que se pulsa
  document.addEventListener('click', e => {
    if (e.target.closest('#sonido, #tapa, .esquina, .polaroid, [data-secreto], [data-examinar], #rebobinar')) return;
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
    cursor.classList.toggle('encima', !!t.closest('a, button, .tapa, .polaroid, [data-examinar]'));
  }, { passive: true });
  document.addEventListener('mouseleave', () => document.body.classList.remove('con-cursor'));
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') document.body.classList.remove('con-cursor'); }, { passive: true, capture: true });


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
  }).catch(() => {});

  /* =====================================================
     EXAMINAR: el objeto se acerca, con su nota y su enlace
     ===================================================== */
  const examen = $('#examen'), dialogoNota = $('#dialogo-nota');
  let vuelta = null;
  function abrirDialogo(d) { vuelta = document.activeElement; d.hidden = false; const f = d.querySelector('textarea, a, button'); if (f) f.focus({ preventScroll: true }); }
  function cerrarDialogos() {
    if (examen.hidden && dialogoNota.hidden) return;
    $$('video', examen).forEach(v => v.pause());
    examen.hidden = true; dialogoNota.hidden = true;
    if (vuelta && vuelta.focus) vuelta.focus({ preventScroll: true });
  }
  // al ver un vídeo del cuaderno, la música se calla y vuelve después
  let musicaEnPausa = false;
  examen.addEventListener('play', () => { if (sonando) { musicaEnPausa = true; sonido(false, false); } }, true);
  ['pause', 'ended'].forEach(ev => examen.addEventListener(ev, () => { if (musicaEnPausa) { musicaEnPausa = false; sonido(true, false); } }, true));
  examen.addEventListener('click', e => { if (e.target.closest('.examen__caja') && !e.target.closest('a, button, video, input, form')) $('.examen__caja', examen).classList.add('todo'); });
  function mostrar(o) {
    examen.className = 'examen' + (o.clase ? ' ' + o.clase.split(' ').map(c => 'examen--' + c).join(' ') : '');
    const le = $('#examen-letra');
    if (le) { le.hidden = !o.letra; le.innerHTML = o.letra ? `<b>${o.letra}</b><span>${o.letraPos || ''}</span>` : ''; }
    $('#examen-et').textContent = o.et || '';
    $('#examen-fig').innerHTML = o.fig || '';
    $('#examen-t').textContent = o.titulo || '';
    const no = $('#examen-nota'); no.textContent = o.nota || '';
    // textos de los secretos: una frase por línea, aparecen una a una (con * delante, en grande). Un toque las enseña todas
    if (o.lineas) no.innerHTML = o.lineas.map((l, k) => `<span class="linea${l[0] === '*' ? ' linea--g' : ''}" style="--d:${(.7 + k * (o.ritmo || .5)).toFixed(2)}s">${l.replace(/^\*/, '')}</span>`).join(' ');
    const caja = $('.examen__caja', examen); caja.classList.remove('todo'); caja.scrollTop = 0;
    $('#examen-extra').innerHTML = o.extra || '';
    const ir = $('#examen-ir');
    ir.hidden = !(o.href || o.ir || o.boton);
    ir.href = o.href || '#'; ir.textContent = o.boton || 'abrir ↗';
    ir.dataset.ir = o.ir || '';
    if (o.href) { ir.target = '_blank'; ir.removeAttribute('aria-disabled'); } else { ir.removeAttribute('target'); if (!o.ir) ir.setAttribute('aria-disabled', 'true'); }
    sonar('examinar');
    abrirDialogo(examen);
  }
  $('#examen-ir').addEventListener('click', e => {
    const a = e.currentTarget;
    if (a.dataset.ir) {
      e.preventDefault(); cerrarDialogos(); irA(a.dataset.ir);
      if (a.dataset.ir === 'muro') setTimeout(() => { abrirDialogo(dialogoNota); const t = formNota.elements.nota; if (!t.value) { t.value = 'mi recomendación: '; t.dispatchEvent(new Event('input')); } t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, quieto ? 50 : 1000);
    }
    else if (a.getAttribute('aria-disabled')) e.preventDefault();
  });
  // la serie: al tocar una cinta de la caja, sale y se ve en grande; la que estaba fuera se vuelve a meter
  document.addEventListener('click', e => {
    const l = e.target.closest('[data-saca]'), p = e.target.closest('[data-cinta]');
    if ((!l && !p) || e.target.closest('.vuela, #almacen')) return;
    if (p) { p.classList.remove('niega'); void p.offsetWidth; p.classList.add('niega'); sonar('clic'); return; }
    if (l.getAttribute('aria-pressed') === 'true') return;
    const s = l.closest('.serie');
    $$('.lomo', s).forEach(x => x.setAttribute('aria-pressed', x === l));
    $$('.cap', s).forEach(x => { x.classList.remove('niega'); x.classList.toggle('guardado', x.dataset.n !== l.dataset.saca); });
    sonar('examinar');
  });
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-examinar]');
    if (!o || o.closest('.vuela') || o.closest('#almacen')) return;
    const fig = o.querySelector('[data-ex-fig]');
    mostrar({ et: o.dataset.et, fig: fig ? fig.innerHTML : '', titulo: o.dataset.titulo, nota: o.dataset.nota, href: o.dataset.href, boton: o.dataset.boton });
  });

  /* =====================================================
     TODAVÍA NO: el correo va a la misma Google Sheet (origen "todavia-no")
     ===================================================== */
  /* (la página «todavía no» con correo se quitó el 17 dic. 2026) */
  [examen, dialogoNota].forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cerrar]')) { cerrarDialogos(); sonar('clic'); } }));

  /* =====================================================
     EL MURO: las notas van al Apps Script y se publican solas
     (Claudia quita una cambiando "sí" por "no" en la hoja)
     ===================================================== */
  const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzCTZfRRaJlV7nxEwrXbvGVRRazoh9c5JnbhbXm2FHeEonAOWoL7Sx1vDzSeyhmRzRG/exec';
  const muro = $('#muro-notas'), formNota = $('#form-nota'), hueco = $('#abrir-nota');
  const COLORES = ['amarillo', 'rosa', 'crema', 'dorado'];
  const giro = () => (Math.round((Math.random() * 10 - 5) * 10) / 10) + 'deg';
  function postit(n, propia) {
    const a = document.createElement('article');
    a.className = 'postit postit--' + (COLORES.includes(n.color) ? n.color : 'amarillo');
    a.style.setProperty('--g', giro());
    const p = document.createElement('p'); p.textContent = n.nota; a.appendChild(p);
    if (n.color === 'dorado') { const st = document.createElement('span'); st.className = 'postit__estrella'; st.setAttribute('aria-label', 'tiene las 5 letras'); st.textContent = '✦'; a.appendChild(st); }
    const f = document.createElement('footer'); f.textContent = n.nombre || 'anónimo';
    if (propia) { const r = document.createElement('span'); r.className = 'revision'; r.textContent = 'tu nota'; f.appendChild(r); }
    a.appendChild(f);
    return a;
  }
  const mias = (() => { try { return JSON.parse(guardado('klv-notas') || '[]'); } catch (e) { return []; } })();
  // se ven todas: la página se desliza hacia abajo; primero las fijadas, luego la tuya y después las más nuevas
  const mas = $('#muro-mas');
  let publicadas = [];
  const igual = t => String(t || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  function verMas() {
    const queda = muro.scrollHeight - muro.clientHeight - muro.scrollTop > 12;
    muro.classList.toggle('hay-mas', queda); muro.classList.toggle('hay-antes', muro.scrollTop > 12);
    mas.hidden = muro.scrollHeight <= muro.clientHeight + 12;
    mas.textContent = queda ? `desliza · ${$$('.postit', muro).length} notas ↓` : 'volver arriba ↑';
  }
  function pintarMuro() {
    $$('.postit:not(.postit--fijada)', muro).forEach(x => x.remove());
    const fuera = new Set(publicadas.map(n => igual(n.nota)));
    mias.filter(n => !fuera.has(igual(n.nota))).slice(0, 2).forEach(n => muro.appendChild(postit(n, true)));
    const propias = new Set(mias.map(n => igual(n.nota)));
    publicadas.forEach(n => muro.appendChild(postit(n, propias.has(igual(n.nota)))));
    verMas();
  }
  pintarMuro();
  pedirGoogle('huellas=1').then(d => {
    const lista = Array.isArray(d) ? d : (d && d.huellas) || [];
    publicadas = lista.filter(n => n && n.nota).map(n => ({ nota: String(n.nota), nombre: String(n.nombre || n.usuario || ''), color: n.color }));
    pintarMuro();
  }).catch(() => {});
  muro.addEventListener('scroll', verMas, { passive: true });
  new ResizeObserver(verMas).observe(muro);
  mas.addEventListener('click', () => {
    const queda = muro.scrollHeight - muro.clientHeight - muro.scrollTop > 12;
    muro.scrollTo({ top: queda ? muro.scrollTop + muro.clientHeight * .8 : 0, behavior: quieto ? 'auto' : 'smooth' });
  });
  hueco.addEventListener('click', () => { sonar('clic'); abrirDialogo(dialogoNota); });
  cargarFirmas();
  const quedan = $('#quedan'), area = formNota.elements.nota;
  area.addEventListener('input', () => { quedan.textContent = 180 - area.value.length; });
  formNota.addEventListener('submit', ev => {
    ev.preventDefault();
    const msg = formNota.querySelector('.msg');
    const nota = area.value.trim(), nombre = formNota.elements.nombre.value.trim();
    let color = formNota.elements.color.value; if (color === 'dorado' && hallados.length < SECRETOS.length) color = 'amarillo';
    if (formNota.elements.k_trap.value) return;
    if (nota.length < 2) { msg.textContent = 'Escribe algo en el post-it.'; area.focus(); return; }
    if (!formNota.elements.acepto.checked) { msg.textContent = 'Marca la casilla para poder pegarla.'; return; }
    msg.textContent = '';
    fetch(SCRIPT_URL, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ tipo: 'huella', nota, nombre, usuario: '', color }) }).catch(() => {});
    const n = { nota, nombre, color };
    mias.unshift(n); guardado('klv-notas', JSON.stringify(mias.slice(0, 5)));
    pintarMuro(); muro.scrollTop = 0;
    const nuevo = $('.postit:not(.postit--fijada)', muro); if (nuevo) nuevo.classList.add('pegando');
    formNota.reset(); quedan.textContent = '180';
    cerrarDialogos(); sonar('secreto');
    avisar('pegada en el muro');
    if (window.goatcounter && goatcounter.count) goatcounter.count({ path: 'muro-nota', event: true });
  });

  /* =====================================================
     CERRAR EL CUADERNO (última página)
     ===================================================== */
  $('#cerrar').addEventListener('click', () => {
    if (!abierto || ocupado) return;
    sonar('tapa');
    tapa.hidden = false;
    btnAnt.hidden = btnSig.hidden = true; btnReb.hidden = true;
    void tapa.offsetWidth;
    libro.classList.remove('abierto');
    libro.classList.add('cerrado');
    setTimeout(() => { abierto = false; pos = 0; izq.style.visibility = 'hidden'; $$('.hoja.vista').forEach(h => h.classList.remove('vista')); pintar(); tapa.focus({ preventScroll: true }); }, quieto ? 0 : 1150);
  });

  /* =====================================================
     EL CAMINO: una marca en el margen avanza entrada a entrada
     ===================================================== */
  function moverMarca(hoja) {
    const ol = hoja && hoja.querySelector('#entradas'); const linea = hoja && hoja.querySelector('.camino__linea');
    if (!ol || !linea) return;
    linea.style.top = ol.offsetTop + 'px'; linea.style.height = ol.offsetHeight + 'px';
    const hechas = $$('li', ol).filter(li => li.classList.contains('ve') && !li.classList.contains('atras'));
    const li = hechas[hechas.length - 1];
    linea.style.setProperty('--hasta', li ? (li.offsetTop - ol.offsetTop + 6) + 'px' : '0px');
    linea.classList.toggle('en-marcha', !!li);
  }
  async function recorrerCamino(hoja) {
    const lis = $$('#entradas li', hoja);
    if (quieto) { lis.forEach(li => li.classList.add('ve')); moverMarca(hoja); return; }
    lis.forEach(li => li.classList.remove('ve'));
    const ol = hoja.querySelector('#entradas');
    for (let k = 0; k < 60 && !(ol && ol.offsetHeight); k++) await pausa(100); // espera a que la página esté a la vista
    await pausa(300);
    for (const li of lis) { li.classList.add('ve'); moverMarca(hoja); await pausa(520); }
  }

  /* =====================================================
     ACTUALIZACIONES: se leen de actualizaciones.txt (fecha | texto)
     ===================================================== */
  fetch('actualizaciones.txt?v=' + Date.now()).then(r => r.ok ? r.text() : '').then(t => {
    const filas = t.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#') && l.includes('|')).slice(0, 6);
    const caja = document.getElementById('act-lista'); if (!filas.length || !caja) return;
    const giros = ['-3deg', '2.5deg', '-1.5deg', '3deg', '-2.5deg', '1.5deg'];
    caja.textContent = '';
    filas.forEach((l, k) => {
      const [fecha, texto = '', foto = ''] = l.split('|').map(x => x.trim());
      const b = document.createElement('button');
      b.className = 'sobre'; b.type = 'button'; b.style.setProperty('--g', giros[k]);
      b.dataset.examinar = ''; b.dataset.et = 'actualización'; b.dataset.titulo = fecha; b.dataset.nota = texto;
      b.setAttribute('aria-label', 'Abrir la actualización del ' + fecha);
      b.innerHTML = '<span class="sobre__solapa" aria-hidden="true"></span><span class="sobre__lacre" aria-hidden="true">k.</span><span class="sobre__fecha"></span>';
      b.querySelector('.sobre__fecha').textContent = fecha;
      if (/^[\w.\/-]+\.(webp|jpe?g|png)$/i.test(foto)) { const f = document.createElement('span'); f.dataset.exFig = ''; f.hidden = true; const im = document.createElement('img'); im.src = foto; im.alt = ''; im.loading = 'lazy'; f.append(im); b.append(f); }
      caja.append(b);
    });
  }).catch(() => {});

  /* =====================================================
     PISTAS: el contador de arriba abre la lista. Primero la pista misteriosa;
     «más clara» enseña la segunda (y se recuerda).
     ===================================================== */
  function htmlPistas() {
    return '<ul class="pistas">' + SECRETOS_CFG.map((c, k) => {
      if (hallados.includes(c.id)) return `<li class="pista hecha"><b class="pista__letra">${c.letra}</b><span>✓ ${c.donde}</span></li>`;
      const clara = pistasClaras.includes(c.id);
      return `<li class="pista"><b class="pista__letra">_</b><span><span class="pista__1">${c.pistas[0]}</span>` +
        (clara ? `<span class="pista__2">${c.pistas[1]}</span>` : `<button class="pista__mas" type="button" data-pista="${c.id}">más clara</button>`) + '</span></li>';
    }).join('') + '</ul>';
  }
  const chip = $('#secretos-chip');
  if (chip) chip.addEventListener('click', () => {
    sonar('clic');
    if (hallados.length === SECRETOS.length) { todosLosSecretos(); return; }
    mostrar({ clase: 'pistas', et: `pistas · ${palabra()}`, fig: htmlPistas() });
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('.pista__mas'); if (!b) return;
    const id = b.dataset.pista; if (!pistasClaras.includes(id)) { pistasClaras.push(id); guardado(CLAVE_PISTAS, JSON.stringify(pistasClaras)); }
    const c = SECRETOS_CFG.find(x => x.id === id);
    const s2 = document.createElement('span'); s2.className = 'pista__2'; s2.textContent = c.pistas[1];
    b.replaceWith(s2); sonar('clic');
  });

  /* =====================================================
     EL MAPA HASTA 100.000: las paradas se desbloquean solas
     ===================================================== */
  const subsActuales = () => Number(($('#op-subs') || {}).textContent?.replace(/\D/g, '') || 0);

  function pintarMapa(hoja) {
    const svg = hoja.querySelector('.mapa svg'); if (!svg) return;
    const subs = subsActuales();
    $$('.parada', svg).forEach(p => p.classList.toggle('abierta', subs >= Number(p.dataset.n)));
    let aqui = null;
    $$('.tramo', svg).forEach((t, k) => {
      const de = Number(t.dataset.de), a = Number(t.dataset.a);
      const frac = subs >= a ? 1 : subs <= de ? 0 : (subs - de) / (a - de);
      t.style.transitionDelay = (k * .35) + 's';
      requestAnimationFrame(() => { t.style.strokeDasharray = `${frac} 1`; });
      if (frac > 0 && frac < 1) aqui = [t, frac];
    });
    const pn = hoja.querySelector('[data-mapa-n]'), pp = hoja.querySelector('[data-mapa-p]');
    if (pn && subs) { pn.textContent = miles(subs); pp.textContent = subs >= 100000 ? '¡la placa!' : `faltan ${miles(100000 - subs)}`; }
    const m = $('#mapa-aqui', hoja) || svg.querySelector('.mapa__aqui');
    if (m && aqui) {
      try { const pt = aqui[0].getPointAtLength(aqui[0].getTotalLength() * aqui[1]); m.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`); m.classList.add('ver'); } catch (e) {}
    }
  }
  document.addEventListener('click', e => {
    const p = e.target.closest('.parada'); if (!p || !enCuaderno(e)) return;
    const n = Number(p.dataset.n), subs = subsActuales();
    sonar('clic');
    p.classList.remove('late'); void p.getBoundingClientRect(); p.classList.add('late');
    if (n === 5000 && subs >= n) mostrar({ et: 'mi proyecto · parada 5k', fig: fig('camino-5k.webp', 'Claudia señalando los 5.058 suscriptores en su pantalla', '5.058', 'sec-fig--polaroid'), titulo: 'desbloqueada ✓', nota: 'El día que pasé de 5.000.' });
    else if (subs >= n) avisar(`${p.dataset.t} · desbloqueada ✓`);
    else avisar(n === 100000 ? `la placa. faltan ${miles(n - subs)}` : `${p.dataset.t} · faltan ${miles(n - subs)}`);
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.parada')) { e.preventDefault(); e.target.closest('.parada').dispatchEvent(new MouseEvent('click', { bubbles: true })); } });

  // estado inicial: cuaderno cerrado sobre la mesa
  izq.style.visibility = 'hidden';
  pintar();
})();
