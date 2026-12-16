/* Compact record sheet: rows with nothing recorded are hidden until asked for. */
(function () {
  'use strict';
  var KEY = 'clockhour.compact';
  var on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* storage unavailable */ }

  function filled(node) {
    var cells = node.querySelectorAll('.cell');
    for (var i = 0; i < cells.length; i++) if (String(cells[i].value || '').trim()) return true;
    return false;
  }
  function mark() {
    var tables = document.querySelectorAll('#view-chart .tbl');
    for (var t = 0; t < tables.length; t++) {
      var kids = tables[t].children, row = [], any = false;
      var flush = function () {
        if (!row.length) return;
        var has = false, focus = false;
        for (var i = 0; i < row.length; i++) { if (filled(row[i])) has = true; if (row[i].contains(document.activeElement)) focus = true; }
        for (var j = 0; j < row.length; j++) row[j].classList.toggle('empty', !has && !focus);
        if (has || focus) any = true;
        row = [];
      };
      for (var k = 0; k < kids.length; k++) {
        var c = kids[k];
        if (c.classList.contains('th')) continue;
        if (c.classList.contains('lab')) flush();
        row.push(c);
      }
      flush();
      tables[t].classList.toggle('all-empty', !any);
    }
  }
  function apply() {
    document.body.classList.toggle('compact', on);
    var b = document.getElementById('compactBtn');
    if (b) { b.textContent = on ? 'Show all fields' : 'Hide empty fields'; b.setAttribute('aria-pressed', String(!on)); }
  }
  function start() {
    var view = document.getElementById('view-chart');
    if (!view || !window.CH || !CH.store) return;
    var bar = document.createElement('div');
    bar.className = 'compact-bar';
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'compactBtn'; b.className = 'quiet';
    b.addEventListener('click', function () {
      on = !on;
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* storage unavailable */ }
      apply();
    });
    bar.appendChild(b);
    view.insertBefore(bar, view.firstChild);
    CH.store.subscribe(function () { setTimeout(mark, 0); });
    view.addEventListener('input', mark);
    view.addEventListener('focusout', function () { setTimeout(mark, 0); });
    mark(); apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
