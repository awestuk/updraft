// The lesson follows the same thermal as Fair weather, including its actual
// saturation and stopping heights. Only the heating before launch is new.
function lessonModel() {
  const profile = calculate(preset(1));
  const { base, end, s } = profile;
  const steps = [
    [
      'The parcel',
      'Meet a parcel of air',
      'A parcel is a little pocket of air we imagine following on its journey. Look inside. Most of the molecules zipping about are nitrogen and oxygen. The turquoise dots show water vapour, an invisible gas.',
      'Warm the ground',
      0,
      0,
    ],
    [
      'Buoyancy',
      'A sunny patch of ground',
      'Sunlight warms the field. The field heats the air touching it. Our parcel expands and becomes less dense than the cooler air around it. That gives it an upward push called buoyancy.',
      'Let it rise',
      0,
      3.3,
    ],
    [
      'Your prediction',
      'Will it keep rising?',
      'As pressure falls, the parcel expands and cools. Its molecules slow down a little on average. We exaggerate that change here. After climbing 1,000 ft and cooling by 3°C, what will the parcel do?',
      'Climb higher',
      1000,
      2.7,
    ],
    [
      'Cooling',
      'Two different cooling rates',
      'Before cloud forms, the rising parcel cools by about 3°C per 1,000 ft. Here the air outside gets only 2.5°C colder per 1,000 ft. The parcel’s lead shrinks, but it stays warmer. Watch the humidity climb.',
      'Find cloud base',
      3000,
      3.6,
    ],
    [
      'Saturation',
      'At the dew point',
      'Relative humidity tells us how close the air is to saturation. The dew point is the temperature where that reading reaches 100%. It falls a little as pressure drops. Cool the parcel any further and droplets form.',
      'Make a cloud',
      base,
      2.5,
    ],
    [
      'Condensation',
      'A cloud appears',
      'Some vapour condenses on tiny particles of dust. Droplets scatter light and we see a cloud. Most water stays as gas. The gold pulses show heat released by condensation. Cooling slows to about 1.5°C per 1,000 ft here.',
      'Follow it to the top',
      base + 2000,
      4.4,
    ],
    [
      'Stability',
      'What stops the cloud growing?',
      'In this layer the outside temperature barely changes. The parcel cools until it matches the air around it. It loses its upward push, so our model stops it here. Colder air above could let it climb much higher.',
      'Open simulator',
      end,
      3.5,
    ],
  ].map(([topic, title, text, action, height, duration]) => ({
    topic,
    title,
    text,
    action,
    height,
    duration,
  }));
  function sample(i, u) {
    const a = steps[Math.max(0, i - 1)].height;
    const b = steps[i].height;
    const v = profile.at(u === 1 ? b : a + (b - a) * u);
    const ray = i === 0 ? 0 : i === 1 ? clamp(u * 3) : 1;
    const heat = i === 0 ? 0 : i === 1 ? clamp((3 * u - 1) / 2) : 1;
    if (i < 2) {
      v.t = s.temp + s.heat * heat;
      v.gap = v.t - v.a;
      v.rh = (100 * es(v.d)) / es(v.t);
    }
    return { v, ray, heat };
  }
  return { profile, steps, sample };
}

function lessonScene(canvas) {
  const gas = makeGas();
  const background = document.createElement('canvas');
  let w, h, c;
  function draw({ v, ray, heat }, profile, clock, stepIndex) {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const narrow = width < 550;
    const sx = width * 0.875,
      sy = height * 0.19,
      ground = height * 0.84;
    if (w !== width || h !== height) {
      w = width;
      h = height;
      c = resize(canvas, w, h);
      let g = resize(background, w, h);
      g.fillStyle = grad(g, 0, 0, h, ['#145396', '#3889c9', '#7fc3f3', '#c0e6f9', '#fff0c6']);
      g.fillRect(0, 0, w, h);
      glow(g, sx, sy, w * 0.44, '#fff4cf65');
      glow(g, sx, sy, h * 0.39, '#ffdc9a65');
      glow(g, sx, sy, 48, '#fff3c4de');
      dot(g, sx, sy, Math.max(10, h * 0.041), '#fffce2');
      const landscapeW = Math.max(w, h * 2);
      g.drawImage(land, (w - landscapeW) / 2, 0, landscapeW, h);
    }
    c.drawImage(background, 0, 0, w, h);
    const x = w * (narrow ? 0.68 : 0.59),
      Y = (z) => ground - (z * (ground - Math.max(48, h * 0.18))) / profile.end;
    const y = Y(v.z),
      base = Y(profile.base),
      r = Math.min(h * 0.046, w * 0.032);
    const lx = w * (w <= 740 ? 0.22 : 0.2),
      ly = h * (h < 230 ? 0.36 : narrow ? 0.4 : 0.45);
    const r0 = Math.min(h * (h < 230 ? 0.22 : narrow ? 0.265 : 0.29), w * 0.152);
    const radius = r0 * Math.cbrt(relativeVolume(v, profile.data[0]));
    const sunshine = stepIndex < 2 ? 1 : clamp(1 - v.z / 2500);
    if (ray > 0 && sunshine > 0) {
      c.save();
      c.globalAlpha = sunshine;
      const dx = x + (sx - x) * (1 - ray),
        dy = sy + (ground - sy) * ray;
      const light = c.createLinearGradient(sx, sy, dx, dy);
      light.addColorStop(0, '#fffeceac');
      light.addColorStop(0.75, '#ffe8a052');
      light.addColorStop(1, '#ffd560ae');
      poly(c, [sx - 5, sy - 5, sx + 6, sy + 5, dx + r * 3, dy, dx - r * 3, dy], light);
      for (let i = -2; i <= 2; i++) {
        let k = (clock * 0.6 + i * 0.27 + 1) % 1;
        const bx = dx + i * r;
        line(
          c,
          sx + (bx - sx) * k,
          sy + (dy - sy) * k,
          sx + (bx - sx) * Math.min(1, k + 0.12),
          sy + (dy - sy) * Math.min(1, k + 0.12),
          '#fffaccac',
          1.6,
        );
      }
      if (ray === 1) {
        c.globalAlpha = sunshine * (0.55 + 0.45 * heat);
        glow(c, x, ground, r * 5, '#ffad28ed');
        c.translate(x, ground);
        c.scale(1, 0.21);
        glow(c, 0, 0, r * 5, '#ffe94aff');
      }
      c.restore();
    }
    if (v.z > 0) {
      line(c, x, ground, x, y, '#fff6c5ed', 2, [3, 5]);
      dot(c, x, ground, 4, '#ff963d', 'white', 1.4);
      for (let i = 0; i < 13; i++) {
        const f = (clock * 0.36 + i * 0.618) % 1;
        dot(c, x + Math.sin(i * 6.8 + clock * 2) * r * 0.5, ground + (y - ground) * f, 1.7, '#ffb942c2');
      }
    }
    if (v.z >= profile.base) {
      const { age, unit, opacity } = cloudStage(profile, v.z, Y);
      drawVolume(c, 0, age, x, base, unit, opacity);
      line(c, lx + radius, base, w, base, '#184f73aa', 1, [4, 4]);
      if (v.z > profile.base + 1200) {
        tag('Cloud base', x, base + 15, '#113854e6');
      }
    }
    // Connect the tracked air to a magnified view of its molecules.
    const angle = Math.atan2(y - ly, x - lx);
    const ax = lx + radius * Math.cos(angle),
      ay = ly + radius * Math.sin(angle);
    line(c, ax, ay, x, y, '#0d36535e', 2.5);
    line(c, ax, ay, x, y, '#ffffffea', 1.6, [5, 4]);
    let colour = heat > 0 ? '#ff9030' : '#daf7ff';
    glow(c, x, y, r * 2.2, colour + 'cb');
    dot(c, x, y, r, '#17374b69', '#fff', 2);
    for (let i = 0; i < 14; i++) {
      let a = clock * (i % 2 ? 1 : -1) + i * 1.9;
      dot(
        c,
        x + 0.73 * r * Math.cos(a) * Math.sin(i * 1.8),
        y + 0.75 * r * Math.sin(a) * Math.cos(i),
        r * 0.115,
        i % 4 ? colour : '#3effed',
      );
    }
    gasLens(c, gas, v, lx, ly, radius, r0, clock, true, profile);
    function tag(text, x, y, col) {
      const fs = narrow ? 11 : 13;
      c.font = '650 ' + fs + 'px Inter, sans-serif';
      const hw = c.measureText(text).width / 2 + (narrow ? 8 : 12),
        hh = narrow ? 12 : 14;
      c.beginPath();
      c.roundRect(x - hw, y - hh, hw * 2, hh * 2, hh);
      c.fillStyle = col;
      c.fill();
      label(c, text, x, y + fs * 0.35, '#fff', 'center', 650, fs);
    }
    const msg =
      stepIndex === 0
        ? 'Our parcel'
        : v.z === profile.base
          ? '100% humidity'
          : v.gap < 0.05
            ? 'Same temperature'
            : deg(v.gap) + ' warmer';
    tag(msg, x, Math.max(16, y - r - 22), '#102f46ee');
  }
  return draw;
}

let lessonFrame;
function setupLesson() {
  const modal = $('lesson'),
    start = $('startLesson'),
    next = $('lessonNext'),
    back = $('lessonPrev'),
    slider = $('lessonTime'),
    freeze = $('freezeLesson'),
    replay = $('lessonPlay'),
    quiz = $('lessonQuestion');
  const { profile, steps, sample } = lessonModel();
  const draw = lessonScene($('lessonSky'));
  const key = 'updraft.intro.v1';
  let i = 0,
    u = 0,
    clock = 0,
    paused = false,
    answered = false;
  function setIcon(button, symbol, text) {
    button.innerHTML = icon(symbol);
    button.title = text;
    button.setAttribute('aria-label', text);
  }
  back.innerHTML = icon('arrow') + '<span>Back</span>';
  setIcon(replay, 'reset', 'Replay this step');
  function pause(value) {
    paused = value;
    setIcon(freeze, paused ? 'play' : 'pause', paused ? 'Play animation' : 'Pause animation');
  }
  function paint() {
    const state = sample(i, u),
      { v } = state;
    draw(state, profile, clock, i);
    $('lessonFeet').textContent = ft(v.z);
    $('lessonTemp').textContent = deg(v.t);
    $('lessonAir').textContent = deg(v.a);
    $('lessonDew').textContent = deg(v.d);
    $('lessonRh').textContent = (v.rh >= 100 ? 100 : Math.min(99, Math.round(v.rh))) + '%';
    $('lessonKey').lastElementChild.hidden = v.cond < 0.01;
    slider.value = 1000 * u;
    slider.setAttribute('aria-valuetext', i === 1 ? deg(v.t) : ft(v.z));
    setBar(slider);
    const question = i === 2 && !answered;
    quiz.hidden = !question;
    next.hidden = question;
    modal.classList.toggle('atDew', v.z >= profile.base);
    modal.classList.toggle('atTop', v.z === profile.end);
  }
  function show(n, animate = true) {
    i = n;
    const step = steps[i];
    answered = false;
    u = i === 0 || !animate || reduced ? 1 : 0;
    pause(reduced);
    $('lessonCount').textContent = i + 1 + ' of ' + steps.length + '  ·  ' + step.topic;
    $('lessonTitle').textContent = step.title;
    $('lessonText').textContent = step.text;
    back.hidden = !i;
    $('lessonScrub').hidden = !i;
    next.innerHTML = step.action + icon(i === 0 ? 'sun' : i === 4 ? 'fair' : 'arrow');
    $('skipLesson').innerHTML = (i === steps.length - 1 ? 'Close' : 'Skip intro') + icon('close');
    [...$('lessonSteps').children].forEach((button, j) => {
      button.classList.toggle('past', j < i);
      if (i === j) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    paint();
  }
  function answer(keepsRising) {
    answered = true;
    u = 1;
    $('lessonTitle').textContent = keepsRising
      ? 'Yes, it’s still warmer'
      : 'It cools, but it keeps rising';
    const v = profile.at(steps[2].height);
    $('lessonText').textContent =
      'At 1,000 ft the parcel is ' +
      deg(v.t) +
      ' and the air alongside it is at ' +
      deg(v.a) +
      '. That ' +
      deg(v.gap) +
      ' difference still gives it an upward push. Compare the two temperatures again as it climbs.';
    paint();
    next.focus({ preventScroll: true });
  }
  steps.forEach(({ title }, j) => {
    let b = document.createElement('button');
    b.title = title;
    b.setAttribute('aria-label', 'Step ' + (j + 1) + ' of ' + steps.length + '. ' + title);
    b.onclick = () => show(j);
    $('lessonSteps').append(b);
  });
  $('predictRise').onclick = () => answer(true);
  $('predictStop').onclick = () => answer(false);
  $('skipLesson').onclick = closeLesson;
  back.onclick = () => show(i - 1, false);
  next.onclick = () => (i === steps.length - 1 ? closeLesson() : show(i + 1));
  freeze.onclick = () => pause(!paused);
  slider.oninput = () => {
    u = +slider.value / 1000;
    pause(true);
    paint();
  };
  replay.onclick = () => {
    show(i);
    u = 0;
    pause(false);
    paint();
  };
  lessonFrame = (dt) => {
    if (document.hidden || paused) return;
    clock += dt;
    if (u < 1) {
      u = Math.min(1, u + dt / steps[i].duration);
      paint();
    } else draw(sample(i, 1), profile, clock, i);
  };
  new ResizeObserver(() => {
    if (modal.open) paint();
  }).observe($('lessonSky'));
  function open() {
    modal.showModal();
    show(0);
    modal.scrollTop = 0;
    next.focus({ preventScroll: true });
  }
  function remember() {
    try {
      localStorage.setItem(key, 'seen');
    } catch {}
  }
  function closeLesson() {
    remember();
    modal.close();
  }
  modal.oncancel = remember;
  modal.onclose = () => start.focus({ preventScroll: true });
  start.onclick = open;
  let seen = false;
  try {
    seen = localStorage.getItem(key) === 'seen';
  } catch {}
  if (!seen || location.hash === '#intro') open();
}
