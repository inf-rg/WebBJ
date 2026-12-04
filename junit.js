/* Java-Werkbank – Unit-Tests wie in BlueJ (Roadmap Punkt 7).
   Nachgebildet werden JUnit 5 (org.junit.jupiter.api: @Test, @BeforeEach, @AfterEach, @BeforeAll,
   @AfterAll, @DisplayName, @Disabled, Assertions) und die gängigen Teile von JUnit 4 (org.junit:
   @Test, @Before, @After, @Ignore, Assert). Zusicherungen werfen AssertionFailedError; der
   Testlauf unterscheidet Fehlschläge (Zusicherung verletzt) von Fehlern (andere Ausnahme). */
(function (global) {
'use strict';
const R = global.JavaRT;
const { JObject, JArray, JDouble, JChar, T, Delegate } = R;

R.Runtime.preludes.push({ pkg: 'java.lang', code: `
public class AssertionError extends Error { public AssertionError() { super(); } public AssertionError(String message) { super(message); } }
` });
R.Runtime.preludes.push({ pkg: 'org.opentest4j', code: `
public class AssertionFailedError extends AssertionError { public AssertionFailedError() { super(); } public AssertionFailedError(String message) { super(message); } }
` });
R.Runtime.preludes.push({ pkg: 'org.junit.jupiter.api.function', code: `
public interface Executable { void execute() throws Throwable; }
` });

const isNum = (v) => typeof v === 'number' || typeof v === 'bigint' || v instanceof JDouble || v instanceof JChar;
const numOf = (v) => typeof v === 'bigint' ? Number(v) : v instanceof JDouble ? v.v : v instanceof JChar ? v.c : v;

R.Runtime.extensions.push(function (rt) {
  const def = rt._def;
  const show = (v) => { if (v === null || v === undefined) return 'null'; try { return rt.str(v); } catch (e) { return String(v); } };
  const fail = (msg, detail) => rt.throwJava('AssertionFailedError', (msg ? msg + ' ==> ' : '') + detail);
  const same = (a, b) => {
    if (isNum(a) && isNum(b)) { const x = numOf(a), y = numOf(b); return x === y || (Number.isNaN(x) && Number.isNaN(y)); }
    if (a === null || a === undefined || b === null || b === undefined) return (a ?? null) === (b ?? null);
    return rt.javaEquals(a, b);
  };
  const exp = (a, b) => `erwartet: <${show(a)}>, erhalten: <${show(b)}>`;
  const isStr = (v) => typeof v === 'string' || v === null;
  // JUnit 5: Meldung als letztes Argument; JUnit 4: Meldung als erstes Argument
  const mk = (v4) => {
    const split = (a, n) => {   // n = Zahl der eigentlichen Argumente
      if (a.length > n) return v4 ? { msg: a[0], a: a.slice(1) } : { msg: a[a.length - 1], a: a.slice(0, n) };
      return { msg: null, a };
    };
    const eq = (a) => {
      // assertEquals(erwartet, tatsächlich[, delta][, Meldung])
      let msg = null, x, y, delta = null;
      if (v4) {
        if (a.length === 4) { msg = a[0]; [x, y, delta] = a.slice(1); }
        else if (a.length === 3 && isNum(a[2]) && typeof a[0] !== 'string') { [x, y, delta] = a; }
        else if (a.length === 3) { msg = a[0]; [x, y] = a.slice(1); }
        else [x, y] = a;
      } else {
        if (a.length === 4) { [x, y, delta, msg] = a; }
        else if (a.length === 3) { if (isNum(a[2])) [x, y, delta] = a; else [x, y, msg] = a; }
        else [x, y] = a;
      }
      return { msg: msg === null ? null : show(msg), x, y, delta };
    };
    const S = {
      fail(rt, a) { fail(null, a.length ? show(a[0]) : 'Test fehlgeschlagen'); },
      assertEquals(rt, a) {
        const { msg, x, y, delta } = eq(a);
        if (delta !== null && delta !== undefined && isNum(x) && isNum(y)) { if (!(Math.abs(numOf(x) - numOf(y)) <= numOf(delta))) fail(msg, exp(x, y) + ` (Toleranz ${show(delta)})`); return; }
        if (!same(x, y)) fail(msg, exp(x, y));
      },
      assertNotEquals(rt, a) { const { msg, x, y } = eq(a); if (same(x, y)) fail(msg, `erwartet: ein anderer Wert als <${show(x)}>`); },
      assertTrue(rt, a) { const { msg, a: [c] } = split(a, 1); if (c !== true) fail(msg && show(msg), 'erwartet: <true>, erhalten: <false>'); },
      assertFalse(rt, a) { const { msg, a: [c] } = split(a, 1); if (c !== false) fail(msg && show(msg), 'erwartet: <false>, erhalten: <true>'); },
      assertNull(rt, a) { const { msg, a: [c] } = split(a, 1); if (c !== null && c !== undefined) fail(msg && show(msg), `erwartet: <null>, erhalten: <${show(c)}>`); },
      assertNotNull(rt, a) { const { msg, a: [c] } = split(a, 1); if (c === null || c === undefined) fail(msg && show(msg), 'erwartet: nicht <null>'); },
      assertSame(rt, a) { const { msg, a: [x, y] } = split(a, 2); if (!(x === y || (isNum(x) && isNum(y) && numOf(x) === numOf(y)))) fail(msg && show(msg), `erwartet: dasselbe Objekt <${show(x)}>, erhalten: <${show(y)}>`); },
      assertNotSame(rt, a) { const { msg, a: [x, y] } = split(a, 2); if (x === y) fail(msg && show(msg), `erwartet: ein anderes Objekt als <${show(x)}>`); },
      assertArrayEquals(rt, a) {
        let msg = null, x, y, delta = null;
        if (v4) { if (typeof a[0] === 'string') { msg = a[0]; [x, y, delta] = a.slice(1); } else [x, y, delta] = a; }
        else { [x, y] = a; if (a.length === 4) { delta = a[2]; msg = a[3]; } else if (a.length === 3) { if (isNum(a[2])) delta = a[2]; else msg = a[2]; } }
        msg = msg === null || msg === undefined ? null : show(msg);
        if (x === null || y === null) { if (x !== y) fail(msg, exp(x, y)); return; }
        if (!(x instanceof JArray) || !(y instanceof JArray)) { fail(msg, 'assertArrayEquals braucht zwei Arrays'); }
        if (x.data.length !== y.data.length) fail(msg, `Die Arrays sind verschieden lang: erwartet ${x.data.length}, erhalten ${y.data.length}`);
        for (let i = 0; i < x.data.length; i++) {
          const p = x.data[i], q = y.data[i];
          const ok = delta !== null && delta !== undefined && isNum(p) && isNum(q) ? Math.abs(numOf(p) - numOf(q)) <= numOf(delta) : (p instanceof JArray && q instanceof JArray ? rt.str(p) === rt.str(q) || JSON.stringify(p.data.map(show)) === JSON.stringify(q.data.map(show)) : same(p, q));
          if (!ok) fail(msg, `Die Arrays unterscheiden sich ab Index ${i}: erwartet <${show(p)}>, erhalten <${show(q)}>`);
        }
      },
      assertThrows(rt, a, line) {
        // assertThrows(Ausnahme.class, () -> …[, Meldung])
        const want = a[0] && a[0].native && a[0].native.of; const fn = a[1]; const msg = a.length > 2 ? show(a[2]) : null;
        return new Delegate((function* () {
          try { yield* rt.fnG(fn, 'execute', [], line); }
          catch (e) {
            if (e instanceof R.JThrow && want && rt.isInstance(e.obj, T(want.name))) return e.obj;
            if (e instanceof R.JThrow) fail(msg, `erwartet: ${want ? want.name : 'eine Ausnahme'}, geworfen wurde aber ${e.obj.cls.name}`);
            throw e;
          }
          fail(msg, `erwartet: ${want ? want.name : 'eine Ausnahme'}, es wurde aber keine Ausnahme geworfen`);
        })());
      },
      assertDoesNotThrow(rt, a, line) {
        const fn = a[0]; const msg = a.length > 1 ? show(a[1]) : null;
        return new Delegate((function* () {
          try { yield* rt.fnG(fn, 'execute', [], line); }
          catch (e) { if (e instanceof R.JThrow) fail(msg, `Es wurde ${e.obj.cls.name} geworfen` + (e.obj.fields && e.obj.fields.message ? ': ' + show(e.obj.fields.message) : '')); throw e; }
        })());
      },
    };
    return S;
  };
  const S5 = mk(false), S4 = mk(true);
  def('Assertions', { pkg: 'org.junit.jupiter.api', lib: true, statics: S5 });
  def('Assert', { pkg: 'org.junit', lib: true, statics: Object.fromEntries(Object.entries(S4).filter(([k]) => !['assertDoesNotThrow'].includes(k))) });
  def('Assumptions', { pkg: 'org.junit.jupiter.api', lib: true, statics: {} });
});

// ------------------------------------------------ Testlauf
const ANN = {
  test: ['Test'], before: ['BeforeEach', 'Before'], after: ['AfterEach', 'After'],
  beforeAll: ['BeforeAll', 'BeforeClass'], afterAll: ['AfterAll', 'AfterClass'], skip: ['Disabled', 'Ignore'],
};
const annos = (m) => (m.mods && m.mods.annos) || (m.decl && m.decl.mods && m.decl.mods.annos) || [];
const hasAnn = (m, list) => annos(m).some(a => list.includes(a.name));

// Testmethoden einer Klasse: { tests: [{ m, name, label, skip }], before, after, beforeAll, afterAll }
R.Runtime.prototype.testInfo = function (cls) {
  if (typeof cls === 'string') cls = this.classes.get(cls);
  const out = { tests: [], before: [], after: [], beforeAll: [], afterAll: [] };
  if (!cls || !cls.decl || cls.isInterface || cls.isAbstract) return out;
  // Oberklassen zuerst (wie JUnit: @BeforeEach der Oberklasse läuft vor dem der Unterklasse)
  const chain = []; for (let c = cls; c && c.decl; c = c.superClass) chain.unshift(c);
  const seen = new Set();
  for (const c of chain) for (const m of c.methodList) {
    if (m.isCtor || m.params.length) continue;
    const key = m.name;
    if (hasAnn(m, ANN.test)) {
      const i = out.tests.findIndex(t => t.name === key); if (i >= 0) out.tests.splice(i, 1);
      const dn = annos(m).find(a => a.name === 'DisplayName');
      out.tests.push({ m, name: m.name, label: dn && dn.value ? dn.value : m.name + '()', skip: hasAnn(m, ANN.skip), line: m.line, cls: c.name });
    }
    for (const k of ['before', 'after', 'beforeAll', 'afterAll']) if (hasAnn(m, ANN[k]) && !seen.has(k + key)) { seen.add(k + key); out[k].push(m); }
  }
  out.after.reverse(); out.afterAll.reverse();
  // Unterklassen überschreiben gleichnamige Methoden: die überschriebene Fassung nehmen
  const fix = (m) => this.lookupMethods(cls, m.name).find(x => !x.abstract && x.params.length === 0) || m;
  for (const k of ['before', 'after']) out[k] = out[k].map(fix);
  for (const t of out.tests) t.m = fix(t.m);
  return out;
};
R.Runtime.prototype.isTestClass = function (cls) {
  if (typeof cls === 'string') cls = this.classes.get(cls);
  return !!cls && this.testInfo(cls).tests.length > 0;
};
// Generator für einen Testlauf. jobs: [{ cls: Klassenname, only: [Methodennamen] | null }]
// report(r) wird je Test aufgerufen mit { cls, name, label, status: 'ok' | 'fail' | 'error' | 'skip',
// message, line, className, trace, ms }.
R.Runtime.prototype.runTestsG = function* (jobs, report) {
  const rt = this;
  const results = [];
  const guard = function* (fn) {
    const depth = rt.depth, cs = rt.callStack.length;
    try { yield* fn(); return null; }
    catch (e) {
      rt.depth = depth; rt.callStack.length = cs;
      if (e instanceof R.JThrow) {
        const r = rt.convertError(e);
        let fail = false; try { fail = rt.isInstance(e.obj, T('AssertionError')); } catch (x) { }
        let message = r.message;
        if (fail && e.obj.fields && e.obj.fields.message !== undefined) message = e.obj.fields.message === null ? '' : rt.str(e.obj.fields.message);
        return { status: fail ? 'fail' : 'error', message, line: r.line, className: r.className, trace: r.trace, exClass: e.obj.cls.name };
      }
      if (e instanceof R.JavaError || e instanceof RangeError) { const r = rt.convertError(e); return { status: 'error', message: r.message, line: r.line, className: r.className, trace: r.trace }; }
      const r = rt.convertError(e);   // System.exit, return außerhalb usw.
      if (r.exited !== undefined) return { status: 'error', message: `Der Test hat System.exit(${r.exited}) aufgerufen` };
      return null;
    }
  };
  for (const job of jobs) {
    const cls = rt.classes.get(job.cls); if (!cls) continue;
    const info = rt.testInfo(cls);
    const tests = info.tests.filter(t => !job.only || job.only.includes(t.name));
    if (!tests.length) continue;
    let allErr = null;
    for (const m of info.beforeAll) { allErr = yield* guard(function* () { yield* rt.invokeG(m, null, [], 0); }); if (allErr) break; }
    for (const t of tests) {
      const base = { cls: cls.name, name: t.name, label: t.label, testLine: t.line };
      if (t.skip) { const r = { ...base, status: 'skip', ms: 0 }; results.push(r); if (report) report(r); continue; }
      if (allErr) { const r = { ...base, ...allErr, ms: 0 }; results.push(r); if (report) report(r); continue; }
      const t0 = Date.now();
      let obj = null;
      let err = yield* guard(function* () { obj = yield* rt.instantiateG(cls, [], 0); });
      if (!err) for (const b of info.before) { err = yield* guard(function* () { yield* rt.invokeVirtualG(obj, b, [], 0); }); if (err) break; }
      if (!err) err = yield* guard(function* () { yield* rt.invokeVirtualG(obj, t.m, [], 0); });
      if (obj) for (const a of info.after) { const e2 = yield* guard(function* () { yield* rt.invokeVirtualG(obj, a, [], 0); }); if (!err && e2) err = e2; }
      const r = { ...base, status: err ? err.status : 'ok', ...(err || {}), ms: Date.now() - t0 };
      results.push(r); if (report) report(r);
      yield R.TICK;
    }
    for (const m of info.afterAll) yield* guard(function* () { yield* rt.invokeG(m, null, [], 0); });
  }
  return results;
};
// Testfixture: Objekt der Testklasse erzeugen und @BeforeEach ausführen; liefert die Attribute
// (Name, Typ, Wert) – für „Testfixture → Objektleiste“.
R.Runtime.prototype.fixtureG = function* (clsName) {
  const cls = this.classes.get(clsName);
  const info = this.testInfo(cls);
  const obj = yield* this.instantiateG(cls, [], 0);
  for (const b of info.before) yield* this.invokeVirtualG(obj, b, [], 0);
  const rows = [];
  for (const f of cls.fieldList) if (!f.static) rows.push({ name: f.name, type: R.typeStr(f.type), value: obj.fields[f.name] });
  return rows;
};
})(typeof window !== 'undefined' ? window : globalThis);
