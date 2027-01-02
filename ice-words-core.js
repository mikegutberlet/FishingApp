// Reads what a state agency wrote about ice out of its fishing report (NDOW's per-water report, ODFW's Recreation
// Report): which sentences are about lake ice, how thick, how much of the lake is covered, and whether it says stay
// off. Kept free of the app so it can be tested on its own (ice.js feeds it the reports already on the phone).

// An agency line about ice counts as current for three weeks.
export const ICE_FRESH_DAYS = 21;

const HIT = /\bice(?:d|-?free|-?off|-?covered)?\b|\bfrozen\b|\bfroze\b|\bfreez(?:e|es|ing)\s+(?:over|up|soon)\b|\b(?:will|to|may|should)\s+freeze\b/i;
// Bait and coolers: taken out before looking for ice.
const NOT_LAKE_ICE = /\bfrozen\s+(?:anchov|bait|shad|shrimp|herring|sardine|mackerel|squid|minnow|smelt|chicken|corn|cut)\w*|\bice\s+(?:chest|cream|box|maker|machine)s?\b|\bbag(?:s|ged)?\s+of\s+ice\b|\bblock\s+ice\b|\bon\s+ice\b(?!\s+fish)/gi;

const UNSAFE = /\bunsafe\b|\bnot\s+(?:yet\s+)?safe\b|\b(?:should|do)\s+not\s+attempt\b|\b(?:stay|keep)\s+off\b|\btoo\s+thin\b|\bnot\s+(?:yet\s+|quite\s+)?thick\s+enough\b|\bthin\s+ice\b(?!\s+has\s+begun)|\brotten\b|\bdangerous\b|\bhazardous\b|\bnot\s+recommended\b/i;
// "No ice is considered 100% safe" is advice, not open water.
const OPEN = /\bice-?\s?free\b|\bfree\s+of\s+ice\b|\bice\s+(?:is|has|came|went)\s+(?:off|gone|out|come\s+off|melted)\b|\b(?:since|after)\s+ice-?\s?(?:off|out)\b|\bno\s+ice\s+(?:on|at|yet|has|to\s+speak)\b|\b(?:is|has|have)\s+(?:not|n't)\s+(?:yet\s+)?(?:frozen|iced)\b/i;
const FORMING = /\b(?:begun|beginning|starting|started)\s+(?:to\s+)?(?:form|freez)|\bice\s+(?:is\s+)?forming\b|\btrying\s+to\s+freeze\b|\bwill\s+freeze\s+soon\b|\bfreezing\s+over\b|\bice\s+takes\s+hold\b|\bice\s+along\s+(?:the\s+)?shore/i;

// ---------- Inches of ice ----------
// Reports are full of other numbers (fish lengths, snow on the ice, how far under the ice to fish, the thickness
// you need), so a number counts only in two wordings, and a sentence of advice counts for nothing. Whatever is
// unclear is left out: a missing figure costs little, a fish's length read as ice could cost a life.
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const NUM = `(\\d+(?:\\.\\d+)?|${Object.keys(WORDS).join('|')})\\+?`;
const IN = `inch(?:es)?|in\\.|["″”]`, FT = `feet|foot|ft\\.?`;
const LESS = `((?:less|fewer)\\s+than|under|below|not\\s+even|barely)?\\s*`;
const SPAN = `${LESS}${NUM}(?:\\s*(?:${IN}|${FT})?\\s*(?:-|–|to)\\s*${NUM})?\\s*(${IN}|${FT})`;
// "5-7 inches of good, clear ice", "4+ inches thick": only describing words may sit between "of" and "ice".
const THICK_A = new RegExp(`${SPAN}\\s*(?:of\\s+(?:(?!snow|slush|water|on\\b|the\\b)[\\w,]+\\s+){0,3}?ice\\b|thick\\b)`, 'gi');
// "Ice measured varied from 3 to 6 inches", "the ice thickness was around four inches"
const THICK_B = new RegExp(`\\bice\\b(?:\\s+\\w+){0,6}?\\s+(?:thickness|measur\\w*|rang\\w*|vari\\w*|averag\\w*)\\b[^.;]{0,40}?${SPAN}`, 'gi');
// Fish and the people after them between "ice" and the number: it is a fish's length.
const FISHY = /\bfish\w*|\bangl\w*|\btrout\b|\bperch\b|\bbass\b|\bkokanee\b|\bcrappie\b|\bpike\b|\bwipers?\b|\bsalmon\b|\bcatfish\b|\bwalleye\b|\bbluegill\b|\brainbows?\b|\bbrowns?\b|\bcutthroat\b|\bmackinaw\b|\bcatch\w*|\bcaught\b/i;
// What ice you need, not what ice there is.
const ADVICE = /\bminimum\b(?=[^.]*\b(?:for|to|before)\b)|\brecommend\w*|\bshould\s+(?:have|be|wait)\b|\bneeds?\b|\bneeded\b|\brequire[sd]?\b|\bit\s+takes\b|\bto\s+hold\b|\bguideline/i;
// A thinner spot named in the same sentence lowers the low end ("but only 2 inches at the inlet").
const THIN_SPOT = new RegExp(`\\b(?:only|just|as\\s+(?:little|thin)\\s+as|down\\s+to)\\s+(?:about\\s+|around\\s+)?${NUM}\\s*(?:${IN})`, 'gi');
const COVER = /(\d{1,3})\s*(?:%|percent)\s+(?:covered\s+(?:in|with|by)\s+ice|ice[- ]covered|iced\s+over|frozen)/i;

const num = s => WORDS[s.toLowerCase()] ?? +s;
function inchesIn(s) {
  if (ADVICE.test(s)) return null;
  const found = [];
  for (const re of [THICK_A, THICK_B]) for (const m of s.matchAll(re)) {
    if (re === THICK_B && FISHY.test(m[0])) continue;
    const k = /^f/i.test(m[4]) ? 12 : 1, a = num(m[2]) * k, b = m[3] ? num(m[3]) * k : a;
    if (a >= 0.5 && b <= 60 && a <= b) found.push(m[1] ? 0 : a, b);
  }
  if (!found.length) return null;
  let lo = Math.min(...found);
  for (const m of s.matchAll(THIN_SPOT)) { const v = num(m[1]); if (v >= 0.5 && v < lo) lo = v; }
  return [lo, Math.max(...found)];
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const iso = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : null;
const slashDate = s => { const m = s.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/); return m ? iso(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[1], +m[2]) : null; };
// "as of December 6th": with no year, the newest such day not after the report.
function namedDate(s, reportDate) {
  const m = s.match(new RegExp(`\\b(?:as of|on|since)\\s+(${MONTHS.join('|')})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?`, 'i'));
  if (!m) return null;
  const mo = MONTHS.indexOf(m[1].toLowerCase()) + 1;
  if (m[3]) return iso(+m[3], mo, +m[2]);
  if (!reportDate) return null;
  const y = +reportDate.slice(0, 4), d = iso(y, mo, +m[2]);
  return d && d > reportDate ? iso(y - 1, mo, +m[2]) : d;
}
const STAMP = /(?:last\s+updated|no\s+recent\s+(?:reports?|updates?))\s*:?\s*(\d{1,2}\/\d{1,2}\/(?:\d{2}|\d{4}))/gi;

// The sentences about lake ice in a report. Each takes its own date when it carries one ("on 2/16/26", "as of
// December 6th"), else the date stamped on its paragraph ("Last updated 11/24/26"), else the report's.
export function iceLines(text, reportDate = null) {
  const out = [];
  for (const para of String(text ?? '').split(/\n+/)) {
    const stamps = [...para.matchAll(STAMP)].map(m => slashDate(m[1])).filter(Boolean).sort();
    const paraDate = stamps.at(-1) ?? reportDate;
    for (const raw of para.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/)) {
      const s = raw.trim();
      if (!s || !HIT.test(s.replace(NOT_LAKE_ICE, ' '))) continue;
      const own = slashDate(s) ?? namedDate(s, reportDate);
      out.push({
        text: s, date: own && (!reportDate || own <= reportDate) ? own : paraDate,
        inches: inchesIn(s), cover: COVER.test(s) ? Math.min(100, +s.match(COVER)[1]) : null,
        flag: UNSAFE.test(s) ? 'unsafe' : OPEN.test(s) ? 'open' : FORMING.test(s) ? 'forming' : null,
      });
    }
  }
  return out;
}

const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T12:00') - Date.parse(a + 'T12:00')) / 864e5);

// What a report says about ice, from its newest dated lines: { lines, date, inches [lo, hi], cover %, flag, ageDays,
// current }. null when it says nothing. A date after today is a wrong date, so it counts as no date.
export function iceReport(text, reportDate = null, today = localDay()) {
  const all = iceLines(text, reportDate && reportDate <= today ? reportDate : null).map(l => l.date && l.date > today ? { ...l, date: null } : l);
  if (!all.length) return null;
  const date = all.map(l => l.date).filter(Boolean).sort().at(-1) ?? null;
  const lines = all.filter(l => l.date === date);
  const spans = lines.map(l => l.inches).filter(Boolean), covers = lines.map(l => l.cover).filter(c => c != null);
  const ageDays = date ? daysBetween(date, today) : null;
  return {
    lines, date, ageDays, current: date != null && ageDays <= ICE_FRESH_DAYS,
    inches: spans.length ? [Math.min(...spans.map(s => s[0])), Math.max(...spans.map(s => s[1]))] : null,
    cover: covers.length ? Math.max(...covers) : null,
    flag: ['unsafe', 'open', 'forming'].find(f => lines.some(l => l.flag === f)) ?? null,
  };
}
