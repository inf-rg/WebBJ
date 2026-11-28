/* Java-Werkbank – Codevervollständigung (Strg+Leertaste)
   Bestimmt aus dem Text vor dem Cursor, wessen Methoden und Attribute angeboten werden:
   „konto.“ → Methoden des Typs von konto, „Math.“ → statische Methoden, ohne Punkt → Variablen,
   Methoden der eigenen Klasse, Klassennamen und Schlüsselwörter.
   Reine Funktionen ohne DOM (unter Node testbar). */
(function (global) {
'use strict';

// ---------------------------------------------------------------- Bibliothek (häufige Klassen)
// Kurzschreibweise: "static double sqrt(double a)", "int length()", "field static PrintStream out"
const LIB = {
  Object: { sigs: ['String toString()', 'boolean equals(Object o)', 'int hashCode()', 'Class getClass()'] },
  String: { sigs: ['int length()', 'char charAt(int index)', 'String substring(int beginIndex)', 'String substring(int beginIndex, int endIndex)', 'int indexOf(String str)', 'int indexOf(String str, int fromIndex)', 'int lastIndexOf(String str)', 'boolean contains(CharSequence s)', 'boolean equals(Object o)', 'boolean equalsIgnoreCase(String s)', 'int compareTo(String s)', 'int compareToIgnoreCase(String s)', 'boolean startsWith(String prefix)', 'boolean endsWith(String suffix)', 'boolean isEmpty()', 'boolean isBlank()', 'String toUpperCase()', 'String toLowerCase()', 'String trim()', 'String strip()', 'String replace(CharSequence alt, CharSequence neu)', 'String replaceAll(String regex, String neu)', 'String[] split(String regex)', 'char[] toCharArray()', 'String repeat(int count)', 'String concat(String s)', 'boolean matches(String regex)',
    'static String valueOf(Object x)', 'static String format(String format, Object... args)', 'static String join(CharSequence trenner, Object... teile)'] },
  StringBuilder: { sigs: ['StringBuilder append(Object x)', 'StringBuilder insert(int offset, Object x)', 'StringBuilder reverse()', 'StringBuilder deleteCharAt(int index)', 'StringBuilder delete(int start, int end)', 'void setCharAt(int index, char c)', 'char charAt(int index)', 'int length()', 'int indexOf(String s)', 'String toString()'] },
  Math: { sigs: ['field static double PI', 'field static double E', 'static double sqrt(double a)', 'static double pow(double a, double b)', 'static int abs(int a)', 'static double abs(double a)', 'static int max(int a, int b)', 'static int min(int a, int b)', 'static double random()', 'static long round(double a)', 'static double floor(double a)', 'static double ceil(double a)', 'static double sin(double a)', 'static double cos(double a)', 'static double tan(double a)', 'static double atan2(double y, double x)', 'static double toRadians(double grad)', 'static double toDegrees(double rad)', 'static double log(double a)', 'static double log10(double a)', 'static double exp(double a)', 'static double hypot(double x, double y)', 'static double cbrt(double a)', 'static int floorMod(int a, int b)'] },
  Integer: { sigs: ['field static int MAX_VALUE', 'field static int MIN_VALUE', 'static int parseInt(String s)', 'static Integer valueOf(int i)', 'static String toString(int i)', 'static String toBinaryString(int i)', 'static String toHexString(int i)', 'static int compare(int a, int b)', 'static int sum(int a, int b)', 'static int max(int a, int b)', 'static int min(int a, int b)', 'int intValue()', 'double doubleValue()', 'int compareTo(Integer other)'] },
  Double: { sigs: ['field static double MAX_VALUE', 'field static double MIN_VALUE', 'field static double NaN', 'static double parseDouble(String s)', 'static Double valueOf(double d)', 'static String toString(double d)', 'static int compare(double a, double b)', 'static boolean isNaN(double d)', 'double doubleValue()', 'int intValue()'] },
  Character: { sigs: ['static boolean isDigit(char c)', 'static boolean isLetter(char c)', 'static boolean isLetterOrDigit(char c)', 'static boolean isUpperCase(char c)', 'static boolean isLowerCase(char c)', 'static boolean isWhitespace(char c)', 'static char toUpperCase(char c)', 'static char toLowerCase(char c)', 'static int getNumericValue(char c)', 'char charValue()'] },
  Boolean: { sigs: ['static boolean parseBoolean(String s)', 'boolean booleanValue()'] },
  System: { sigs: ['field static PrintStream out', 'field static PrintStream err', 'field static InputStream in', 'static long currentTimeMillis()', 'static long nanoTime()', 'static void exit(int status)', 'static void arraycopy(Object src, int srcPos, Object dest, int destPos, int length)'] },
  PrintStream: { sigs: ['void println(Object x)', 'void println()', 'void print(Object x)', 'PrintStream printf(String format, Object... args)'] },
  Thread: { sigs: ['static void sleep(long millis)'] },
  ArrayList: { tp: ['E'], sigs: ['boolean add(E e)', 'void add(int index, E e)', 'E get(int index)', 'E set(int index, E e)', 'E remove(int index)', 'boolean remove(Object o)', 'int size()', 'boolean isEmpty()', 'boolean contains(Object o)', 'int indexOf(Object o)', 'int lastIndexOf(Object o)', 'void clear()', 'boolean addAll(Collection c)', 'void sort(Comparator c)', 'void forEach(Consumer action)', 'boolean removeIf(Predicate filter)', 'Iterator<E> iterator()', 'Object[] toArray()', 'List<E> subList(int from, int to)'] },
  LinkedList: { base: 'ArrayList', sigs: ['void addFirst(E e)', 'void addLast(E e)', 'E getFirst()', 'E getLast()', 'E removeFirst()', 'E removeLast()', 'E peek()', 'E poll()', 'boolean offer(E e)'] },
  HashSet: { tp: ['E'], sigs: ['boolean add(E e)', 'boolean remove(Object o)', 'boolean contains(Object o)', 'int size()', 'boolean isEmpty()', 'void clear()', 'boolean addAll(Collection c)', 'Iterator<E> iterator()', 'void forEach(Consumer action)'] },
  TreeSet: { base: 'HashSet', sigs: ['E first()', 'E last()', 'E floor(E e)', 'E ceiling(E e)', 'E pollFirst()', 'E pollLast()'] },
  HashMap: { tp: ['K', 'V'], sigs: ['V put(K key, V value)', 'V get(Object key)', 'V getOrDefault(Object key, V standard)', 'V remove(Object key)', 'boolean containsKey(Object key)', 'boolean containsValue(Object value)', 'int size()', 'boolean isEmpty()', 'void clear()', 'Set<K> keySet()', 'Collection<V> values()', 'Set entrySet()', 'V putIfAbsent(K key, V value)', 'V merge(K key, V value, BiFunction f)', 'void forEach(BiConsumer action)'] },
  TreeMap: { base: 'HashMap', sigs: ['K firstKey()', 'K lastKey()', 'K floorKey(K key)', 'K ceilingKey(K key)'] },
  ArrayDeque: { tp: ['E'], sigs: ['void push(E e)', 'E pop()', 'E peek()', 'boolean offer(E e)', 'E poll()', 'void addFirst(E e)', 'void addLast(E e)', 'E removeFirst()', 'E removeLast()', 'int size()', 'boolean isEmpty()'] },
  Stack: { tp: ['E'], sigs: ['E push(E e)', 'E pop()', 'E peek()', 'boolean empty()', 'boolean isEmpty()', 'int size()', 'int search(Object o)'] },
  PriorityQueue: { tp: ['E'], sigs: ['boolean add(E e)', 'boolean offer(E e)', 'E poll()', 'E peek()', 'int size()', 'boolean isEmpty()', 'void clear()'] },
  Iterator: { tp: ['E'], sigs: ['boolean hasNext()', 'E next()', 'void remove()'] },
  Scanner: { sigs: ['int nextInt()', 'double nextDouble()', 'String nextLine()', 'String next()', 'boolean nextBoolean()', 'long nextLong()', 'boolean hasNext()', 'boolean hasNextInt()', 'boolean hasNextLine()', 'void close()'] },
  Random: { sigs: ['int nextInt(int bound)', 'int nextInt()', 'double nextDouble()', 'boolean nextBoolean()', 'long nextLong()', 'double nextGaussian()'] },
  Arrays: { sigs: ['static String toString(Object[] a)', 'static void sort(Object[] a)', 'static void fill(Object[] a, Object wert)', 'static List asList(Object... a)', 'static Object[] copyOf(Object[] a, int laenge)', 'static boolean equals(Object[] a, Object[] b)', 'static int binarySearch(Object[] a, Object key)'] },
  Collections: { sigs: ['static void sort(List liste)', 'static void reverse(List liste)', 'static void shuffle(List liste)', 'static Object max(Collection c)', 'static Object min(Collection c)', 'static void swap(List liste, int i, int j)', 'static int frequency(Collection c, Object o)'] },
  List: { base: 'ArrayList', sigs: ['static List of(Object... e)'] },
  Set: { base: 'HashSet', sigs: ['static Set of(Object... e)'] },
  Map: { base: 'HashMap', sigs: ['static Map of(Object... e)'] },
  Queue: { base: 'ArrayDeque', sigs: [] }, Deque: { base: 'ArrayDeque', sigs: [] }, Collection: { base: 'HashSet', sigs: [] },
};
function parseSig(s, owner) {
  let field = false; if (s.startsWith('field ')) { field = true; s = s.slice(6); }
  let isStatic = false; if (s.startsWith('static ')) { isStatic = true; s = s.slice(7); }
  const m = /^([\w.<>\[\]]+)\s+(\w+)(?:\((.*)\))?$/.exec(s); if (!m) return null;
  const params = field ? [] : (m[3] ? m[3].split(',').map(p => { const q = p.trim().split(/\s+/); return { type: q.slice(0, -1).join(' '), name: q[q.length - 1] }; }) : []);
  return { kind: field ? 'field' : 'method', name: m[2], ret: m[1], params, static: isStatic, vis: 'public', owner };
}
const KEYWORDS = 'abstract boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch this throw throws true false try void while var'.split(' ');

// ---------------------------------------------------------------- Text vor dem Cursor
const isId = (ch) => !!ch && /[\w$À-ɏ]/.test(ch);
// Liest von pos rückwärts einen Ausdruck wie  a.b(1, 2).c  und liefert die Glieder [{name, call}] (oder null)
function readChain(code, end) {
  const parts = []; let i = end;
  const skipWs = () => { while (i > 0 && /\s/.test(code[i - 1])) i--; };
  for (;;) {
    skipWs();
    let call = false, arr = 0, str = false;
    for (;;) {
      if (code[i - 1] === ')' || code[i - 1] === ']') {
        const close = code[i - 1], open = close === ')' ? '(' : '[';
        let d = 0, j = i - 1;
        for (; j >= 0; j--) { const ch = code[j]; if (ch === close) d++; else if (ch === open) { d--; if (!d) break; } else if (ch === '"' ) { j--; while (j >= 0 && code[j] !== '"') j--; } }
        if (j < 0) return null;
        if (close === ')') call = true; else arr++;
        i = j; skipWs();
        if (close === ']' ) continue;
        break;
      }
      break;
    }
    if (code[i - 1] === '"') { let j = i - 2; while (j >= 0 && !(code[j] === '"' && code[j - 1] !== '\\')) j--; if (j < 0) return null; i = j; str = true; }
    let name = '';
    if (!str) { let j = i; while (j > 0 && isId(code[j - 1])) j--; name = code.slice(j, i); i = j; if (!name && !call) return null; }
    // "new Klasse(...)"
    let isNew = false;
    if (call && name) { let j = i; while (j > 0 && /\s/.test(code[j - 1])) j--; if (code.slice(Math.max(0, j - 3), j) === 'new' && !isId(code[j - 4])) { isNew = true; i = j - 3; } }
    if (call && !name) return null;   // z. B. (ausdruck).  – Klammerausdrücke werden nicht ausgewertet
    parts.unshift({ name, call, arr, str, isNew });
    if (isNew || str) break;
    skipWs();
    if (code[i - 1] === '.') { i--; continue; }
    break;
  }
  return parts;
}
function context(code, pos) {
  let from = pos; while (from > 0 && isId(code[from - 1])) from--;
  const prefix = code.slice(from, pos);
  let j = from; while (j > 0 && /[ \t]/.test(code[j - 1])) j--;
  if (code[j - 1] === '.' && !/\d/.test(code[j - 2] || '')) {
    const chain = readChain(code, j - 1);
    return { from, prefix, dot: true, chain };
  }
  return { from, prefix, dot: false, chain: null };
}

// ---------------------------------------------------------------- Deklarationen im Text (lokale Variablen, Parameter)
const PRIM = new Set(['int', 'double', 'boolean', 'char', 'long', 'float', 'short', 'byte', 'var']);
function localDecls(code, pos, lex) {
  let toks;
  try { toks = lex(code).toks; } catch (e) { try { toks = lex(code.slice(0, pos)).toks; } catch (e2) { return []; } }
  const out = [];
  const typeAt = (i) => {
    const t = toks[i]; if (!t || !(t.t === 'id' || (t.t === 'kw' && PRIM.has(t.v)))) return null;
    let name = t.v, k = i + 1; const args = [];
    while (toks[k] && toks[k].v === '.' && toks[k + 1] && toks[k + 1].t === 'id') { name = toks[k + 1].v; k += 2; }
    if (toks[k] && toks[k].v === '<') {
      let d = 0; const st = k;
      for (; toks[k]; k++) { if (toks[k].v === '<') d++; else if (toks[k].v === '>') d--; else if (toks[k].v === '>>') d -= 2; else if (toks[k].v === '>>>') d -= 3; if (d <= 0) break; if (toks[k].t !== 'id' && toks[k].t !== 'kw' && !['<', ',', '.', '?', '[', ']'].includes(toks[k].v)) return null; }
      if (!toks[k]) return null;
      let depth = 0, cur = '';
      for (let q = st + 1; q < k; q++) { const v = toks[q].v; if (v === '<') depth++; if (v === '>') depth--; if (v === ',' && depth === 0) { args.push(cur); cur = ''; } else if (depth === 0 && toks[q].t === 'id' && !cur) cur = v; }
      if (cur) args.push(cur);
      k++;
    }
    let dims = 0; while (toks[k] && toks[k].v === '[' && toks[k + 1] && toks[k + 1].v === ']') { dims++; k += 2; }
    return { type: { name, args, dims }, next: k };
  };
  for (let i = 0; i < toks.length; i++) {
    const prev = toks[i - 1];
    if (prev && (prev.v === '.' || prev.v === 'new')) continue;
    const r = typeAt(i); if (!r) continue;
    const n = toks[r.next], after = toks[r.next + 1];
    if (!n || n.t !== 'id' || !after || !['=', ';', ',', ')', ':'].includes(after.v)) continue;
    let type = r.type;
    if (type.name === 'var' && after.v === '=') {
      const a = toks[r.next + 2], b = toks[r.next + 3];
      if (a && a.v === 'new' && b && b.t === 'id') type = { name: b.v, args: [], dims: 0 };
      else if (a && a.t === 'str') type = { name: 'String', args: [], dims: 0 };
      else continue;
    }
    out.push({ name: n.v, type, pos: n.pos, line: n.line });
    // weitere Variablen derselben Deklaration: int a = 1, b, c;
    let k = r.next + 1, d = 0;
    for (; toks[k]; k++) { const v = toks[k].v; if (v === '(' || v === '[' || v === '{') d++; else if (v === ')' || v === ']' || v === '}') { if (!d) break; d--; } else if (!d && v === ';') break; else if (!d && v === ',' && toks[k + 1] && toks[k + 1].t === 'id' && toks[k + 2] && ['=', ';', ','].includes(toks[k + 2].v)) out.push({ name: toks[k + 1].v, type, pos: toks[k + 1].pos, line: toks[k + 1].line }); }
  }
  return out;
}

// ---------------------------------------------------------------- Mitglieder eines Typs
function create(env) {
  // env: { decl(name) → geparste Deklaration eigener Klassen oder null, rt (optional), typeStr, lex, current }
  const ts = env.typeStr;
  const toT = (t) => t ? { name: t.name, args: (t.args || []).map(a => a.name || ts(a)), dims: t.dims || 0 } : null;
  const libMembers = (name, seen = new Set()) => {
    const L = LIB[name]; if (!L || seen.has(name)) return null; seen.add(name);
    let ms = L.sigs.map(s => parseSig(s, name)).filter(Boolean);
    if (L.base) { const b = libMembers(L.base, seen) || []; ms = ms.concat(b.filter(x => !ms.some(y => y.name === x.name && y.params.length === x.params.length))); }
    return ms;
  };
  const libTp = (name) => { for (let n = name; n && LIB[n]; n = LIB[n].base) if (LIB[n].tp) return LIB[n].tp; return []; };
  const nativeMembers = (name) => {
    const rt = env.rt; if (!rt || !rt.classes) return null;
    const c = rt.classes.get(name); if (!c || !c.builtin || !c.native) return null;
    const ms = [], have = new Set();
    for (let k = c; k && k.native; k = k.superClass) {
      if (k.name === 'Object') break;
      for (const u of k.native.ui || []) { const key = u.name + '/' + u.params.length; if (have.has(key)) continue; have.add(key); ms.push({ kind: 'method', name: u.name, ret: ts(u.ret), params: u.params.map(p => ({ type: ts(p.type), name: p.name })), static: false, vis: 'public', owner: k.name }); }
      for (const n of Object.keys(k.native.methods || {})) if (![...have].some(h => h.startsWith(n + '/'))) { have.add(n + '/?'); ms.push({ kind: 'method', name: n, ret: '', params: null, static: false, vis: 'public', owner: k.name }); }
      for (const n of Object.keys(k.native.statics || {})) if (!have.has(n + '/s')) { have.add(n + '/s'); ms.push({ kind: 'method', name: n, ret: '', params: null, static: true, vis: 'public', owner: k.name }); }
      for (const n of Object.keys(k.native.sfields || {})) ms.push({ kind: 'field', name: n, ret: k.native.sfieldTypes && k.native.sfieldTypes[n] ? ts(k.native.sfieldTypes[n]) : '', params: [], static: true, vis: 'public', owner: k.name });
    }
    return ms;
  };
  // eigene Klassen (auch Oberklassen und Interfaces), ohne Duplikate
  const userMembers = (name) => {
    const out = [], seen = new Set(), visited = new Set();
    const visit = (n, depth) => {
      if (!n || visited.has(n)) return; visited.add(n);
      const d = env.decl(n);
      if (!d) { const lib = libMembers(n) || nativeMembers(n); if (lib) for (const m of lib) { const k = m.name + '/' + (m.params ? m.params.length : '?'); if (!seen.has(k)) { seen.add(k); out.push({ ...m, inherited: true }); } } return; }
      for (const e of d.enumConsts || []) if (!seen.has(e.name)) { seen.add(e.name); out.push({ kind: 'field', name: e.name, ret: d.name, params: [], static: true, vis: 'public', owner: d.name, doc: e.doc || null }); }
      for (const f of d.fields) { if (seen.has(f.name)) continue; seen.add(f.name); out.push({ kind: 'field', name: f.name, ret: ts(f.type), retT: toT(f.type), params: [], static: f.static, vis: f.vis, owner: d.name, doc: f.doc, inherited: depth > 0 }); }
      for (const m of d.methods) { const k = m.name + '/' + m.params.length; if (seen.has(k)) continue; seen.add(k); out.push({ kind: 'method', name: m.name, ret: ts(m.ret), retT: toT(m.ret), params: m.params.map(p => ({ type: ts(p.type), name: p.name })), static: m.static, abstract: m.abstract, vis: m.vis, owner: d.name, doc: m.doc, inherited: depth > 0 }); }
      if (d.record) for (const p of d.record) { const k = p.name + '/0'; if (!seen.has(k)) { seen.add(k); out.push({ kind: 'method', name: p.name, ret: ts(p.type), retT: toT(p.type), params: [], static: false, vis: 'public', owner: d.name, doc: null }); } }
      visit(d.superName || (d.kind === 'class' ? 'Object' : null), depth + 1);
      for (const i of d.interfaces || []) visit(i, depth + 1);
    };
    visit(name, 0);
    if (!visited.has('Object')) visit('Object', 1);
    return out;
  };
  function membersOf(type, isStatic) {
    if (!type) return [];
    if (type.dims) return isStatic ? [] : [{ kind: 'field', name: 'length', ret: 'int', params: [], static: false, vis: 'public', owner: 'Array' }, ...(libMembers('Object') || [])];
    const own = env.decl(type.name);
    let ms = own ? userMembers(type.name) : (libMembers(type.name) || nativeMembers(type.name) || []);
    if (!own && LIB[type.name] && nativeMembers(type.name)) {   // Bibliothek um weitere eingebaute Methoden ergänzen
      for (const m of nativeMembers(type.name)) if (!ms.some(x => x.name === m.name)) ms.push(m);
    }
    if (!own && !isStatic && type.name !== 'Object') for (const m of libMembers('Object')) if (!ms.some(x => x.name === m.name)) ms.push({ ...m, inherited: true });
    const cur = env.current;
    ms = ms.filter(m => (isStatic ? m.static : !m.static) && (m.vis !== 'private' || m.owner === cur));
    // Typparameter (E, K, V …) durch die Typargumente ersetzen
    const tp = own ? (own.typeParams || []) : libTp(type.name);
    if (tp.length && type.args && type.args.length) {
      const map = new Map(tp.map((p, i) => [p, type.args[i] || 'Object']));
      const sub = (s) => s ? s.replace(/\b([A-Z])\b/g, (m0, x) => map.get(x) || x) : s;
      ms = ms.map(m => ({ ...m, ret: sub(m.ret), retT: undefined, params: m.params && m.params.map(p => ({ ...p, type: sub(p.type) })) }));
    }
    return ms;
  }
  const parseTypeText = (s) => {
    if (!s) return null;
    const m = /^([\w.]+)(?:<(.*)>)?((?:\[\])*)$/.exec(s.replace(/\s+/g, ''));
    if (!m) return null;
    const args = []; if (m[2]) { let d = 0, cur = ''; for (const ch of m[2]) { if (ch === '<') d++; if (ch === '>') d--; if (ch === ',' && !d) { args.push(cur); cur = ''; } else cur += ch; } if (cur) args.push(cur); }
    return { name: m[1].split('.').pop(), args: args.map(a => a.replace(/<.*$/, '')), dims: m[3].length / 2 };
  };
  const isClassName = (n) => !!(env.decl(n) || LIB[n] || (env.rt && env.rt.classes && env.rt.classes.has(n)));

  // Typ eines Ausdrucks-Glieds auflösen
  function resolve(chain, code, pos) {
    const locals = localDecls(code, pos, env.lex);
    const pick = (name) => { let best = null; for (const d of locals) { if (d.name !== name) continue; if (d.pos < pos) best = d; else if (!best) best = d; } return best; };
    let cur = null, isStatic = false;
    const first = chain[0];
    const curType = env.current ? { name: env.current, args: [], dims: 0 } : null;
    if (first.str) cur = { name: 'String', args: [], dims: 0 };
    else if (first.isNew) cur = { name: first.name, args: [], dims: 0 };
    else if (first.name === 'this') cur = curType;
    else if (first.name === 'super') { const d = env.current && env.decl(env.current); cur = d && d.superName ? { name: d.superName, args: [], dims: 0 } : { name: 'Object', args: [], dims: 0 }; }
    else if (first.call) { const m = membersOf(curType, false).concat(membersOf(curType, true)).find(x => x.kind === 'method' && x.name === first.name); cur = m ? (m.retT || parseTypeText(m.ret)) : null; }
    else {
      const loc = pick(first.name);
      if (loc) cur = loc.type;
      else {
        const f = curType && membersOf(curType, false).concat(membersOf(curType, true)).find(x => x.kind === 'field' && x.name === first.name);
        if (f) cur = f.retT || parseTypeText(f.ret);
        else if (isClassName(first.name)) { cur = { name: first.name, args: [], dims: 0 }; isStatic = true; }
      }
    }
    if (cur && first.arr) cur = { ...cur, dims: Math.max(0, cur.dims - first.arr) };
    for (let i = 1; i < chain.length && cur; i++) {
      const g = chain[i];
      const ms = membersOf(cur, isStatic);
      const m = ms.find(x => x.name === g.name && (g.call ? x.kind === 'method' : x.kind === 'field'));
      if (!m) return null;
      cur = m.retT || parseTypeText(m.ret); isStatic = false;
      if (cur && g.arr) cur = { ...cur, dims: Math.max(0, cur.dims - g.arr) };
    }
    return cur ? { type: cur, isStatic } : null;
  }

  const label = (m) => m.kind === 'field' ? m.name : `${m.name}(${m.params ? m.params.map(p => p.type + ' ' + p.name).join(', ') : '…'})`;
  const item = (m) => ({
    label: label(m), name: m.name, kind: m.kind, detail: m.ret || '', owner: m.owner, doc: m.doc || null, static: !!m.static, inherited: !!m.inherited,
    insert: m.kind === 'field' ? m.name : m.name + '(' + (m.params && m.params.length === 0 ? ')' : ''),
    cursorBack: 0,
  });

  function suggest(code, pos) {
    const cx = context(code, pos);
    const lower = cx.prefix.toLowerCase();
    const match = (n) => !lower || n.toLowerCase().startsWith(lower);
    const sortItems = (arr) => arr.sort((a, b) => (a.inherited - b.inherited) || (b.name.startsWith(cx.prefix) - a.name.startsWith(cx.prefix)) || a.name.localeCompare(b.name) || a.label.length - b.label.length);
    if (cx.dot) {
      if (!cx.chain) return { from: cx.from, to: pos, prefix: cx.prefix, items: [], reason: 'Der Ausdruck vor dem Punkt ist zu kompliziert.' };
      const r = resolve(cx.chain, code, pos);
      const expr = cx.chain.map(g => g.str ? '"…"' : (g.isNew ? 'new ' : '') + g.name + (g.call ? '(…)' : '') + '[]'.repeat(g.arr)).join('.');
      if (!r) return { from: cx.from, to: pos, prefix: cx.prefix, items: [], reason: `Der Typ von „${expr}“ ist nicht bekannt.` };
      const ms = membersOf(r.type, r.isStatic).filter(m => match(m.name));
      const items = sortItems(ms.map(item));
      // gleiche Signatur nur einmal
      const seen = new Set(); const uniq = items.filter(x => { if (seen.has(x.label)) return false; seen.add(x.label); return true; });
      const tname = r.type.name + (r.type.args && r.type.args.length ? '<' + r.type.args.join(', ') + '>' : '') + '[]'.repeat(r.type.dims || 0);
      return { from: cx.from, to: pos, prefix: cx.prefix, items: uniq, type: tname, isStatic: r.isStatic, reason: uniq.length ? '' : (cx.prefix ? `Kein passendes Element in ${tname}.` : `${tname} hat keine passenden Elemente.`) };
    }
    const items = [], seen = new Set();
    const add = (it) => { const k = (it.kind === 'var' || it.kind === 'field' ? 'v' : it.kind) + ':' + it.label; if (seen.has(k)) return; seen.add(k); items.push(it); };
    const locals = localDecls(code, pos, env.lex).filter(d => d.pos < pos);
    for (let i = locals.length - 1; i >= 0; i--) { const d = locals[i]; if (match(d.name) && d.name !== cx.prefix) add({ label: d.name, name: d.name, kind: 'var', detail: d.type.name + (d.type.args.length ? '<' + d.type.args.join(', ') + '>' : '') + '[]'.repeat(d.type.dims), insert: d.name, inherited: false }); }
    if (env.current) {
      const cur = { name: env.current, args: [], dims: 0 };
      for (const m of [...membersOf(cur, false), ...membersOf(cur, true)]) if (match(m.name) && m.owner !== 'Object') add(item(m));
    }
    if (cx.prefix) {
      const names = new Set([...(env.classNames ? env.classNames() : []), ...Object.keys(LIB), ...(env.rt && env.rt.classes ? [...env.rt.classes.keys()] : [])]);
      for (const n of names) if (/^[A-Z]/.test(n) && match(n) && n !== cx.prefix && !['Itr', 'Direkteingabe'].includes(n)) add({ label: n, name: n, kind: 'class', detail: '', insert: n, inherited: true });
      for (const k of KEYWORDS) if (match(k) && k !== cx.prefix) add({ label: k, name: k, kind: 'kw', detail: '', insert: k, inherited: true });
    }
    const order = { var: 0, field: 1, method: 1, class: 2, kw: 3 };
    items.sort((a, b) => order[a.kind] - order[b.kind] || (a.inherited - b.inherited) || a.name.localeCompare(b.name));
    return { from: cx.from, to: pos, prefix: cx.prefix, items: items.slice(0, 200), reason: items.length ? '' : 'Keine Vorschläge.' };
  }
  return { suggest, resolve, membersOf };
}

global.WBComplete = { create, context, readChain, localDecls, LIB };
})(typeof window !== 'undefined' ? window : globalThis);
