import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seasonStart, iceRange, anchorRange, weakening, coldLine, drawdownFt, isIced, couldIceAt, todayLine, GUIDE, iceItems, estText, span, leadHole, beyondTuned, weatherStale } from '../../ice-model-core.js';

const { cases } = JSON.parse(readFileSync(new URL('./fixtures/ice-cases.json', import.meta.url), 'utf8'));
const daysOf = c => c.t.map((t, i) => ({ t, snow: c.snow[i] }));

test('the estimate holds against past ice reports', () => {
  // A case passes when the shown range overlaps what was reported. "No ice yet" counts as 0 to 1.5 in.
  let hit = 0, above = 0;
  const lines = [];
  for (const c of cases) {
    const r = iceRange(daysOf(c), { acres: c.acres }) ?? { lo: 0, hi: 1.5 };
    const [a, b] = c.inches, ok = r.lo <= b && r.hi >= a;
    hit += ok; above += r.lo > b;
    lines.push(`${c.water} ${c.date}: ${r.lo.toFixed(1)}-${r.hi.toFixed(1)} in vs reported ${a}-${b}${ok ? '' : '  MISS'}`);
    assert.ok(r.hi <= Math.max(2 * r.lo, r.lo + 3) + 1e-9, `range too wide: ${lines.at(-1)}`);
  }
  assert.ok(cases.length >= 15, 'at least 15 cases');
  assert.ok(hit / cases.length >= 0.8, `only ${hit} of ${cases.length} overlap:\n${lines.join('\n')}`);
  assert.ok(above / cases.length <= 0.1, `${above} estimates sit wholly above the report:\n${lines.join('\n')}`);
});

test('no cold, no ice; and the range is in inches around its middle', () => {
  assert.equal(iceRange([]), null);
  assert.equal(iceRange(Array.from({ length: 60 }, () => ({ t: 8, snow: 0 }))), null);
  const r = iceRange(Array.from({ length: 60 }, () => ({ t: -8, snow: 0 })), { acres: 50 });
  assert.ok(r.lo > 5 && r.hi < 20 && r.lo < r.mid && r.mid < r.hi, JSON.stringify(r));
  assert.ok(r.fdd > 400);
});

test('a long thaw takes the ice back off', () => {
  const cold = Array.from({ length: 30 }, () => ({ t: -6, snow: 0 })), warm = Array.from({ length: 90 }, () => ({ t: 12, snow: 0 }));
  assert.ok(iceRange(cold, { acres: 50 }));
  assert.equal(iceRange([...cold, ...warm], { acres: 50 }), null);
});

test('a big lake freezes later than a pond in the same weather', () => {
  const days = Array.from({ length: 25 }, () => ({ t: -3, snow: 0 }));
  const pond = iceRange(days, { acres: 20 }), big = iceRange(days, { acres: 3000 });
  assert.ok(pond && (!big || big.mid < pond.mid));
});

test('the season starts on October 1', () => {
  assert.equal(seasonStart('2027-01-02'), '2026-10-01');
  assert.equal(seasonStart('2026-12-31'), '2026-10-01');
  assert.equal(seasonStart('2026-10-01'), '2026-10-01');
  assert.equal(seasonStart('2027-05-20'), '2026-10-01');
});

test('a fresh hole pulls the estimate to what was measured and narrows it', () => {
  const raw = { lo: 6, hi: 12, mid: 9 };
  const a = anchorRange(raw, [{ inches: 5, daysAgo: 0, weight: 1, modelThen: 9 }]);
  assert.ok(Math.abs(a.mid - 5) < 0.01, JSON.stringify(a));
  assert.ok(a.hi - a.lo < raw.hi - raw.lo);
  assert.ok(a.lo <= 5);
});

test('an old hole pulls less, and after 30 days not at all', () => {
  const raw = { lo: 6, hi: 12, mid: 9 };
  const half = anchorRange(raw, [{ inches: 5, daysAgo: 15, weight: 1, modelThen: 9 }]);
  assert.ok(half.mid > 5.5 && half.mid < 8.5, JSON.stringify(half));
  assert.deepEqual(anchorRange(raw, [{ inches: 5, daysAgo: 31, weight: 1, modelThen: 9 }]), raw);
  assert.deepEqual(anchorRange(raw, []), raw);
});

test('agency inches pull at half weight', () => {
  const raw = { lo: 6, hi: 12, mid: 9 };
  const hole = anchorRange(raw, [{ inches: 5, daysAgo: 0, weight: 1, modelThen: 9 }]), agency = anchorRange(raw, [{ inches: 5, daysAgo: 0, weight: 0.5, modelThen: 9 }]);
  assert.ok(agency.mid > hole.mid && agency.mid < raw.mid);
});

test('the low end never sits above the last measurement plus the growth since', () => {
  // Measured 4 in ten days ago when the model said 8; the model has grown 2 in since.
  const a = anchorRange({ lo: 6.7, hi: 13.3, mid: 10 }, [{ inches: 4, daysAgo: 10, weight: 1, modelThen: 8 }]);
  assert.ok(a.lo <= 6 + 1e-9, JSON.stringify(a));
});

test('a hole on a lake the weather says has no ice still shows ice', () => {
  const a = anchorRange(null, [{ inches: 6, daysAgo: 2, weight: 1, modelThen: 0 }]);
  assert.ok(a && a.mid > 4 && a.mid <= 6, JSON.stringify(a));
  assert.equal(anchorRange(null, []), null);
});

test('weakening ice: two days running above 36 F, in the last three days or the next two', () => {
  const c = f => (f - 32) * 5 / 9;
  assert.equal(weakening({ past: [c(20), c(37), c(38)], next: [c(25), c(25)] }), 'warm');
  assert.equal(weakening({ past: [c(20), c(20), c(37)], next: [c(38), c(25)] }), 'warm');   // yesterday and tomorrow's run
  assert.equal(weakening({ past: [c(20), c(20), c(20)], next: [c(37), c(40)] }), 'warm');
  assert.equal(weakening({ past: [c(37), c(20), c(37)], next: [c(20), c(37)] }), null);      // never two in a row
  assert.equal(weakening({ past: [c(36), c(36), c(36)], next: [c(36), c(36)] }), null);      // 36 itself is not above
  assert.equal(weakening({ past: [c(40), c(40), c(20), c(20), c(20)], next: [] }), null);    // older than three days
});

test('weakening ice: a quarter inch of rain in two days', () => {
  assert.equal(weakening({ past: [-5, -5, -5], next: [-5, -5], rainMm48: 6.35 }), 'rain');
  assert.equal(weakening({ past: [-5, -5, -5], next: [-5, -5], rainMm48: 6 }), null);
  assert.equal(weakening({ past: [], next: [] }), null);
});

test('the cold line: coldest feels-like between 6 am and 6 pm, frostbite at minus 18', () => {
  const hours = [{ h: 3, feelsF: -30, gustMph: 40 }, { h: 7, feelsF: 6, gustMph: 12 }, { h: 8, feelsF: 4, gustMph: 25 }, { h: 14, feelsF: 20, gustMph: 18 }, { h: 20, feelsF: -25, gustMph: 50 }];
  assert.deepEqual(coldLine(hours), { feelsF: 4, h: 8, gustMph: 25, frostbite: false });
  assert.equal(coldLine([{ h: 9, feelsF: -18, gustMph: 30 }]).frostbite, true);
  assert.equal(coldLine([{ h: 9, feelsF: -17, gustMph: 30 }]).frostbite, false);
  assert.equal(coldLine([{ h: 2, feelsF: -40, gustMph: 30 }]), null);
  assert.equal(coldLine([]), null);
});

test('a reservoir that dropped a foot or more in two weeks', () => {
  assert.equal(drawdownFt(-2.1), 2.1); assert.equal(drawdownFt(-1), 1);
  assert.equal(drawdownFt(-0.9), null); assert.equal(drawdownFt(3), null); assert.equal(drawdownFt(null), null);
});

test('what counts as iced', () => {
  const cur = { current: true, flag: null, inches: [5, 7] }, none = { noteDays: null, noteState: null, report: null, lo: null, ruleState: null };
  assert.equal(isIced(none), false);
  assert.equal(isIced({ ...none, noteDays: 14, noteState: 'iced' }), true);
  assert.equal(isIced({ ...none, noteDays: 15, noteState: 'iced' }), false);
  assert.equal(isIced({ ...none, report: cur }), true);
  assert.equal(isIced({ ...none, report: { current: false, flag: null } }), false);
  assert.equal(isIced({ ...none, report: { current: true, flag: 'unsafe' } }), true);
  assert.equal(isIced({ ...none, report: { current: true, flag: 'forming' } }), false);
  assert.equal(isIced({ ...none, lo: 2 }), true);
  assert.equal(isIced({ ...none, lo: 1.9 }), false);
  assert.equal(isIced({ ...none, ruleState: 'iced' }), true);
  assert.equal(isIced({ ...none, ruleState: 'going' }), false);
});

test('your own open-water note, or an agency ice-free line, wins over the estimate', () => {
  assert.equal(isIced({ noteDays: 3, noteState: 'open', report: null, lo: 8, ruleState: 'iced' }), false);
  assert.equal(isIced({ noteDays: null, noteState: null, report: { current: true, flag: 'open' }, lo: 8, ruleState: 'iced' }), false);
  // ...but your own ice note beats the agency's older "ice-free".
  assert.equal(isIced({ noteDays: 3, noteState: 'iced', report: { current: true, flag: 'open' }, lo: null, ruleState: null }), true);
});

test('where ice is worth checking: not rivers, October to May, high enough', () => {
  assert.equal(couldIceAt({ river: false, eqElevFt: 6000, month: 0 }), true);
  assert.equal(couldIceAt({ river: true, eqElevFt: 6000, month: 0 }), false);
  assert.equal(couldIceAt({ river: false, eqElevFt: 4499, month: 0 }), false);
  assert.equal(couldIceAt({ river: false, eqElevFt: 4500, month: 0 }), true);
  for (const m of [5, 6, 7, 8]) assert.equal(couldIceAt({ river: false, eqElevFt: 9000, month: m }), false);
  for (const m of [9, 10, 11, 0, 1, 2, 3, 4]) assert.equal(couldIceAt({ river: false, eqElevFt: 9000, month: m }), true);
  // Elevation not known: worth one look in season.
  assert.equal(couldIceAt({ river: false, eqElevFt: null, month: 0 }), true);
});

test('the one line on a Today card', () => {
  assert.equal(todayLine({}), null);
  assert.equal(todayLine({ est: { lo: 7.2, hi: 12.4 } }), '🧊 Ice: about 7 to 12 in est.');
  assert.equal(todayLine({ est: { lo: 7.2, hi: 12.4 }, hole: { inches: 9, date: '2026-12-28' } }), '🧊 Ice: your hole Dec 28: 9 in, about 7 to 12 in est.');
  assert.equal(todayLine({ est: { lo: 3, hi: 6 }, report: { agency: 'NDOW', date: '2026-12-21', inches: [3, 6], flag: null, current: true } }), '🧊 Ice: NDOW Dec 21: 3 to 6 in, about 3 to 6 in est.');
  assert.equal(todayLine({ report: { agency: 'NDOW', date: '2026-12-21', inches: null, cover: 95, flag: null, current: true } }), '🧊 Ice: NDOW Dec 21: 95% covered');
});

test('an agency stay-off line leads the Today line and drops the estimate', () => {
  assert.equal(todayLine({ est: { lo: 5, hi: 9 }, report: { agency: 'NDOW', date: '2026-12-23', inches: null, flag: 'unsafe', current: true } }), '⚠️ Ice: NDOW Dec 23 says unsafe, stay off');
  // An agency "ice-free" line hides the estimate too.
  assert.equal(todayLine({ est: { lo: 5, hi: 9 }, report: { agency: 'ODFW', date: '2026-12-15', inches: null, flag: 'open', current: true } }), null);
  // A stale line says nothing.
  assert.equal(todayLine({ report: { agency: 'NDOW', date: '2026-11-01', inches: [3, 6], flag: null, current: false } }), null);
});

test('the thickness guide is the Minnesota DNR clear-ice table', () => {
  assert.deepEqual(GUIDE[0], ['Under 4 in', 'Stay off']);
  assert.deepEqual(GUIDE[1], ['4 in', 'On foot']);
  assert.equal(GUIDE.length, 6);
});

// ---------- The "On the ice" checklist items ----------
const GEAR = [['picks', 'Ice picks around your neck'], ['spud', 'Spud bar']];
test('iceItems: the evidence line leads, then the gear with stable ids', () => {
  const items = iceItems({ gear: GEAR, line: '🧊 Ice: NDOW Dec 23: 5 to 7 in' });
  assert.deepEqual(items.map(x => x.id), ['ice-now', 'ice-picks', 'ice-spud']);
  assert.match(items[0].text, /NDOW Dec 23: 5 to 7 in/);
  assert.match(items[0].text, /4 in of clear ice/);
  assert.equal(items[0].tone, 'info');
});
test('iceItems: an agency stay-off line or weakening ice leads as a warning', () => {
  const unsafe = iceItems({ gear: GEAR, line: '⚠️ Ice: NDOW Dec 23 says unsafe, stay off', unsafe: true });
  assert.equal(unsafe[0].tone, 'warn');
  assert.match(unsafe[0].text, /says unsafe, stay off/);
  assert.doesNotMatch(unsafe[0].text, /4 in of clear ice/);
  const weak = iceItems({ gear: GEAR, line: '🧊 Ice: about 6 to 9 in est.', weak: 'rain' });
  assert.equal(weak[0].tone, 'warn');
  assert.match(weak[0].text, /Rain on the ice/);
  assert.match(iceItems({ gear: GEAR, weak: 'warm' })[0].text, /above 36°F/);
});
test('iceItems: with no evidence at all it still says how to check', () => {
  const items = iceItems({ gear: GEAR });
  assert.match(items[0].text, /No ice report or estimate/);
});
test('iceItems: frostbite cold and avalanche danger of Considerable or worse are warnings; milder ones are left out', () => {
  const none = iceItems({ gear: GEAR, cold: { feelsF: 10, h: 8, gustMph: 12, frostbite: false }, avy: { level: 2, zone: 'Z', center: 'C', link: 'https://x' } });
  assert.deepEqual(none.map(x => x.id), ['ice-now', 'ice-picks', 'ice-spud']);
  const bad = iceItems({ gear: GEAR, cold: { feelsF: -22.4, h: 7, gustMph: 30, frostbite: true }, avy: { level: 3, zone: 'Central Sierra', center: 'Sierra Avalanche Center', link: 'https://x' } });
  assert.deepEqual(bad.map(x => x.id), ['ice-now', 'ice-cold', 'ice-avy', 'ice-picks', 'ice-spud']);
  assert.match(bad[1].text, /Feels like -22°F at 7 am/);
  assert.match(bad[1].text, /frostbite/);
  assert.equal(bad[1].tone, 'warn');
  assert.match(bad[2].text, /Avalanche danger is Considerable \(Sierra Avalanche Center, Central Sierra\)/);
  assert.equal(bad[2].link, 'https://x');
});
test('iceItems: the evidence reads as a sentence (capital first, one full stop)', () => {
  assert.match(iceItems({ gear: GEAR, line: '🧊 Ice: your hole Dec 31: 8 in, about 7 to 10 in est.' })[0].text, /^Your hole Dec 31: 8 in, about 7 to 10 in est\. Check as you go/);
});

// ---------- Review fixes ----------
test('estText never rounds the low end up', () => {
  assert.equal(estText({ lo: 3.5, hi: 7.4 }), 'about 3 to 7 in');
  assert.equal(estText({ lo: 3.9, hi: 6.6 }), 'about 3 to 7 in');
  assert.equal(estText({ lo: 4, hi: 7 }), 'about 4 to 7 in');
});
test('span: a figure that starts at nothing reads "under"', () => {
  assert.equal(span([0, 2]), 'under 2 in');
});
test('isIced: an agency line with no figure, cover or stay-off does not decide it', () => {
  const none = { noteDays: null, noteState: null, report: null, lo: null, ruleState: null };
  assert.equal(isIced({ ...none, report: { current: true, flag: null, inches: null, cover: null } }), false);
  assert.equal(isIced({ ...none, report: { current: true, flag: null, inches: null, cover: null }, ruleState: 'iced' }), true);
  assert.equal(isIced({ ...none, report: { current: true, flag: null, inches: [5, 7], cover: null } }), true);
  assert.equal(isIced({ ...none, report: { current: true, flag: null, inches: null, cover: 95 } }), true);
  assert.equal(isIced({ ...none, report: { current: true, flag: null, inches: null, cover: 10 } }), false);
  assert.equal(isIced({ ...none, report: { current: true, flag: 'unsafe', inches: null, cover: null } }), true);
});
test('leadHole: on the newest day the thinnest hole leads, with how many were drilled', () => {
  const holes = [{ date: '2027-01-02', thicknessIn: 9, id: 'a' }, { date: '2027-01-02', thicknessIn: 3, id: 'b' }, { date: '2026-12-20', thicknessIn: 2, id: 'c' }];
  assert.deepEqual(leadHole(holes), { hole: holes[1], count: 2 });
  assert.deepEqual(leadHole([holes[2]]), { hole: holes[2], count: 1 });
  assert.equal(leadHole([]), null);
});
test('beyondTuned: no number for waters bigger or deeper than the ones the estimate was tuned on', () => {
  assert.equal(beyondTuned({ acres: 960, maxDepthFt: 328 }), true);   // Donner Lake: rarely freezes over
  assert.equal(beyondTuned({ acres: 4000, maxDepthFt: null }), true);
  assert.equal(beyondTuned({ acres: 1593, maxDepthFt: 67 }), false);  // South Fork Reservoir
  assert.equal(beyondTuned({ acres: null, maxDepthFt: null }), false);
});
test('weatherStale: a saved season more than 3 days old gives no estimate', () => {
  assert.equal(weatherStale('2026-12-30', '2027-01-02'), false);
  assert.equal(weatherStale('2026-12-29', '2027-01-02'), true);
});
