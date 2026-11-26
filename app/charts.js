// charts.js — the site's charts, drawn on canvas with no library: a donut
// for where the money went, and bars for the six-month trend. Each function
// takes a canvas and plain data, sizes for the device pixel ratio, and
// draws labels inside the canvas so the chart reads in a screenshot.

function setup(canvas, cssW, cssH) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);
  return ctx;
}

export function drawDonut(canvas, slices, centerTop, centerBottom) {
  const size = 190;
  const ctx = setup(canvas, size, size);
  const total = slices.reduce((s, x) => s + x.value, 0);
  const cx = size / 2, cy = size / 2, r = 84, inner = 56;
  if (total <= 0) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#eee7d6'; ctx.fill();
  } else {
    let start = -Math.PI / 2;
    for (const s of slices) {
      const sweep = (s.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + sweep);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      start += sweep;
    }
  }
  ctx.beginPath(); ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf8'; ctx.fill();
  ctx.fillStyle = '#22302a';
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(centerTop, cx, cy - 2);
  ctx.fillStyle = '#5b6a62';
  ctx.font = '12px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(centerBottom, cx, cy + 17);
}

// Horizontal bars with a label above each row: [ {label, value, max, color} ]
export function drawHbars(canvas, rows) {
  const rowH = 34, padTop = 4;
  const cssW = Math.min(canvas.parentElement ? canvas.parentElement.clientWidth - 4 : 460, 520);
  const cssH = rows.length * rowH + padTop;
  const ctx = setup(canvas, cssW, cssH);
  const max = Math.max(...rows.map((r) => r.max), 1);
  const labelW = 0;
  rows.forEach((row, i) => {
    const y = padTop + i * rowH;
    ctx.fillStyle = '#5b6a62';
    ctx.font = '12.5px -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(row.label, labelW, y + 11);
    ctx.fillStyle = '#22302a';
    ctx.font = '700 12.5px -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(row.valueText, cssW, y + 11);
    const trackY = y + 17, trackH = 8;
    ctx.fillStyle = '#eee7d6';
    ctx.beginPath(); ctx.roundRect(0, trackY, cssW, trackH, 4); ctx.fill();
    const w = Math.max(4, (row.value / max) * cssW);
    ctx.fillStyle = row.over ? '#a93226' : row.color;
    ctx.beginPath(); ctx.roundRect(0, trackY, w, trackH, 4); ctx.fill();
  });
}

// Vertical trend bars: [ {label, income, spending} ] — income in pine,
// spending in maple, with the net printed above each pair.
export function drawTrend(canvas, months) {
  const cssW = Math.min(canvas.parentElement ? canvas.parentElement.clientWidth - 4 : 560, 640);
  const cssH = 230;
  const ctx = setup(canvas, cssW, cssH);
  const max = Math.max(...months.map((m) => Math.max(m.income, m.spending)), 1);
  const n = months.length;
  const slot = cssW / n;
  const barW = Math.min(26, slot * 0.28);
  const base = cssH - 26;
  ctx.font = '12px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  months.forEach((m, i) => {
    const cx = slot * i + slot / 2;
    const ih = (m.income / max) * (base - 34);
    const sh = (m.spending / max) * (base - 34);
    ctx.fillStyle = '#1e4d3b';
    ctx.fillRect(cx - barW - 3, base - ih, barW, ih);
    ctx.fillStyle = '#c96f2e';
    ctx.fillRect(cx + 3, base - sh, barW, sh);
    const net = m.income - m.spending;
    ctx.fillStyle = net >= 0 ? '#2e7d4f' : '#a93226';
    ctx.font = '700 12px -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText((net >= 0 ? '+' : '−') + '$' + Math.round(Math.abs(net)).toLocaleString('en-US'), cx, base - Math.max(ih, sh) - 8);
    ctx.fillStyle = '#5b6a62';
    ctx.font = '12px -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(m.label, cx, cssH - 8);
  });
  ctx.strokeStyle = '#e4dccb';
  ctx.beginPath(); ctx.moveTo(0, base + 0.5); ctx.lineTo(cssW, base + 0.5); ctx.stroke();
}
