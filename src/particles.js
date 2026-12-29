// RMS thermal speed in m/s for dry air of mean molecular mass 28.97 g/mol.
function airSpeed(v) {
  return Math.sqrt(3 * 287.05 * (v.t + 273.15));
}
function relativeVolume(v, g = model.data[0]) {
  return (((((v.t + 273.15) / (g.t + 273.15)) * g.p) / v.p) * (1 + v.vap / 622)) / (1 + g.vap / 622);
}
function makeGas() {
  let state = 5768;
  function rand() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  function gauss() {
    return (Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(TAU * rand())) / Math.sqrt(3);
  }
  let atoms = [];
  for (let i = 0; i < 188; i++) {
    let x, y, z;
    do {
      x = rand() * 2 - 1;
      y = rand() * 2 - 1;
      z = rand() * 2 - 1;
    } while (x * x + y * y + z * z > 0.9);
    atoms.push({ x, y, z, u: gauss(), v: gauss(), w: gauss() });
  }
  return { atoms, last: null, rand };
}
const mainGas = makeGas();
function advanceGas(gas, dist, n) {
  let { atoms, rand } = gas;
  for (let i = 0; i < n; i++) {
    let a = atoms[i],
      k = i < 144 ? dist : dist * 1.268;
    a.x += a.u * k;
    a.y += a.v * k;
    a.z += a.w * k;
    let d = Math.hypot(a.x, a.y, a.z);
    if (d > 0.958) {
      let hit = ((a.x * a.u + a.y * a.v + a.z * a.w) * 2) / (d * d);
      a.u -= hit * a.x;
      a.v -= hit * a.y;
      a.w -= hit * a.z;
      let back = (1.916 - d) / d;
      a.x *= back;
      a.y *= back;
      a.z *= back;
    }
    // Random local scatterings stand in for collisions below the drawing scale.
    if (rand() < k * 2.9) {
      let l = Math.hypot(a.u, a.v, a.w),
        q = rand() * TAU,
        b = rand() * 2 - 1,
        h = l * Math.sqrt(1 - b * b);
      a.u = h * Math.cos(q);
      a.v = h * Math.sin(q);
      a.w = l * b;
    }
  }
}
function gasLens(c, gas, v, x, y, r, r0, time, boost, profile = model) {
  let ref = profile.data[0],
    fraction = clamp(v.cond / ref.vap);
  let amount = Math.round(clamp(25 * Math.sqrt(ref.vap / 11), 2, 44));
  let wet = profile.base !== null && v.z >= profile.base;
  let k = airSpeed(v) / airSpeed(ref);
  // In teaching mode magnify the fractional change relative to launch.
  let factor = boost ? Math.pow(k, 17) : k;
  let dt = gas.last == null ? 0 : clamp(time - gas.last, 0, 0.09);
  gas.last = time;
  let rate = ((1.62 * airSpeed(ref)) / 500) * factor;
  let distance = (dt * rate * r0) / r;
  if (distance > 0) advanceGas(gas, distance, 144 + amount);
  c.save();
  let tint = v.gap >= -0.03 ? '#ff9838' : '#47adff';
  glow(c, x, y, r * 1.53, tint + 'b0');
  if (wet && v.cond > 0.001) {
    for (let i = 0; i < 2; i++) {
      let t = (time * 0.72 + i * 0.5) % 1;
      c.globalAlpha = (1 - t) * 0.7;
      dot(c, x, y, r * (1.02 + t * 0.42), '#0000', '#ffb24f', 2.4 - t);
    }
    c.globalAlpha = 1;
  }
  let bg = c.createRadialGradient(x - r * 0.26, y - r * 0.28, 0, x, y, r);
  bg.addColorStop(0, '#204e60');
  bg.addColorStop(0.73, '#0d2a40');
  bg.addColorStop(0.94, '#153047');
  bg.addColorStop(1, '#446171');
  dot(c, x, y, r + 1, bg, '#fff', 2.6);
  dot(c, x, y, r, '#0000', tint, 2.4);
  c.save();
  c.beginPath();
  c.arc(x, y, r - 1, 0, TAU);
  c.clip();
  let count = r0 < 38 ? 76 : r0 < 50 ? 110 : 144;
  let size = clamp(r0 / 56, 0.62, 1.2);
  let sites = Array.from({ length: 6 }, (_, j) => {
    let a = j * 2.4 + Math.sin(time * 0.63 + j) * 0.16,
      rad = r * (j === 0 ? 0.17 : 0.45 + 0.24 * Math.sin(j * 3.7 + time * 0.37));
    return { x: x + Math.cos(a) * rad, y: y + Math.sin(a) * rad };
  });
  for (let i = 0; i < 144 + amount; i++) {
    if (i >= count && i < 144) continue;
    let a = gas.atoms[i],
      vap = i >= 144,
      j = i - 144;
    let d = 0.75 + 0.23 * a.z;
    let h = x + r * a.x,
      l = y + r * a.y,
      move = 0;
    if (vap) {
      move = clamp(fraction * amount - j);
      if (move === 1) continue;
      let q = sites[j % 6];
      h += (q.x - h) * move;
      l += (q.y - l) * move;
    }
    let col = vap ? '#51ffec' : a.z > 0.3 ? '#ffe0a0' : '#ffb66a';
    let mag = (vap ? 2.95 : 1.92) * d * size;
    let trail = (vap ? 7.5 : 6) * d * rate * size * (1 - move);
    c.globalAlpha = d * (vap ? 0.75 : 0.48);
    line(c, h, l, h - trail * a.u, l - trail * a.v, col, mag * 0.85);
    c.globalAlpha = vap ? 1 : d + 0.04;
    dot(c, h, l, mag, col);
  }
  c.globalAlpha = 1;
  if (wet) {
    // These are symbols for cumulative condensation, not suspended liquid mass.
    for (let i = 0; i < sites.length; i++) {
      let q = sites[i],
        load = 0;
      for (let j = i; j < amount; j += sites.length) load += clamp(fraction * amount - j);
      if (load <= 0) continue;
      let rad = size * (2.8 + 3.7 * Math.cbrt(load)) * clamp(load * 4);
      if (rad < 0.1) continue;
      let wave = (time * 0.9 + i * 0.71) % 1;
      c.globalAlpha = (1 - wave) * 0.9;
      dot(c, q.x, q.y, rad + wave * 11, '#0000', '#ffa83c', 1.8);
      c.globalAlpha = 1;
      let glass = c.createRadialGradient(q.x - rad * 0.38, q.y - rad * 0.44, 0, q.x, q.y, rad);
      glass.addColorStop(0, '#fff');
      glass.addColorStop(0.38, '#7fdfff');
      glass.addColorStop(1, '#0d78d2');
      dot(c, q.x, q.y, rad, glass, '#d7fcff', 1);
    }
  }
  c.restore();
  c.restore();
}
$('boost').onchange = render;
function compareGas() {
  let from = model.at(0),
    initial = clamp(z, 0, model.end);
  let refGas = makeGas(),
    highGas = makeGas();
  modal(
    'Inside the parcel',
    `<p>Compare the same mass of dry air at two heights. The circles magnify an imaginary parcel. Air molecules move in all directions, even when the parcel itself is still.</p>
 <div id="glass"><div class="glassPair"><b>At launch</b><b id="heightAt"></b></div><canvas id="compareGlass" width="960" height="446"></canvas>
 <div class="glassPair"><div id="gfrom"></div><div id="gto"></div></div>
 ${document.querySelector('.particleKey').outerHTML}</div>
 <label for="heightCompare"><b>Explore the ascent</b><output id="compareOut"></output></label><input type="range" min="0" max="${model.end}" step="any" id="heightCompare">
 <div class="row" id="compareToggle"><label class="toggle"><input id="scaleMotion" type="checkbox">Exaggerate slowdown</label><button id="pauseMolecules"></button></div>
 <p id="glassDetail"></p>
 <p id="vapDetail"></p>
 <div class="row"><button id="visit" class="primary">Use this height</button><button id="readHumidity">Explore humidity</button></div>
 <h3>What am I seeing?</h3><p>Lower pressure lets the parcel expand, increasing the distance between molecules. As the air cools, its molecules have less kinetic energy on average. Their typical speed varies with the square root of absolute temperature in kelvin.</p>
 <p>The m/s reading is the root mean square speed of dry air molecules. It tells you about random motion inside the parcel. The parcel itself rises much more slowly. With exaggeration off, changes in speed follow the physical ratio. With it on, a small slowdown becomes easier to see. The readings stay the same.</p>
 <p>Water vapour is invisible in real air. Turquoise dots make it visible here. Blue beads represent the total water condensed since cloud base. Gold ripples show heat released as droplets form. Particle counts, collisions, droplet sizes and elapsed time are illustrative.</p>`,
  );
  const slider = $('heightCompare'),
    boost = $('scaleMotion'),
    cv = $('compareGlass'),
    button = $('pauseMolecules');
  slider.value = initial;
  boost.checked = $('boost').checked;
  let c = cv.getContext('2d'),
    v,
    clock = 0,
    then = 0,
    paused = reduced;
  function toggle() {
    button.textContent = paused ? 'Play motion' : 'Pause motion';
  }
  toggle();
  button.onclick = () => {
    paused = !paused;
    toggle();
  };
  function display(a) {
    return (
      '<b>' +
      deg(a.t) +
      ' · ' +
      num(airSpeed(a)) +
      ' m/s</b>' +
      relativeVolume(a).toFixed(2) +
      '× volume · ' +
      (a.rh >= 100 ? '100' : Math.min(99, Math.round(a.rh))) +
      '% RH'
    );
  }
  function update() {
    v = model.at(+slider.value);
    $('heightAt').textContent = ft(v.z);
    $('compareOut').textContent = ft(v.z);
    setBar(slider);
    $('gfrom').innerHTML = display(from);
    $('gto').innerHTML = display(v);
    let speedDrop = 100 * (1 - airSpeed(v) / airSpeed(from));
    $('glassDetail').textContent =
      'The parcel has cooled by ' +
      deg(from.t - v.t) +
      '. Molecular speed has fallen by ' +
      speedDrop.toFixed(1) +
      '% and the parcel occupies ' +
      relativeVolume(v).toFixed(2) +
      ' times its starting volume.';
    $('vapDetail').textContent =
      'Dew point ' +
      deg(v.d) +
      '. ' +
      (model.base === null || v.z < model.base
        ? 'The water vapour stays at ' +
          from.vap.toFixed(1) +
          ' g per kg of dry air. Cooling brings the parcel closer to saturation.'
        : 'The parcel is saturated. Of the original ' +
          from.vap.toFixed(2) +
          ' g of water vapour per kg of dry air, ' +
          v.cond.toFixed(2) +
          ' g has condensed. The remaining ' +
          v.vap.toFixed(2) +
          ' g is still vapour.');
    draw();
  }
  function draw() {
    c.clearRect(0, 0, 960, 446);
    let radius = Math.min(142, 191 / Math.cbrt(relativeVolume(model.at(model.end))));
    gasLens(c, refGas, from, 240, 223, radius, radius, clock, boost.checked);
    gasLens(c, highGas, v, 720, 223, radius * Math.cbrt(relativeVolume(v)), radius, clock, boost.checked);
  }
  slider.oninput = update;
  boost.onchange = () => {
    $('boost').checked = boost.checked;
    draw();
  };
  update();
  function tick(now) {
    if (!$('dialog').open || !cv.isConnected) return;
    if (now - then > 32) {
      if (!paused) {
        clock += Math.min(0.075, (now - then) / 1000);
        draw();
      }
      then = now;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  $('readHumidity').onclick = water;
  $('visit').onclick = () => {
    $('dialog').close();
    if (v.z > limit) {
      $('scale').value = '0';
      refresh('scale');
    }
    jump(v.z);
  };
}
$('look').onclick = compareGas;
