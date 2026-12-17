// versión rápida: el contador de suscriptores sale de data/stats.json (lo actualiza la Action)
(function () {
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  fetch('/data/stats.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !d.suscriptores) return;
    var n = document.getElementById('r-subs'); if (n) n.textContent = String(d.suscriptores).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (d.actualizado) { var p = d.actualizado.split('-').map(Number), f = document.getElementById('r-fecha'); if (f) f.textContent = p[2] + ' de ' + MESES[p[1] - 1] + ' de ' + p[0]; }
  }).catch(function () {});
})();
