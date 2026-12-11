// Runs Scriptable script source in a Node sandbox with just enough of Scriptable's API
// (ListWidget, Script, config, args) for the date-line widget. "now" is a fixed local
// wall-clock time [year, monthIndex, day, hour, minute], so results do not depend on the host.
import vm from 'node:vm';

export type ScriptableRun = { texts: string[]; refresh: Date | null; presented: boolean; widgetSet: boolean; completed: boolean };

export function runScriptable(
  source: string,
  widgetParameter: string | null | undefined,
  { runsInWidget = true, now = [2026, 11, 8, 21, 15] as readonly number[] } = {},
): ScriptableRun {
  const out: ScriptableRun = { texts: [], refresh: null, presented: false, widgetSet: false, completed: false };
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...a: any[]) {
      if (a.length === 0) super(now[0], now[1], now[2], now[3], now[4]);
      else super(...(a as [any]));
    }
    static now() { return new FakeDate().getTime(); }
  }
  class ListWidget {
    refreshAfterDate: Date | null = null;
    addText(t: string) { out.texts.push(t); return {}; }
    presentAccessoryInline() { out.presented = true; }
  }
  const ctx = {
    Date: FakeDate,
    ListWidget,
    Script: {
      setWidget(w: ListWidget) { out.widgetSet = true; out.refresh = w.refreshAfterDate; },
      complete() { out.completed = true; },
    },
    config: { runsInWidget, widgetFamily: 'accessoryInline' },
    args: { widgetParameter },
  };
  vm.runInNewContext(source, ctx);
  return out;
}
