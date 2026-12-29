// One fixed camera and light direction through the entire ascent. Each image
// integrates a new 3D density field (scripts/volume.cpp), anchored at cloud base.
const volumes = assets.map((src) => Object.assign(new Image(), { src }));
const composites = new WeakMap();
function drawVolume(c, slot, age, x, bottom, unit, opacity = 1) {
  const { frame, mix } = volumeFrames(age);
  let cache = composites.get(c);
  if (!cache) composites.set(c, (cache = []));
  const layer = (cache[slot] ??= document.createElement('canvas'));
  const a = volumes[frame],
    b = volumes[frame + 1] || a;
  if (!a.naturalWidth || !b.naturalWidth) return;
  // Interpolate in premultiplied colour on transparent canvas to avoid
  // double edges or seeing through the opaque core between samples.
  if (layer.age !== age) {
    if (layer.width !== b.width) layer.width = b.width;
    if (layer.height !== b.height) layer.height = b.height;
    const ctx = layer.getContext('2d');
    ctx.clearRect(0, 0, layer.width, layer.height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - mix;
    ctx.drawImage(a, 0, b.height - a.height);
    ctx.globalAlpha = mix;
    ctx.drawImage(b, 0, 0);
    layer.age = age;
  }
  c.save();
  c.globalAlpha = opacity;
  c.translate(x, bottom);
  c.scale(unit / 1.55, unit / 1.55);
  c.drawImage(layer, -605, 22 - layer.height);
  c.restore();
}
function shower(c, x, y, ground, unit, intensity, time) {
  const span = unit * 220;
  c.save();
  // A soft footprint over the valley connects the rain shaft to the ground.
  const shade = c.createRadialGradient(x, ground, 0, x, ground, span * 1.8);
  shade.addColorStop(0, '#0c203e91');
  shade.addColorStop(0.58, '#14294552');
  shade.addColorStop(1, '#1e334500');
  c.fillStyle = shade;
  c.globalAlpha = intensity;
  c.fillRect(x - span * 1.8, y, span * 3.6, H - y);
  c.translate(x, y);
  c.transform(1, 0, -0.26, 1, 0, 0);
  const curtain = c.createLinearGradient(-span, 0, span, 0);
  ['#16283900', '#13293e5c', '#17283eaf', '#12253bc9', '#17294295', '#19324934', '#22374e00'].forEach(
    (color, i) => curtain.addColorStop(i / 6, color),
  );
  c.fillStyle = curtain;
  c.fillRect(-span, -2, span * 2, ground - y + 2);
  seed = 23;
  for (let i = 0; i < 210; i++) {
    const u = (random() + random() - 1) * span,
      v = ((random() + time * (0.8 + random() * 0.45)) % 1) * (ground - y);
    line(c, u, v, u, Math.min(v + 5, ground - y), '#b2d1ec4a', 0.85);
  }
  c.restore();
}
function clouds(c, v, time) {
  if (!model.cloud || v.z < model.base || model.base > limit) return;
  const bottom = sY(model.base),
    drift = Math.sin(time * 0.19) * W * 0.008;
  const { age, unit, opacity } = cloudStage(model, v.z, sY);
  const x = orbX + drift * 0.32;
  if (model.forced) {
    const banks = Math.ceil(W / (unit * 840));
    for (let i = -banks; i <= banks; i++) {
      const variant = Math.abs(i) % 3;
      drawVolume(c, variant, age * (1 - 0.06 * variant), x + i * unit * 420, bottom, unit, opacity);
    }
    return;
  }
  const rain = model.deep ? clamp((v.z - model.base - 12500) / 11000) : 0;
  if (rain > 0) shower(c, x, bottom, skyBottom, unit, rain, time);
  if (W > 550) {
    // Smaller, more distant cells stop growing well below the main tower.
    const size = Math.min(unit * 0.7, 0.55, W / 2000);
    drawVolume(c, 1, Math.min(age * 0.79, 107), W * 0.045 + drift, bottom, size, opacity * 0.86);
    drawVolume(c, 2, Math.min(age * 0.45, 63), W * 0.94 + drift, bottom, size * 0.9, opacity * 0.78);
  }
  drawVolume(c, 0, age, x, bottom, unit, opacity);
}
