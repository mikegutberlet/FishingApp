// The Ice card on the Game plan tab: the evidence for ice on this water in order of trust (your own drilled holes,
// what the state agency wrote, a weather-based estimate that is never a measurement), the ice-on and ice-off dates,
// today's warnings, and the buttons to note the ice or log a hole. See ice.js and ice-model-core.js.
import { db } from '../db.js';
import { esc, fmtDate, status } from '../ui.js';
import { localKey } from '../forecast.js';
import { forLake } from '../states/index.js';
import { ICE_STATES, iceLogsFor, allIceLogs, logIce } from '../know-water.js';
import { iceEvidence, iceToday, couldIce, logHole, ICE_TYPES } from '../ice.js';
import { GUIDE, span, estText, hourText, shortDay } from '../ice-model-core.js';
import { dangerText } from '../avalanche-core.js';

const ago = n => n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
const day = iso => fmtDate(iso).replace(/, \d{4}$/, '');

const holeText = h => [`<b>${+h.thicknessIn} in</b>`, ICE_TYPES[h.iceType] && esc(ICE_TYPES[h.iceType].toLowerCase()), +h.snowIn > 0 && `${+h.snowIn} in snow on top`].filter(Boolean).join(', ');

function reportRow(lake, rep) {
  const S = forLake(lake);
  if (!rep?.current && !couldIce(lake)) return null; // summer: nothing to say
  if (rep?.current) {
    const head = rep.inches ? span(rep.inches) : rep.cover != null ? `${rep.cover}% covered` : { unsafe: 'Unsafe ice', open: 'Ice-free', forming: 'Ice forming' }[rep.flag] ?? 'Ice mentioned';
    return `<b>${head}</b>${rep.inches && rep.cover != null ? `, ${rep.cover}% covered` : ''}
      ${rep.lines.slice(0, 3).map(l => `<div class="small">“${esc(l.text)}”</div>`).join('')}
      <div class="muted small">${esc(rep.agency)}, ${day(rep.date)} (${ago(rep.ageDays)}) · <a href="${esc(rep.url)}" target="_blank" rel="noopener">the report ↗</a></div>`;
  }
  if (rep) return `<span class="muted">Nothing current. ${esc(rep.agency)}'s last ice line is ${rep.date ? `from ${fmtDate(rep.date)}` : 'undated'}, too old to count.</span>`;
  if (S?.code === 'CA') return `<span class="muted">California publishes no ice reports.</span> <a href="https://duckduckgo.com/?q=${encodeURIComponent(`${lake.name} ice fishing report`)}" target="_blank" rel="noopener">Search for a recent report ↗</a>`;
  return S?.reportFor ? `<span class="muted">Nothing about ice in ${esc(S.agency)}'s latest report for this water.</span>` : null;
}

function estimateRow(ev, pending) {
  if (ev.unsafe) return '<span class="muted">None shown: the agency says stay off.</span>';
  if (ev.est) return `<b>roughly ${estText(ev.est).replace(/^about /, '')}</b>
    <div class="muted small">${ev.est.frozenDays ? `From ${ev.est.frozenDays} freezing day${ev.est.frozenDays === 1 ? '' : 's'} at this water` : 'From what was measured'}${ev.est.anchored && ev.est.frozenDays ? ', corrected by what was measured' : ''}. <b>Not a measurement.</b>${ev.old ? ` Weather saved ${shortDay(ev.weatherDay)}.` : ''}</div>`;
  if (ev.saysOpen) return '<span class="muted">None: open water was reported.</span>';
  if (pending) return '<span class="muted">Working it out from the season\'s weather…</span>';
  if (ev.estNote) return `<span class="muted">${esc(ev.estNote)}</span>`;
  return ev.looked ? '<span class="muted">No ice yet by the weather: not enough freezing days so far.</span>' : null;
}

function todayHtml({ cold, avy, dropFt }) {
  const rows = [];
  if (avy?.zone) {
    const d = dangerText(avy.level);
    rows.push(`<div class="kw-watch ${avy.level >= 3 ? 'kw-bad' : ''}">🏔️ Avalanche danger: <b>${d ?? (avy.offSeason ? 'no forecasts yet this season' : 'no rating today')}</b> <span class="muted">(${esc(avy.center)}, ${esc(avy.zone)}${avy.old ? `, saved ${ago(Math.round((Date.now() - avy.at) / 864e5))}` : ''})</span>
      ${d && avy.advice ? `<div class="small">${esc(avy.advice)}</div>` : ''}${avy.link ? `<div class="small"><a href="${esc(avy.link)}" target="_blank" rel="noopener">Read the forecast ↗</a> before crossing or passing under steep slopes.</div>` : ''}</div>`);
  } else if (avy?.none) rows.push('<div class="kw-watch muted">🏔️ No avalanche center forecasts for this area. Steep snowy slopes above the water can still slide.</div>');
  if (cold) rows.push(`<div class="kw-watch ${cold.frostbite ? 'kw-bad' : ''}">🥶 Feels like <b>${Math.round(cold.feelsF)}°F</b> at ${hourText(cold.h)}${cold.gustMph >= 15 ? `, gusts to ${Math.round(cold.gustMph)} mph` : ''}.${cold.frostbite ? ' Bare skin can get frostbite in about 30 minutes.' : ''}</div>`);
  if (dropFt) rows.push(`<div class="kw-watch">📉 The water level is down <b>${dropFt.toFixed(1)} ft</b> in two weeks: ice near shore may be hollow underneath or cracked.</div>`);
  return rows.length ? `<h4>Watch out today</h4>${rows.join('')}` : '';
}

export async function renderIceCard(lake, el, redraw) {
  const [logs, all, lakes] = await Promise.all([lake.unsaved ? [] : iceLogsFor(lake.id), allIceLogs(), db.all('lakes')]);
  logs.sort((a, b) => b.date.localeCompare(a.date));
  const given = { logs, allLogs: all, lakes };
  // What the phone already has first (your holes, the agency's line, a look at the weather saved earlier), so the
  // card never waits on the network; then the season's weather, fetched once a day.
  let ev = await iceEvidence(lake, { ...given, net: false });
  if (!el.isConnected) return;
  const pending = ev.wanted && ev.weatherDay !== localKey() && navigator.onLine !== false;
  paint(lake, el, redraw, logs, ev, pending);
  if (!pending) return;
  ev = await iceEvidence(lake, given);
  // Not while a hole is being typed in.
  if (el.isConnected && el.querySelector('.kw-hole:not(.hidden)') == null) paint(lake, el, redraw, logs, ev, false);
}

function paint(lake, el, redraw, logs, ev, pending) {
  const ice = ev.rule;
  if (!ice && !ev.iced && !ev.est && !ev.report?.current && !logs.length) { el.innerHTML = pending ? '<div class="card"><h3>🧊 Ice</h3><p class="muted small">Checking the ice…</p></div>' : ''; return; }
  const lead = ev.lead, hole = lead?.hole;
  const going = ice?.state === 'going';
  const rows = [
    hole && ['Your last hole', `${holeText(hole)}${lead.count > 1 ? ` <span class="muted small">(thinnest of ${lead.count} holes that day)</span>` : ''}<div class="muted small">${day(hole.date)}, ${ago(Math.max(0, Math.round((Date.now() - Date.parse(hole.date + 'T12:00')) / 864e5)))}${hole.note ? ` · ${esc(hole.note)}` : ''}</div>`],
    ['Reported', reportRow(lake, ev.report)],
    ['Estimate', estimateRow(ev, pending)],
  ].filter(r => r && r[1]);
  // A thaw or rain only matters where there is ice to weaken.
  const weak = ev.weak && (ev.iced || ev.est || hole) ? ev.weak : null;
  el.innerHTML = `<div class="card kw-icecard"><h3>🧊 Ice</h3>
    ${ev.unsafe ? `<div class="kw-warn kw-bad small">⚠️ <b>${esc(ev.report.agency)} says stay off</b> (${day(ev.report.date)}): “${esc(ev.report.lines.find(l => l.flag === 'unsafe')?.text ?? '')}”</div>` : ''}
    ${weak || going ? `<div class="kw-warn small">⚠️ <b>Stay off the ice.</b> ${weak === 'rain' ? 'Rain on the ice in the last two days' : weak === 'warm' ? 'Two days in a row above 36°F' : 'The ice is likely going out'}: ice weakens fast whatever its thickness.${going ? ' Spring ice is rotten.' : ''}</div>` : ''}
    ${rows.length ? `<div class="kw-lines">${rows.map(([k, v]) => `<div class="kw-line"><span class="muted small">${k}</span><div>${v}</div></div>`).join('')}</div>` : ''}
    ${ice ? `<p><b>${esc(ice.text)}</b></p>
      <p class="muted small">${esc(ice.basis)} (${Math.round(+lake.elevationFt).toLocaleString()} ft${Math.abs(ice.e - lake.elevationFt) > 200 ? `, counts like ${Math.round(ice.e / 100) * 100} ft at this latitude` : ''}). Snowy winters run late, dry ones early.</p>` : ''}
    ${ice?.state === 'never' ? '' : lake.unsaved ? '<p class="muted small">Save this water to log a hole or note the ice when you see it; your notes sharpen the estimates for all your high waters.</p>'
      : `<div class="row kw-ice-acts"><button data-hole class="primary">🕳️ Log a hole</button>${Object.entries(ICE_STATES).map(([k, [i, label]]) => `<button data-ice="${k}">${i} ${label} today</button>`).join('')}</div>
      <form class="form kw-hole hidden"><div class="row"><label>Ice, inches <input name="thicknessIn" type="number" inputmode="decimal" min="0.5" max="60" step="0.5" required></label>
          <label>Snow on top, inches <input name="snowIn" type="number" inputmode="decimal" min="0" max="120" step="0.5"></label></div>
        <label>Kind of ice <select name="iceType"><option value="">Not sure</option>${Object.entries(ICE_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <label>Note <input name="note" maxlength="300" placeholder="Where on the lake, what it was like" autocomplete="off"></label>
        <label class="check"><input type="checkbox" name="gps" ${navigator.geolocation ? 'checked' : 'disabled'}> Save where I am standing</label>
        <div class="row"><button class="primary">Save hole</button><button type="button" data-hole-cancel>Cancel</button></div></form>`}
    <div class="kw-ice-today"></div>
    <details class="small"><summary>How thick is enough</summary>
      <table class="kw-guide"><tbody>${GUIDE.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>
      <p class="muted">For new, clear ice. White ice (refrozen snow and slush) is about half as strong: double these. Thickness varies across a lake: it is thinner at inlets, springs, narrows, docks and dark patches, so check as you go. No ice is ever certain. From the <a href="https://dnr.state.mn.us/safety/ice/thickness.html" target="_blank" rel="noopener">Minnesota DNR ↗</a>.</p></details>
    ${logs.length ? `<details class="small"><summary>Your ice notes (${logs.length})</summary>${logs.slice(0, 30).map(l => `<div class="lake-item"><span>${fmtDate(l.date)} · ${+l.thicknessIn > 0 ? `🕳️ ${holeText(l)}${l.note ? ` · ${esc(l.note)}` : ''}` : `${ICE_STATES[l.state]?.[0] ?? ''} ${esc(ICE_STATES[l.state]?.[1] ?? l.state)}`}</span><button class="danger" data-icedel="${esc(l.id)}">✕</button></div>`).join('')}</details>` : ''}</div>`;
  el.querySelectorAll('[data-ice]').forEach(b => b.onclick = async () => { await logIce(lake.id, b.dataset.ice); redraw(); });
  el.querySelectorAll('[data-icedel]').forEach(b => b.onclick = async () => { await db.del('iceLogs', b.dataset.icedel); redraw(); });
  const form = el.querySelector('.kw-hole');
  if (form) {
    el.querySelector('[data-hole]').onclick = () => { form.classList.remove('hidden'); form.thicknessIn.focus(); };
    el.querySelector('[data-hole-cancel]').onclick = () => form.classList.add('hidden');
    form.onsubmit = async e => {
      e.preventDefault();
      if (form.dataset.saving) return; // a second tap while the phone finds where you are
      form.dataset.saving = '1';
      const f = Object.fromEntries(new FormData(form));
      // Where you stand, if the phone answers within a few seconds; the hole is saved either way.
      const at = form.gps.checked ? await new Promise(res => navigator.geolocation.getCurrentPosition(p => res(p.coords), () => res(null), { timeout: 5000, maximumAge: 60000 })) : null;
      await logHole(lake.id, { ...f, lat: at?.latitude, lon: at?.longitude });
      status(`Hole saved: ${+f.thicknessIn} in of ice`);
      redraw();
    };
  }
  // Today's warnings matter on ice: fetched after the card is up.
  if (ev.iced || going) iceToday(lake).then(t => { const slot = el.querySelector('.kw-ice-today'); if (slot) slot.innerHTML = todayHtml(t); }).catch(() => {});
}
