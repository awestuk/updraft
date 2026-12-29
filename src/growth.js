// The effect of the surrounding layer and the reach of the entire ascent are different questions.
function describeGrowth(v, layer, done, wet) {
  const { label, env, change } = layer;
  $('layerName').textContent = label;
  let title, why;
  const top = ft(model.end);
  const lid =
    s.cap > 0 &&
    model.stop !== null &&
    model.end > s.base &&
    model.end <= s.base + 1000 &&
    envAt(s.base + 1) < 0;
  function envAt(h) {
    return ambient(s, h) - ambient(s, h + 1);
  }
  if (model.end === 0) {
    title = 'No climb.';
    why = 'This parcel needs heating or forced lift to leave the ground.';
  } else if (done && wet && !model.cloud) {
    title = 'Saturation at the stopping height.';
    why = 'Further lift would allow condensation.';
  } else if (!model.cloud) {
    title = 'Clear sky.';
    why =
      'The parcel runs out of lift at ' +
      top +
      ', before ' +
      (model.base === null
        ? 'it can reach its dew point.'
        : 'it reaches the cloud level at ' + ft(model.base) + '.');
  } else if (v.z < s.lift && v.gap <= 0 && !model.forced) {
    title = 'Lift helps the parcel through this layer.';
    why =
      'It is no warmer than the air around it here. If pushed far enough, it can become buoyant again.';
  } else if (model.forced) {
    title = 'Cloud needs a push.';
    why =
      'The parcel can cool enough for cloud even while it is colder than the air outside. Its climb ends with the forced lift at ' +
      top +
      '.';
  } else if (cloudStage(model, v.z, sY).anvil) {
    title = done ? 'The tower has reached its top.' : 'An anvil begins to form.';
    why = done
      ? 'At ' +
        top +
        ' the parcel has cooled to the outside temperature. The rise stops and cloud spreads sideways into an anvil.'
      : 'The parcel is losing its temperature advantage in more stable air. The updraught slows and the cloud starts to spread sideways.';
  } else if (done && model.stop !== null) {
    title = model.deep ? 'The tower has reached its top.' : 'Cloud growth stops here.';
    why =
      'The parcel has lost its temperature advantage ' +
      (lid ? 'in the warm lid ' : '') +
      'at ' +
      top +
      '.';
  } else if (wet && env < 0) {
    title = 'A warm lid resists the climb.';
    why =
      'Outside air warms with height. The parcel can still rise while it is warmer' +
      (lid ? ', but it stops at ' + top + '.' : '.');
  } else if (model.deep) {
    title = 'Deep cloud can grow.';
    if (!wet)
      why =
        'After condensation begins, the parcel can stay warmer than its surroundings for thousands of feet. A thunderstorm is possible.';
    else if (change > 0.02)
      why =
        'Outside air cools faster with height. The rising parcel becomes more buoyant and the cloud keeps growing.';
    else if (change < -0.02)
      why =
        'The parcel now cools faster, but it is still warmer by ' +
        deg(Math.abs(v.gap)) +
        '. It keeps rising until that difference disappears.';
    else why = 'Both temperatures fall at nearly the same rate, so the parcel keeps its advantage.';
  } else if (lid) {
    title = 'Fair-weather cumulus.';
    why =
      'A stable layer starts at ' +
      ft(s.base) +
      '. It takes away the parcel’s temperature advantage by ' +
      top +
      ', stopping the cloud there.';
  } else {
    title = model.kind + '.';
    why =
      model.stop === null
        ? 'The parcel is still warmer at the top of the model.'
        : 'The parcel loses its remaining warmth advantage at ' +
          top +
          '. There the two temperatures meet.';
  }
  $('growthTitle').textContent = title;
  $('growthText').textContent = why;
}
$('layerNow').insertAdjacentHTML('beforeend', icon('info', 14));
$('layerNow').onclick = () => $('layer').click();
function compareClouds() {
  const pair = compareProfiles(),
    [fair, storm] = pair;
  const stops = [fair.base, fair.s.base, fair.end, storm.end];
  const scenarios = ['Cloud base', 'Below the lid', 'Cumulus stops', 'Final heights'];
  modal(
    'Cumulus vs storm',
    `<section id="caseStudy">
 <p>Both parcels start the same. Only the outside cooling rate above 3,500 ft changes. Both skies have an extra 1.6°C of warming between 6,400 and 7,400 ft.</p>
 <div class="pair">${pair
   .map(
     (m, i) => `<article>
 <header><strong>${i ? 'Storm potential' : 'Fair-weather cumulus'}</strong><span>${deg2(m.s.high)} per 1,000 ft</span></header>
 <canvas id="col${i}" aria-label="${i ? 'Storm' : 'Cumulus'} ascent"></canvas>
 <div class="position" id="pos${i}"></div></article>`,
   )
   .join('')}</div>
 <div class="markers">${scenarios.map((name, i) => '<button data-mark="' + i + '">' + name + '</button>').join('')}</div>
 <p id="why" aria-live="polite"></p>
 <p><b>Is the parcel warmer?</b> That tells you whether it can keep rising. <b>Which cools faster?</b> That tells you whether its advantage is growing or shrinking. A stable layer can slow a rising parcel before it stops it.</p>
 <div class="row"><button id="replayPair">Replay both</button><button class="primary" id="tryProfile">Try the colder air aloft</button></div>
 </section>`,
  );
  const box = $('caseStudy'),
    buttons = Array.from(box.querySelectorAll('[data-mark]'));
  let current = 3,
    frame = 0;
  function draw(h) {
    pair.forEach((m, i) => {
      let cv = $('col' + i),
        w = cv.clientWidth,
        d = cv.clientHeight;
      if (!w || !d) return;
      let c = resize(cv, w, d),
        v = m.at(Math.min(h, m.end)),
        x = w * 0.5;
      let ceiling = current === 3 ? 40000 : 10000;
      let Y = (z) => d * 0.865 - (d * 0.78 * z) / ceiling;
      let bottom = Y(m.base),
        y = Y(v.z);
      c.fillStyle = grad(c, 0, 0, d, ['#245989', '#79b7e4', '#d9f2fb', '#fff2d4']);
      c.fillRect(0, 0, w, d);
      c.drawImage(land, 0, d * 0.25, w, d * 0.75);
      label(c, num(ceiling) + ' ft', 8, 15, '#ffffff', 'left', 600, 10);
      c.fillStyle = '#ffc25780';
      c.fillRect(0, Y(m.s.base + 1000) - 1, w, Math.max(4, Y(m.s.base) - Y(m.s.base + 1000) + 2));
      if (v.z >= m.base) {
        const { age, unit, opacity } = cloudStage(m, v.z, Y);
        drawVolume(c, 0, age, x, bottom, unit, opacity);
      }
      line(c, x, Y(0), x, y, '#d15c18', 2, [3, 2]);
      dot(c, x, y, 5, '#e95e23', '#fff', 2);
      line(c, 0, Y(m.s.base), w, Y(m.s.base), '#a24b10ba', 1, [5, 4]);
      label(c, 'Warm layer', 6, Y(m.s.base) - 9, '#5c330a', 'left', 700, w < 205 ? 9 : 11);
      let state =
        v.z >= m.end
          ? 'Stopped'
          : v.z < m.base
            ? 'Rising'
            : v.z <= m.base
              ? 'Cloud begins'
              : 'Still rising';
      $('pos' + i).innerHTML =
        '<b>' +
        ft(v.z) +
        ' · ' +
        state +
        '</b>' +
        (v.z >= m.end ? 'Same temperature as outside' : 'Parcel ' + deg(v.gap) + ' warmer');
    });
  }
  function select(i) {
    cancelAnimationFrame(frame);
    current = i;
    let startGap = pair.map((m) => deg(m.at(stops[1]).gap));
    const descriptions = [
      'Both parcels reach their dew point at ' +
        ft(fair.base) +
        '. Both start making droplets. Condensation releases heat in both clouds.',
      'Just below the warm layer, the fair-weather parcel is ' +
        startGap[0] +
        ' warmer than the air outside. The second parcel is ' +
        startGap[1] +
        ' warmer. The difference comes from colder surroundings.',
      'At ' +
        ft(fair.end) +
        ', the first parcel has cooled to the outside temperature. The other is still ' +
        deg(storm.at(fair.end).gap) +
        ' warmer than its surroundings. It rises through the same warm layer.',
      'The stable layer stops the first cloud at ' +
        ft(fair.end) +
        '. With colder air aloft, the same starting parcel grows a tower to ' +
        ft(storm.end) +
        '. Both clouds start at the same height. The second parcel stays warmer for much longer.',
    ];
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    $('why').textContent = descriptions[i];
    draw(stops[i]);
    $('replayPair').textContent = 'Replay both';
  }
  buttons.forEach((b, i) => (b.onclick = () => select(i)));
  $('replayPair').onclick = () => {
    if ($('replayPair').textContent === 'Stop replay') {
      select(current);
      return;
    }
    $('why').dataset.reached = '';
    let start = performance.now();
    function advance(t) {
      if (!box.isConnected || !$('dialog').open) return;
      let u = (t - start) / 2400;
      if (u >= 4) {
        select(3);
        return;
      }
      let i = Math.floor(u),
        a = i === 0 ? 0 : stops[i - 1];
      if (current !== i) select(i);
      $('replayPair').textContent = 'Stop replay';
      let h = a + (stops[i] - a) * clamp((u - i) * 1.7);
      if (h < stops[i])
        $('why').textContent = [
          'Both parcels are expanding and cooling towards their dew point.',
          'Droplets release heat. Outside air cools faster on the right, so that parcel gains a bigger temperature advantage.',
          'Both parcels enter more stable air. The difference between the parcel and outside temperatures shrinks.',
          'The left parcel has stopped. The right one is still warmer than its surroundings, so it keeps rising.',
        ][i];
      else if ($('why').dataset.reached !== String(i)) {
        select(i);
        $('why').dataset.reached = String(i);
        $('replayPair').textContent = 'Stop replay';
      }
      if (i === 0 && h < fair.base) {
        draw(h);
        for (let j = 0; j < 2; j++)
          $('pos' + j).innerHTML = '<b>' + ft(h) + ' · Rising</b>Below cloud base';
      } else draw(h);
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
  };
  $('tryProfile').onclick = () => {
    $('dialog').close();
    $('scale').value = '0';
    choose(1);
    s.high = storm.s.high;
    modified = true;
    refresh('change');
    jump(0);
  };
  select(3);
}
$('twoDays').onclick = compareClouds;
