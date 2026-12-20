/* Agenda semanal · grilla días × horas, creación rápida y detalle de turno */
(function () {
  var START_HOUR = 9;
  var END_HOUR = 21;
  var ROWS = (END_HOUR - START_HOUR) * 2;

  var DAYS = [
    { label: 'Lun', num: 10 }, { label: 'Mar', num: 11 }, { label: 'Mié', num: 12 },
    { label: 'Jue', num: 13 }, { label: 'Vie', num: 14, today: true }, { label: 'Sáb', num: 15 },
    { label: 'Dom', num: 16 }
  ];
  var BARBERS = ['Nicolás Suárez', 'Facundo Molina', 'Tomás Ibarra', 'Lucía Ferrer', 'Ramiro Paz'];
  var SERVICES = [
    { name: 'Corte clásico', min: 40 }, { name: 'Degradado', min: 45 }, { name: 'Corte + barba', min: 60 },
    { name: 'Barba', min: 30 }, { name: 'Afeitado a navaja', min: 35 }, { name: 'Corte niño', min: 30 },
    { name: 'Color y flequillo', min: 90 }, { name: 'Diseño de cejas', min: 15 }
  ];

  var seq = 0;
  function id() { seq += 1; return 'e' + seq; }

  var events = [
    { id: id(), day: 0, start: '09:00', min: 40, client: 'Ezequiel Sosa', service: 'Corte clásico', barber: 'Facundo Molina', status: 'finalizado' },
    { id: id(), day: 0, start: '10:30', min: 45, client: 'Ramiro Paz', service: 'Degradado', barber: 'Nicolás Suárez', status: 'finalizado' },
    { id: id(), day: 0, start: '16:00', min: 60, client: 'Pablo Gómez', service: 'Corte + barba', barber: 'Tomás Ibarra', status: 'finalizado' },
    { id: id(), day: 1, start: '09:30', min: 90, client: 'Camila Ruiz', service: 'Color y flequillo', barber: 'Lucía Ferrer', status: 'finalizado' },
    { id: id(), day: 1, start: '11:30', min: 30, client: 'Andrés Molina', service: 'Barba', barber: 'Tomás Ibarra', status: 'finalizado' },
    { id: id(), day: 1, start: '17:00', min: 45, client: 'Lucas Ferro', service: 'Degradado', barber: 'Nicolás Suárez', status: 'finalizado' },
    { id: id(), day: 2, start: '10:00', min: 40, client: 'Iván Castro', service: 'Corte clásico', barber: 'Facundo Molina', status: 'finalizado' },
    { id: id(), day: 2, start: '15:00', min: 60, client: 'Nicolás Pérez', service: 'Corte + barba', barber: 'Nicolás Suárez', status: 'finalizado' },
    { id: id(), day: 2, start: '18:00', min: 30, client: 'Martín Ayala', service: 'Corte niño', barber: 'Facundo Molina', status: 'finalizado' },
    { id: id(), day: 3, start: '09:00', min: 45, client: 'Diego Peralta', service: 'Degradado', barber: 'Nicolás Suárez', status: 'finalizado' },
    { id: id(), day: 3, start: '11:00', min: 90, client: 'Sofía Duarte', service: 'Color y flequillo', barber: 'Lucía Ferrer', status: 'finalizado' },
    { id: id(), day: 3, start: '16:30', min: 35, client: 'Bruno Salas', service: 'Afeitado a navaja', barber: 'Tomás Ibarra', status: 'finalizado' },
    { id: id(), day: 3, start: '19:00', min: 40, client: 'Julián Vega', service: 'Corte clásico', barber: 'Facundo Molina', status: 'finalizado' },
    { id: id(), day: 4, start: '09:00', min: 60, client: 'Mateo Ríos', service: 'Corte + barba', barber: 'Nicolás Suárez', status: 'finalizado' },
    { id: id(), day: 4, start: '09:45', min: 40, client: 'Julián Vega', service: 'Corte clásico', barber: 'Facundo Molina', status: 'en-curso' },
    { id: id(), day: 4, start: '10:30', min: 35, client: 'Bruno Salas', service: 'Afeitado a navaja', barber: 'Tomás Ibarra', status: 'en-curso' },
    { id: id(), day: 4, start: '11:15', min: 45, client: 'Diego Peralta', service: 'Diseño de cejas', barber: 'Nicolás Suárez', status: 'pendiente' },
    { id: id(), day: 4, start: '12:00', min: 90, client: 'Sofía Duarte', service: 'Color y flequillo', barber: 'Lucía Ferrer', status: 'pendiente' },
    { id: id(), day: 4, start: '12:45', min: 30, client: 'Martín Ayala', service: 'Corte niño', barber: 'Facundo Molina', status: 'pendiente' },
    { id: id(), day: 5, start: '09:00', min: 45, client: 'Mateo Ríos', service: 'Degradado', barber: 'Nicolás Suárez', status: 'pendiente' },
    { id: id(), day: 5, start: '10:00', min: 30, client: 'Martín Ayala', service: 'Corte niño', barber: 'Facundo Molina', status: 'pendiente' },
    { id: id(), day: 5, start: '11:00', min: 60, client: 'Pablo Gómez', service: 'Corte + barba', barber: 'Tomás Ibarra', status: 'pendiente' },
    { id: id(), day: 5, start: '16:00', min: 90, client: 'Camila Ruiz', service: 'Color y flequillo', barber: 'Lucía Ferrer', status: 'pendiente' },
    { id: id(), day: 6, start: '10:00', min: 240, client: 'Descanso', service: 'Horario bloqueado', barber: '', status: 'bloqueado' }
  ];

  var grid = document.getElementById('cal');
  var filterBarber = 'todos';
  var selectedSlot = null;
  var selectedEvent = null;

  var newSheet = document.getElementById('new-sheet');
  var newScrim = document.getElementById('new-scrim');
  var newClose = document.getElementById('new-close');
  var newCancel = document.getElementById('new-cancel');
  var newSave = document.getElementById('new-save');
  var newSub = document.getElementById('new-sub');
  var fieldClient = document.getElementById('new-client');
  var fieldService = document.getElementById('new-service');
  var fieldBarber = document.getElementById('new-barber');

  var evSheet = document.getElementById('ev-sheet');
  var evScrim = document.getElementById('ev-scrim');
  var evClose = document.getElementById('ev-close');
  var evTitle = document.getElementById('ev-title');
  var evSub = document.getElementById('ev-sub');
  var evTime = document.getElementById('ev-time');
  var evState = document.getElementById('ev-state');
  var evCycle = document.getElementById('ev-cycle');
  var evCancel = document.getElementById('ev-cancel');

  function pad(value) { return (value < 10 ? '0' : '') + value; }
  function minutesOf(time) { var parts = time.split(':'); return Number(parts[0]) * 60 + Number(parts[1]); }
  function rowTime(row) { return pad(START_HOUR + Math.floor(row / 2)) + ':' + (row % 2 ? '30' : '00'); }
  function rowOf(time) { return Math.round((minutesOf(time) - START_HOUR * 60) / 30); }
  function endTime(ev) {
    var total = minutesOf(ev.start) + ev.min;
    return pad(Math.floor(total / 60)) + ':' + pad(total % 60);
  }
  function serviceMinutes(name) {
    var match = SERVICES.filter(function (s) { return s.name === name; })[0];
    return match ? match.min : 45;
  }
  function formatDate(ev) {
    return DAYS[ev.day].label + ' ' + DAYS[ev.day].num;
  }

  function visibleEvents() {
    return events.filter(function (ev) {
      return filterBarber === 'todos' || ev.status === 'bloqueado' || ev.barber === filterBarber;
    });
  }


  function layoutEvents(list) {
    var result = {};
    DAYS.forEach(function (_, day) {
      var dayEvents = list.filter(function (ev) { return ev.day === day; })
        .map(function (ev) {
          var start = Math.max(0, rowOf(ev.start));
          return { ev: ev, start: start, end: start + Math.max(1, Math.ceil(ev.min / 30)) };
        })
        .sort(function (a, b) { return a.start - b.start || b.end - a.end; });
      var cluster = [];
      var clusterEnd = -1;
      var clusterLanes = 0;
      var lanesEnd = [];

      function flush() {
        cluster.forEach(function (item) { result[item.ev.id] = { lane: item.lane, lanes: clusterLanes }; });
        cluster = [];
        clusterLanes = 0;
        lanesEnd = [];
        clusterEnd = -1;
      }

      dayEvents.forEach(function (item) {
        if (cluster.length && item.start >= clusterEnd) { flush(); }
        var lane = -1;
        for (var i = 0; i < lanesEnd.length; i++) {
          if (item.start >= lanesEnd[i]) { lane = i; break; }
        }
        if (lane === -1) { lane = lanesEnd.length; lanesEnd.push(item.end); }
        else { lanesEnd[lane] = item.end; }
        clusterLanes = Math.max(clusterLanes, lanesEnd.length);
        cluster.push({ ev: item.ev, lane: lane });
        clusterEnd = Math.max(clusterEnd, item.end);
      });
      if (cluster.length) { flush(); }
    });
    return result;
  }

  function render() {
    var html = '';
    html += '<div class="cal-gutter" style="grid-row:1;grid-column:1"></div>';
    DAYS.forEach(function (day, index) {
      html += '<div class="cal-day' + (day.today ? ' is-today' : '') + '" style="grid-row:1;grid-column:' + (index + 2) + '">' +
        '<span>' + day.label + '</span><strong>' + day.num + '</strong></div>';
    });

    var list = visibleEvents();
    var occupied = DAYS.map(function () {
      var column = [];
      for (var r = 0; r < ROWS; r++) { column.push(false); }
      return column;
    });
    list.forEach(function (ev) {
      var start = Math.max(0, rowOf(ev.start));
      var span = Math.max(1, Math.ceil(ev.min / 30));
      for (var i = 0; i < span && start + i < ROWS; i++) { occupied[ev.day][start + i] = true; }
    });

    for (var row = 0; row < ROWS; row++) {
      if (row % 2 === 0) {
        html += '<div class="cal-time cal-gutter" style="grid-row:' + (row + 2) + ';grid-column:1">' + rowTime(row) + '</div>';
      }
      for (var day = 0; day < 7; day++) {
        if (!occupied[day][row]) {
          html += '<button class="cal-slot" type="button" style="grid-row:' + (row + 2) + ';grid-column:' + (day + 2) + '" ' +
            'data-day="' + day + '" data-row="' + row + '" ' +
            'aria-label="Crear turno el ' + DAYS[day].label + ' ' + DAYS[day].num + ' a las ' + rowTime(row) + '"></button>';
        }
      }
    }

    var layout = layoutEvents(list);
    list.forEach(function (ev) {
      var start = Math.max(0, rowOf(ev.start));
      var span = Math.min(ROWS - start, Math.max(1, Math.ceil(ev.min / 30)));
      var spot = layout[ev.id] || { lane: 0, lanes: 1 };
      var width = spot.lanes > 1
        ? ';width:calc(100% / ' + spot.lanes + ' - 2px);margin-left:calc(' + spot.lane + ' * 100% / ' + spot.lanes + ' + 1px)'
        : '';
      html += '<button class="ev" type="button" data-status="' + ev.status + '" data-span="' + span + '" data-id="' + ev.id + '" ' +
        'style="grid-row:' + (start + 2) + ' / span ' + span + ';grid-column:' + (ev.day + 2) + width + '" ' +
        'aria-label="' + ev.client + ', ' + ev.service + ', ' + ev.start + '">' +
        '<span class="ev-time">' + (span === 1 ? ev.start : ev.start + ' – ' + endTime(ev)) + '</span>' +
        '<span class="ev-name">' + ev.client + '</span>' +
        (span > 1 ? '<span class="ev-serv">' + ev.service + '</span>' : '') +
        '</button>';
    });

    grid.innerHTML = html;
  }

  /* ---------- Sheets ---------- */
  var lastFocus = null;
  var timers = {};

  function openSheet(sheet, scrim, focusEl) {
    clearTimeout(timers[sheet.id]);
    lastFocus = document.activeElement;
    scrim.hidden = false;
    sheet.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      scrim.classList.add('open');
      sheet.classList.add('open');
    });
    if (focusEl) { setTimeout(function () { focusEl.focus(); }, 60); }
  }

  function closeSheet(sheet, scrim) {
    scrim.classList.remove('open');
    sheet.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
    timers[sheet.id] = setTimeout(function () { sheet.hidden = true; scrim.hidden = true; }, 320);
  }

  function openNew(day, row) {
    var start = rowTime(row);
    selectedSlot = { day: day, start: start };
    fieldClient.value = '';
    fieldService.selectedIndex = 0;
    fieldBarber.selectedIndex = 0;
    var minutes = serviceMinutes(fieldService.value);
    var end = minutesOf(start) + minutes;
    newSub.textContent = DAYS[day].label + ' ' + DAYS[day].num + ' · ' + start + ' – ' + pad(Math.floor(end / 60)) + ':' + pad(end % 60);
    openSheet(newSheet, newScrim, fieldClient);
  }

  function openEvent(ev) {
    selectedEvent = ev;
    evTitle.textContent = ev.client;
    evSub.textContent = ev.service + (ev.barber ? ' · ' + ev.barber : '');
    evTime.textContent = formatDate(ev) + ' · ' + ev.start + ' – ' + endTime(ev);
    evState.textContent = ev.status === 'en-curso' ? 'En silla' : ev.status === 'finalizado' ? 'Finalizado' : ev.status === 'bloqueado' ? 'Bloqueado' : 'Pendiente';
    evState.dataset.status = ev.status;
    evState.className = 'tag' + (ev.status === 'en-curso' ? ' tag-primary' : ev.status === 'finalizado' ? ' tag-tertiary' : '');
    evCycle.hidden = ev.status === 'bloqueado';
    evCancel.textContent = ev.status === 'bloqueado' ? 'Liberar horario' : 'Cancelar turno';
    openSheet(evSheet, evScrim, evCycle.hidden ? evCancel : evCycle);
  }

  /* ---------- Wiring ---------- */
  grid.addEventListener('click', function (event) {
    var slot = event.target.closest('.cal-slot');
    if (slot) { openNew(Number(slot.dataset.day), Number(slot.dataset.row)); return; }
    var block = event.target.closest('.ev');
    if (block) {
      var ev = events.filter(function (item) { return item.id === block.dataset.id; })[0];
      if (ev) { openEvent(ev); }
    }
  });

  document.querySelectorAll('[data-barber-filter]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      filterBarber = chip.dataset.barberFilter;
      document.querySelectorAll('[data-barber-filter]').forEach(function (other) {
        other.classList.toggle('is-active', other === chip);
      });
      render();
    });
  });

  fieldService.addEventListener('change', function () {
    if (!selectedSlot) { return; }
    var minutes = serviceMinutes(fieldService.value);
    var end = minutesOf(selectedSlot.start) + minutes;
    newSub.textContent = DAYS[selectedSlot.day].label + ' ' + DAYS[selectedSlot.day].num + ' · ' +
      selectedSlot.start + ' – ' + pad(Math.floor(end / 60)) + ':' + pad(end % 60);
  });

  newSave.addEventListener('click', function () {
    if (!selectedSlot) { return; }
    var client = fieldClient.value.trim() || 'Sin nombre';
    var service = fieldService.value;
    var barber = fieldBarber.value;
    events.push({
      id: id(), day: selectedSlot.day, start: selectedSlot.start,
      min: serviceMinutes(service), client: client, service: service, barber: barber, status: 'pendiente'
    });
    closeSheet(newSheet, newScrim);
    render();
    if (window.appSnack) {
      window.appSnack('Turno creado: ' + client + ' · ' + DAYS[selectedSlot.day].label + ' ' + DAYS[selectedSlot.day].num + ' ' + selectedSlot.start + ' · ' + barber);
    }
  });

  newCancel.addEventListener('click', function () { closeSheet(newSheet, newScrim); });
  newClose.addEventListener('click', function () { closeSheet(newSheet, newScrim); });
  newScrim.addEventListener('click', function () { closeSheet(newSheet, newScrim); });

  var ORDER = ['pendiente', 'en-curso', 'finalizado'];

  evCycle.addEventListener('click', function () {
    if (!selectedEvent) { return; }
    var index = ORDER.indexOf(selectedEvent.status);
    selectedEvent.status = ORDER[(index + 1) % ORDER.length];
    closeSheet(evSheet, evScrim);
    render();
    if (window.appSnack) {
      var label = selectedEvent.status === 'en-curso' ? 'en silla' : selectedEvent.status === 'finalizado' ? 'finalizado' : 'pendiente';
      window.appSnack('Turno de ' + selectedEvent.client + ' marcado como ' + label + '.');
    }
  });

  evCancel.addEventListener('click', function () {
    if (!selectedEvent) { return; }
    var name = selectedEvent.client;
    var wasBlocked = selectedEvent.status === 'bloqueado';
    events = events.filter(function (item) { return item.id !== selectedEvent.id; });
    closeSheet(evSheet, evScrim);
    render();
    if (window.appSnack) {
      window.appSnack(wasBlocked ? 'Horario liberado.' : 'Turno de ' + name + ' cancelado.');
    }
  });

  evClose.addEventListener('click', function () { closeSheet(evSheet, evScrim); });
  evScrim.addEventListener('click', function () { closeSheet(evSheet, evScrim); });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') { return; }
    if (!newSheet.hidden) { closeSheet(newSheet, newScrim); }
    if (!evSheet.hidden) { closeSheet(evSheet, evScrim); }
  });

  document.querySelectorAll('[data-action="nuevo"]').forEach(function (button) {
    button.addEventListener('click', function () { openNew(4, rowOf('15:00')); });
  });

  render();
})();
