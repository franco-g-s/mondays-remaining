// --- date-line widget (appended after the inlined core/weeks code by scripts/build-scriptable.ts) ---
// Put this on the Lock Screen as the inline widget above the clock.
// Widget parameter: your birth date as YYYY-MM-DD.

const HORIZON_YEARS = 100;

function parseBirth(p) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((p || '').trim());
  if (!m) return null;
  const c = { y: +m[1], m: +m[2], d: +m[3] };
  const back = civilFromDayNumber(dayNumber(c));
  return back.y === c.y && back.m === c.m && back.d === c.d ? c : null;
}

const now = new Date();
const today = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
const birth = parseBirth(args.widgetParameter);

const w = new ListWidget();
if (birth) {
  const s = lifeStats(birth, HORIZON_YEARS, today);
  w.addText(`${MONTHS[today.m - 1]} • ${formatThousands(s.weeksLeft)} weeks left`);
} else {
  w.addText('set birth date in widget parameter');
}
w.refreshAfterDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

Script.setWidget(w);
if (!config.runsInWidget) w.presentAccessoryInline();
Script.complete();
