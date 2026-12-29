const fs = require('node:fs'),
  path = require('node:path');
process.chdir(path.join(__dirname, '..'));
const read = (p) => fs.readFileSync(p, 'utf8'),
  encode = (p) => fs.readFileSync(p).toString('base64');
const scripts = ['physics', 'valley', 'visual', 'app', 'guide', 'particles', 'growth', 'boot'];
const code = scripts.map((k) => read('src/' + k + '.js')).join('\n');
new Function(code);
let page = read('src/main.html')
  .replace('FONT', () => encode('assets/inter/inter-latin-wght-normal.woff2'))
  .replace('IMAGES', () =>
    JSON.stringify(
      [0, 1, 2, 3, 4, 5].map((i) => 'data:image/png;base64,' + encode('assets/clouds/' + i + '.png')),
    ),
  )
  .replace('/*CODE*/', () => code);
fs.writeFileSync('index.html', page + '\n<!-- ' + read('assets/inter/LICENSE') + ' -->');
