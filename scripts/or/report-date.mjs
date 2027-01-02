// Which date a Recreation Report zone page is for. Zone pages name other dates too (a season opening next month),
// so a date after today is never it: the page's own <time>, else the report's front page, else the newest date on
// the page that has already happened.
export function pickReportDate({ timeEl = null, weekOf = null, pageDates = [] } = {}, today = new Date().toISOString().slice(0, 10)) {
  const past = d => d && d <= today ? d : null;
  return past(timeEl) ?? past(weekOf) ?? pageDates.filter(past).sort().at(-1) ?? null;
}
