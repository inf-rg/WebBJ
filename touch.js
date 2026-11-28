/* Java-Werkbank – Bedienung per Finger (Stufe F: Schüler-iPads)
   Reine Hilfsfunktionen ohne DOM-Zugriff (unter Node testbar):
   - Bedienmodus aus Einstellung, URL-Parameter und Geräte-Fähigkeiten bestimmen
   - „Intelligente Interpunktion“ der iPad-Tastatur zurückverwandeln */
(function (global) {
'use strict';

// Fähigkeiten statt Gerätename: iPadOS meldet sich in Safari als Mac, der User-Agent taugt nicht.
// env = { coarse: (pointer: coarse), hoverNone: (hover: none), maxTouch: navigator.maxTouchPoints }
function detect(env) {
  if (!env) return 'maus';
  if (env.coarse) return 'touch';                       // Hauptbedienung ist der Finger
  if (env.hoverNone && (env.maxTouch || 0) > 1) return 'touch';
  return 'maus';                                        // Maus, Trackpad (auch iPad mit Trackpad) oder Touch-Laptop
}
const norm = (v) => {
  v = String(v || '').toLowerCase();
  if (['touch', 'tablet', 'finger', 'ipad'].includes(v)) return 'touch';
  if (['maus', 'mouse', 'desktop', 'tastatur'].includes(v)) return 'maus';
  if (['auto', 'automatisch'].includes(v)) return 'auto';
  return null;
};
// ?bedienung=touch bzw. ?bedienung=maus (für Lehrer-Links)
function urlMode(search) {
  const m = /[?&]bedienung=([^&#]*)/i.exec(search || '');
  const v = m ? norm(decodeURIComponent(m[1])) : null;
  return v === 'auto' ? null : v;
}
// Reihenfolge: URL-Parameter (für diese Sitzung) → feste Einstellung → automatische Erkennung
function resolve(setting, url, env) {
  if (url) return url;
  const s = norm(setting);
  if (s === 'touch' || s === 'maus') return s;
  return detect(env);
}

// iPadOS ersetzt beim Tippen " durch „ “ ”, ' durch ‚ ‘ ’, -- durch — und ... durch …
const SMART = { '“': '"', '”': '"', '„': '"', '‟': '"', '‘': "'", '’': "'", '‚': "'", '‛': "'", '—': '--', '–': '-', '…': '...' };
const SMART_RE = /[“”„‟‘’‚‛—–…]/g;
function hasSmart(text) { SMART_RE.lastIndex = 0; return SMART_RE.test(String(text || '')); }
function normalize(text) {
  const t = String(text || ''); let changed = false;
  const out = t.replace(SMART_RE, (c) => { changed = true; return SMART[c]; });
  return { text: out, changed };
}

global.WBTouch = { detect, urlMode, resolve, normalize, hasSmart, SMART };
})(typeof window !== 'undefined' ? window : globalThis);
