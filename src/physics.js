const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const es = (t) => 6.112 * Math.exp((17.62 * t) / (243.12 + t));
const dew = (e) => (243.12 * Math.log(e / 6.112)) / (17.62 - Math.log(e / 6.112));
const ratio = (e, p) => (0.622 * e) / (p - e);
const DRY = 3,
  STANDARD = 1.98;
function moistRate(t, p) {
  let K = t + 273.15,
    L = 2.501e6 - 2350 * t,
    r = ratio(es(t), p);
  return (DRY * (1 + (L * r) / (287.05 * K))) / (1 + (L * L * 0.622 * r) / (1005 * 287.05 * K * K));
}
const levels = [10000, 20000, 40000],
  step = 20,
  topZ = 40000;
const days = [
  ['Blue skies', 'sun', 21, 38, 2.8, 2.5, 1.55, 0, 1.6, 6400, 1015],
  ['Fair weather', 'fair', 21, 70, 2.8, 2.5, 1.55, 0, 1.6, 6400, 1015],
  ['Trapped cloud', 'layers', 16, 88, 0.9, 1.75, 1.6, 3100, 4, 3100, 1022],
  ['Hidden instability', 'lock', 24, 73, 1.5, 2.55, 2.35, 0, 3, 1900, 1008],
  ['Thunderstorm', 'storm', 27, 78, 3.2, 2.75, 1.85, 900, 0, 4500, 1004],
];
const keys = ['temp', 'rh', 'heat', 'low', 'high', 'lift', 'cap', 'base', 'press'];
function preset(i) {
  return Object.fromEntries(keys.map((k, j) => [k, days[i][j + 2]]));
}
function ambient(s, z) {
  let a = Math.min(z, 36000);
  return (
    Math.max(
      -78,
      s.temp -
        (s.low * Math.min(3500, a)) / 1000 -
        (s.high * Math.max(0, a - 3500)) / 1000 +
        s.cap * clamp((a - s.base) / 1000),
    ) +
    0.0002 * Math.max(z - 36000, 0)
  );
}
function calculate(s) {
  let t0 = s.temp + s.heat,
    p0 = s.press,
    e0 = (es(s.temp) * s.rh) / 100,
    r0 = ratio(e0, p0);
  let data = [],
    p = p0,
    t = t0,
    sat = e0 >= es(t0) - 1e-8,
    base = sat ? 0 : null,
    stop = null,
    free = null,
    freeze = null;
  for (let z = 0; z <= topZ; z += step) {
    let a = ambient(s, z),
      dryT;
    if (z) {
      let prev = data.at(-1),
        dg = 9.80665 * 0.3048 * step;
      p *= Math.exp(-dg / (287.05 * (273.15 + 0.5 * (prev.a + a))));
      dryT = t0 - (DRY * z) / 1000;
      let newSat = (e0 * p) / p0 >= es(dryT);
      let startP = prev.p;
      if (!sat && newSat) {
        let u = (prev.t - prev.d) / (prev.t - prev.d + dew((e0 * p) / p0) - dryT);
        base = z - step + step * u;
        sat = true;
        startP = prev.p * (p / prev.p) ** u;
        t = t0 - (DRY * base) / 1000;
      }
      if (!sat) t = dryT;
      else {
        // Integrate the saturated lapse rate over the part of this step above cloud base.
        t -= (moistRate(t, startP) * Math.min(step, z - base)) / 1000;
      }
      if (freeze === null && prev.a > 0 && a <= 0) freeze = z - step + (step * prev.a) / (prev.a - a);
    } else dryT = t0;
    let e = sat ? es(t) : (e0 * p) / p0,
      d = sat ? t : dew(e),
      r = ratio(e, p),
      gap = t - a;
    let point = {
      z,
      p,
      t,
      a,
      d,
      dryT,
      gap,
      e,
      rh: (100 * e) / es(t),
      vap: r * 1000,
      cond: Math.max(0, (r0 - r) * 1000),
    };
    data.push(point);
    if (z >= s.lift && stop === null && gap <= 1e-7) {
      let prev = data.at(-2);
      stop = z === s.lift ? z : z - step + step * clamp(prev.gap / (prev.gap - gap));
    }
    if (stop !== null && z > stop + 100 && gap > 0.05 && free === null) free = z;
  }
  function at(z) {
    z = clamp(z, 0, topZ);
    let k = Math.min(data.length - 2, Math.floor(z / step)),
      b = data[k],
      c = data[k + 1],
      f = (z - b.z) / step,
      out = {};
    for (let key in b) out[key] = b[key] + (c[key] - b[key]) * f;
    out.z = z;
    if (base !== null && z >= base) {
      if (b.z < base) {
        out.t =
          t0 - (DRY * base) / 1000 - (moistRate(t0 - (DRY * base) / 1000, out.p) * (z - base)) / 1000;
      }
      out.d = out.t;
      out.rh = 100;
      out.e = es(out.t);
      out.vap = Math.min(r0, ratio(out.e, out.p)) * 1000;
      out.cond = Math.max(0, r0 * 1000 - out.vap);
    } else {
      out.t = out.dryT;
      out.e = (e0 * out.p) / p0;
      out.d = Math.min(out.t, dew(out.e));
      out.rh = Math.min(100, (100 * out.e) / es(out.t));
      out.cond = 0;
      out.vap = r0 * 1000;
    }
    out.gap = out.t - out.a;
    return out;
  }
  let end = stop ?? topZ,
    cloud = base !== null && end > base + 1,
    depth = cloud ? end - base : 0;
  let deep = depth >= 16000 && at(end).t <= -20,
    forced = cloud && end <= s.lift + 0.1;
  let kind = !cloud
    ? 'Clear sky'
    : deep
      ? 'Thunderstorm potential'
      : depth > 7800
        ? 'Towering cumulus'
        : forced
          ? 'Layer cloud'
          : depth < 700
            ? 'Cloud wisps'
            : 'Cumulus';
  let max = levels.find((h) => end < h * 0.94) || topZ;
  return { s, data, at, base, end, stop, cloud, deep, forced, depth, kind, freeze, free, max };
}

function compareProfiles() {
  const fair = preset(1);
  return [calculate(fair), calculate({ ...fair, high: 2.15 })];
}

function stability(v, profile = model) {
  // Compare a small upward displacement starting at the local ambient temperature.
  let env = (ambient(profile.s, v.z) - ambient(profile.s, v.z + 1)) * 1000;
  let dry = DRY,
    moist = moistRate(v.a, v.p);
  let label =
    env < 0
      ? 'Inversion'
      : env > dry + 0.02
        ? 'Unstable'
        : Math.abs(env - dry) < 0.02
          ? 'Dry neutral'
          : env > moist + 0.02
            ? 'Conditionally unstable'
            : env < moist - 0.02
              ? 'Stable'
              : 'Moist neutral';
  const saturated = profile.base !== null && v.z >= profile.base;
  const parcel = saturated ? moistRate(v.t, v.p) : DRY;
  const change = env - parcel;
  return { label, dry, moist, env, parcel, change };
}

// Illustration only. Reserve the final 36 units of growth for sideways
// outflow near a high, modelled equilibrium level. A view limit is not a lid.
function cloudStage(profile, altitude, Y) {
  if (!profile.cloud || altitude < profile.base) return { age: 6, unit: 0, opacity: 0, anvil: false };
  const extent = Y(profile.base) - Y(profile.end);
  const mature = profile.deep && profile.stop !== null && profile.end >= 33500 && profile.depth >= 26500;
  // Keep the same cloud shape when changing the height scale.
  const depth = profile.depth;
  const size = profile.forced ? depth / 38 : Math.min(depth / 24, 120 + depth / 100, 240 + depth / 350);
  const finalAge = mature ? 360 : clamp(size, 6, 324);
  const age = finalAge * clamp((altitude - profile.base) / profile.depth);
  return {
    age: Math.max(6, age),
    unit: Math.max(0.12, extent / finalAge),
    opacity: 0.34 + 0.66 * clamp(age / 18),
    anvil: age > 324,
  };
}
function volumeFrames(age) {
  age = clamp(age, 6, 360);
  const index = age <= 324 ? age / 6 - 1 : 53 + (age - 324) / 2;
  const frame = Math.floor(index);
  return { frame, mix: index - frame };
}
