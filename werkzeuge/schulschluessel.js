// Schlüsseldatei für den Schulserver erzeugen (41.6, siehe schutz.js).
//   node werkzeuge/schulschluessel.js > schluessel.json                 neuer Schlüssel
//   node werkzeuge/schulschluessel.js alte-schluessel.json > neu.json   Schlüssel wechseln, alte bleiben gültig
// Die Datei kommt auf den Schulserver (Standard: https://inf-rg.de/webbj/schluessel.json), nicht ins Repository.
// Damit WebBJ sie von GitHub Pages aus lesen darf, braucht der Ordner auf dem Server eine .htaccess mit:
//   Header set Access-Control-Allow-Origin "*"
//   Header set Cache-Control "no-store"
const fs = require('fs');
const S = require('../schutz.js');
const old = process.argv[2] ? S.parseKeyFile(fs.readFileSync(process.argv[2], 'utf8')) : [];
const keys = [S.generateKey(), ...old];
process.stdout.write(JSON.stringify(S.keyFile(keys), null, 2) + '\n');
(async () => process.stderr.write(`Neuer Schlüssel, Fingerabdruck ${await S.fingerprint(keys[0])}${old.length ? `; ${old.length} frühere bleiben gültig` : ''}.\n`))();
