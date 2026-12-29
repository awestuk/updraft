function modal(title, content) {
  $('title').textContent = title;
  $('body').innerHTML = content;
  if (!$('dialog').open) $('dialog').showModal();
  $('dialog').scrollTop = 0;
}
$('close').onclick = () => $('dialog').close();
$('dialog').onclick = (e) => {
  if (e.target !== $('dialog')) return;
  let b = e.target.getBoundingClientRect();
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    e.target.close();
};
function fieldHelp(k) {
  let [name, a, b, m, n, step, unit, colour, t] = fields[k];
  modal(
    name,
    '<p>' +
      t +
      '</p><p>The usual range in this exercise is ' +
      a +
      unit +
      ' to ' +
      b +
      unit +
      '.</p><div class="row"><button id="go" class="primary">Adjust this setting</button><button id="read">Field guide</button></div>',
  );
  $('read').onclick = guide;
  $('go').onclick = () => {
    $('dialog').close();
    $(k).focus();
  };
}
function water() {
  modal(
    'Dew point and humidity',
    `<p>At a given pressure, dew point is the temperature at which the air reaches 100% relative humidity. The gap between temperature and dew point tells you how much cooling is needed. Keep the same water vapour in a pocket of air at constant pressure. Now change its temperature. How close is it to forming droplets?</p>
 <div id="demo">
 <div class="split"><b>Relative humidity</b><strong id="demoRH"></strong></div>
 <div class="meter"><i id="demowet"></i></div>
 <div class="split"><span id="actual"></span><span id="sat"></span></div>
 <label for="demoT">Air temperature <output id="tReading"></output></label>
 <input id="demoT" type="range" min="10" max="34" step=".5" value="21">
 <p id="demoStory"></p>
 <div class="row"><button id="cool">Cool to dew point</button><button id="warm">Warm to 30°C</button></div>
 </div>
 <p>Relative humidity is the water vapour pressure divided by the saturation vapour pressure at this temperature, expressed as a percentage. The blue strip shows that fraction.</p>
 <p>Here the vapour pressure stays fixed and the dew point is 10°C. Cooling lowers the saturation pressure. At 100%, further cooling can turn some vapour into droplets.</p>
 <p><b>In our rising parcel</b>, pressure also falls. Before cloud forms, vapour per kg of dry air holds steady and the dew point falls slowly. Parcel temperature falls faster, so the gap closes.</p>
 <div class="row"><button id="matchRH" class="primary">Set ground air (rounded)</button><button id="read">Field guide</button></div>`,
  );
  let draw = () => {
    let t = +$('demoT').value,
      e = es(10),
      sat = es(t),
      rh = (e / sat) * 100;
    $('demoRH').textContent = rh.toFixed(1) + '%';
    $('demowet').style.width = rh + '%';
    $('actual').textContent = 'Vapour ' + e.toFixed(1) + ' hPa';
    $('sat').textContent = 'Saturation ' + sat.toFixed(1) + ' hPa';
    $('tReading').textContent = deg(t);
    $('demoStory').textContent =
      t === 10
        ? 'Saturated. Any further cooling would begin condensation.'
        : 'Cool by ' + deg(t - 10) + ' to reach the dew point. The water vapour has stayed the same.';
  };
  $('demoT').oninput = draw;
  draw();
  $('cool').onclick = () => {
    $('demoT').value = 10;
    draw();
  };
  $('warm').onclick = () => {
    $('demoT').value = 30;
    draw();
  };
  $('read').onclick = guide;
  $('matchRH').onclick = () => {
    s.temp = Math.min($('limits').checked ? 34 : 35, Math.round(+$('demoT').value));
    s.rh = Math.round((100 * es(10)) / es(s.temp));
    modified = true;
    $('dialog').close();
    refresh('change');
    jump(0);
  };
}
function energy() {
  let own = model.cloud && model.depth > 100;
  let m = own ? model : calculate(preset(1)),
    top = m.end,
    start = Math.max(0, m.base - 1500);
  modal(
    'Why condensation releases heat',
    `<p>Evaporating water takes energy. When vapour joins liquid droplets, it gives energy back. This <b>latent heat</b> offsets some of the cooling caused by expansion.</p>
 <div id="demo"><div class="split"><b>${own ? 'Your parcel' : 'Fair-weather example'}</b><strong id="save"></strong></div>
 <svg viewBox="0 0 440 134" role="img" aria-label="Dry cooling compared with cooling after heat release">
 <text x="1" y="20" font-size="14" fill="#244350">Cooling without condensation</text>
 <rect x="2" y="31" width="436" height="21" rx="6" fill="#dce8ed"/><rect id="cold" x="2" y="31" width="0" height="21" rx="6" fill="#4598ba"/>
 <text id="dryNumber" x="437" y="20" text-anchor="end" font-size="15" font-weight="650" fill="#116084"/>
 <text x="1" y="82" font-size="14" fill="#244350">Actual parcel cooling</text>
 <rect x="2" y="94" width="436" height="21" rx="6" fill="#dce8ed"/><rect id="refund" x="2" y="94" width="0" height="21" rx="6" fill="#ffb052"/><rect id="cooled" x="2" y="94" width="0" height="21" rx="6" fill="#4598ba"/>
 <text id="actualNumber" x="437" y="82" text-anchor="end" font-size="15" font-weight="650" fill="#116084"/>
 </svg>
 <label for="demoZ">Height <output id="zReading"></output></label><input id="demoZ" type="range" step="1">
 <p id="balance"></p><div class="row"><button id="toBase">At cloud base</button><button id="toTop">At the top</button></div></div>
 <p>Blue is the temperature drop since launch. Orange shows how much cooling condensation has offset. The parcel can be much colder than it started and still be warmer than the air around it.</p>
 <p><b>Dry adiabatic</b> means no heat exchanged with the surroundings and no condensation. Cooling is about 3°C per 1,000 ft. Even humid air follows this rate until it saturates.</p>
 <p><b>Moist adiabatic</b> is the saturated case. Energy is released inside the rising air, so we still call this adiabatic. The rate varies with temperature and pressure. A cold parcel has less vapour left to condense.</p>
 <div class="row"><button class="primary" id="see">See it rise</button><button id="read">Field guide</button></div>`,
  );
  let slider = $('demoZ'),
    t0 = m.at(0).t,
    scale = 436 / (t0 - m.at(top).dryT);
  slider.min = Math.floor(start);
  slider.max = Math.ceil(top);
  slider.value = own && z > m.base + 20 ? z : m.base + m.depth * 0.65;
  function update() {
    let a = m.at(+slider.value),
      dry = t0 - a.dryT,
      real = t0 - a.t,
      gain = a.t - a.dryT;
    $('save').textContent = '+' + deg(gain);
    $('zReading').textContent = ft(a.z);
    $('dryNumber').textContent = deg(dry);
    $('actualNumber').textContent = deg(real);
    for (let el of ['cold', 'refund']) $(el).setAttribute('width', Math.max(0, dry * scale));
    $('cooled').setAttribute('width', Math.max(0, real * scale));
    $('balance').textContent =
      a.z < m.base + 1
        ? 'No droplets yet. Both paths cool at the dry rate.'
        : a.cond.toFixed(2) +
          ' g of water have condensed per kg of dry air. That released about ' +
          (a.cond * 2.5).toFixed(1) +
          ' kJ per kg and left the parcel ' +
          deg(gain) +
          ' warmer than the dry comparison.';
  }
  update();
  slider.oninput = update;
  $('toBase').onclick = () => {
    slider.value = m.base;
    update();
  };
  $('toTop').onclick = () => {
    slider.value = top;
    update();
  };
  $('read').onclick = guide;
  $('see').onclick = () => {
    $('dialog').close();
    if (!own) choose(1);
    jump(0);
    launch();
  };
}
function guide() {
  modal(
    'A pilot’s guide to rising air',
    `<h3>1 · Follow an imaginary handful of air</h3>
 <p>The magnifying circle follows an <b>air parcel</b>. Imagine following the same air as it rises, like a patch of invisible dye. The boundary is imaginary. Real thermals mix with nearby air. A real rising parcel can coast past the level where its temperature matches the air around it. Here we keep them separate so we can see what expansion does.</p>
 <p>Press Launch to animate the climb. The step button beside Launch visits each turning point, starting at the ground. Or drag the circle to explore any height. Select Chart to show the temperature graph. The blue line is the outside temperature at each height. Read horizontally. When orange is farther right it’s warmer, so it tends to rise.</p>
 <p>Choose <b>Compare</b> to see how that same air changes with height. Orange dots show air molecules, turquoise dots show water vapour and blue beads show condensed water. The animation exaggerates the slowdown by default. Switch it off to use the true speed ratio.</p><h3>2 · Will it make cloud?</h3>
 <p>The <b>dew point</b> is the temperature at which the water vapour already in this parcel would reach saturation at its current pressure. More vapour means a higher dew point at the same pressure.</p><p>Before saturation the rising parcel expands and cools by about 3°C per 1,000 ft. The falling pressure also lowers its dew point, more slowly. Watch the orange and green dots come together. When they meet, relative humidity reaches 100%. This is the <b>lifting condensation level</b>, a possible cloud base.</p><p>With further cooling, vapour condenses on tiny airborne particles. Temperature and dew point then fall together in this model. The blue outside temperature helps explain whether the parcel keeps rising. Select <b>Cloud base</b> to see the first droplets or <b>Why clear?</b> to see the gap left when the climb stops.</p>
 <button id="readWater" data-icon="drop">Try the humidity experiment</button>
 <h3>3 · Will the cloud grow?</h3>
 <p>Once droplets form, condensation slows the cooling. Compare orange with the brown dashed line. That line imagines no heat release. The dry comparison continues at 3°C per 1,000 ft. The gold pulses represent energy released inside the parcel. The parcel is still cooling. It just cools more slowly than it would without condensation.</p>
 <button id="readEnergy">Explore latent heat</button>
 <h3>4 · Stability depends on the layer</h3>
 <p>Try nudging some air upwards. If it ends up colder and denser than its surroundings it tends to sink back. That’s stable. If it ends up warmer it tends to rise farther. That’s unstable.</p>
 <p>The environmental lapse rate is the rate at which the outside air cools with height. Select <b>Standard lapse</b> to set this to 1.98°C per 1,000 ft up to 36,000 ft and remove the warm lid. Only the outside temperature gradient changes. The dry parcel rate stays at 3°C per 1,000 ft. If the outside cooling rate lies between the slower moist rate and the faster dry rate, a layer can resist unsaturated ascent but encourage saturated ascent. This is <b>conditional instability</b>.</p>
 <p>A warm lid can block a thermal. The dotted orange path above the stopping height shows what extra lift might achieve. The height slider stops where the parcel does. Increase Forced lift to push it higher and see if it becomes buoyant again. An inversion is a layer where temperature actually rises with height.</p>
 <h3>5 · Make a prediction</h3><p>Choose a day, then change the suggested setting at the bottom. Can a clear sky hide the ingredients for a storm? Can cloud form in stable air?</p>
 <div class="row"><button id="testCase" class="primary">Try hidden instability</button><button id="about">Model limits</button></div>`,
  );
  $('readWater').onclick = water;
  $('readEnergy').onclick = energy;
  $('about').onclick = method;
  $('testCase').onclick = () => {
    $('dialog').close();
    choose(3);
  };
}
function method() {
  modal(
    'What the model can tell us',
    `<p>Updraft follows one idealised parcel in a synthetic atmosphere. The weather days are examples. Clear sky means this parcel makes no cloud. Other layers or weather systems could still make cloud.</p>
 <h3>How far can the air rise?</h3><p>We approximate buoyancy using temperature at equal pressure. After forced lift ends we stop at the first loss of warmth relative to the outside air. A real updraft has momentum. Water vapour also affects density. Mixing, water loading, ice processes and downdraughts can all change the outcome. The animation compresses time and exaggerates parcel size. Molecular speed is estimated from absolute temperature. Volume uses the ideal gas law at fixed dry air mass. The circle may be scaled to fit the screen.</p>
 <p>Cloud appears as the parcel reaches its dew point. Drag higher to grow the cloud. The 3D illustrations show a possible shape at each height. Near the top of a very deep climb, the cloud spreads sideways into an anvil as the updraught loses buoyancy. The shape, shading and rain are illustrative. A saturated depth of at least 16,000 ft with a parcel top at or below −20°C illustrates storm potential. This teaching rule cannot predict lightning, rain or storm severity.</p>
 <h3>Temperature and moisture</h3><p>We estimate pressure hydrostatically in 20 ft steps. Unsaturated air follows a dry adiabat at fixed water vapour mixing ratio. At saturation we switch to a liquid-water pseudoadiabat, removing condensed water as it forms. The accumulated condensation and heat release are estimates. For the dry path we use the pilot’s rule of 3°C per 1,000 ft throughout. After saturation the dry path is a comparison only.</p>
 <p>Outside cooling changes at 3,500 ft. A warm lid adds its temperature change over 1,000 ft. For our example tropopause, the profile switches to slight warming above 36,000 ft and uses a lower bound of −78°C. Realistic ranges are broad teaching limits for individual controls. They cannot guarantee every combination occurs in nature.</p>
 <p>For education only. Never use this model for flight planning.</p>
 <p><a href="https://www.faa.gov/regulationspolicies/handbooksmanuals/aviation/faa-h-8083-28b-aviation-weather-handbook" target="_blank" rel="noopener">FAA · Aviation Weather Handbook</a><br><a href="https://www.weather.gov/lmk/humidity" target="_blank" rel="noopener">NWS · Humidity and dew point</a><br><a href="https://forecast.weather.gov/glossary.php?word=Adiabatic+Lapse+Rate" target="_blank" rel="noopener">NWS · Adiabatic lapse rates</a><br><a href="https://www.weather.gov/spotterguide/ingredients" target="_blank" rel="noopener">NWS · Thunderstorm ingredients</a></p>
 <button id="read">Back to the field guide</button>`,
  );
  $('read').onclick = guide;
}
$('guide').onclick = guide;
$('water').onclick = water;
$('energy').onclick = energy;
$('method').onclick = method;
$('stabilityInfo').insertAdjacentHTML('beforeend', icon('info', 14));
$('stabilityInfo').onclick = $('layer').onclick = () => {
  let v = model.at(z),
    { label, dry, moist, env, parcel, change } = stability(v);
  let msg =
    label === 'Inversion'
      ? 'Outside air warms as you climb. This strongly resists ascent.'
      : label === 'Unstable'
        ? 'The outside air cools even faster than a dry parcel. A small upward push can make even unsaturated air buoyant.'
        : label === 'Stable'
          ? 'Outside air cools more slowly than either parcel. A small upward push leaves a parcel cooler and denser than the air around it.'
          : label === 'Conditionally unstable'
            ? 'An unsaturated parcel cools faster than this layer and tends to sink back. A saturated parcel cools more slowly thanks to condensation and can keep rising.'
            : 'One of the two rates is very close to that of the surrounding air. Air following that rate gains or loses little buoyancy in a short climb.';
  modal(
    label + ' at ' + ft(z),
    `<p><b>Stability</b> describes how the air responds to a small upward push. A stable layer tends to send a displaced pocket back down. An unstable layer encourages it to keep rising.</p>
 <h3>Our parcel at this height</h3>
 <p>Over a short climb, our parcel cools at ${deg2(parcel)} per 1,000 ft. The outside air ${env < 0 ? 'warms' : 'cools'} at ${deg2(Math.abs(env))} per 1,000 ft. ${change > 0.02 ? 'The parcel gains warmth relative to the air around it.' : change < -0.02 ? 'The parcel loses warmth relative to the air around it.' : 'The temperature difference barely changes.'}</p>
 <h3>What makes this layer ${label.toLowerCase()}?</h3>
 <p>Start a new pocket at the outside temperature here and nudge it upwards. Its cooling rate depends on whether droplets are forming.</p>
 <div id="demo"><b>Local cooling rates per 1,000 ft</b>
 ${[
   ['Outside air', env, B],
   ['Unsaturated parcel', dry, A],
   ['Saturated parcel', moist, '#db912b'],
 ]
   .map(
     ([label, rate, c]) =>
       '<div class="split" style="margin-top:13px">' +
       label +
       '<b>' +
       (rate < 0 ? 'Warms ' : '') +
       Math.abs(rate).toFixed(2) +
       '°C</b></div><div class="meter" style="height:7px"><i style="background:' +
       c +
       ';width:' +
       clamp(Math.abs(rate) / Math.max(3.2, Math.abs(env))) * 100 +
       '%"></i></div>',
   )
   .join('')}
 </div>
 <p>${msg}</p>
 <h3>Why the starting temperature matters</h3>
 <p>It arrived here with its own temperature, ${deg(v.t)}. Outside it is ${deg(v.a)}. ${Math.abs(v.gap) < 0.05 ? 'Their temperatures match, so there is little buoyancy.' : v.gap > 0 ? 'It can keep rising while it is warmer, even in a layer that erodes its advantage.' : 'It is cooler. Without a push it would tend to sink, even if another layer higher up favours growth.'}</p>
 <p>The rates describe this height. They can change before the next 1,000 ft.</p>
 <button id="read">Field guide</button>`,
  );
  $('read').onclick = guide;
};

for (let id of ['parcelInfo', 'dewInfo']) {
  let button = $(id);
  button.insertAdjacentHTML('beforeend', icon('info', 15));
  button.title = button.getAttribute('aria-label');
  button.onclick = () => {
    let v = model.at(z),
      wet = model.base !== null && z >= model.base;
    let title, meaning, example, lesson, action;
    if (id === 'parcelInfo') {
      title = 'What is an air parcel?';
      meaning =
        'Imagine marking a little pocket of air and following it as it moves. That pocket is a parcel. The circle helps you follow the same air. Its boundary is imaginary.';
      example =
        'At ' +
        ft(z) +
        ', the parcel is <b>' +
        deg(v.t) +
        '</b>. The surrounding air is <b>' +
        deg(v.a) +
        '</b>.';
      lesson =
        Math.abs(v.gap) < 0.05
          ? 'Their temperatures are nearly equal, so the parcel has little or no lift of its own.'
          : v.gap > 0
            ? 'The parcel is warmer and less dense than the surrounding air, so it tends to rise.'
            : 'The parcel is cooler and denser than the surrounding air. It needs an upward push to keep rising.';
      action = 'Compare the molecules';
    } else {
      title = 'What is the dew point?';
      meaning =
        'The dew point is the temperature at which the water vapour in the parcel would reach 100% relative humidity at its current pressure.';
      example =
        'At ' +
        ft(z) +
        ', the parcel is <b>' +
        deg(v.t) +
        '</b> and its dew point is <b>' +
        deg(v.d) +
        '</b>.';
      lesson = wet
        ? 'They match, so the air is saturated. Further cooling turns some water vapour into droplets and releases heat.'
        : 'At this pressure, the parcel would need to cool by ' +
          (v.t - v.d < 0.05 ? 'less than 0.1°C' : deg(v.t - v.d)) +
          ' to reach saturation. As it rises, its dew point falls too, but more slowly than its temperature.';
      action = 'Try the humidity experiment';
    }
    modal(
      title,
      '<p>' +
        meaning +
        '</p><div id="demo"><p>' +
        example +
        '</p><p>' +
        lesson +
        '</p></div><div class="row"><button id="exploreTerm" class="primary">' +
        action +
        '</button><button id="backToSky">Back to the sky</button></div>',
    );
    $('exploreTerm').onclick = id === 'parcelInfo' ? compareGas : water;
    $('backToSky').onclick = () => $('dialog').close();
  };
}
