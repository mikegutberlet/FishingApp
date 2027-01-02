// The rules behind the ice card: a rough ice thickness range from the season's daily air temperatures, how your own
// holes and agency reports correct it, what counts as "iced", and the day's warnings (weakening ice, cold, a
// dropping reservoir). Kept free of the app so it can be tested on its own (ice.js gathers the inputs).
//
// THE ESTIMATE IS NOT A MEASUREMENT. Nobody publishes measured ice thickness for lakes in California, Nevada or
// Oregon, so this grows ice from the weather and is tuned against past ice reports
// (scripts/test/fixtures/ice-cases.json: Wildhorse, Cave Lake, Comins, Illipah, Ruby Lake, South Fork, Caples).
// It always comes as a range. The rules, with the values that fit those reports best (16 of 17 overlap):
//   - Freeze-up: freezing degree days (°C below freezing, summed by day; a thaw day takes them back) must reach
//     LAG0 + LAG_SIZE x sqrt(acres) before ice forms. Bigger lakes take longer to cool.
//   - Growth on a freezing day follows Stefan's law: thickness² grows by ALPHA² x degrees below freezing.
//   - A thaw day melts MELT cm per degree above freezing.
//   - Snow that falls on the ice on freezing days adds SNOW_ICE cm of white ice per cm of snowfall (flooded,
//     refrozen slush: most of a Sierra lake's ice), which melts SNOW_MELT cm per degree on thaw days.
import { dangerText } from './avalanche-core.js';
const ALPHA = 1.2, LAG0 = 6, LAG_SIZE = 0.3, MELT = 0.2, SNOW_ICE = 0.12, SNOW_MELT = 0.05;
const SPREAD = 1 / 3;       // the range is the middle give or take a third, so the high end is twice the low end
const MIN_WIDTH = 3;        // ...and never narrower than 3 in
const CM_PER_IN = 2.54;

// 'YYYY-MM-DD' -> the October 1 the ice season began on.
export const seasonStart = day => `${+day.slice(0, 4) - (+day.slice(5, 7) >= 10 ? 0 : 1)}-10-01`;

const around = (mid, spread) => {
  const half = Math.max(mid * spread, MIN_WIDTH / 2), lo = Math.max(0, mid - half);
  return { lo, hi: Math.max(mid + half, lo + MIN_WIDTH), mid };
};

// days: [{ t: daily mean °C, snow: cm of snowfall }] from October 1, oldest first. Inches: { lo, hi, mid, fdd (freezing
// degree days since freeze-up), frozenDays }, or null when no ice has formed (or it has melted off).
export function iceRange(days, { acres = 50 } = {}) {
  const lag = LAG0 + LAG_SIZE * Math.sqrt(+acres > 0 ? +acres : 50);
  let cooling = 0, black = 0, white = 0, frozen = false, fdd = 0, frozenDays = 0;
  for (const { t, snow = 0 } of days ?? []) {
    if (!Number.isFinite(t)) continue;
    if (!frozen) {
      cooling = Math.max(0, cooling - t);
      if (cooling >= lag) { frozen = true; black = white = fdd = frozenDays = 0; }
    } else if (t < 0) {
      black = Math.sqrt(black * black + ALPHA * ALPHA * -t); white += SNOW_ICE * (snow || 0); fdd += -t; frozenDays++;
    } else {
      black = Math.max(0, black - MELT * t); white = Math.max(0, white - SNOW_MELT * t);
      if (!black && !white) { frozen = false; cooling = 0; }
    }
  }
  const mid = (black + white) / CM_PER_IN;
  return frozen && mid >= 0.5 ? { ...around(mid, SPREAD), fdd: Math.round(fdd), frozenDays } : null;
}

// Pulls the estimate toward what was measured. anchors: [{ inches, daysAgo, weight (1 your hole, 0.5 an agency
// figure), modelThen (the estimate's middle on that day, 0 if it had no ice) }]. The strongest one counts: full
// weight today, fading to nothing over 30 days. The range narrows with it, and its low end never sits above the
// measurement plus what the estimate has grown since.
export function anchorRange(raw, anchors = []) {
  const best = anchors.map(a => ({ ...a, w: a.weight * (1 - a.daysAgo / 30) })).filter(a => a.w > 0 && a.inches >= 0).sort((a, b) => b.w - a.w || a.daysAgo - b.daysAgo)[0];
  if (!best) return raw;
  const mid0 = raw?.mid ?? 0, then = best.modelThen ?? 0;
  const mid = then >= 1 ? mid0 * (1 + best.w * (Math.min(2.5, Math.max(0.4, best.inches / then)) - 1)) : mid0 + best.w * (best.inches - then);
  if (mid < 0.5) return raw;
  const r = around(mid, SPREAD * (1 - 0.5 * best.w));
  const cap = best.inches + Math.max(0, mid0 - then);
  if (r.lo > cap) r.lo = cap;
  return { ...raw, ...r, anchored: true };
}

// Ice that is getting weaker: 'warm' after two days in a row with a daily mean above 36 °F (in the last three days
// or the next two), 'rain' after a quarter inch of rain on it in two days. past: daily means in °C, newest last;
// next: the forecast's, soonest first.
const WARM_C = (36 - 32) * 5 / 9, RAIN_MM = 6.35;
export function weakening({ past = [], next = [], rainMm48 = 0 } = {}) {
  const run = [...past.slice(-3), ...next.slice(0, 2)];
  if (run.some((t, i) => i && t > WARM_C + 1e-9 && run[i - 1] > WARM_C + 1e-9)) return 'warm';
  return rainMm48 >= RAIN_MM ? 'rain' : null;
}

// The coldest it will feel out on the ice between 6 am and 6 pm, and the strongest gust. hours: [{ h, feelsF,
// gustMph }]. Frostbite in about 30 minutes at a wind chill of -18 °F (National Weather Service).
export function coldLine(hours = []) {
  const day = hours.filter(x => x.h >= 6 && x.h <= 18 && Number.isFinite(x.feelsF));
  if (!day.length) return null;
  const worst = day.reduce((a, b) => b.feelsF < a.feelsF ? b : a);
  return { feelsF: worst.feelsF, h: worst.h, gustMph: Math.max(...day.map(x => x.gustMph ?? 0)), frostbite: worst.feelsF <= -18 };
}

// A reservoir drawn down under its ice leaves the shore ice hanging: feet fallen in two weeks, when a foot or more.
export const drawdownFt = change14 => Number.isFinite(change14) && change14 <= -1 ? -change14 : null;

// Is the water iced, for the ice gear, the avalanche line and the Today line? Your own note from the last two weeks
// decides it. Otherwise: a current agency ice line that says stay off, gives a thickness or has the lake at least
// half covered (one that only mentions ice decides nothing; ice-free means not iced), an estimate whose low end is
// 2 in or more, or the elevation-and-date rule (know-water.js).
export function isIced({ noteDays = null, noteState = null, report = null, lo = null, ruleState = null } = {}) {
  if (noteDays != null && noteDays <= 14 && noteState) return noteState !== 'open';
  if (report?.current && report.flag === 'open') return false;
  if (report?.current && (report.flag === 'unsafe' || (report.flag !== 'forming' && (report.inches || report.cover >= 50)))) return true;
  return lo >= 2 || ruleState === 'iced';
}

// Where ice is worth a look (one weather request): lakes, October to May, at 4,500 ft or the same cold farther
// north (eqElevation in know-water.js). Elevation unknown: look.
export const couldIceAt = ({ river = false, eqElevFt = null, month }) => !river && (month >= 9 || month <= 4) && (eqElevFt == null || eqElevFt >= 4500);

// How much new clear ice holds what (Minnesota DNR, dnr.state.mn.us/safety/ice/thickness.html). White ice is about
// half as strong: double these.
export const GUIDE = [
  ['Under 4 in', 'Stay off'], ['4 in', 'On foot'], ['5 to 7 in', 'Snowmobile or small ATV'],
  ['9 to 10 in', 'Small car'], ['11 to 12 in', 'Small truck'], ['13 in and up', 'Medium truck'],
];

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const shortDay = iso => `${MON[+iso.slice(5, 7) - 1]} ${+iso.slice(8, 10)}`;
export const span = ([a, b]) => a === b ? `${a} in` : a === 0 ? `under ${b} in` : `${a} to ${b} in`;
// The low end is never rounded up.
export const estText = est => `about ${span([Math.floor(est.lo), Math.max(Math.floor(est.lo), Math.round(est.hi))])}`;

// Your holes, newest first: the one that leads is the thinnest drilled on the newest day. { hole, count (that day) }.
export function leadHole(holes = []) {
  const day = holes.filter(h => h.date === holes[0]?.date);
  return day.length ? { hole: day.reduce((a, b) => +b.thicknessIn < +a.thicknessIn ? b : a), count: day.length } : null;
}

// The estimate was tuned on reservoirs and lakes up to about 1,600 acres and 70 ft deep. Far bigger or deeper water
// holds its heat and freezes late, in part or not at all (Donner Lake), so it gets no number.
export const beyondTuned = ({ acres = null, maxDepthFt = null } = {}) => +acres > 3000 || +maxDepthFt > 150;

// A saved copy of the season's weather is good for three days: after that a thaw could have come and gone unseen.
export const weatherStale = (savedDay, today) => Math.round((Date.parse(today + 'T12:00') - Date.parse(savedDay + 'T12:00')) / 864e5) > 3;

// The one line a Today card shows: { est, hole: { inches, date }, report: { agency, date, inches, cover, flag,
// current } }. An agency stay-off line leads and drops the estimate; an agency ice-free line says nothing.
export function todayLine({ est = null, hole = null, report = null } = {}) {
  const rep = report?.current ? report : null;
  if (rep?.flag === 'unsafe') return `⚠️ Ice: ${rep.agency} ${shortDay(rep.date)} says unsafe, stay off`;
  if (rep?.flag === 'open') return null;
  const parts = [
    hole && `your hole ${shortDay(hole.date)}: ${hole.inches} in`,
    rep?.inches ? `${rep.agency} ${shortDay(rep.date)}: ${span(rep.inches)}` : rep?.cover != null ? `${rep.agency} ${shortDay(rep.date)}: ${rep.cover}% covered` : null,
    est && `${estText(est)} est.`,
  ].filter(Boolean);
  return parts.length ? `🧊 Ice: ${parts.join(', ')}` : null;
}

// ---------- The "On the ice" checklist ----------
export const hourText = h => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
const WEAK = { rain: 'Rain on the ice in the last two days', warm: 'Two days in a row above 36°F' };
// Items for an iced water, in order: what is known about the ice (a warning when the agency says stay off or the
// ice is weakening), frostbite cold, avalanche danger of Considerable or worse, then the gear ([[key, text]]).
// line is todayLine's text; cold is coldLine's result; avy is the zone from avalanche-core.
export function iceItems({ gear = [], line = null, unsafe = false, weak = null, cold = null, avy = null } = {}) {
  const words = line?.replace(/^\S+ Ice: /, '').replace(/\.$/, '') ?? '';
  const said = words ? `${words[0].toUpperCase()}${words.slice(1)}. ` : '';
  const first = unsafe ? { tone: 'warn', text: `Stay off the ice: ${said.trim()}` }
    : weak ? { tone: 'warn', text: `${WEAK[weak]}: ice weakens fast whatever its thickness. Stay off unless you can check it from shore. ${said}`.trim() }
    : { tone: 'info', text: `${said || 'No ice report or estimate for this water. '}Check as you go: at least 4 in of clear ice on foot, twice that for white ice.` };
  return [
    { id: 'ice-now', ...first },
    cold?.frostbite && { id: 'ice-cold', tone: 'warn', text: `Feels like ${Math.round(cold.feelsF)}°F at ${hourText(cold.h)}: bare skin can get frostbite in about 30 minutes. Cover face and hands, bring spare gloves.` },
    avy?.level >= 3 && { id: 'ice-avy', tone: 'warn', text: `Avalanche danger is ${dangerText(avy.level)} (${avy.center}, ${avy.zone}): stay out from under steep snowy slopes on the way in and on the ice.`, link: avy.link ?? null },
    ...gear.map(([k, text]) => ({ id: `ice-${k}`, text })),
  ].filter(Boolean);
}
