const $ = (id) => document.getElementById(id);
const num = (x) => Math.round(x).toLocaleString('en-GB'),
  ft = (x) => num(Math.round(x / 10) * 10) + ' ft',
  deg = (x) => x.toFixed(1) + '°C';
const icons = {
  zoom: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 16l6 6M6 10h8m-4-4v8',
  chart: 'M3 3v18h18M6 15l5-6 4 3 6-8',
  step: 'M5 5l10 7-10 7ZM19 5v14',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
  fair: 'M8 20a4 4 0 1 1 1-8 5 5 0 0 1 10 1 3.5 3.5 0 1 1 0 7ZM5 11a4 4 0 0 1 7-4M8 2v2M2 9h1m0-5 1 1m9 0 1-1',
  layers: 'm2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  lock: 'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  storm: 'M7 16a5 5 0 0 1 0-10 6 6 0 0 1 11 2 4 4 0 1 1 0 8M13 11l-4 6h5l-3 5',
  book: 'M12 6Q8 2 2 4v15q6-2 10 1 4-3 10-1V4q-6-2-10 2v14',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  settings: 'M3 7h5m4 0h9M3 17h10m4 0h4M8 4v6m8 4v6',
  close: 'M5 5l14 14M5 19 19 5',
  idea: 'M9 17c0-4-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8ZM10 21h4',
  drop: 'M12 2C10 6 5 11 5 15a7 7 0 1 0 14 0C19 11 14 6 12 2ZM8 15c0 2 1 3 3 3',
  fire: 'M13 2c2 4-1 7 3 9 1-1 2-2 2-3 6 9-1 14-6 14S1 17 6 9c0 3 2 3 2 3-1-4 2-7 5-10Z',
  play: 'M6 4L19 12 6 20Z',
  pause: 'M6 5h3v14H6zM15 5h3v14h-3z',
  info: 'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM12 11v5M12 7.5v.5',
  up: 'M12 21V3M5 10l7-7 7 7',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
};
function icon(name, n = 17) {
  return (
    '<svg width="' +
    n +
    '" height="' +
    n +
    '" aria-hidden="true" viewBox="0 0 24 24" fill="' +
    (['play', 'pause'].includes(name) ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[name] +
    '"/></svg>'
  );
}
let chartOn = false,
  savedProfile = null,
  slowUntil = 0,
  intro = true,
  index = 1,
  s = preset(1),
  model,
  limit,
  z = 0,
  play = false,
  preview = true,
  modified = false,
  elapsed = 0,
  previous = 0,
  lastDraw = 0;
const fields = {
  temp: [
    'Ground air',
    -5,
    34,
    -25,
    45,
    1,
    '°C',
    '#d87038',
    'The surrounding air at the surface. Moving this slider holds relative humidity steady, so a warmer day starts with more water vapour. To vary temperature alone, open the humidity experiment.',
  ],
  rh: [
    'Ground humidity',
    20,
    100,
    2,
    100,
    1,
    '%',
    '#1687a4',
    'Relative humidity of the surrounding air before heating. A sun-warmed parcel starts with the same water vapour but a lower relative humidity. Try raising this until a clear day grows a cloud.',
  ],
  heat: [
    'Parcel warming',
    0,
    5,
    0,
    12,
    0.1,
    '°C',
    '#d87038',
    'The temperature advantage a pocket of air gets from a sunlit patch of ground. Extra warmth helps it rise, but it also needs to cool further to reach its dew point.',
  ],
  low: [
    'Cooling below 3,500 ft',
    0.5,
    3,
    -1.5,
    4,
    0.01,
    '°C / 1,000 ft',
    '#197d93',
    'How fast the surrounding air cools with height in the lower layer. The faster it cools, the easier it is for a thermal to stay warmer. Around 2°C per 1,000 ft is a useful standard-atmosphere reference.',
  ],
  high: [
    'Cooling above 3,500 ft',
    1,
    2.6,
    -0.5,
    3.4,
    0.01,
    '°C / 1,000 ft',
    '#197d93',
    'The environmental lapse rate aloft. Increase it to make the upper air colder. If saturated air cools more slowly than the air around it, an existing cloud can grow much deeper. The warm lid is applied separately.',
  ],
  lift: [
    'Forced lift',
    0,
    6000,
    0,
    15000,
    100,
    ' ft',
    '#7765a8',
    'Imagine a hill or front pushing the parcel up to this height even through stable air. Above this height, it needs its own buoyancy. This is a height, not a speed.',
  ],
  cap: [
    'Warm lid strength',
    0,
    6,
    0,
    14,
    0.1,
    '°C',
    '#c58527',
    'Adds this much warming across a 1,000 ft layer. When it exceeds the usual cooling across the layer, temperature increases with height. This inversion can cap rising air.',
  ],
  base: [
    'Warm lid starts',
    500,
    12000,
    0,
    26000,
    100,
    ' ft',
    '#c58527',
    'The bottom of the warm layer. Try placing a lid just above the condensation level, with a strength of 4°C. A setting of zero strength removes the lid.',
  ],
  press: [
    'Surface pressure',
    970,
    1040,
    850,
    1060,
    1,
    ' hPa',
    '#667e90',
    'Air pressure near the ground. As the parcel rises pressure falls, the parcel expands and its temperature drops. The model estimates pressure aloft from the surrounding temperature.',
  ],
};
function setBar(el) {
  el.style.setProperty('--pct', (100 * (+el.value - +el.min)) / (+el.max - +el.min || 1) + '%');
}
function fieldsSetup() {
  for (let [k, [name, a, b, m, n, step, units, color]] of Object.entries(fields)) {
    let row = document.createElement('div');
    row.id = 'row' + k;
    row.className = 'field';
    row.innerHTML =
      '<div class="row" style="gap:5px"><label for="' +
      k +
      '">' +
      name +
      '</label><button aria-label="About ' +
      name +
      '">' +
      icon('info', 14) +
      '</button><output for="' +
      k +
      '" id="v' +
      k +
      '"></output></div><input type="range" step="' +
      step +
      '" id="' +
      k +
      '" style="--color:' +
      color +
      '">';
    (keys.indexOf(k) < 6 ? $('sliders') : $('advanced')).append(row);
    row.querySelector('button').onclick = () => fieldHelp(k);
    $(k).oninput = () => {
      if (['high', 'low', 'cap'].includes(k)) savedProfile = null;
      s[k] = +$(k).value;
      modified = true;
      refresh('change');
    };
  }
}
function reflect() {
  $('standard').setAttribute('aria-pressed', !!savedProfile);
  $('standard').textContent = savedProfile ? 'Restore lapse' : 'Standard lapse';
  $('standard').title = savedProfile
    ? 'Restore the previous cooling rates and warm lid'
    : 'Set outside cooling to 1.98°C per 1,000 ft and remove the warm lid';
  let outside = [],
    strict = $('limits').checked;
  for (let [k, [name, a, b, m, n, step, units]] of Object.entries(fields)) {
    let el = $(k);
    el.min = strict ? a : m;
    el.max = strict ? b : n;
    s[k] = clamp(s[k], +el.min, +el.max);
    el.value = s[k];
    setBar(el);
    $('v' + k).textContent =
      (k === 'heat' ? '+' : '') +
      (units === ' ft' ? num(s[k]) : s[k].toFixed(step === 0.01 ? 2 : step === 0.1 ? 1 : 0)) +
      units;
    let odd = s[k] < a || s[k] > b;
    $('row' + k).classList.toggle('unusual', odd);
    if (odd) outside.push(name.toLowerCase());
  }
  let warn = outside.length
    ? 'Outside typical settings for this lesson — ' + outside.join(', ') + '. '
    : '';
  if (s.low > 3.03 || s.high > 3.03)
    warn += 'Air cools faster than a dry parcel. Such a deep layer would tend to mix quickly. ';
  if (dew((es(s.temp) * s.rh) / 100) > 25)
    warn += 'That dew point means exceptionally humid surface air. ';
  if (ambient(s, 30000) > -13 || ambient(s, 30000) < -68)
    warn +=
      'Upper air is unusually ' + (ambient(s, 30000) > -13 ? 'warm' : 'cold') + ' for these examples. ';
  if ((s.high > 2.35 && s.temp < 13) || (s.temp < 4 && s.rh > 95 && s.heat > 3))
    warn += 'This combination is unusual. Treat it as an experiment. ';
  if (!strict && !warn)
    warn = 'Extended ranges enabled. These settings are still within the usual lesson ranges.';
  $('reality').hidden = !warn;
  $('reality').textContent = warn;
  $('days')
    .querySelectorAll('button')
    .forEach((el, i) => {
      el.setAttribute('aria-pressed', index === i);
      el.classList.toggle('modified', modified && index === i);
    });
}
$('standard').onclick = () => {
  if (savedProfile) {
    Object.assign(s, savedProfile);
    savedProfile = null;
  } else {
    savedProfile = { low: s.low, high: s.high, cap: s.cap };
    s.low = STANDARD;
    s.high = STANDARD;
    s.cap = 0;
  }
  modified = keys.some((k) => s[k] !== preset(index)[k]);
  refresh('change');
};
function choose(i) {
  savedProfile = null;
  intro = false;
  index = i;
  s = preset(i);
  modified = false;
  refresh('new');
}
function reachable() {
  return Math.min(limit, model.end);
}
function refresh(mode) {
  reflect();
  model = calculate(s);
  limit = +$('scale').value || model.max;
  if (mode === 'new') {
    slowUntil = 0;
    preview = false;
    play = false;
    z = 0;
  } else if (mode === 'change') {
    intro = false;
    play = false;
    preview = z > 0;
  }
  z = clamp(z, 0, reachable());
  if (play && z >= reachable()) play = false;
  $('scrub').max = reachable();
  $('scrub').disabled = reachable() === 0;
  $('scrub').title =
    reachable() === 0
      ? 'No lift at the ground'
      : model.end <= limit
        ? 'Ascent ends at ' + ft(model.end)
        : 'View to ' + ft(limit);
  for (let id of ['sky', 'chart']) {
    let el = $(id);
    el.setAttribute('aria-valuemin', 0);
    el.setAttribute('aria-valuemax', reachable());
  }
  rebuild();
  experiment();
  buttons();
  render();
}
function stages() {
  let r = [[0, 'Ground']];
  if (model.end > 160) r.push([Math.min(model.end, model.base ?? model.end) * 0.48, 'Initial rise']);
  if (model.cloud) {
    r.push([model.base, 'Cloud base'], [model.base + model.depth * 0.5, 'Inside cloud']);
    if (model.deep)
      r.push(
        [model.base + model.depth * 0.2, 'Lower tower'],
        [model.base + model.depth * 0.82, 'Upper tower'],
      );
    if (s.lift > model.base + 100 && s.lift < model.end - 100) r.push([s.lift, 'End of forced lift']);
  }
  if (model.end > 0) r.push([model.end, 'End of ascent']);
  return r.sort((a, b) => a[0] - b[0]);
}
function following() {
  let points = stages();
  return preview ? points[0] : points.find((a) => a[0] > z + 0.5) || points[0];
}
$('next').onclick = () => {
  let [h] = following();
  if (h > limit) {
    $('scale').value = '0';
    refresh('scale');
  }
  jump(h);
};
$('toggleChart').onclick = () => {
  chartOn = !chartOn;
  $('views').classList.toggle('single', !chartOn);
  $('graph').hidden = !chartOn;
  $('toggleChart').setAttribute('aria-pressed', chartOn);
  rebuild();
  render();
};
$('meet').onclick = () => {
  let target = model.cloud ? model.base : model.end;
  if (target > limit) {
    $('scale').value = '0';
    refresh('scale');
  }
  jump(target);
};
function buttons() {
  $('meetText').textContent = model.cloud ? 'Cloud base' : 'Why clear?';
  $('meet').title = model.cloud
    ? 'Jump to where temperature meets dew point'
    : 'See how far the parcel gets before it runs out of lift';
  $('run').innerHTML =
    icon(play ? 'pause' : 'play', 15) +
    (play ? 'Pause' : preview || z >= model.end - 1 ? 'Launch' : z === 0 ? 'Launch' : 'Resume');
}
function jump(h) {
  intro = false;
  slowUntil = 0;
  play = false;
  preview = false;
  z = clamp(h, 0, reachable());
  buttons();
  render();
}
function launch() {
  intro = false;
  if (play) {
    play = false;
    buttons();
    return;
  }
  if (preview || z >= model.end - 1 || z >= limit) {
    z = 0;
    preview = false;
    slowUntil = 0;
  }
  if (model.end > limit) {
    $('scale').value = '0';
    refresh('scale');
  }
  play = model.end > 0;
  buttons();
  render();
}
function render() {
  if (!model || !W || !H || (chartOn && !G)) return;
  let v = model.at(z),
    wet = model.base !== null && z >= model.base,
    done = z >= model.end - 1,
    forced = z < s.lift && v.gap < 0;
  let Y = sY(z),
    a = ft(z);
  let atBase = wet && model.cloud && z - model.base < 1;
  let spread = Math.max(0, v.t - v.d);
  $('thermo').classList.toggle('wet', wet);
  $('thermo').style.setProperty(
    '--half',
    50 * clamp(spread / Math.max(1, model.data[0].t - model.data[0].d)) + '%',
  );
  $('spread').textContent = wet ? '100% RH' : spread < 0.05 ? '<0.1°C gap' : deg(spread) + ' gap';
  $('tempD').textContent = deg(v.d);
  $('tempD').title = 'The temperature at which this parcel reaches saturation at its present pressure.';
  let next = following();
  $('next').title = 'Next stage · ' + next[1] + ' at ' + ft(next[0]);
  $('next').setAttribute('aria-label', $('next').title);
  $('alt').textContent = a;
  $('scrub').value = z;
  setBar($('scrub'));
  $('scrub').setAttribute('aria-valuetext', a);
  for (let id of ['sky', 'chart']) {
    $(id).setAttribute('aria-valuenow', z);
    $(id).setAttribute(
      'aria-valuetext',
      a + ', parcel ' + deg(v.t) + ', dew point ' + deg(v.d) + ', outside ' + deg(v.a),
    );
  }
  $('tempP').textContent = deg(v.t);
  $('tempA').textContent = deg(v.a);
  updateOutcome(v, done, wet, atBase);
  let margin = $('thermo').offsetHeight / 2 + 8;
  $('thermo').style.top = clamp(Y, margin, H - margin) + 'px';
  $('nowHeight').style.top = Y + 'px';
  $('nowHeight').innerHTML = (atBase ? 'Cloud base · ' : '') + a + '<span>' + num(v.p) + ' hPa</span>';
  $('skyhead').hidden = Y < 115;
  $('stage').textContent = preview
    ? 'DAY OUTLOOK'
    : play
      ? 'IN FLIGHT'
      : done
        ? 'ASCENT COMPLETE'
        : z === 0
          ? 'READY TO LAUNCH'
          : 'PARCEL VIEW';
  $('kind').textContent = atBase
    ? 'Cloud base'
    : preview
      ? model.kind
      : z === 0
        ? 'At ground level'
        : wet
          ? 'Inside cloud'
          : done
            ? 'Clear sky'
            : 'Unsaturated air';
  $('summary').textContent = atBase
    ? 'Parcel = dew point · ' + deg(v.t)
    : model.stop === null
      ? 'Climb continues above 40,000 ft'
      : model.cloud
        ? z < model.base
          ? 'If lifted, cloud base near ' + ft(model.base)
          : 'Expected depth ' + ft(model.depth)
        : model.base === null
          ? 'Too dry to reach saturation'
          : 'Cloud would need lift to ' + ft(model.base);
  let items = [],
    used = [Y];
  if (Y >= 115) used.push(42, 69);
  function tag(h, t, conditional = false) {
    if (h === null || h > limit || h < 0 || (h === 0 && !conditional)) return;
    let u = sY(h);
    if (used.some((v) => Math.abs(u - v) < (conditional ? 44 : 36))) return;
    let message = conditional
      ? '<b>' + ft(h) + '</b> · Cloud would form here if the parcel rose this far.'
      : t + ' · ' + ft(h);
    items.push(
      '<div ' +
        (conditional ? 'class="unreached"' : '') +
        ' style="top:' +
        u +
        'px">' +
        message +
        '</div>',
    );
    used.push(u);
  }
  tag(model.base, 'Cloud base', !model.cloud);
  tag(model.stop, model.forced ? 'Lift ends' : 'Rise stops');
  $('tags').innerHTML = items.join('');
  let rh = wet ? 100 : Math.min(99.9, v.rh);
  $('humidity').textContent = wet ? '100%' : (rh >= 99 ? rh.toFixed(1) : Math.round(rh)) + '%';
  $('wetBar').style.width = rh + '%';
  $('wetText').textContent = wet
    ? 'Parcel = dew point · ' + deg(v.t) + '  ↗'
    : 'Dew point ' + deg(v.d) + ' · ' + (spread < 0.05 ? '<0.1°C' : deg(spread)) + ' gap  ↗';
  let lapse = wet ? moistRate(v.t, v.p) : DRY;
  $('rate').textContent = lapse.toFixed(model.deep ? 2 : 1) + '°C / 1,000 ft';
  $('heatBar').style.width = clamp(lapse / 3.1) * 100 + '%';
  $('heatText').textContent = wet
    ? 'Latent heat offsets ' + deg(v.t - v.dryT) + '  ↗'
    : 'Dry rate fixed until saturation  ↗';
  explain(v, done, forced, wet);
  let layer = stability(v);
  describeGrowth(v, layer, done, wet);
  let caption =
    layer.label +
    ' · Outside ' +
    (layer.env >= 0 ? 'cools ' : 'warms ') +
    Math.abs(layer.env).toFixed(2) +
    '°C / 1,000 ft';
  if ($('layer').dataset.label !== caption) {
    $('layer').dataset.label = caption;
    $('layer').innerHTML = caption + icon('info', 14);
  }
  $('speedVal').textContent = num(airSpeed(v)) + ' m/s';
  $('volVal').textContent = relativeVolume(v).toFixed(2) + '×';
  $('dropVal').textContent = v.cond.toFixed(2) + ' g/kg';
  if (chartOn) chart(v);
  sky(v, elapsed);
}
function parcelOutcome(v, done, wet, atBase) {
  const pushed = v.z < s.lift && v.gap <= 0;
  const closeToStop = model.stop !== null && model.end - v.z < Math.min(450, model.end * 0.12);
  const condensing = 'Droplets are forming and releasing heat.';
  if (done) {
    if (model.stop === null)
      return [
        'rise',
        'Still rising',
        'The parcel is still warmer than the air outside at the top of this view.',
      ];
    if (model.end < 1)
      return [
        'stop',
        'No lift',
        'The parcel starts at the outside temperature. It needs warming or a push to rise.',
      ];
    if (v.gap < -0.01)
      return [
        'stop',
        'The lift ends',
        wet
          ? 'The cooler parcel tends to sink. Any remaining droplets can evaporate as it warms.'
          : 'The parcel is cooler than the air outside and tends to sink back down.',
      ];
    if (wet)
      return [
        'stop',
        'The rise stops',
        'The parcel has cooled to the outside temperature. Its buoyant rise stops here in this model.',
      ];
    return [
      'stop',
      'The rise stops',
      'The parcel has cooled to the outside temperature, so stops rising. It never reached its dew point.',
    ];
  }
  if (pushed) {
    if (wet) return ['lift', 'Pushed upwards', 'The parcel needs a push to rise. ' + condensing];
    return [
      'lift',
      'Pushed upwards',
      'The parcel needs outside lift to keep rising. It has yet to reach its dew point.',
    ];
  }
  if (atBase)
    return [
      'cloud',
      'Cloud begins',
      'The parcel has reached its dew point. As it rises, droplets form and release heat.',
    ];
  if (closeToStop && v.gap < 0.5)
    return [
      'stop',
      'Nearly at the top',
      wet
        ? 'Droplets still release heat, but the parcel is almost as cool as the air outside.'
        : 'The temperatures are nearly equal. The parcel will stop short of its dew point.',
    ];
  if (wet && model.deep) {
    let { change, env } = stability(v);
    if (change > 0.02)
      return [
        'cloud',
        'Cloud growing',
        'Droplets release heat. The parcel cools more slowly than the air outside, so it stays warmer and rises.',
      ];
    if (change < -0.02)
      return [
        'rise',
        'Still rising',
        env < 0
          ? 'Outside air is getting warmer with height. The parcel is still warmer, but the gap is closing.'
          : 'The parcel now cools faster than the air outside. It keeps rising while it’s warmer.',
      ];
    return [
      'rise',
      'Still rising',
      'Both cool at about the same rate. The parcel is still warmer, so the cloud keeps growing.',
    ];
  }
  if (wet && stability(v).env < 0)
    return [
      'rise',
      'Slowing down',
      'The outside air gets warmer with height. The parcel is losing the warmth that keeps it rising.',
    ];
  if (wet) return ['cloud', 'Still rising', 'The parcel is warmer than the air outside. ' + condensing];
  if (v.z < 1)
    return [
      'rise',
      'Ready to rise',
      'The parcel is warmer and less dense than the air outside, so it will rise.',
    ];
  return [
    'rise',
    'Still rising',
    'The warmer parcel keeps rising. It expands and cools towards its dew point.',
  ];
}
function updateOutcome(v, done, wet, atBase) {
  let [mode, title, detail] = parcelOutcome(v, done, wet, atBase);
  let area = $('outcome');
  if (area.dataset.mode === mode && $('outcomeDetail').textContent === detail) return;
  area.dataset.mode = mode;
  $('outcomeTitle').innerHTML =
    icon({ rise: 'up', lift: 'layers', cloud: 'drop', stop: 'pause' }[mode], 15) + title;
  $('outcomeDetail').textContent = detail;
}
function deg2(n) {
  return n.toFixed(2) + '°C';
}
function explain(v, done, forced, wet) {
  let h,
    text,
    ic = 'up';
  let local = (ambient(s, z) - ambient(s, z + 10)) * 100;
  let deltaT = v.t - v.dryT,
    gap = deg(Math.abs(v.gap)),
    until = model.base === null ? 'beyond this model' : ft(model.base);
  if (intro) {
    h = 'Meet the air parcel';
    ic = 'idea';
    text =
      'Imagine following this pocket of air. Press Launch to watch molecules slow and spread apart. When the parcel cools to its dew point, water vapour begins to condense.';
  } else if (done) {
    ic = 'layers';
    if (model.stop === null) {
      h = 'Still rising at the top of the view';
      text =
        'The parcel remains warmer than the surrounding air. The model cannot tell us where it would stop.';
    } else if (!model.cloud && wet) {
      h = 'Just saturated';
      text =
        'The parcel reached its dew point as the lift ran out. Without further ascent it cannot build a cloud here.';
    } else if (!model.cloud) {
      h = model.end < 1 ? 'No initial lift' : 'Why the sky stays clear';
      text =
        'The parcel stops at ' +
        ft(model.end) +
        ', ' +
        deg(v.t - v.d) +
        ' above its dew point. ' +
        (model.free !== null
          ? 'A push past ' + ft(model.free) + ' could unlock another climb.'
          : model.base === null
            ? 'The parcel stays unsaturated throughout the model.'
            : 'Cloud would form at ' + until + ' if the parcel rose that far.');
    } else if (model.forced) {
      h = 'Cloud without free convection';
      text =
        'A hill or front held this parcel up. At ' +
        ft(z) +
        ' it is ' +
        gap +
        ' cooler than its surroundings. When the lift ends it tends to sink, warm and lose cloud.';
    } else {
      h = model.deep ? 'How a storm tower forms' : 'Why the cloud stops growing';
      text =
        (model.deep
          ? 'Moisture, lift and instability supported a deep tower. Thunder is possible, never guaranteed. '
          : '') +
        'The parcel now matches the outside temperature. It has lost the buoyancy that drove its climb.';
    }
  } else if (wet && z - model.base < Math.min(140, model.depth * 0.2)) {
    h = 'Cloud base · 100% relative humidity';
    ic = 'drop';
    text =
      'At ' +
      ft(model.base) +
      ', parcel and dew point meet at ' +
      deg(model.at(model.base).t) +
      '. The air is saturated. As it rises farther, some vapour becomes droplets, releasing heat.';
  } else if (forced) {
    h = 'Lift is doing the work';
    ic = 'layers';
    text =
      'The parcel is ' +
      gap +
      ' cooler than the air around it. Forced lift carries it to ' +
      ft(s.lift) +
      '. ' +
      (wet
        ? 'Water is condensing even though the air resists the climb.'
        : 'It would sink if released here.');
  } else if (wet && model.deep && v.gap > 0) {
    ic = 'storm';
    const { parcel, env, change, label } = stability(v);
    const rates =
      'Per 1,000 ft here, the parcel cools ' +
      deg2(parcel) +
      ' and the outside air ' +
      (env < 0 ? 'warms ' : 'cools ') +
      deg2(Math.abs(env)) +
      '. ';
    h =
      change > 0.02
        ? label === 'Conditionally unstable'
          ? 'Conditional instability'
          : 'The parcel gains buoyancy'
        : change < -0.02
          ? 'The parcel loses buoyancy'
          : 'The rates nearly match';
    text =
      rates +
      (change > 0.02
        ? 'Condensation slows the parcel’s cooling. Its warmth advantage grows, driving the tower higher.'
        : change < -0.02
          ? 'The parcel is still ' + gap + ' warmer. It can keep rising until that advantage is gone.'
          : 'The parcel stays about ' + gap + ' warmer and can keep rising.');
  } else if (wet) {
    ic = 'fire';
    h =
      local < 0
        ? 'A warm lid checks the climb'
        : model.deep
          ? 'A tower feeds on condensation'
          : 'Condensation slows the cooling';
    text =
      local < 0
        ? 'The surrounding air is getting warmer with height. Even with latent heat release, the parcel is losing its advantage. Watch the orange and blue lines meet.'
        : 'Condensation leaves the parcel ' +
          deg(deltaT) +
          ' warmer than a dry ascent. ' +
          (v.gap > 0.05
            ? 'It’s ' + gap + ' warmer than the air outside, so it can keep rising.'
            : 'It is close to the outside temperature. Buoyancy is nearly gone.');
  } else if (model.deep && z < 40 && stability(model.at(model.base)).change > 0.02) {
    h = 'Why a storm cloud can grow';
    ic = 'storm';
    text =
      'At cloud base, condensation slows the cooling. Here the parcel initially gains warmth relative to the air outside. Tap Stability to see why.';
  } else if (z < 40) {
    h = s.heat ? 'A warm patch starts a thermal' : 'A mechanical push';
    text =
      (s.heat
        ? 'The ground warms this pocket by ' + deg(s.heat) + '.'
        : 'With no extra warmth, the parcel needs forced lift.') +
      ' The parcel expands as pressure drops. Watch its temperature fall towards the dew point.';
  } else {
    h = 'Closing the dew point gap';
    ic = 'drop';
    text =
      'The dew point is the temperature at which this air would be saturated at its current pressure. As pressure falls, the dew point drops too, but the parcel cools faster.';
  }
  if ($('headline').dataset.last !== h) {
    $('headline').innerHTML = icon(ic, 19) + h;
    $('headline').dataset.last = h;
  }
  $('story').textContent = text;
}
function experiment() {
  const tests = [
    ['Can you make a cloud without changing the temperature? Raise ground humidity to 70%.', 'rh', 70],
    [
      'Can you turn this cumulus into blue sky? Reduce ground humidity to 38% and launch again.',
      'rh',
      38,
    ],
    ['What happens if the hillside or front stops lifting the air? Switch off forced lift.', 'lift', 0],
    [
      'There is unstable air above the lid. Push the parcel to 6,000 ft and see if it keeps going.',
      'lift',
      6000,
    ],
    ['Can you stop the tower? Make the air above 3,500 ft cool more slowly.', 'high', 1],
  ];
  let [tip, k, n] = tests[index];
  if (savedProfile) {
    $('tip').textContent =
      'Standard outside cooling is 1.98°C per 1,000 ft up to 36,000 ft. The unsaturated parcel cools at 3°C per 1,000 ft, so its warmth advantage shrinks.';
    $('try').innerHTML = 'Launch ' + icon('arrow', 15);
    $('try').onclick = () => {
      jump(0);
      launch();
      if ($('land').getBoundingClientRect().top < 0) $('land').scrollIntoView({ behavior: 'smooth' });
    };
    return;
  }
  let changed = s[k] === n;
  $('tip').textContent = changed
    ? 'Compare the new cloud base and stopping height with the original day. What changed?'
    : tip;
  $('try').innerHTML = (changed ? 'Restore day' : 'Try it') + icon('arrow', 15);
  $('try').onclick = () => {
    if (changed) choose(index);
    else {
      if (k === 'high') savedProfile = null;
      s[k] = n;
      modified = true;
      refresh('change');
      launch();
    }
    if ($('land').getBoundingClientRect().top < 0) $('land').scrollIntoView({ behavior: 'smooth' });
  };
}
