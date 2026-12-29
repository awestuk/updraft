// Bake evolving cloud volumes for the offline simulator. See README for build instructions.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
#include <string>
#include <vector>
#include <webp/encode.h>
using namespace std;
float sat(float a) { return clamp(a, 0.f, 1.f); }
float smooth(float a) {
  a = sat(a);
  return a * a * (3 - 2 * a);
}
float mix(float a, float b, float f) { return a + (b - a) * f; }
float sq(float a) { return a * a; }
mt19937 rng(1559);
float rnd() { return float(rng()) / float(rng.max()); }
float grid[128 * 128 * 128];
float n(int x, int y, int z) { return grid[(x & 127) + ((y & 127) << 7) + ((z & 127) << 14)]; }
float noise(float x, float y, float z) {
  int i = floor(x), j = floor(y), k = floor(z);
  x = smooth(x - i);
  y = smooth(y - j);
  z = smooth(z - k);
  auto t = [&](int h) {
    return mix(mix(n(i, j, h), n(i + 1, j, h), x), mix(n(i, j + 1, h), n(i + 1, j + 1, h), x), y);
  };
  return mix(t(k), t(k + 1), z);
}
struct Cell {
  float x, y, z, a, b, c;
};
vector<Cell> cells;
float height, storm, fan;
void cell(float x, float y, float z, float a, float b, float c, int count) {
  if (min(a, b) < .05) {
    rng.discard(3 * count);
    return;
  }
  cells.push_back({x, y, z, a, b, c});
  // Turrets form on the upper surface and on the near face.
  for (int i = 0; i < count; i++) {
    float angle = rnd() * 6.283f, lat = rnd() * 2.55f - .7f, size = .17f + .32f * rnd();
    float u = cos(angle) * cos(lat), v = sin(lat), w = sin(angle) * cos(lat);
    float r = .92f - .38f * size;
    cells.push_back({x + a * r * u, y + b * r * v, z + c * r * w, a * size, b * size, c * size});
  }
}
void build() {
  // Low, broad condensation band. Each successive updraught has its own onset and reach.
  for (int i = 0; i < 23; i++) {
    float x = (i - 11) * 23 + 15 * rnd(), z = 90 * rnd() - 45;
    float t = sat((height - abs(x) * .19f + 16 * rnd() + 4) / 65);
    float r = (36 + 42 * rnd()) * (.27f + .73f * t);
    float h = min(height * .52f, (15 + 29 * rnd() + storm * 13) * t);
    cell(x, 0, z, r, h, r * .79f, 8);
  }
  auto plume = [](float x, float z, float start, float reach, float radius, float drift) {
    float rise = height * (.47f + .53f * reach / 360);
    float top = max(0.f, min(rise - start, reach - start));
    for (float i = 0; i < reach - start; i += radius * .66f) {
      float r = radius * (.75f + .28f * rnd()),
            xx = x + (rnd() - .5f) * r * .68f + drift * i / reach;
      float zz = z + (rnd() - .5f) * r * .64f;
      float amount = sat((top - i) / (r * 1.7f));
      float h = r * amount;
      cell(xx, start + i + h * .71f, zz, r * sqrt(amount), h, .91f * r * sqrt(amount), 21);
    }
  };
  plume(-20, -22, 0, 360, 84, 30);
  plume(50, 22, 8, 270, 61, -31);
  plume(-92, 19, 22, 215, 54, -25);
  plume(-55, 58, 4, 147, 48, 17);
  plume(132, -33, 16, 110, 60, 31);
  plume(-154, -24, 8, 91, 46, -30);
  plume(14, 83, 22, 94, 35, -10);
  plume(100, 36, 67, 175, 31, 6);
  if (fan > 0) {
    // Divergent flow, with a longer downwind edge and a dense shelf near the updraught.
    for (int i = 0; i < 29; i++) {
      float f = i / 28.f, x = (-286 + 805 * f) * fan;
      float r = 1 - abs(f - .38f) * 1.33f;
      float h = fan * (10 + 36 * r + 7 * rnd());
      cell(x, height - 13 - h + 8 * rnd() + .000034f * x * x, rnd() * 74 - 37,
           (41 + 41 * rnd()) * fan, h, (54 + 57 * rnd()) * fan, 5);
    }
  }
}
constexpr float scale = 1.55f, dz = 2;
int main(int argc, char **argv) {
  if (argc != 2)
    return 1;
  height = atoi(argv[1]);
  if (height < 6 || height > 360 || to_string(int(height)) != argv[1])
    return 1;
  storm = smooth((height - 137) / 165);
  fan = smooth((height - 324) / 36);
  for (auto &v : grid)
    v = rnd() * 2 - 1;
  build();
  int origin = round(390 * scale), ground = round((height + 22) * scale);
  int W = origin + round((390 + fan * 230) * scale), H = ground + 22, Z = 172;
  vector<float> density(W * H * Z, -100);
  auto line = [&](int y, int z) { return &density[(y * Z + z) * W]; };
  // Rasterise overlapping ellipsoids in a common, fixed coordinate system.
  for (auto b : cells) {
    float q = min({b.a, b.b, b.c}), extent = sqrt(1 + min(36.f / q, 2.f));
    int l = max(0, int(origin + (b.x - b.a * extent) * scale)),
        r = min(W, int(origin + (b.x + b.a * extent) * scale) + 1);
    for (int y = max(0, int(ground - (b.y + b.b * extent) * scale));
         y < min(H, int(ground - (b.y - b.b * extent) * scale) + 1); y++) {
      float f = 1 - sq(((ground - y) / scale - b.y) / b.b);
      for (int z = max(0, int(Z / 2 + (b.z - b.c * extent) / dz));
           z < min(Z, int(Z / 2 + (b.z + b.c * extent) / dz) + 1); z++) {
        float g = f - sq(((z - Z / 2) * dz - b.z) / b.c);
        if (g * q < -36)
          continue;
        auto row = line(y, z);
        for (int x = l; x < r; x++)
          row[x] = max(row[x], (g - sq(((x - origin) / scale - b.x) / b.a)) * q * .5f);
      }
    }
  }
  vector<unsigned char> rgba(W * H * 4);
  vector<float> sun(W * Z, 1), next(W * Z, 1);
  for (int y = 0; y < H; y++) {
    float h = (ground - y) / scale, upper = smooth((h - 265) / 75) * fan;
    for (int z = 0; z < Z; z++) {
      auto row = line(y, z);
      float w = (z - Z / 2) * dz;
      for (int x = 0; x < W; x++) {
        float d = row[x];
        if (d < -18) {
          row[x] = 0;
          continue;
        }
        float u = (x - origin) / scale;
        float a = u / (25 + smooth((h - 265) / 75) * 42), b = h / 22, c = w / 24;
        float f = noise(a, b, c) + .56f * noise(b * 2.12f, 2.1f * c, 2.09f * a) +
                  .32f * noise(c * 4.3f, a * 4.5f, b * 4.6f) + .19f * noise(9 * a, 9 * b, 9 * c) +
                  .12f * noise(b * 18, c * 18, a * 18) + .075f * noise(36 * c, 36 * a, 36 * b);
        float bottom = h + 2.8f * f + 2 * noise(u * .03f, 2, w * .03f);
        d = min({d + 10 * f, bottom, height - h + f * 6});
        row[x] = sat(d * .16f) * (.65f + .32f * f) * (1 - upper * .4f);
      }
    }
    // Propagate sunlight through the volume from above right. Diffusion softens distant shadows.
    for (int z = 0; z < Z; z++) {
      auto row = line(y, z);
      for (int x = 0; x < W; x++) {
        int k = z * W + x;
        float light = x >= W - 2 || z == Z - 1 ? 1.f
                                               : .49f * sun[k + 1] + .24f * sun[k] +
                                                     .16f * sun[k + 1 + W] + .11f * sun[k + 2];
        float rho = row[x];
        next[k] = light * (1 - .082f * rho);
      }
    }
    // Front-to-back integration of the lit droplets along each camera ray.
    for (int x = 0; x < W; x++) {
      float alpha = 0, value = 0;
      for (int z = Z - 1; z >= 0; z--) {
        float v = line(y, z)[x];
        if (!v)
          continue;
        float light = next[z * W + x], rho = v;
        float amount = (1 - alpha) * sat(.29f * rho);
        value += amount * light;
        alpha += amount;
        if (alpha > .997f)
          break;
      }
      if (alpha < .003f)
        continue;
      float alt = sat(h / height), shade = 1 - exp(-max(0.f, h) * .038f);
      float l = sat(.90f * sqrt(value / alpha) + .105f * alt + .11f * shade - .04f -
                    storm * .145f * (1 - alt));
      float dark = storm * (1 - .47f * alt);
      l *= 1 - storm * .30f * exp(-max(0.f, h) * .027f);
      auto pixel = &rgba[(y * W + x) * 4];
      pixel[0] = min(255.f, mix(110 - 73 * dark, 278, l));
      pixel[1] = min(255.f, mix(133 - 77 * dark, 273, l));
      pixel[2] = min(255.f, mix(164 - 82 * dark, 262, l));
      pixel[3] = 255 * alpha;
    }
    sun.swap(next);
  }
  unsigned char *data;
  auto size = WebPEncodeRGBA(rgba.data(), W, H, W * 4, 86, &data);
  auto file = fopen(("assets/volume/" + string(argv[1]) + ".webp").c_str(), "wb");
  if (!file || !size)
    return 1;
  bool success = fwrite(data, 1, size, file) == size;
  WebPFree(data);
  return fclose(file) || !success;
}
