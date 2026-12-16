/* The grammar's acceptance examples: what a clinician says -> what gets charted. */
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/catalog.js');
require('../js/parser.js');
const CH = globalThis.CH;

const C = (eye = null, section = null, capture = null) => ({ eye, section, capture });
const run = (text, ctx) => CH.parser.parse(text, ctx || C());
const kind = (r, k) => r.actions.filter(a => a.kind === k);
const findings = r => kind(r, 'finding').map(a => a.finding);
const fields = r => kind(r, 'field');
const field = (r, path, eye) => fields(r).find(a => a.path === path && (eye === undefined || a.eye === eye));
const val = (r, path, eye) => { const f = field(r, path, eye); return f ? f.value : undefined; };

test('1 eye word sets the eye', () => {
  const r = run('right eye');
  assert.equal(kind(r, 'context')[0].eye, 'OD');
  assert.equal(r.ctx.eye, 'OD');
});

test('2 horseshoe tear with clock, zone and size', () => {
  const r = run("Right eye. Horseshoe tear at 2 o'clock anterior to the equator, half a disc diameter.");
  const [f] = findings(r);
  assert.equal(f.eye, 'OD'); assert.equal(f.chart, 'fundus'); assert.equal(f.type, 'horseshoe_tear');
  assert.equal(f.loc.clock, 2); assert.equal(f.loc.zone, 'ant_equator');
  assert.deepEqual([f.size.w, f.size.unit], [0.5, 'DD']);
  assert.equal(r.ctx.section, 'fundus');
});

test('3 lattice range', () => {
  const [f] = findings(run("left eye lattice degeneration from 10 to 12 o'clock"));
  assert.equal(f.eye, 'OS'); assert.equal(f.type, 'lattice');
  assert.equal(f.loc.clockFrom, 10); assert.equal(f.loc.clockTo, 12);
});

test('4 detachment range, macula on, number words', () => {
  const [f] = findings(run("retinal detachment from ten to two o'clock macula on", C('OD')));
  assert.equal(f.type, 'rd'); assert.equal(f.loc.clockFrom, 10); assert.equal(f.loc.clockTo, 2); assert.equal(f.attrs.maculaOn, true);
});

test('5 two findings in one run-on', () => {
  const fs = findings(run("operculated hole at 7:30 at the equator and an atrophic hole at 5 o'clock near the ora", C('OD', 'fundus')));
  assert.equal(fs.length, 2);
  assert.equal(fs[0].type, 'operculated_hole'); assert.equal(fs[0].loc.clock, 7.5); assert.equal(fs[0].loc.zone, 'equator');
  assert.equal(fs[1].type, 'atrophic_hole'); assert.equal(fs[1].loc.clock, 5); assert.equal(fs[1].loc.zone, 'ora');
});

test('6/7 quadrant words follow the eye', () => {
  const os = findings(run('horseshoe tear superotemporally', C('OS')))[0];
  assert.equal(os.loc.clock, 1.5); assert.equal(os.loc.quadrant, 'superotemporal');
  const od = findings(run('horseshoe tear superotemporally', C('OD')))[0];
  assert.equal(od.loc.clock, 10.5);
});

test('8 a location on its own amends the last finding', () => {
  const r = run("at 2 o'clock", C('OD', 'fundus'));
  assert.equal(r.actions.length, 1);
  assert.equal(r.actions[0].kind, 'amend');
  assert.equal(r.actions[0].patch.loc.clock, 2);
});

test('9 pressure with the eye from context', () => {
  assert.equal(val(run('pressure 16', C('OD')), 'iop.value', 'OD'), '16');
});

test('10 two pressures, method and time', () => {
  const r = run('pressures 15 and 17 by goldmann at 10:30');
  assert.equal(val(r, 'iop.value', 'OD'), '15'); assert.equal(val(r, 'iop.value', 'OS'), '17');
  assert.equal(val(r, 'iop.method', 'OD'), 'Goldmann'); assert.equal(val(r, 'iop.method', 'OS'), 'Goldmann');
  assert.equal(val(r, 'iop.time', 'OD'), '10:30'); assert.equal(val(r, 'iop.time', 'OS'), '10:30');
});

test('11 vision with pinhole and both eyes', () => {
  const r = run('vision right eye 20/40 pinhole 20/25 left eye 20/20');
  assert.equal(val(r, 'va.sc', 'OD'), '20/40'); assert.equal(val(r, 'va.ph', 'OD'), '20/25'); assert.equal(val(r, 'va.sc', 'OS'), '20/20');
});

test('12 vision in words, eye after the value', () => {
  const r = run('vision twenty forty right twenty twenty left');
  assert.equal(val(r, 'va.sc', 'OD'), '20/40'); assert.equal(val(r, 'va.sc', 'OS'), '20/20');
});

test('13 count fingers', () => {
  assert.equal(val(run('vision count fingers left eye'), 'va.sc', 'OS'), 'CF');
});

test('14 cup to disc', () => {
  const r = run('cup to disc point three both eyes');
  assert.equal(val(r, 'fundus.cdr', 'OD'), '0.3'); assert.equal(val(r, 'fundus.cdr', 'OS'), '0.3');
  const r2 = run('cup to disc 0.4 right 0.5 left');
  assert.equal(val(r2, 'fundus.cdr', 'OD'), '0.4'); assert.equal(val(r2, 'fundus.cdr', 'OS'), '0.5');
});

test('15 autorefraction in words', () => {
  const r = run('autorefraction right minus two fifty minus zero point seven five axis one eighty');
  assert.equal(val(r, 'rx.auto.sph', 'OD'), '-2.50'); assert.equal(val(r, 'rx.auto.cyl', 'OD'), '-0.75'); assert.equal(val(r, 'rx.auto.axis', 'OD'), '180');
});

test('16 autorefraction both eyes in digits', () => {
  const r = run('autorefraction right eye -1.25 -0.50 x 90 left eye plano -0.75 x 85');
  assert.equal(val(r, 'rx.auto.sph', 'OD'), '-1.25'); assert.equal(val(r, 'rx.auto.cyl', 'OD'), '-0.50'); assert.equal(val(r, 'rx.auto.axis', 'OD'), '90');
  assert.equal(val(r, 'rx.auto.sph', 'OS'), 'plano'); assert.equal(val(r, 'rx.auto.cyl', 'OS'), '-0.75'); assert.equal(val(r, 'rx.auto.axis', 'OS'), '85');
});

test('17 slit-lamp run-on', () => {
  const r = run('cornea clear chamber deep and quiet lens two plus nuclear sclerosis', C('OD', 'anterior'));
  assert.equal(val(r, 'sle.cornea', 'OD'), 'clear'); assert.equal(val(r, 'sle.ac', 'OD'), 'deep and quiet'); assert.equal(val(r, 'sle.ns', 'OD'), '2+');
});

test('18 cells and flare', () => {
  const r = run('trace cells no flare', C('OD'));
  assert.equal(val(r, 'sle.cells', 'OD'), 'trace'); assert.equal(val(r, 'sle.flare', 'OD'), '0');
});

test('19 epithelial defect size and zone', () => {
  const [f] = findings(run('epithelial defect 2 by 3 millimeters central', C('OD', 'anterior')));
  assert.equal(f.type, 'epi_defect'); assert.equal(f.loc.zone, 'central'); assert.deepEqual(f.size, { w: 2, h: 3, unit: 'mm' });
});

test('20 infiltrate measured from the limbus', () => {
  const [f] = findings(run("infiltrate at 5 o'clock 2 millimeters from the limbus 1 millimeter", C('OS', 'anterior')));
  assert.equal(f.type, 'infiltrate'); assert.equal(f.loc.clock, 5);
  assert.equal(f.loc.ref.landmark, 'limbus'); assert.equal(f.loc.ref.dist, 2); assert.equal(f.loc.ref.unit, 'mm');
  assert.equal(f.size.w, 1);
});

test('21 hyphema height', () => {
  const r = run('hyphema 2 millimeters', C('OD'));
  const [f] = findings(r);
  assert.equal(f.type, 'hyphema'); assert.equal(f.size.w, 2); assert.equal(f.size.unit, 'mm'); assert.equal(r.ctx.section, 'anterior');
});

test('22 pterygium nasal, mirrored per eye', () => {
  const od = findings(run('pterygium nasally 2 millimeters onto the cornea', C('OD')))[0];
  assert.equal(od.loc.clock, 3); assert.equal(od.loc.quadrant, 'nasal'); assert.equal(od.size.w, 2);
  const os = findings(run('pterygium nasally 2 millimeters onto the cornea', C('OS')))[0];
  assert.equal(os.loc.clock, 9);
});

test('23 negatives stay in the periphery text', () => {
  const r = run('periphery flat 360 no holes or tears', C('OD', 'fundus'));
  assert.equal(findings(r).length, 0);
  const f = fields(r).filter(a => a.path === 'fundus.periphery');
  assert.equal(f.length, 1);
  assert.match(f[0].value, /flat 360/); assert.match(f[0].value, /no holes or tears/);
});

test('24 negatives on their own go to the periphery', () => {
  const r = run('no holes tears or detachment', C('OS', 'fundus'));
  assert.equal(findings(r).length, 0);
  const f = field(r, 'fundus.periphery', 'OS');
  assert.ok(f); assert.equal(f.mode, 'append'); assert.match(f.value, /no holes tears or detachment/);
});

test('25 negative history', () => {
  const r = run('no diabetes no hypertension');
  assert.equal(val(r, 'history.systemic.dm', null), 'no'); assert.equal(val(r, 'history.systemic.htn', null), 'no');
});

test('26 positive history', () => {
  assert.equal(val(run('patient is diabetic'), 'history.systemic.dm'), 'yes');
  assert.equal(val(run('history of hypertension'), 'history.systemic.htn'), 'yes');
});

test('27 assessment is verbatim and sticky', () => {
  const r = run('assessment acute horseshoe tear right eye with localized detachment');
  assert.equal(findings(r).length, 0);
  assert.match(val(r, 'assessment'), /acute horseshoe tear right eye/);
  assert.equal(r.ctx.capture, 'assessment'); assert.equal(r.ctx.eye, null);
});

test('28 more assessment after a pause', () => {
  const r = run('also early cataract both eyes', C(null, null, 'assessment'));
  assert.equal(r.actions.length, 1); assert.equal(r.actions[0].path, 'assessment'); assert.equal(r.actions[0].mode, 'append');
  assert.equal(findings(r).length, 0); assert.equal(r.ctx.capture, 'assessment');
});

test('29 a new heading ends the assessment', () => {
  const r = run('plan laser retinopexy today', C(null, null, 'assessment'));
  assert.equal(val(r, 'plan'), 'laser retinopexy today'); assert.equal(r.ctx.capture, 'plan'); assert.equal(findings(r).length, 0);
});

test('30 follow-up ends the plan', () => {
  const r = run('follow up in one week', C(null, null, 'plan'));
  assert.equal(val(r, 'followUp'), '1 week'); assert.equal(r.ctx.capture, null);
});

test('31 see you in twelve weeks', () => {
  assert.equal(val(run('see you in twelve weeks'), 'followUp'), '12 weeks');
});

test('32 status update', () => {
  const r = run('the tear has healed', C('OD', 'fundus'));
  const u = kind(r, 'update');
  assert.equal(u.length, 1); assert.equal(findings(r).length, 0);
  assert.equal(u[0].eye, 'OD'); assert.equal(u[0].match.cat, 'break'); assert.ok(u[0].match.types.includes('horseshoe_tear')); assert.equal(u[0].set.status, 'sealed');
});

test('33 scratch that', () => {
  const r = run('scratch that');
  assert.equal(r.actions[0].kind, 'command'); assert.equal(r.actions[0].name, 'undo');
});

test('34 injection drug, number and interval', () => {
  const r = run('eylea right eye injection number seven extend to ten weeks');
  assert.equal(val(r, 'inj.drug', 'OD'), 'Eylea (aflibercept 2 mg)'); assert.equal(val(r, 'inj.number', 'OD'), '7'); assert.equal(val(r, 'inj.interval', 'OD'), '10 weeks');
});

test('35 OCT per eye', () => {
  const r = run('oct right eye dry left eye persistent subretinal fluid');
  assert.equal(val(r, 'oct.findings', 'OD'), 'dry'); assert.equal(val(r, 'oct.findings', 'OS'), 'persistent subretinal fluid'); assert.equal(findings(r).length, 0);
});

test('36 central subfield thickness', () => {
  const r = run('central subfield thickness 310 right 285 left');
  assert.equal(val(r, 'oct.cst', 'OD'), '310'); assert.equal(val(r, 'oct.cst', 'OS'), '285');
});

test('37 both eyes mirrored', () => {
  const fs = findings(run('both eyes lattice inferotemporally'));
  assert.equal(fs.length, 2);
  assert.equal(fs.find(f => f.eye === 'OD').loc.clock, 7.5); assert.equal(fs.find(f => f.eye === 'OS').loc.clock, 4.5);
});

test('38 synonyms are one finding', () => {
  const fs = findings(run('pvd with weiss ring', C('OD', 'fundus')));
  assert.equal(fs.length, 1); assert.equal(fs[0].type, 'pvd');
});

test('39 subretinal fluid is an attribute of the tear', () => {
  const fs = findings(run("horseshoe tear at 11 o'clock with subretinal fluid", C('OD', 'fundus')));
  assert.equal(fs.length, 1); assert.equal(fs[0].attrs.srf, true);
});

test('40 all four quadrants', () => {
  const [f] = findings(run('dot blot hemorrhages in all four quadrants', C('OD', 'fundus')));
  assert.equal(f.type, 'dot_blot'); assert.equal(f.loc.full, true);
});

test('41 inferior macula-off detachment', () => {
  const [f] = findings(run('retinal detachment inferiorly macula off', C('OD')));
  assert.equal(f.loc.clock, 6); assert.equal(f.loc.quadrant, 'inferior'); assert.equal(f.attrs.maculaOn, false);
});

test('42 naevus with size, clock and zone', () => {
  const [f] = findings(run("choroidal nevus 2 disc diameters at 7 o'clock in the mid periphery", C('OD', 'fundus')));
  assert.equal(f.type, 'nevus'); assert.equal(f.loc.clock, 7); assert.equal(f.loc.zone, 'mid_periphery'); assert.equal(f.size.w, 2); assert.equal(f.size.unit, 'DD');
});

test('43 measured from the disc', () => {
  const [f] = findings(run('flame hemorrhage 1 disc diameter temporal to the disc', C('OD', 'fundus')));
  assert.equal(f.type, 'flame');
  assert.deepEqual(f.loc.ref, { landmark: 'disc', dist: 1, unit: 'DD', dir: 9 });
});

test('44 a list of clock hours', () => {
  const fs = findings(run("sutures at 10 12 and 2 o'clock", C('OD', 'anterior')));
  assert.deepEqual(fs.map(f => f.loc.clock), [10, 12, 2]);
});

test('45 dilation', () => {
  assert.match(val(run('dilated with tropicamide and phenylephrine at 10:15'), 'visit.dilation'), /tropicamide and phenylephrine/);
});

test('46 small talk with a field word charts nothing', () => {
  const r = run('your pressure is a bit high today');
  assert.equal(fields(r).length, 0); assert.equal(findings(r).length, 0);
});

test('47 small talk charts nothing', () => {
  const r = run('how are the kids');
  assert.equal(fields(r).length, 0); assert.equal(findings(r).length, 0);
});

test('48 pupils', () => {
  assert.equal(val(run('pupil 4 millimeters', C('OD')), 'pupil.size', 'OD'), '4');
  const r = run('pupils equal round and reactive no apd');
  assert.match(val(r, 'pupil.reaction', 'OD'), /equal round and reactive/); assert.match(val(r, 'pupil.reaction', 'OS'), /equal round and reactive/);
  assert.equal(val(r, 'pupil.rapd', 'OD'), 'none'); assert.equal(val(r, 'pupil.rapd', 'OS'), 'none');
});

test('49 chief complaint keeps its eye words as text', () => {
  const r = run('chief complaint flashes and floaters right eye for three days');
  assert.match(val(r, 'history.cc'), /flashes and floaters right eye/); assert.equal(findings(r).length, 0); assert.equal(r.ctx.eye, null);
});

test('50 lens findings', () => {
  const r = run('lens pciol', C('OD', 'anterior'));
  assert.equal(findings(r).length, 1); assert.equal(findings(r)[0].type, 'iol'); assert.equal(findings(r)[0].eye, 'OD');
  assert.equal(val(run('one plus psc', C('OS', 'anterior')), 'sle.psc', 'OS'), '1+');
});

test('51 gas fill percent is a number', () => {
  const [f] = findings(run('gas bubble 70 percent', C('OD', 'fundus')));
  assert.equal(f.type, 'gas'); assert.equal(f.attrs.percent, 70);
});

test('52 procedure note', () => {
  const r = run('procedure laser retinopexy right eye 180 spots no complications');
  assert.match(val(r, 'visit.procedure', null), /laser retinopexy right eye 180 spots/); assert.equal(findings(r).length, 0);
});

test('never throws, never mutates the context', () => {
  const ctx = C('OD', 'fundus');
  const frozen = JSON.stringify(ctx);
  ['', '   ', '🙂', '12 12 12', null, undefined, '. . ,', 'at', 'from 10 to', 'no', 'x'.repeat(5000), 'right left right left OU OS'].forEach(t => {
    const r = CH.parser.parse(t, ctx);
    assert.ok(Array.isArray(r.actions));
  });
  assert.equal(JSON.stringify(ctx), frozen);
});
