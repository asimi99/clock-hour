/* Problems found in the December 2026 audit, each with the fix it now has. */
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/catalog.js');
require('../js/parser.js');
const CH = globalThis.CH;

const C = (eye = null, section = null, capture = null) => ({ eye, section, capture });
const run = (text, ctx) => CH.parser.parse(text, ctx || C());
const kind = (r, k) => r.actions.filter(a => a.kind === k);
const findings = r => kind(r, 'finding').map(a => a.finding);

test('A1 a finding said before any eye is not drawn, and says why', () => {
  const r = run("horseshoe tear at 2 o'clock");
  assert.equal(findings(r).length, 0);
  const u = kind(r, 'unparsed');
  assert.ok(u.length && u.some(a => a.why === 'eye'), 'flagged as missing the eye');
});

test('A2 a number that is not a clock hour leaves no "oclock" in the note', () => {
  for (const h of ['13', '0']) {
    const r = run(`right eye horseshoe tear at ${h} o'clock`);
    const [f] = findings(r);
    assert.ok(f, 'the tear is still listed');
    assert.equal(f.loc.clock, null, 'not placed at a made-up hour');
    assert.ok(!/clock/.test(f.note), 'note is "' + f.note + '"');
  }
});

test('A3 "tear film" is not a retinal tear', () => {
  for (const sec of ['fundus', 'anterior', null]) {
    const r = run('tear film normal', C('OD', sec));
    assert.equal(findings(r).length, 0, 'section ' + sec);
  }
  assert.equal(findings(run('tear film breakup time is short', C('OD', 'anterior'))).length, 0);
});

test('A4 "artificial tears" is not a retinal tear', () => {
  assert.equal(findings(run('start artificial tears four times a day', C('OD', 'fundus'))).length, 0);
  const r = run('plan artificial tears four times a day', C('OD'));
  const p = kind(r, 'field').find(a => a.path === 'plan');
  assert.ok(p && /artificial tears/.test(p.value), 'plan keeps the words: ' + (p && p.value));
});

test('A5 a real tear still charts after these changes', () => {
  const [f] = findings(run("right eye retinal tear at 2 o'clock"));
  assert.equal(f.type, 'horseshoe_tear'); assert.equal(f.loc.clock, 2);
  const [g] = findings(run("tear at 11", C('OS', 'fundus')));
  assert.equal(g.type, 'horseshoe_tear'); assert.equal(g.loc.clock, 11);
});

test('A6 a scleral buckle with no extent is drawn all round and flagged as assumed', () => {
  const [f] = findings(run('right eye scleral buckle'));
  assert.equal(f.type, 'buckle');
  const g = CH.geo.resolveFundus(f);
  assert.ok(g.placed !== false, 'drawn');
  assert.ok(g.full, 'all the way round');
  assert.ok(g.assumed.includes('extent'), 'extent flagged as assumed');
});

test('A7 a buckle with a stated extent keeps it', () => {
  const [f] = findings(run('right eye scleral buckle from 1 to 5'));
  const g = CH.geo.resolveFundus(f);
  assert.ok(!g.full, 'not made all round');
  assert.ok(!g.assumed.includes('extent'));
});
