/* First-visit notice. Shown once per browser; dismissal is remembered. */
(function () {
  'use strict';
  var KEY = 'clockhour.notice.v1';
  var box = document.getElementById('firstVisit');
  var ok = document.getElementById('fvOk');
  if (!box || !ok) return;
  var seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage unavailable */ }
  if (seen) return;
  box.hidden = false;
  ok.addEventListener('click', function () {
    box.hidden = true;
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* storage unavailable */ }
  });
})();
