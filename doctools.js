/* Java-Werkbank – Dokumentationsansicht (wie „Dokumentation“ im BlueJ-Editor)
   Erzeugt aus dem Quelltext einer Klasse und ihren Javadoc-Kommentaren eine Übersicht.
   Reine Funktionen ohne DOM, damit sie auch unter Node getestet werden können. */
(function (global) {
'use strict';
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SAFE_TAGS = /&lt;(\/?)(p|b|i|em|strong|code|br|ul|ol|li|pre|tt|u)\s*\/?&gt;/gi;

// Javadoc-Kommentar zerlegen: Beschreibung und Tags (@param, @return, @author …)
function parseDoc(raw) {
  const r = { text: '', params: [], ret: '', throws: [], author: [], version: '', see: [], since: '', deprecated: null };
  if (!raw) return r;
  const body = raw.replace(/^\/\*\*/, '').replace(/\*\/$/, '').split('\n').map(l => l.replace(/^\s*\*( ?)/, '')).join('\n');
  // Tags stehen normalerweise am Zeilenanfang; in einzeiligen Kommentaren auch mitten in der Zeile
  const parts = body.split(/(?:^|\s)(?=@(?:param|returns?|throws|exception|author|version|see|since|deprecated)\b)/);
  const first = parts.shift();
  const startsWithTag = /^\s*@[a-zA-Z]+/.test(first);
  if (startsWithTag) parts.unshift(first.trim()); else r.text = first.trim();
  for (const p of parts) {
    const m = /^@([a-zA-Z]+)\s*([\s\S]*)$/.exec(p.trim()); if (!m) continue;
    const tag = m[1], rest = m[2].trim();
    const two = /^(\S+)\s*([\s\S]*)$/.exec(rest) || ['', rest, ''];
    if (tag === 'param') r.params.push({ name: two[1].replace(/^<|>$/g, ''), text: two[2].trim() });
    else if (tag === 'return' || tag === 'returns') r.ret = rest;
    else if (tag === 'throws' || tag === 'exception') r.throws.push({ name: two[1], text: two[2].trim() });
    else if (tag === 'author') r.author.push(rest);
    else if (tag === 'version') r.version = rest;
    else if (tag === 'see') r.see.push(rest);
    else if (tag === 'since') r.since = rest;
    else if (tag === 'deprecated') r.deprecated = rest;
  }
  return r;
}
// Javadoc-Text nach HTML: escapen, einfache HTML-Tags und {@code …}/{@link …} erlauben
function docHtml(t) {
  if (!t) return '';
  let h = esc(t).replace(SAFE_TAGS, (m, sl, tag) => `<${sl}${tag.toLowerCase() === 'tt' ? 'code' : tag.toLowerCase()}>`);
  h = h.replace(/\{@(code|literal)\s+([^}]*)\}/g, (m, k, x) => k === 'code' ? `<code>${x}</code>` : x)
       .replace(/\{@(link|linkplain)\s+([^}\s]+)(?:\s+([^}]*))?\}/g, (m, k, ref, label) => `<code>${label || ref.replace(/^#/, '').replace('#', '.')}</code>`);
  h = h.replace(/\n\s*\n/g, '</p><p>');
  return '<p>' + h + '</p>';
}
// Erster Satz für die Übersichtstabelle (wie javadoc)
function firstSentence(t) {
  if (!t) return '';
  const flat = t.replace(/\s+/g, ' ').trim();
  const m = /^([\s\S]*?[.!?])(\s|$)/.exec(flat);
  return m ? m[1] : flat;
}

function build(code, deps, opts = {}) {
  const { Parser, typeStr } = deps;
  let decls;
  try { decls = new Parser(code).parseUnit(); }
  catch (e) { return { ok: false, error: e.message, line: e.line || 0 }; }
  if (!decls.length) return { ok: false, error: 'Im Quelltext wurde keine Klasse gefunden.', line: 0 };
  const showAll = !!opts.all;
  const visible = (x) => showAll || x.vis === 'public' || x.vis === 'protected';
  const top = decls[0];
  const ts = (t) => typeStr(t);
  const sig = (m) => `${m.name}(${m.params.map(p => ts(p.type) + ' ' + p.name).join(', ')})`;
  const modsOf = (x) => { const o = []; for (const k of ['public', 'protected', 'private', 'abstract', 'static', 'final', 'default']) if (x.mods && x.mods.has(k)) o.push(k); return o; };
  const member = (x, kind) => {
    const d = parseDoc(x.doc);
    return { kind, name: x.name, line: x.line, vis: x.vis, mods: modsOf(x), type: kind === 'field' ? ts(x.type) : kind === 'method' ? ts(x.ret) : '',
      sig: kind === 'field' ? x.name : sig(x), params: kind === 'field' ? [] : x.params.map(p => ({ name: p.name, type: ts(p.type) })),
      throws: (x.throws || []).map(t => (typeof t === 'string' ? t : ts(t))), doc: d, documented: !!x.doc, static: !!x.static };
  };
  const model = (c) => ({
    name: c.name, kind: c.record ? 'record' : c.kind, mods: modsOf(c), line: c.line,
    typeParams: c.typeParams || [], superName: c.superName, interfaces: c.interfaces || [],
    doc: parseDoc(c.doc), documented: !!c.doc,
    enumConsts: (c.enumConsts || []).map(e => ({ name: e.name, doc: parseDoc(e.doc), line: e.line })),
    fields: c.fields.filter(f => visible(f) && !(c.record && f.vis === 'private')).map(f => member(f, 'field')),
    record: c.record ? c.record.map(p => ({ name: p.name, type: ts(p.type) })) : null,
    ctors: c.ctors.filter(k => !k.compact && visible(k)).map(k => member(k, 'ctor')),
    methods: c.methods.filter(visible).map(m => member(m, 'method')),
  });
  const main = model(top);
  main.pkg = top.pkgName || '';
  main.nested = decls.slice(1).filter(d => d.nestKind === 'member' && d.$outerDecl === top && visible({ vis: d.mods.has('public') ? 'public' : d.mods.has('protected') ? 'protected' : d.mods.has('private') ? 'private' : 'package' })).map(model);
  // Undokumentierte öffentliche Elemente zählen (Hinweis für Schülerinnen und Schüler)
  const all = [...main.ctors, ...main.methods];
  main.undocumented = all.filter(m => !m.documented).map(m => m.sig);
  return { ok: true, cls: main };
}

function html(res, opts = {}) {
  if (!res.ok) return `<div class="doc-err"><p><b>Die Dokumentation kann nicht erzeugt werden.</b></p><p>${esc(res.error)}${res.line ? ` (Zeile ${res.line})` : ''}</p><p>Behebe zuerst den Fehler im Quelltext.</p></div>`;
  const c = res.cls; const out = [];
  const kindWord = { class: 'Klasse', interface: 'Interface', enum: 'Aufzählung (enum)', record: 'Record' }[c.kind] || 'Klasse';
  const head = (x) => `${x.mods.join(' ')} ${x.kind === 'record' ? 'record' : x.kind} ${esc(x.name)}${x.typeParams.length ? esc('<' + x.typeParams.join(', ') + '>') : ''}${x.record ? '(' + x.record.map(p => esc(p.type + ' ' + p.name)).join(', ') + ')' : ''}${x.superName ? ' extends ' + esc(x.superName) : ''}${x.interfaces.length ? (x.kind === 'interface' ? ' extends ' : ' implements ') + x.interfaces.map(esc).join(', ') : ''}`.trim();
  const jump = (line) => line ? ` <button type="button" class="doc-src" data-line="${line}" title="Im Quelltext zeigen">Quelltext</button>` : '';
  const tags = (d, m) => {
    const rows = [];
    if (m && m.params.length) rows.push(`<dt>Parameter:</dt>` + m.params.map(p => { const dp = d.params.find(x => x.name === p.name); return `<dd><code>${esc(p.name)}</code> – ${dp && dp.text ? docHtml(dp.text).replace(/^<p>|<\/p>$/g, '') : '<span class="doc-miss">nicht beschrieben</span>'}</dd>`; }).join(''));
    if (m && m.kind === 'method' && m.type !== 'void') rows.push(`<dt>Rückgabe:</dt><dd>${d.ret ? docHtml(d.ret).replace(/^<p>|<\/p>$/g, '') : '<span class="doc-miss">nicht beschrieben</span>'}</dd>`);
    const th = [...d.throws]; if (m) for (const t of m.throws) if (!th.some(x => x.name === t)) th.push({ name: t, text: '' });
    if (th.length) rows.push(`<dt>Wirft:</dt>` + th.map(t => `<dd><code>${esc(t.name)}</code>${t.text ? ' – ' + docHtml(t.text).replace(/^<p>|<\/p>$/g, '') : ''}</dd>`).join(''));
    if (d.author.length) rows.push(`<dt>Autor:</dt><dd>${d.author.map(esc).join(', ')}</dd>`);
    if (d.version) rows.push(`<dt>Version:</dt><dd>${esc(d.version)}</dd>`);
    if (d.since) rows.push(`<dt>Seit:</dt><dd>${esc(d.since)}</dd>`);
    if (d.see.length) rows.push(`<dt>Siehe auch:</dt><dd>${d.see.map(s => `<code>${esc(s)}</code>`).join(', ')}</dd>`);
    return rows.length ? `<dl class="doc-tags">${rows.join('')}</dl>` : '';
  };
  const desc = (d, documented) => d.deprecated !== null ? `<p class="doc-depr"><b>Veraltet.</b> ${esc(d.deprecated)}</p>` + docHtml(d.text) : documented && d.text ? docHtml(d.text) : '';
  const anchor = (x) => 'doc-' + x.kind + '-' + x.sig.replace(/[^\w]+/g, '_');
  const summary = (title, items, withType) => !items.length ? '' :
    `<h3>${title}</h3><table class="doc-sum"><tbody>${items.map(m => `<tr>${withType ? `<td class="t"><code>${esc([...m.mods.filter(x => x === 'static' || x === 'abstract' || x === 'protected' || x === 'private' || x === 'default'), m.type].filter(Boolean).join(' '))}</code></td>` : ''}<td><a href="#${anchor(m)}" data-anchor="${anchor(m)}"><code>${esc(m.sig)}</code></a><div class="doc-first">${m.documented && m.doc.text ? docHtml(firstSentence(m.doc.text)).replace(/^<p>|<\/p>$/g, '') : '<span class="doc-miss">ohne Beschreibung</span>'}</div></td></tr>`).join('')}</tbody></table>`;
  const details = (title, items) => !items.length ? '' :
    `<h3>${title}</h3>` + items.map(m => `<section class="doc-member" id="${anchor(m)}"><h4><code>${esc(m.name)}</code>${jump(m.line)}</h4><pre class="doc-sig">${esc([...m.mods, m.kind === 'ctor' ? '' : m.type].filter(Boolean).join(' ') + ' ' + m.name + (m.kind === 'field' ? '' : '(' + m.params.map(p => p.type + ' ' + p.name).join(', ') + ')') + (m.throws.length ? ' throws ' + m.throws.join(', ') : ''))}</pre>${desc(m.doc, m.documented) || '<p class="doc-miss">Kein Javadoc-Kommentar vorhanden.</p>'}${m.kind === 'field' ? '' : tags(m.doc, m)}</section>`).join('');

  out.push(`<header class="doc-head">${c.pkg ? `<div class="doc-pkg">Paket ${esc(c.pkg)}</div>` : ''}<h2>${esc(kindWord)} ${esc(c.name)}</h2><pre class="doc-sig">${head(c)}</pre></header>`);
  out.push(desc(c.doc, c.documented) || '<p class="doc-miss">Zu dieser Klasse gibt es noch keinen Javadoc-Kommentar (/** … */ direkt über der Klasse).</p>');
  out.push(tags(c.doc, null));
  if (c.enumConsts.length) out.push(`<h3>Aufzählungswerte</h3><table class="doc-sum"><tbody>${c.enumConsts.map(e => `<tr><td><code>${esc(e.name)}</code>${e.doc.text ? `<div class="doc-first">${docHtml(firstSentence(e.doc.text)).replace(/^<p>|<\/p>$/g, '')}</div>` : ''}</td></tr>`).join('')}</tbody></table>`);
  if (c.nested.length) out.push(`<h3>Verschachtelte Klassen</h3><table class="doc-sum"><tbody>${c.nested.map(n => `<tr><td class="t"><code>${esc(n.mods.filter(x => x !== 'public').concat([n.kind]).join(' '))}</code></td><td><code>${esc(c.name + '.' + n.name)}</code><div class="doc-first">${n.doc.text ? docHtml(firstSentence(n.doc.text)).replace(/^<p>|<\/p>$/g, '') : ''}</div></td></tr>`).join('')}</tbody></table>`);
  out.push(summary('Attribute', c.fields, true));
  out.push(summary('Konstruktoren', c.ctors, false));
  out.push(summary('Methoden', c.methods, true));
  if (!c.fields.length && !c.ctors.length && !c.methods.length) out.push(`<p class="doc-miss">Keine ${opts.all ? '' : 'öffentlichen '}Attribute, Konstruktoren oder Methoden.</p>`);
  out.push(details('Attribute im Detail', c.fields));
  out.push(details('Konstruktoren im Detail', c.ctors));
  out.push(details('Methoden im Detail', c.methods));
  return out.join('\n');
}

global.WBDoc = { parseDoc, docHtml, firstSentence, build, html };
})(typeof window !== 'undefined' ? window : globalThis);
