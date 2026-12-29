document
  .querySelectorAll('[data-icon]')
  .forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));
days.forEach(([name, symbol], i) => {
  let el = document.createElement('button');
  el.innerHTML = icon(symbol, 18) + name;
  el.onclick = () => choose(i);
  $('days').append(el);
});
fieldsSetup();
buildLand(0);
choose(1);
intro = true;
render();
$('skyOnly').onclick = () => {
  const clear = $('land').classList.toggle('unobstructed');
  $('skyOnly').innerHTML = icon(clear ? 'info' : 'fair') + (clear ? 'Show parcel' : 'Sky only');
  $('skyOnly').title = clear
    ? 'Show the parcel and labels'
    : 'Hide the parcel and labels to watch the cloud grow';
  render();
};
$('run').onclick = launch;
$('restart').onclick = () => jump(0);
$('scrub').oninput = (e) => jump(+e.target.value);
$('limits').onchange = () => refresh('change');
$('reset').onclick = () => choose(index);
$('more').onclick = () => {
  let open = $('advanced').hidden;
  $('advanced').hidden = !open;
  $('more').setAttribute('aria-expanded', open);
  $('more').innerHTML = icon('settings') + (open ? 'Fewer controls' : 'More controls');
};
$('scale').onchange = () => refresh('scale');
for (let id of ['dryLine', 'dewLine'])
  $(id).onchange = () => {
    if (chartOn) drawGrid();
    render();
  };
for (let id of ['land', 'graph']) {
  let b = $(id),
    drag = false;
  function dragTo(e) {
    let r = b.getBoundingClientRect(),
      y = id === 'land' ? sY : gY;
    jump((limit * (y(0) - (e.clientY - r.y))) / (y(0) - y(limit)));
  }
  b.onpointerdown = (e) => {
    if (e.target !== b && e.target.tagName !== 'CANVAS') return;
    drag = true;
    b.setPointerCapture(e.pointerId);
    dragTo(e);
  };
  b.onlostpointercapture = () => (drag = false);
  b.onpointermove = (e) => {
    if (drag) dragTo(e);
  };
  b.onkeydown = (e) => {
    if (e.target !== b && e.target.tagName !== 'CANVAS') return;
    let n = { ArrowUp: 100, ArrowDown: -100, Home: -1e5, End: 1e5, PageUp: 1000, PageDown: -1000 }[e.key];
    if (n) {
      e.preventDefault();
      jump(z + n);
    }
  };
}
const observer = new ResizeObserver(() => {
  rebuild();
  render();
});
observer.observe($('land'));
observer.observe($('graph'));
let reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
function frame(now) {
  requestAnimationFrame(frame);
  if (now - lastDraw < 32) return;
  let delta = Math.min((now - lastDraw) / 1000, 0.09);
  lastDraw = now;
  if ($('lesson').open) {
    lessonFrame(delta);
    return;
  }
  if (!W || (chartOn && !G) || document.hidden || $('dialog').open) return;
  if (play || !reduced) elapsed += delta;
  if (play) {
    let speed = Math.max(350, model.end / 18) * +$('speed').value;
    let before = z;
    z = Math.min(reachable(), z + speed * delta * (now < slowUntil ? 0 : 1));
    if (model.cloud && before < model.base && z >= model.base) {
      z = model.base;
      slowUntil = now + 3200 / +$('speed').value;
    }
    if (z >= reachable()) {
      play = false;
      buttons();
    }
    render();
  } else if (!reduced) sky(model.at(z), elapsed);
}
document.fonts.ready.then(() => {
  rebuild();
  render();
  setupLesson();
  requestAnimationFrame(frame);
});
