const fs = require('node:fs'),
  test = require('node:test'),
  assert = require('node:assert/strict');
const { calculate, preset, days } = new Function(
  fs.readFileSync('src/physics.js', 'utf8') + ';return {calculate,preset,days}',
)();
const runs = days.map((_, i) => calculate(preset(i)));
test('The build contains all assets and compiles', () => {
  const page = fs.readFileSync('index.html', 'utf8');
  assert.equal((page.match(/data:image\/png;base64,/g) || []).length, 6);
  assert.ok(page.includes('SIL OPEN FONT LICENSE'));
  new Function(page.split('<script>')[1].split('</script>')[0]);
});
test('The dry parcel cools by 3°C in the first thousand feet without losing vapour', () => {
  for (let r of runs) {
    assert.ok(r.at(1000).p < r.at(0).p);
    assert.ok(Math.abs(r.at(0).t - r.at(1000).t - 3) < 1e-6);
    assert.ok(Math.abs(r.at(0).vap - r.at(1000).vap) < 1e-6);
    assert.equal(r.at(1000).cond, 0);
  }
});
test('Condensation begins where the two temperatures meet', () => {
  let r = runs[1],
    base = r.at(r.base),
    above = r.at(r.base + 500);
  assert.ok(r.at(r.base - 10).rh < 100);
  assert.equal(base.t, base.d);
  assert.equal(base.rh, 100);
  assert.ok(above.cond > 0 && above.t > above.dryT && above.t < base.t);
});
test('Moisture changes the outcome with the same temperature profile', () => {
  assert.ok(runs[0].end < runs[0].base);
  assert.ok(runs[1].end > runs[1].base);
  assert.deepEqual({ ...preset(0), rh: 70 }, preset(1));
});
test('Lift through a stable layer can create cloud or trigger deeper convection', () => {
  assert.ok(runs[2].forced);
  assert.ok(!calculate({ ...preset(2), lift: 0 }).cloud);
  assert.ok(!runs[3].cloud);
  assert.ok(calculate({ ...preset(3), lift: 6000 }).deep);
  assert.ok(runs[4].deep);
  assert.equal(calculate({ ...preset(1), heat: 0, lift: 0 }).end, 0);
});
test('Moisture is conserved across all levels and presets', () => {
  for (let r of runs)
    for (let v of r.data) {
      assert.ok(v.d <= v.t + 0.00001 && v.p > 0 && v.rh <= 100.00001);
      assert.ok(Math.abs(v.vap + v.cond - r.at(0).vap) < 1e-5);
    }
});
test('A storm parcel first gains warmth relative to its surroundings, then loses it before it stops', () => {
  const model = runs[4],
    s = model.s;
  const check = new Function(
    'model',
    's',
    fs.readFileSync('src/physics.js', 'utf8') + ';return stability',
  )(model, s);
  let lower = model.at(10000),
    upper = model.at(30000);
  assert.equal(check(lower).label, 'Conditionally unstable');
  assert.ok(check(lower).change > 0 && check(upper).change < 0);
  assert.ok(upper.gap > 0);
  assert.ok(Math.abs(model.at(model.end).gap) < 0.001);
});
test('The paired ascents differ only in outside cooling above 3500 feet', () => {
  const [a, b] = new Function(fs.readFileSync('src/physics.js', 'utf8') + ';return compareProfiles()')();
  assert.deepEqual({ ...a.s, high: b.s.high }, b.s);
  assert.equal(a.base, b.base);
  assert.ok(a.end < 8000 && b.end > 34000 && b.deep);
  assert.ok(b.at(a.end).gap > 2 && Math.abs(a.at(a.end).gap) < 0.001);
});
