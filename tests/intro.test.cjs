const fs = require('node:fs'),
  test = require('node:test'),
  assert = require('node:assert/strict');
const { steps, sample, profile } = new Function(
  fs.readFileSync('src/physics.js', 'utf8') +
    '\n' +
    fs.readFileSync('src/intro.js', 'utf8') +
    '\nreturn lessonModel();',
)();
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' vs ' + b);

test('Sunlight reaches the ground before heating, which changes humidity without adding water', () => {
  let start = sample(0, 1).v,
    lit = sample(1, 1 / 3),
    hot = sample(1, 1).v;
  close(start.gap, 0);
  close(start.rh, 70);
  close(lit.ray, 1);
  close(lit.v.t, start.t);
  close(hot.vap, start.vap);
  close(hot.d, start.d);
  close(hot.gap, 2.8);
  assert.ok(hot.rh < start.rh);
});

test('The 1,000 ft prediction and two different temperature matches agree with the lesson', () => {
  let ground = sample(1, 1).v,
    question = sample(2, 1).v,
    base = sample(4, 1).v,
    cloud = sample(5, 1).v,
    top = sample(6, 1).v;
  close(question.z, 1000);
  close(ground.t - question.t, 3);
  close(ground.a - question.a, 2.5);
  close(question.gap, 2.3);
  close(base.t, base.d);
  close(base.rh, 100);
  assert.ok(base.gap > 1);
  assert.ok(cloud.cond > 0 && cloud.vap > cloud.cond);
  assert.equal(((base.t - cloud.t) / 2).toFixed(1), '1.5');
  close(top.z, profile.stop);
  close(top.gap, 0);
});

test('Scrubbing between adjacent scenes preserves temperature, humidity and water budget', () => {
  for (let i = 1; i < steps.length; i++) {
    for (const k of ['z', 't', 'a', 'd', 'rh', 'gap', 'cond', 'vap']) {
      close(sample(i - 1, 1).v[k], sample(i, 0).v[k]);
    }
    for (let f = 0; f <= 100; f++) {
      const { v } = sample(i, f / 100);
      assert.ok(v.z >= 0 && v.z <= profile.end && v.t >= v.d);
      if (v.z < profile.base) close(v.cond, 0);
      close(v.cond + v.vap, profile.data[0].vap);
    }
  }
});
