// Avalanche danger for a water: which forecast zone it sits in, from avalanche.org's public map feed (one request
// for the whole country, carrying nothing about you). Kept free of the app so it can be tested on its own.

// The feed, cut down to the three states and to what the card shows. Coordinates to 3 places (about 100 m).
export function trimFeed(geojson) {
  const feats = Array.isArray(geojson?.features) ? geojson.features : [];
  const r3 = ring => ring.map(([x, y]) => [Math.round(x * 1e3) / 1e3, Math.round(y * 1e3) / 1e3]);
  return feats.filter(f => ['CA', 'NV', 'OR'].includes(f?.properties?.state) && f.geometry?.coordinates).map(({ properties: p, geometry: g }) => ({
    p: { zone: p.name, center: p.center, level: p.danger_level, danger: p.danger, advice: p.travel_advice ?? null, link: p.link ?? p.center_link ?? null, ends: p.end_date ?? null, offSeason: !!p.off_season },
    polys: (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]).map(rings => rings.map(r3)),
  }));
}

function inRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// The zone a point is in (its `p`), or null where no avalanche center forecasts.
export function zoneAt(zones, lat, lon) {
  const pt = [+lon, +lat];
  return (zones ?? []).find(z => z.polys.some(rings => inRing(pt, rings[0]) && !rings.slice(1).some(h => inRing(pt, h))))?.p ?? null;
}

// The North American danger scale. No rating (-1, 0): null.
export const dangerText = level => [null, 'Low', 'Moderate', 'Considerable', 'High', 'Extreme'][level] ?? null;
