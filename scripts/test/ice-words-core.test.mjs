import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iceLines, iceReport, ICE_FRESH_DAYS } from '../../ice-words-core.js';

// Lines are from NDOW's and ODFW's reports as the app stored them on 2027-01-02.
const one = (text, date = '2026-12-21') => iceLines(text, date);
const inches = text => one(text)[0]?.inches ?? null;

test('inches of ice, written the ways the agencies write them', () => {
  assert.deepEqual(inches('Ice measurements taken around the reservoir this week are averaging 5-7 inches of good, clear ice.'), [5, 7]);
  assert.deepEqual(inches('Ice measured varied from 3 to 6 inches.'), [3, 6]);
  assert.deepEqual(inches('Ice thickness in areas sampled ranged from 3 inches to 6 inches with the best ice on the north end of the south lake.'), [3, 6]);
  assert.deepEqual(inches('Ice measured 4 to 5 inches in the areas that were assessed.'), [4, 5]);
  assert.deepEqual(inches('The northern shoreline has poor quality ice, even though it is 4+ inches thick.'), [4, 4]);
  assert.deepEqual(inches('As of December 6th there is a minimum of approximately 6.5" of ice.'), [6.5, 6.5]);
  assert.deepEqual(inches('Last weekend the ice thickness was around four inches.'), [4, 4]);
  assert.deepEqual(inches('Ice thickness remains at about two feet with 5-6 inches of hardpacked snow and slush on top.'), [24, 24]);
  assert.deepEqual(inches('Ice ranging from 10-15 inches thick.'), [10, 15]);
});

test('a sentence with two figures gives the whole span', () => {
  assert.deepEqual(inches('South Lake is frozen with about 3 inches of ice, with the dike units varying from open water to 1-2 inches of ice.'), [1, 3]);
});

test('numbers that are not ice thickness are left alone', () => {
  assert.equal(inches('To target trout, try dead sticking a night crawler or bait 2-6 feet under the ice.'), null);
  assert.equal(inches('For yellow perch, 10-20 feet under the ice is usually a sweet spot.'), null);
  assert.equal(inches('Before the ice, shoreline fishing for trout was fair for recently stocked fish in the 9″ range, with a few larger fish being caught.'), null);
  assert.equal(inches('There will likely be some ice on the reservoir soon, and the trout run 10-22".'), null);
});

test('how much of the lake is covered', () => {
  assert.equal(one('Cave Lake is 95% covered in ice.')[0].cover, 95);
  assert.equal(one('Illipah Reservoir is approximately 98% covered in ice.')[0].cover, 98);
  assert.equal(one('Comins Lake is 95% ice covered with small segments of open water in the north lake and in the south lake.')[0].cover, 95);
});

test('stay-off lines are flagged unsafe', () => {
  assert.equal(one('South Fork is covered in unsafe ice.')[0].flag, 'unsafe');
  assert.equal(one('Anglers should not attempt to ice fish at this time.')[0].flag, 'unsafe');
  assert.equal(one('The reservoir is currently ice covered but not safe to walk on.')[0].flag, 'unsafe');
  assert.equal(one('The lake is trying to freeze over, so be wary of thin ice.')[0].flag, 'unsafe');
});

test('open water and forming ice are flagged, plain ice is not', () => {
  assert.equal(one('Fish Lake is slowly filling and is 35 percent full and ice-free.')[0].flag, 'open');
  assert.equal(one('Thin ice has begun forming along reservoir shorelines.')[0].flag, 'forming');
  assert.equal(one('The pond will freeze soon and close for the season.')[0].flag, 'forming');
  assert.equal(one('Cave Lake is 95% covered in ice.')[0].flag, null);
  // Open patches on an iced lake are not "open".
  assert.equal(one('Comins Lake is 95% ice covered with small segments of open water in the north lake and in the south lake.')[0].flag, null);
});

test('frozen bait and ice chests are not lake ice', () => {
  assert.deepEqual(one('Catfish anglers are finding success after dark by fishing frozen anchovies in shallow, grassy coves.'), []);
  assert.deepEqual(one('Bring an ice chest for your catch.'), []);
  assert.deepEqual(one('Keep your fish on ice. The bite has been good on nightcrawlers.'), []);
  assert.deepEqual(one('Bass and crappie fishing has slowed.'), []);
  assert.deepEqual(one(''), []);
  assert.deepEqual(one(null), []);
});

test('a whole report splits into its ice sentences', () => {
  const lines = one('Cave Lake is 95% covered in ice. Ice measured varied from 3 to 6 inches. Trout are biting on PowerBait. Anglers should exercise extreme caution and always carry safety gear (ice picks and ice cleats).');
  assert.equal(lines.length, 3);
  assert.equal(lines[0].date, '2026-12-21');
});

test('a sentence that carries its own date keeps it', () => {
  const [a] = iceLines('No recent reports 11/24/26.. The reservoir is very low but ice-free. The boat ramp is not usable. NO RECENT UPDATES. Last updated 11/24/26.', '2027-02-01');
  assert.equal(a.date, '2026-11-24');
  assert.equal(iceLines('Ice was 6 inches thick on 2/16/26.', '2026-12-18')[0].date, '2026-02-16');
  assert.equal(iceLines('As of December 6, 2022 there is 6 inches of ice.', '2022-12-07')[0].date, '2022-12-06');
});

test('the summary: span of inches, cover, strongest flag, and whether it is current', () => {
  const r = iceReport('Illipah Reservoir is approximately 98% covered in ice. Ice measured 4 to 5 inches in the areas that were assessed. Ice on the western shoreline appears to be poorer quality.', '2026-12-21', '2027-01-02');
  assert.deepEqual(r.inches, [4, 5]); assert.equal(r.cover, 98); assert.equal(r.flag, null); assert.equal(r.ageDays, 12); assert.equal(r.current, true);
  const s = iceReport('South Fork is covered in unsafe ice. Anglers should not attempt to ice fish at this time.', '2026-12-23', '2027-01-02');
  assert.equal(s.flag, 'unsafe'); assert.equal(s.inches, null);
  assert.equal(iceReport('Trout are biting.', '2026-12-23', '2027-01-02'), null);
});

test('current means dated, not in the future, and no older than three weeks', () => {
  const t = 'Cave Lake is 95% covered in ice.';
  assert.equal(ICE_FRESH_DAYS, 21);
  assert.equal(iceReport(t, '2026-12-12', '2027-01-02').current, true);   // 21 days
  assert.equal(iceReport(t, '2026-12-11', '2027-01-02').current, false);  // 22 days
  assert.equal(iceReport(t, '2027-02-01', '2027-01-02').current, false);  // a future date is a wrong date
  assert.equal(iceReport(t, null, '2027-01-02').current, false);
  assert.equal(iceReport(t, null, '2027-01-02').date, null);
});

test('the summary uses only the newest dated lines', () => {
  const r = iceReport('Ice was 6 inches thick on 2/16/26. South Lake is frozen with about 3 inches of ice.', '2026-12-18', '2027-01-02');
  assert.deepEqual(r.inches, [3, 3]); assert.equal(r.date, '2026-12-18'); assert.equal(r.lines.length, 1);
});

// ---------- Review fixes: numbers that are not ice, "no ice" wording, more stay-off wording ----------
const first = (s, d = '2026-12-28') => iceLines(s, d)[0];
test('fish lengths, snow depth and safety advice are never read as ice inches', () => {
  for (const s of [
    'Ice fishing is good for trout averaging 14 inches.',
    'Ice fishing has been good with trout ranging from 12 to 18 inches.',
    'Ice anglers are catching perch measuring 8 to 10 inches.',
    'The ice varies, with fish in the 10-22" range.',
    'There is 6 inches of snow on the ice.',
    'About 3 inches of slush on the ice makes travel hard.',
    'NDOW recommends a minimum of 4 inches of clear ice for foot travel.',
    'Anglers should have at least 4 inches of good ice before walking out.',
    'It takes 5 inches of ice to hold a snowmobile.',
  ]) assert.equal(first(s).inches, null, s);
});
test('real thickness wording still reads', () => {
  assert.deepEqual(first('Ice measurements taken around the reservoir this week are averaging 5-7 inches of good, clear ice.').inches, [5, 7]);
  assert.deepEqual(first('Ice measured varied from 3 to 6 inches.').inches, [3, 6]);
  assert.deepEqual(first('The ice is at least 6 inches thick near the dam.').inches, [6, 6]);
});
test('the thinnest figure in a sentence is kept: "only 2 inches at the inlet", "less than 2 inches thick"', () => {
  assert.deepEqual(first('The ice is 10 inches thick near the dam but only 2 inches at the inlet.').inches, [2, 10]);
  assert.deepEqual(first('Ice is less than 2 inches thick.').inches, [0, 2]);
  assert.deepEqual(first('There is under 3 inches of ice at the boat ramp.').inches, [0, 3]);
});
test('a second, larger number in the sentence never raises the figure', () => {
  assert.deepEqual(first('The ice is 8 inches thick and trout are running 14 to 18 inches.').inches, [8, 8]);
});
test('"no ice" wording reads as open water', () => {
  for (const s of ['There is no ice on the lake.', 'The lake has not frozen yet.', 'Ice came off last week.', 'Fishing has been excellent since ice-off.', 'The reservoir is not frozen.'])
    assert.equal(first(s).flag, 'open', s);
  assert.equal(first('No ice is considered 100% safe, and anglers should always exercise extreme caution.').flag, null);
  assert.equal(first('Comins Lake is 95% ice covered with small segments of open water in the north lake and in the south lake.').flag, null);
});
test('more stay-off wording', () => {
  for (const s of ['The ice is rotten and dangerous.', 'Ice is not recommended for travel.', 'Keep off the ice until it thickens.'])
    assert.equal(first(s).flag, 'unsafe', s);
});
