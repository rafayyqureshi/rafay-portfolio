'use strict';
const byId = id => document.getElementById(id);
const minute = byId('minute');
function drawCrossing() {
  const t = Number(minute.value);
  // Plot scale is 40 pixels per km. Both vessels have the same eastward velocity.
  const x = 40 + 16*t;
  const a = 144 - 4*t;
  const b = 24 + 4*t;
  byId('shipA').setAttribute('transform', 'translate(' + x + ' ' + a + ')');
  byId('shipB').setAttribute('transform', 'translate(' + (x+20) + ' ' + b + ')');
  byId('gap').setAttribute('d', 'M' + x + ' ' + a + 'L' + (x+20) + ' ' + b);
  byId('time').textContent = t + ' min';
  byId('distance').textContent = (Math.hypot(20,a-b)/40).toFixed(2) + ' km apart';
}
minute.addEventListener('input', drawCrossing);
drawCrossing();
const email = window.PORTFOLIO_CONFIG?.email;
if (email) {
  const link = byId('email');
  link.href = 'mailto:' + email;
  link.textContent = email + ' ↗︎';
  link.hidden = false;
}
