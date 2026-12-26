'use strict';
const byId = id => document.getElementById(id);
async function readData(file) {
  const response = await fetch('assets/' + file);
  if (!response.ok) throw Error('Data unavailable');
  return response.json();
}

function showCase(d, number, total) {
  const east = Math.cos(d.lat * Math.PI / 180);
  const point = (lat, lon) => [(lon - d.lon)*east, d.lat - lat];
  const end = point(d.lat_end, d.lon_end);
  const pred = point(d.pred_lat, d.pred_lon);
  const scale = 1 / Math.max(Math.abs(end[0])/178, Math.abs(pred[0])/178,
                              Math.abs(end[1])/78, Math.abs(pred[1])/78, 1e-10);
  function draw(path, dot, [x,y]) {
    byId(path).setAttribute('d', 'M0 0L' + x*scale + ' ' + y*scale);
    byId(dot).setAttribute('cx', x*scale);
    byId(dot).setAttribute('cy', y*scale);
  }
  draw('pred', 'target', pred);
  draw('track', 'actual', end);
  byId('count').textContent = number + ' / ' + total;
  byId('stamp').textContent = d.t.slice(11,19) + ' · ' + d.SOG + ' kn · ' + d.COG + '°';
  byId('estimated').textContent = d.estimated.toFixed(1) + ' m';
  byId('miss').textContent = d.error.toFixed(1) + ' m';
}
readData('cases.json').then(rows => {
  const slider = byId('case');
  slider.max = rows.length - 1;
  slider.disabled = false;
  slider.oninput = () => showCase(rows[slider.value], Number(slider.value)+1, rows.length);
  slider.oninput();
}).catch(() => { byId('stamp').textContent = 'Archive unavailable.'; });

function predict(text, model) {
  const counts = new Map();
  for (const word of text.toLowerCase().match(/[a-z]+/g) || []) {
    if (Object.hasOwn(model.words, word)) counts.set(word, (counts.get(word)||0)+1);
  }
  if (!counts.size) return [];
  const terms = Array.from(counts, ([w,n]) => [model.words[w], n*model.words[w][0]]);
  const norm = Math.sqrt(terms.reduce((s,[,x]) => s+x*x,0));
  const logits = model.bias.map((b,i) => b + terms.reduce((s,[row,x])=>s+x*row[i+1],0)/norm);
  const exps = logits.map(x=>Math.exp(x-Math.max(...logits)));
  const sum = exps.reduce((a,b)=>a+b);
  return model.labels.map((label,i)=>[label,exps[i]/sum]).sort((a,b)=>b[1]-a[1]);
}
const scores = byId('scores');
readData('classifier.json').then(model => {
  const form = byId('classify');
  form.querySelector('button').disabled = false;
  scores.textContent = '';
  byId('query').oninput = () => scores.replaceChildren();
  form.onsubmit = event => {
    event.preventDefault();
    const ranked = predict(byId('query').value, model);
    scores.replaceChildren();
    if (!ranked.length) scores.textContent = 'No known words. Try a longer English sentence.';
    for (const [label,score] of ranked) {
      const row = document.createElement('div');
      const bar = document.createElement('progress');
      bar.value = score;
      bar.setAttribute('aria-label',label);
      const value = document.createElement('span');
      value.textContent = (100*score).toFixed(1)+'%';
      row.append(label,bar,value);
      scores.append(row);
    }
  };
}).catch(() => { scores.textContent = 'Classifier unavailable. Reload to try again.'; });
const email = window.PORTFOLIO_CONFIG?.email;
if (email) {
  const link = byId('email');
  link.href = 'mailto:' + email;
  link.textContent = email + ' ↗︎';
  link.hidden = false;
}
