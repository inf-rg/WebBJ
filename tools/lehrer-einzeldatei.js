// Baut die Lehrerversion als einzelne HTML-Datei (44.1): alle Skripte eingebettet, nichts wird
// nachgeladen. Die Datei läuft per Doppelklick ohne Internet.
//   node tools/lehrer-einzeldatei.js [Zieldatei]   (Standard: lehrer-einzeldatei.html)
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..');
const out = process.argv[2] || path.join(dir, 'lehrer-einzeldatei.html');
let html = fs.readFileSync(path.join(dir, 'lehrer.html'), 'utf8');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => {
  const code = fs.readFileSync(path.join(dir, src), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script>/* ${src} */\n${code}\n</script>`;
});
if (/<script src=|<link [^>]*href="(?!data:)/.test(html)) throw new Error('Es wird noch etwas nachgeladen.');
fs.writeFileSync(out, html);
console.log(`${out} (${Math.round(html.length / 1024)} KB)`);
