const fs = require('node:fs'),
  path = require('node:path');
process.chdir(path.join(__dirname, '..'));
const read = (p) => fs.readFileSync(p, 'utf8'),
  encode = (p) => fs.readFileSync(p).toString('base64');
const scripts = ['physics', 'valley', 'clouds', 'visual', 'app', 'guide', 'particles', 'growth', 'intro', 'boot'];
const code = scripts.map((k) => read('src/' + k + '.js')).join('\n');
new Function(code);
let page = read('src/main.html')
  .replace('/*INTRO*/', () => read('src/intro.css'))
  .replace('FONT', () => encode('assets/inter/inter-latin-wght-normal.woff2'))
  .replace('IMAGES', () =>
    JSON.stringify(
      Array.from(
        { length: 72 },
        (_, i) =>
          'data:image/webp;base64,' +
          encode('assets/volume/' + (i < 54 ? 6 * (i + 1) : 324 + 2 * (i - 53)) + '.webp'),
      ),
    ),
  )
  .replace('/*CODE*/', () => code);
fs.writeFileSync('index.html', page + '\n<!-- ' + read('assets/inter/LICENSE') + ' -->');
