/* RRHH · reloj en vivo y fichaje rápido */
(function () {
  var timeEl = document.getElementById('clock-time');
  var btn = document.getElementById('clock-btn');
  var stateEl = document.getElementById('clock-state');
  if (!timeEl) { return; }

  var punched = false;

  function pad(value) { return (value < 10 ? '0' : '') + value; }

  function tick() {
    var now = new Date();
    timeEl.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
  }

  tick();
  setInterval(tick, 1000);

  btn.addEventListener('click', function () {
    punched = !punched;
    btn.textContent = punched ? 'Fichar salida' : 'Fichar entrada';
    if (stateEl) { stateEl.textContent = punched ? 'En turno desde ahora' : 'Fuera de turno'; }
    if (window.appSnack) {
      window.appSnack(punched ? 'Entrada fichada. Buen turno.' : 'Salida fichada. Se calcularon las horas del día.');
    }
  });
})();
