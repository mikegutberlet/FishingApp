// Ice on the Today screen: one line per favorite water that could be iced, and an "Ice reports" card listing every
// current ice line in Nevada's and Oregon's agency reports (California publishes none). See ice.js.
import { db } from '../db.js';
import { esc } from '../ui.js';
import { STATES } from '../states/index.js';
import { couldIce, iceEvidence, allIceReports } from '../ice.js';
import { todayLine, span, shortDay } from '../ice-model-core.js';
import { openLake } from './lake.js';

// The one line for a water from its evidence (a hole counts for 30 days), or null when there is nothing to say.
const daysAgo = iso => Math.round((Date.now() - Date.parse(iso + 'T12:00')) / 864e5);
export function evidenceLine(ev) {
  const h = ev.lead?.hole;
  return todayLine({ est: ev.est, hole: h && daysAgo(h.date) <= 30 ? { inches: +h.thicknessIn, date: h.date } : null, report: ev.report });
}
// The same for a Today card, where weakening ice is the whole message.
export const lineFor = ev => ev.weak && !ev.unsafe ? `⚠️ Ice weakening (${ev.weak === 'rain' ? 'rain on it' : 'warm spell'}): stay off` : evidenceLine(ev);

// Fills each [data-ice-for] slot on the Today cards of waters that are iced.
export async function fillIceLines(el, favs) {
  const winter = favs.filter(l => couldIce(l));
  if (!winter.length) return;
  const [all, lakes] = await Promise.all([db.all('iceLogs'), db.all('lakes')]);
  for (const lake of winter) iceEvidence(lake, { logs: all.filter(x => x.lakeId === lake.id), allLogs: all, lakes }).then(ev => {
    const slot = el.querySelector(`[data-ice-for="${CSS.escape(lake.id)}"]`);
    const line = ev.iced || ev.unsafe ? lineFor(ev) : null;
    if (slot?.isConnected && line) slot.textContent = line;
  }).catch(() => {});
}

const headline = r => r.flag === 'unsafe' ? ['Unsafe ice', 'bad'] : r.inches ? [span(r.inches), ''] : r.cover != null ? [`${r.cover}% covered`, ''] : r.flag === 'forming' ? ['Ice forming', ''] : r.flag === 'open' ? ['Ice-free', ''] : ['Ice mentioned', ''];
const FIRST = 5;

export async function todayIce(slot) {
  const rows = await allIceReports();
  if (!slot?.isConnected || !rows.length) return;
  const row = (r, i) => {
    const [head, tone] = headline(r.report);
    return `<div class="lake-item" data-ice-row="${i}"><span><b>${esc(r.name)}</b> <span class="muted small">${r.state}</span><br><span class="small">${esc((r.report.lines.find(l => l.flag === 'unsafe') ?? r.report.lines.find(l => l.inches) ?? r.report.lines[0]).text)}</span>
      <br><span class="muted small">${esc(r.agency)}, ${shortDay(r.date)}${r.water ? '' : ' · opens the report ↗'}</span></span><span class="chip ${tone}">${esc(head)}</span></div>`;
  };
  slot.classList.remove('hidden');
  slot.classList.add('kw-icelist');
  slot.innerHTML = `<h3>🧊 Ice reports</h3>${rows.slice(0, FIRST).map(row).join('')}
    ${rows.length > FIRST ? `<details class="small"><summary>${rows.length - FIRST} more</summary>${rows.slice(FIRST).map((r, i) => row(r, i + FIRST)).join('')}</details>` : ''}
    <p class="muted small">What Nevada's and Oregon's agencies wrote about ice in the last three weeks, newest first. California publishes no ice reports. Words from a report, not a promise: check the ice yourself.</p>`;
  slot.querySelectorAll('[data-ice-row]').forEach(el => el.onclick = async () => {
    const r = rows[+el.dataset.iceRow];
    if (!r.water) return void window.open(r.url, '_blank', 'noopener');
    // Your saved water if you have it, otherwise the water as the state lists it (not saved until you say so).
    const S = STATES[r.state], w = r.water;
    const saved = (await db.all('lakes')).find(l => l[S.stockField] != null && String(l[S.stockField]) === String(w.id));
    openLake(saved?.id ?? { unsaved: true, name: w.name, type: w.type ?? 'Lake', state: S.code, county: w.county ?? w.counties, lat: w.lat, lon: w.lon, acres: w.acres ?? null,
      [S.stockField]: w.id, stockingUrl: S.waterUrl(w.id), infoUrl: S.waterUrl(w.id) }, 'plan');
  });
}
