const test = require('node:test');
const assert = require('node:assert');
const { driveForecast, buildForecast } = require('../sibs-forecast.js');

const AS = '2026-03-31';
const seg = (d, c) => ({ d: Object.assign({ f: 'A', t: 'B', dn: 1200 }, d), c });
const f = (s, segs) => driveForecast(s.d, s.c, segs || [s], AS);
const done = (dn, len, as, af) => seg({ dn, as, af, pf: af }, { status: 'done', len, p: len, pct: 1 });

test('running: metres logged in the last 14 days / 14', () => {
  const r = f(seg({ as: '2026-01-01', pf: '2026-04-05', lg: [['2026-03-17', 500], ['2026-03-18', 40], ['2026-03-31', 30], ['2026-03-31', 14], ['2026-04-01', 500]] }, { status: 'run', len: 300, p: 180 }));
  assert.deepStrictEqual([r.state, r.left, r.rate, r.basis, r.finish, r.diff], ['run', 120, 6, '14d', '2026-04-20', 15]);
});

test('launched under 14 days ago: average since launch', () => {
  const r = f(seg({ as: '2026-03-22', lg: [['2026-03-31', 9]] }, { status: 'run', len: 100, p: 50 }));
  assert.deepStrictEqual([r.rate, r.basis, r.finish], [5, 'launch', '2026-04-10']);
});

test('no daily log: average since launch', () => {
  const r = f(seg({ as: '2026-03-02' }, { status: 'run', len: 100, p: 60 }));
  assert.deepStrictEqual([r.rate, r.basis, r.finish], [2, 'launch', '2026-04-20']);
});

test('no progress in 14 days and stopped: labelled, dated from launch average', () => {
  const d = { as: '2026-03-02', lg: [['2026-03-05', 60]] };
  const idle = f(seg(d, { status: 'run', len: 100, p: 60 }));
  assert.deepStrictEqual([idle.state, idle.basis, idle.finish], ['noprogress', 'launch', '2026-04-20']);
  const stop = f(seg(d, { status: 'run', stop: true, len: 100, p: 60 }));
  assert.deepStrictEqual([stop.state, stop.finish], ['stop', '2026-04-20']);
});

test('not launched: median of completed same size, from the later of plan and data date', () => {
  const segs = [done(1200, 40, '2026-01-01', '2026-01-10'), done(1200, 60, '2026-01-01', '2026-01-10'), done(1200, 200, '2026-01-01', '2026-01-10'), done(800, 10, '2026-01-01', '2026-01-10')];
  const later = seg({ ps: '2026-05-01', pf: '2026-05-31' }, { len: 60, p: 0 });
  assert.deepStrictEqual([f(later, segs).state, f(later, segs).rate, f(later, segs).finish, f(later, segs).diff], ['idle', 6, '2026-05-11', -20]);
  const past = seg({ ps: '2026-01-01' }, { status: 'mob', len: 60, p: 0 });
  assert.deepStrictEqual([f(past, segs).state, f(past, segs).finish], ['mob', '2026-04-10']);
});

test('not launched, no completed drive of that size: all completed drives', () => {
  const r = f(seg({ dn: 500 }, { len: 20, p: 0 }), [done(1200, 40, '2026-01-01', '2026-01-10')]);
  assert.deepStrictEqual([r.rate, r.finish], [4, '2026-04-05']);
});

test('completed: actual finish against planned', () => {
  const r = f(seg({ af: '2026-03-10', pf: '2026-03-01' }, { status: 'bored', len: 50, p: 50 }));
  assert.deepStrictEqual([r.state, r.left, r.finish, r.diff], ['done', 0, '2026-03-10', 9]);
});

test('cannot be calculated: nulls, never a guess', () => {
  for (const s of [seg({}, { status: 'run', len: 100, p: 10 }), seg({ as: '2026-04-05' }, { status: 'run', len: 100, p: 10 }),
    seg({}, { len: 100, p: 0 }), seg({ as: '2026-01-01' }, { status: 'run', len: 0, p: 0 })]) {
    const r = f(s);
    assert.deepStrictEqual([r.finish, r.diff], [null, null]);
  }
});

test('table order: latest first, unknown next, completed last', () => {
  const rows = buildForecast([
    done(1200, 40, '2026-01-01', '2026-01-10'),
    seg({ f: 'early', as: '2026-03-02', pf: '2026-12-01' }, { status: 'run', len: 100, p: 60 }),
    seg({ f: 'unknown' }, { status: 'run', len: 100, p: 10 }),
    seg({ f: 'late', as: '2026-03-02', pf: '2026-04-01' }, { status: 'run', len: 100, p: 60 }),
  ], AS);
  assert.deepStrictEqual(rows.map(r => r.from), ['late', 'early', 'unknown', 'A']);
  assert.deepStrictEqual(buildForecast(undefined, AS), []);
});
