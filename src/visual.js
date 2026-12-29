const pics = assets.map((src) => Object.assign(new Image(), { src }));
const A = '#df6021',
  B = '#097c9e',
  D = '#16836d',
  ink = '#173749';
const TAU = Math.PI * 2;
const surface = document.createElement('canvas'),
  grid = document.createElement('canvas');
function resize(cv, w = cv.clientWidth, h = cv.clientHeight) {
  let d = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(w * d);
  cv.height = Math.round(h * d);
  let c = cv.getContext('2d');
  c.setTransform(d, 0, 0, d, 0, 0);
  return c;
}
function line(c, x, y, a, b, color, width = 1, dash = []) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.setLineDash(dash);
  c.stroke();
  c.setLineDash([]);
}
function dot(c, x, y, r, col, edge, w = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = col;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = w;
    c.stroke();
  }
}
function glow(c, x, y, r, color) {
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  dot(c, x, y, r, g);
}
function label(c, t, x, y, color = ink, align = 'left', weight = 520, size = 11) {
  c.fillStyle = color;
  c.textAlign = align;
  c.font = weight + ' ' + size + 'px Inter, sans-serif';
  c.fillText(t, x, y);
}
let W, H, G, J, sY, gY, gX, left, right, orbX, skyBottom;
function axes(height) {
  let b = height - Math.max(66, Math.round(height * 0.145)),
    top = 50;
  return (z) => b - ((b - top) * z) / limit;
}
function rebuild() {
  W = $('land').clientWidth;
  H = $('land').clientHeight;
  G = $('graph').clientWidth;
  J = $('graph').clientHeight;
  if (!W || !H || (chartOn && !G)) return;
  sY = axes(H);
  gY = axes(J);
  orbX = W * 0.505;
  skyBottom = sY(0);
  resize($('sky'));
  if (chartOn) {
    resize($('chart'));
    drawGrid();
  }
  paintLandscape();
}
function drawGrid() {
  let c = resize(grid, G, J),
    top = gY(limit),
    bottom = gY(0);
  left = G < 460 ? 48 : 60;
  right = G - 21;
  let lo = 1e4,
    hi = -1e4;
  for (let v of model.data) {
    if (v.z > limit) break;
    lo = Math.min(lo, v.t, v.a, $('dryLine').checked ? v.dryT : 200, $('dewLine').checked ? v.d : 200);
    hi = Math.max(hi, v.t, v.a);
  }
  let tick = ((hi - lo + 5) / (right - left)) * 43;
  tick = tick <= 5 ? 5 : tick <= 10 ? 10 : 20;
  lo = Math.floor((lo - 1.8) / tick) * tick;
  hi = Math.ceil((hi + 1.8) / tick) * tick;
  gX = (t) => left + ((right - left) * (t - lo)) / (hi - lo);
  c.fillStyle = '#fff';
  c.fillRect(0, 0, G, J);
  c.fillStyle = '#f8fbfc';
  c.fillRect(left, top, right - left, bottom - top);
  const bg = (a, b, col) => {
    let y = gY(clamp(b, 0, limit));
    c.fillStyle = col;
    c.fillRect(left, y, right - left, gY(clamp(a, 0, limit)) - y);
  };
  if (model.cloud) bg(model.base, model.end, '#e6f3fa');
  if (s.cap > 0) bg(s.base, s.base + 1000, '#f9e5bc88');
  for (let t = lo; t <= hi; t += tick) {
    let X = gX(t);
    line(c, X, top, X, bottom, t === 0 ? '#84bace' : '#dce6eb', 1, t === 0 ? [4, 3] : []);
    label(c, t + '°', X, bottom + 18, t === 0 ? B : '#506878', 'center');
  }
  let dz = limit / (J < 345 || limit === 40000 ? 5 : 10);
  if (limit === 40000) dz = J < 345 ? 10000 : 5000;
  for (let z = 0; z <= limit; z += dz) {
    let Y = gY(z);
    line(c, left, Y, right, Y, '#dce6eb');
    label(c, z ? num(z) : '0 ft', left - 8, Y + 4, '#536b7d', 'right', 540, 11);
  }
  label(c, '°C', left - 25, bottom + 18, '#51687a', 'right', 630, 11);
  c.save();
  c.beginPath();
  c.rect(left, top, right - left, bottom - top);
  c.clip();
  let points = model.data.filter((q) => q.z <= limit);
  for (let k = 1; k < points.length; k++) {
    let a = points[k - 1],
      b = points[k];
    c.fillStyle = b.gap >= 0 ? '#ef9e543c' : '#7597c12a';
    c.fillRect(gX(a.t), gY(b.z), gX(a.a) - gX(a.t), gY(a.z) - gY(b.z) + 0.36);
  }
  function curve(key, color, w, dash = [], start = 0, end = limit) {
    c.beginPath();
    c.lineJoin = 'round';
    c.lineWidth = w;
    c.strokeStyle = color;
    c.setLineDash(dash);
    for (let v of points) if (v.z >= start && v.z <= end) c.lineTo(gX(v[key]), gY(v.z));
    c.stroke();
    c.setLineDash([]);
  }
  if ($('dryLine').checked && model.base != null) curve('dryT', '#c98045', 1.9, [6, 4], model.base);
  if ($('dewLine').checked) curve('d', D, 2.7, [5, 3], 0, model.base ?? limit);
  curve('a', B, 2.8);
  curve('t', A, 3.2, [], 0, model.end);
  curve('t', '#da6927ad', 2.4, [3, 4], model.end);
  if ($('dewLine').checked && model.cloud) curve('d', D, 3.2, [4, 6], model.base, model.end);
  c.restore();
  if (model.base !== null && model.base < limit) {
    let z = model.base,
      b = model.at(z),
      x = gX(b.t),
      y = gY(z);
    let note = 'Cloud base' + (G > 440 ? ' · ' + deg(b.t) : '');
    line(c, left, y, right, y, '#277c798a', 1, [4, 4]);
    dot(c, x, y, 4, '#fff', D, 2);
    let flip = x > left + (right - left) * 0.54;
    if (y > top + 18 && y < bottom - 14) {
      let px = flip ? left + 8 : right - 7,
        align = flip ? 'left' : 'right';
      if (model.cloud) label(c, note, px, y - 6, '#136c63', align, 660);
      else {
        let u = y < top + 32 ? y + 14 : y - 19;
        label(c, 'Cloud would form here', px, u, '#136c63', align, 670, 10.5);
        label(c, 'if the parcel rose this far.', px, u + 13, '#136c63', align, 550, 10.5);
      }
    }
  }
  if (
    s.cap > 0 &&
    s.base < limit - 400 &&
    J > 330 &&
    Math.abs(gY(s.base + 500) - gY(model.base ?? -5000)) > 26
  )
    label(c, 'Warm lid', right - 7, gY(Math.min(limit - 200, s.base + 500)) + 4, '#905b17', 'right', 610);
}
function chart(v) {
  const c = $('chart').getContext('2d');
  c.drawImage(grid, 0, 0, G, J);
  let y = gY(v.z),
    X = gX(v.t),
    Y = gX(v.a);
  line(c, left, y, right, y, ink, 1.2, [4, 3]);
  if ($('dryLine').checked && v.t - v.dryT > 0.1) {
    let a = gX(v.dryT);
    line(c, a, y, X, y, '#e6a033', 3.5);
    dot(c, a, y, 4, 'white', '#bb763c', 1.8);
    if (X - a > 62 && y > 70 && Math.abs(Y - (X + a) / 2) > 22)
      label(c, '+' + (v.t - v.dryT).toFixed(1) + '°', a + (X - a) / 2, y - 8, '#994916', 'center', 650);
  }
  let sat = model.base !== null && v.z >= model.base;
  if ($('dewLine').checked && !sat) {
    line(c, gX(v.d), y, X, y, '#24ab89aa', 4);
    dot(c, gX(v.d), y, 5, D, 'white', 1.7);
  }
  dot(c, Y, y, 6, B, 'white', 2);
  dot(c, X, y, Math.abs(Y - X) < 7 ? 3.8 : 6, A, 'white', 1.8);
  if ($('dewLine').checked && sat) dot(c, X, y, 8, '#0000', D, 2.6);
}
function paintLandscape() {
  let c = resize(surface, W, H),
    storm = model.deep;
  c.fillStyle = grad(
    c,
    0,
    0,
    H,
    storm
      ? ['#214974', '#5484a6', '#b4d1da', '#e0e4d7']
      : ['#175b9d', '#3688ce', '#76bbee', '#c3e8f7', '#fff1cc'],
  );
  c.fillRect(0, 0, W, H);
  let sx = W * 0.805,
    sy = H * 0.22;
  glow(c, sx, sy, W * 0.46, '#fff4cf56');
  glow(c, sx, sy, H * 0.29, '#ffe6ae4a');
  glow(c, sx, sy, 44, '#fff3c4c5');
  dot(c, sx, sy, Math.max(12, H * 0.035), '#fffce2');
  let h = (H - skyBottom) / 0.176;
  c.drawImage(land, 0, H - h, W, h);
  if (storm) {
    c.fillStyle = '#18314d34';
    c.fillRect(0, 0, W, H);
  }
}
function puff(c, k, x, y, w, h, a) {
  let im = pics[k];
  if (!im.naturalWidth || h < 0.4) return;
  c.globalAlpha = clamp(a);
  let scale = [1.34, 1.38, 1.21, 1.21, 1.21, 1.92][k],
    off = (0.051 * im.width) / im.height;
  c.drawImage(im, x - w / 2, y - h * scale * (1 - off), w, h * scale);
  c.globalAlpha = 1;
}
function clouds(c, v, time) {
  let base = model.base;
  if (!model.cloud || base > limit) return;
  let top = preview || (!play && Math.abs(v.z - base) < 0.01) ? model.end : Math.min(model.end, v.z);
  if (top < base) return;
  let y = sY(base),
    height = Math.max(16, y - sY(top)),
    deep = model.deep,
    dx = W * 0.011 * Math.sin(time * 0.19);
  let fade = clamp(height / 22),
    w = Math.min(W * 0.81, Math.max(105, Math.min(W * 0.14, 165), height * (deep ? 1.43 : 2.7)));
  if (model.forced) {
    for (let j = 0; j < 5; j++)
      puff(
        c,
        5,
        W * (j * 0.36 - 0.25) + dx,
        y + Math.sin(j) * 3,
        W * 1.26,
        height * (0.92 + 0.08 * Math.sin(j)),
        0.89 * fade,
      );
    return;
  }
  if (deep && top - base > 12500) {
    let rain = clamp((top - base - 12500) / 8500);
    c.save();
    c.globalAlpha = rain * 0.65;
    c.fillStyle = grad(c, 0, y, skyBottom, ['#102c49b0', '#2c536778', '#69859900']);
    c.fillRect(W * 0.32, y, W * 0.39, skyBottom - y);
    seed = 23;
    for (let i = 0; i < 200; i++) {
      let x = W * (0.32 + 0.38 * random()),
        dy = (random() + time * (0.9 + random() * 0.5)) % 1;
      let u = y + dy * (skyBottom - y);
      line(c, x, u, x - 2, u + 8, '#e2f3ff90', 1);
    }
    c.restore();
  }
  let rise = clamp(height / 65);
  puff(c, 0, W * 0.02 + dx, y, W * 0.38, Math.min(height * 0.56, W * 0.12), fade * 0.98);
  puff(c, 1, W * 0.89 + dx, y, W * 0.37, Math.min(height * 0.43, W * 0.135), fade * 0.97);
  puff(c, 1, W * 0.27 + dx, y, W * 0.22, Math.min(height * 0.25, W * 0.067), rise * 0.81);
  let anvil = deep ? clamp((top - base - 9500) / 5000) : 0;
  if (anvil < 1) puff(c, 0, orbX + dx * 0.42, y, w, height, fade * (1 - anvil));
  if (anvil > 0) puff(c, 3, orbX + dx * 0.42, y, w, height * 0.94, fade * anvil);
  if (height > 36) puff(c, 1, orbX - w * 0.19 + dx, y, w * 0.56, height * 0.34, 0.78 * rise);
}
function sky(v, time) {
  let c = $('sky').getContext('2d'),
    y = sY(v.z),
    x = orbX;
  c.drawImage(surface, 0, 0, W, H);
  clouds(c, v, time);
  let hints = [
    [model.base, '#135e777a'],
    [model.end, '#14375266'],
  ];
  for (let [z, col] of hints)
    if (z != null && z <= limit && z > 0 && sY(z) > 90) line(c, 0, sY(z), W, sY(z), col, 1, [5, 5]);
  line(c, 0, y, W, y, '#0f405f44', 2);
  line(c, 0, y, W, y, '#ffffffde', 1.35, [6, 4]);
  let tube = skyBottom - y;
  c.save();
  c.beginPath();
  c.rect(x - 35, y, 70, tube);
  c.clip();
  c.fillStyle = grad(c, 0, y, skyBottom + 1, ['#ffb12db0', '#ffbb4a5c', '#ffdd7122']);
  c.fillRect(x - 7, y, 14, tube);
  for (let i = 0; i < 35; i++) {
    let q = (i * 0.618 + time * 0.175) % 1,
      yy = skyBottom - q * tube;
    dot(
      c,
      x + Math.sin(i * 3.32 + time * 1.5) * 9,
      yy,
      1.5 + (i % 3) * 0.45,
      i % 2 ? '#fff6d0' : '#fc993b',
    );
  }
  c.restore();
  if (tube > 22) dot(c, x, skyBottom, 5, '#ff893d', 'white', 1.6);
  let r0 = Math.min(59, Math.max(30, W * 0.102), H * 0.14);
  let r = r0 * Math.cbrt(relativeVolume(v));
  let edge = Math.min(H * 0.24, Math.max(29, W * 0.5 - $('thermo').offsetWidth - (W < 480 ? 11 : 26)));
  r = Math.min(edge, r);
  let cy = clamp(y, r + 6, H - r - 6);
  if (Math.abs(y - cy) > 2) line(c, x - r - 11, y, x + r + 11, y, '#fffffff0', 1.4, [5, 4]);
  gasLens(c, mainGas, v, x, cy, r, r0, time, $('boost').checked);
  if (Math.abs(y - cy) > 2) {
    for (let side of [-1, 1]) {
      let anchor = x + side * (r + 3);
      line(c, anchor, y, anchor + side * 10, y, '#ffffff', 3);
      dot(c, anchor, y, 3, '#ff9044', '#fff', 1);
    }
  }
}
