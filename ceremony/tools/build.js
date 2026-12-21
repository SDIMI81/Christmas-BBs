// Optional: inlines index.html and src/ into one self-contained file, dist/single-file.html
// (handy for previews that only take one file). The site itself uses index.html directly.
// Usage: node tools/build.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet" href="(src\/[\w.-]+\.css)">/g, (m, f) =>
  '<style>\n' + fs.readFileSync(path.join(root, f), 'utf8') + '</style>');
html = html.replace(/<script src="(src\/[\w.-]+\.js)"><\/script>/g, (m, f) =>
  '<script>\n' + fs.readFileSync(path.join(root, f), 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'single-file.html'), html);
console.log('dist/single-file.html', (html.length / 1024).toFixed(1) + ' KB');
