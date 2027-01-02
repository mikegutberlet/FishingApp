// Ice on a water: gathers the evidence the ice card shows, in order of trust. Your own drilled holes and ice notes
// (store iceLogs), what the state agency wrote about ice (the reports already on the phone), and a rough thickness
// range from the season's weather (ice-model-core.js). Nobody publishes measured ice thickness for these states, so
// the estimate is never shown as a measurement.
//
// Requests, none carrying anything about you but the water's coordinates:
//   Open-Meteo (daily temperature, snowfall and rain at the water since October 1; kept on the phone by day)
//   avalanche.org (the public danger map for the whole country, no coordinates sent; kept 3 hours)
import { db } from './db.js';
import { localKey, addDays, weatherFor, levelChange } from './forecast.js';
import { forLake, reservoirFor, STATES } from './states/index.js';
import { isRiver } from './states/common.js';
import { eqElevation, iceEstimate } from './know-water.js';
import { iceReport } from './ice-words-core.js';
import { seasonStart, iceRange, anchorRange, weakening, coldLine, drawdownFt, isIced, couldIceAt, leadHole, beyondTuned, weatherStale, shortDay } from './ice-model-core.js';
import { trimFeed, zoneAt } from './avalanche-core.js';

const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const dayDiff = (a, b) => Math.round((Date.parse(b + 'T12:00') - Date.parse(a + 'T12:00')) / 864e5);

// Worth one weather request? Lakes from October to May, high enough to freeze (or of unknown elevation).
export const couldIce = (lake, t = Date.now()) => lake?.lat != null && couldIceAt({ river: isRiver(lake), eqElevFt: +lake.elevationFt ? eqElevation(lake) : null, month: new Date(t).getMonth() });

// ---------- The season's weather at the water ----------
// Stored per water as { start, day (fetched on), t, snow, rain } with one value per day from October 1 (null where
// unknown). The forecast service reaches 92 days back, so a water looked at now and then fills in as the season goes;
// the first look later than that asks the archive for the older days once.
const SEASON = 'tb-ice-season:', KEEP = 40;
const seasonKey = (lat, lon) => `${SEASON}${(+lat).toFixed(2)},${(+lon).toFixed(2)}`;
const daily = 'temperature_2m_mean,snowfall_sum,rain_sum';
async function getDaily(url, params) {
  const u = new URL(url);
  u.search = new URLSearchParams({ ...params, daily, timezone: 'auto' });
  const r = await fetch(u, { signal: AbortSignal.timeout?.(10e3) });
  if (!r.ok) throw new Error('Weather unavailable');
  const d = (await r.json()).daily;
  if (!d?.time?.length) throw new Error('No daily weather');
  return d;
}
function merge(s, d) {
  d.time.forEach((day, i) => {
    const k = dayDiff(s.start, day);
    if (k < 0 || !Number.isFinite(d.temperature_2m_mean[i])) return;
    s.t[k] = d.temperature_2m_mean[i]; s.snow[k] = d.snowfall_sum?.[i] ?? 0; s.rain[k] = d.rain_sum?.[i] ?? 0;
  });
}
function prune() {
  const keys = Object.keys(localStorage).filter(k => k.startsWith(SEASON)).map(k => [k, read(k)?.day ?? '']).sort((a, b) => b[1].localeCompare(a[1]));
  for (const [k] of keys.slice(KEEP)) localStorage.removeItem(k);
}
// { start, today (index of today), t, snow, rain, old: true when it could not be refreshed today } or null.
export async function seasonWeather(lat, lon, { net = true } = {}) {
  const today = localKey(), start = seasonStart(today), key = seasonKey(lat, lon), at = dayDiff(start, today);
  let s = read(key);
  if (s?.start !== start) s = null;
  const out = x => x && x.t.some(Number.isFinite) ? { ...x, today: at, old: x.day !== today } : null;
  if (s?.day === today || !net || navigator.onLine === false) return out(s);
  try {
    const next = s ?? { start, t: [], snow: [], rain: [] }, p = { latitude: (+lat).toFixed(2), longitude: (+lon).toFixed(2) };
    const lastKnown = next.t.findLastIndex(Number.isFinite);
    // Days the forecast service can no longer reach and the phone doesn't have: from the archive, asked alongside.
    // If the archive fails the count starts a little late, which only makes the estimate thinner; it is asked again
    // the next day the weather is fetched, while those first days are still missing.
    const missingFrom = next.t.findIndex((v, k) => k <= at - 93 && !Number.isFinite(v)), gap = at > 92 && (lastKnown < at - 92 || missingFrom >= 0);
    const [older, recent] = await Promise.all([
      gap ? getDaily('https://archive-api.open-meteo.com/v1/archive', { ...p, start_date: localKey(addDays(Date.parse(start + 'T12:00'), Math.max(0, missingFrom >= 0 ? missingFrom : lastKnown + 1))), end_date: localKey(addDays(Date.now(), -92)) }).catch(e => { console.warn('ice season archive:', e.message); return null; }) : null,
      getDaily('https://api.open-meteo.com/v1/forecast', { ...p, past_days: Math.min(92, Math.max(1, at)), forecast_days: 3 }),
    ]);
    if (older) merge(next, older);
    merge(next, recent);
    for (let i = 0; i < next.t.length; i++) { next.t[i] ??= null; next.snow[i] ??= null; next.rain[i] ??= null; } // no holes in the stored arrays
    next.day = today;
    if (!write(key, next)) { prune(); write(key, next); } else if (!s) prune();
    return out(next);
  } catch (e) {
    console.warn('ice season weather:', e.message);
    return out(s);
  }
}
const daysTo = (s, i) => s.t.slice(0, i + 1).map((t, k) => ({ t, snow: s.snow[k] ?? 0 }));

// ---------- What the agency wrote ----------
// The ice lines in the state's report for this water: { ...iceReport, agency, url, name } or null. California
// publishes no per-water report.
export async function agencyIce(lake) {
  const S = forLake(lake);
  if (!S?.reportFor || S.code === 'CA') return null;
  const w = await S.reportFor(lake).catch(() => null);
  const r = w?.report ? iceReport(w.report, w.reportDate ?? null) : null;
  return r && { ...r, agency: S.agency, url: w.url, name: w.name };
}

// Every current ice line in Nevada's and Oregon's reports, newest first, for the Today card:
// [{ state, name, date, report (iceReport), url, water (Nevada: the stocked water) }].
export async function allIceReports() {
  const out = [];
  for (const w of await STATES.NV.waters().catch(() => [])) {
    const r = w.report ? iceReport(w.report, w.reportDate ?? null) : null;
    if (r?.current) out.push({ state: 'NV', agency: 'NDOW', name: w.name, date: r.date, report: r, url: w.url, water: w });
  }
  for (const z of (await STATES.OR.recreationReport().catch(() => null))?.reports ?? []) for (const item of z.items ?? []) {
    const r = iceReport(item, z.date ?? null);
    if (r?.current) out.push({ state: 'OR', agency: 'ODFW', name: `${z.zone} zone`, date: r.date, report: r, url: z.url, water: null });
  }
  const rank = r => r.flag === 'unsafe' ? 0 : r.inches ? 1 : 2;
  return out.sort((a, b) => b.date.localeCompare(a.date) || rank(a.report) - rank(b.report) || a.name.localeCompare(b.name));
}

// ---------- The evidence for one water ----------
// { rule (know-water's ice-on/ice-off estimate), holes (yours this season, newest first), lead ({ hole, count }: the
//   thinnest hole of the newest day), wanted (the season's weather is worth a request), lastNote, report,
//   est ({ lo, hi, mid, frozenDays, anchored } in inches, or null), estNote (why there is no estimate), looked (the
//   season's weather was read), saysOpen (open water was noted or reported, so no estimate), old (the weather is a
//   saved copy, from weatherDay), weak ('warm' | 'rain' | null), unsafe (the agency says stay off: no estimate), iced }
// A saved copy of the weather more than three days old gives no estimate; net: false reads only what is saved.
export async function iceEvidence(lake, { logs = null, allLogs = null, lakes = null, net = true } = {}) {
  const today = localKey();
  logs ??= lake.id && !lake.unsaved ? await db.byLake('iceLogs', lake.id) : [];
  logs = [...logs].sort((a, b) => b.date.localeCompare(a.date));
  const rule = iceEstimate(lake, { logs, allLogs: allLogs ?? logs, lakes: lakes ?? [lake] });
  const lastNote = logs[0] ?? null, noteDays = lastNote ? dayDiff(lastNote.date, today) : null;
  const holes = logs.filter(l => +l.thicknessIn > 0 && l.date >= seasonStart(today)); // this season's
  const report = await agencyIce(lake);
  const unsafe = !!(report?.current && report.flag === 'unsafe');
  const saysOpen = (noteDays != null && noteDays <= 14 && lastNote.state === 'open') || (report?.current && report.flag === 'open' && !(noteDays != null && noteDays <= 14));
  let est = null, estNote = null, weak = null, old = false, looked = false, weatherDay = null;
  const look = rule?.state !== 'never' && (couldIce(lake) || (noteDays != null && noteDays <= 30) || report?.current);
  if (look && lake.lat != null) {
    const s = await seasonWeather(lake.lat, lake.lon, { net });
    if (!s) estNote = 'No estimate: the season\'s weather could not be loaded (no signal?).';
    else if (weatherStale(s.day, today)) estNote = `No estimate: the weather here was last saved ${shortDay(s.day)}, too old to go by. It refreshes when you have signal.`;
    else {
      old = s.old; looked = true; weatherDay = s.day;
      const last = Math.min(s.today, s.t.length - 1);
      weak = weakening({ past: s.t.slice(0, last + 1).filter(Number.isFinite), next: s.t.slice(last + 1, last + 3).filter(Number.isFinite), rainMm48: (s.rain[last] ?? 0) + (s.rain[last - 1] ?? 0) });
      if (beyondTuned({ acres: lake.acres, maxDepthFt: lake.maxDepth })) estNote = 'No estimate: this water is bigger or deeper than the ones the estimate was tuned on. Big, deep lakes freeze late, in part or not at all.';
      else if (!saysOpen && !unsafe) {
        const raw = iceRange(daysTo(s, last), { acres: lake.acres });
        const then = ago => iceRange(daysTo(s, Math.max(0, last - ago)), { acres: lake.acres })?.mid ?? 0;
        // One figure per day of drilling: the thinnest hole.
        const thinnest = [...new Set(holes.map(h => h.date))].map(d => leadHole(holes.filter(h => h.date === d)).hole);
        const anchors = thinnest.map(h => ({ inches: +h.thicknessIn, daysAgo: dayDiff(h.date, today), weight: 1 })).filter(a => a.daysAgo >= 0 && a.daysAgo <= 30);
        if (report?.current && report.inches) anchors.push({ inches: (report.inches[0] + report.inches[1]) / 2, daysAgo: Math.max(0, report.ageDays), weight: 0.5 });
        est = anchorRange(raw, anchors.map(a => ({ ...a, modelThen: then(a.daysAgo) })));
      }
    }
  }
  return { rule, holes, lead: leadHole(holes), wanted: !!(look && lake.lat != null), lastNote, noteDays, report, est, estNote, old, weatherDay, looked, saysOpen: !!saysOpen, weak, unsafe, iced: isIced({ noteDays, noteState: lastNote?.state ?? null, report, lo: est?.lo ?? null, ruleState: rule?.state ?? null }) };
}

// A drilled hole: inches of ice, what kind, snow on top, a note and where. Kept with your ice notes (it is one: the
// lake was iced that day), so backups and the ice-off estimate need nothing new.
export const ICE_TYPES = { clear: 'Clear ice', white: 'White ice', slush: 'Slush on top' };
export function logHole(lakeId, { thicknessIn, iceType = null, snowIn = null, note = '', lat = null, lon = null, date = localKey() }) {
  const n = v => v === '' || v == null || !Number.isFinite(+v) ? null : +v;
  return db.put('iceLogs', { lakeId, state: 'iced', date, thicknessIn: n(thicknessIn), iceType: ICE_TYPES[iceType] ? iceType : null, snowIn: n(snowIn), note: String(note ?? '').trim().slice(0, 300), lat: n(lat), lon: n(lon) });
}

// ---------- The day on the ice ----------
// Avalanche danger where the water is: { zone, center, level, danger, advice, link, ends, offSeason, at (ms), old } in a
// forecast zone, { none: true } where no avalanche center forecasts, null when the feed can't be had.
const AVY = 'tb-avy', AVY_H = 3;
export async function avalancheAt(lat, lon) {
  let c = read(AVY);
  if (!(c && Date.now() - c.at < AVY_H * 36e5) && navigator.onLine !== false) {
    try {
      const r = await fetch('https://api.avalanche.org/v2/public/products/map-layer', { signal: AbortSignal.timeout?.(15e3) });
      if (!r.ok) throw new Error(r.status);
      const zones = trimFeed(await r.json());
      if (zones.length) { c = { at: Date.now(), zones }; write(AVY, c); }
    } catch (e) { console.warn('avalanche feed:', e.message); }
  }
  if (!c || Date.now() - c.at > 48 * 36e5) return null; // a forecast two days old is no forecast
  const z = zoneAt(c.zones, lat, lon);
  return z ? { ...z, at: c.at, old: Date.now() - c.at > AVY_H * 36e5 } : { none: true };
}

// The cold for one day ('YYYY-MM-DD') from the forecast: the coldest it feels between 6 am and 6 pm, and the gusts.
export function coldOn(w, day = localKey()) {
  const hours = (w?.hourly?.time ?? []).map((t, i) => t.slice(0, 10) === day ? { h: +t.slice(11, 13), feelsF: w.hourly.apparent_temperature?.[i], gustMph: w.hourly.wind_gusts_10m?.[i] } : null).filter(Boolean);
  return coldLine(hours);
}

// Today's warnings for an iced water: { cold, avy, dropFt }. Each is null when it has nothing to say or can't be had.
export async function iceToday(lake) {
  const [cold, avy, dropFt] = await Promise.all([
    weatherFor(lake.lat, lake.lon).then(w => coldOn(w)).catch(() => null),
    avalancheAt(lake.lat, lake.lon).catch(() => null),
    reservoirFor(lake).then(res => drawdownFt(levelChange(res?.elevation, 14, 4))).catch(() => null),
  ]);
  return { cold, avy, dropFt };
}
