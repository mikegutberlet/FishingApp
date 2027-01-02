import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trimFeed, zoneAt, dangerText } from '../../avalanche-core.js';

const sq = (x, y, s = 1) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]];
const feed = { type: 'FeatureCollection', features: [
  { type: 'Feature', properties: { name: 'Central Sierra Nevada', center: 'Sierra Avalanche Center', center_id: 'SAC', state: 'CA', danger: 'considerable', danger_level: 3, travel_advice: 'Dangerous avalanche conditions.', link: 'https://www.sierraavalanchecenter.org/forecasts/', start_date: '2027-01-01T15:00:00', end_date: '2027-01-02T15:00:00', off_season: false, color: '#f8931d', warning: { product: null } },
    geometry: { type: 'MultiPolygon', coordinates: [[sq(-120.5, 38.5)], [sq(-119.2, 38.0, 0.5)]] } },
  { type: 'Feature', properties: { name: 'Donut', center: 'Test Center', center_id: 'WAC', state: 'OR', danger: 'moderate', danger_level: 2, off_season: false },
    geometry: { type: 'Polygon', coordinates: [sq(-118, 45, 2), sq(-117.5, 45.5, 1)] } },
  { type: 'Feature', properties: { name: 'Wasatch', center: 'Utah Avalanche Center', center_id: 'UAC', state: 'UT', danger: 'high', danger_level: 4 }, geometry: { type: 'Polygon', coordinates: [sq(-112, 40)] } },
] };

test('the feed is cut down to California, Nevada and Oregon and to what the card shows', () => {
  const z = trimFeed(feed);
  assert.equal(z.length, 2);
  assert.deepEqual(Object.keys(z[0].p).sort(), ['advice', 'center', 'danger', 'ends', 'level', 'link', 'offSeason', 'zone'].sort());
  assert.equal(z[0].p.zone, 'Central Sierra Nevada'); assert.equal(z[0].p.level, 3); assert.equal(z[0].p.ends, '2027-01-02T15:00:00');
  assert.deepEqual(trimFeed(null), []); assert.deepEqual(trimFeed({ features: 'x' }), []);
});

test('a water inside a zone gets that zone, in either part of a two-part zone', () => {
  const z = trimFeed(feed);
  assert.equal(zoneAt(z, 38.7, -120.05).zone, 'Central Sierra Nevada');   // Caples Lake
  assert.equal(zoneAt(z, 38.2, -119.0).zone, 'Central Sierra Nevada');
  assert.equal(zoneAt(z, 40.2, -115.5), null);                            // Ruby Mountains: no center
  assert.equal(zoneAt([], 38.7, -120.05), null);
});

test('a hole in a zone is outside it', () => {
  const z = trimFeed(feed);
  assert.equal(zoneAt(z, 45.2, -117.8).zone, 'Donut');
  assert.equal(zoneAt(z, 46.0, -117.0), null);
});

test('danger levels in words', () => {
  assert.equal(dangerText(1), 'Low'); assert.equal(dangerText(3), 'Considerable'); assert.equal(dangerText(5), 'Extreme');
  assert.equal(dangerText(-1), null); assert.equal(dangerText(0), null); assert.equal(dangerText(undefined), null);
});
