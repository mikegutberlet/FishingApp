import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickReportDate } from '../or/report-date.mjs';

test('a date after today is never the report date', () => {
  // The Southwest zone page named February 1, 2027 first; the report was the December 17 one.
  assert.equal(pickReportDate({ timeEl: null, weekOf: '2026-12-17', pageDates: ['2027-02-01', '2026-12-17'] }, '2027-01-02'), '2026-12-17');
  assert.equal(pickReportDate({ timeEl: '2027-02-01', weekOf: null, pageDates: ['2027-02-01'] }, '2027-01-02'), null);
});
test('the page\'s own time element wins, then the front page, then the newest date on the page', () => {
  assert.equal(pickReportDate({ timeEl: '2026-12-30', weekOf: '2026-12-17', pageDates: ['2026-12-01'] }, '2027-01-02'), '2026-12-30');
  assert.equal(pickReportDate({ timeEl: null, weekOf: '2026-12-17', pageDates: ['2026-12-30'] }, '2027-01-02'), '2026-12-17');
  assert.equal(pickReportDate({ timeEl: null, weekOf: null, pageDates: ['2026-11-03', '2026-12-10', '2027-03-01'] }, '2027-01-02'), '2026-12-10');
  assert.equal(pickReportDate({}, '2027-01-02'), null);
});
