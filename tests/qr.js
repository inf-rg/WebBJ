// Test des QR-Code-Erzeugers (Punkt 34.5): erzeugt Codes in allen Fehlerkorrekturstufen und Größen
// bis Version 40 und liest sie mit dem unabhängigen Decoder jsQR wieder ein.
//   node tests/qr.js   (braucht das npm-Paket jsqr)
require('../qr.js'); let jsQR; try { jsQR = require('jsqr'); } catch (e) { console.log('Das npm-Paket jsqr fehlt – Test übersprungen (npm i jsqr).'); process.exit(0); } const Q = globalThis.WBQR;
let bad = 0, n = 0;
function test(text, opts) {
  const q = Q.encode(text, opts); if (!q) { console.log('null', text.length); bad++; return; }
  const s = 3, b = 4, W = (q.size + 2 * b) * s; const px = new Uint8ClampedArray(W * W * 4).fill(255);
  for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.get(x, y)) for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const i = (((y + b) * s + dy) * W + (x + b) * s + dx) * 4; px[i] = px[i + 1] = px[i + 2] = 0; }
  const r = jsQR(px, W, W); n++;
  const ok = r && r.data === text; if (!ok) { bad++; console.log('FAIL v' + q.version, q.ecl, 'mask', q.mask, text.length, r && r.data.slice(0, 20)); }
}
const rnd = (len) => { let s = ''; const A = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_.~'; for (let i = 0; i < len; i++) s += A[(i * 7919 + len * 31) % A.length]; return s; };
for (const e of ['L', 'M', 'Q', 'H']) for (const len of [1, 10, 17, 30, 60, 100, 150, 200, 300, 500, 700, 1000, 1300, 1600, 2000, 2300]) { const q = Q.encode(rnd(len), { ecl: e }); if (q) test(rnd(len), { ecl: e }); }
for (let m = 0; m < 8; m++) test('https://example.org/WebBJ/#p=' + rnd(200), { ecl: 'M', mask: m });
test('Grüße ÄÖÜ ß €', {}); test(rnd(2953), { ecl: 'L' });
console.log(`Kapazität L: ${Q.capacity('L')} Byte, M: ${Q.capacity('M')} Byte`); console.log(bad ? `${bad} von ${n} QR-Codes falsch.` : `Alle ${n} QR-Codes richtig eingelesen.`); process.exit(bad ? 1 : 0);
