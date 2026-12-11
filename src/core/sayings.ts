// The rabbit's weekly sayings: a large part for the watch face and a caption for the strip
// under the icons. Pure; the week turns over on Monday like everything else.
import { lifeStats, dayNumber, birthdayIn, rowStart, formatThousands, type CivilDate } from './weeks.ts';

export type SayingId = 'mondaysLeft' | 'percent' | 'weekOver' | 'lifeAsWeek' | 'lifeAsDay' | 'toBirthday' | 'daysLeftInYear' | 'wakingWeeks' | 'wakingYears' | 'usableWeeks';

export const SAYING_IDS: readonly SayingId[] = ['mondaysLeft', 'percent', 'weekOver', 'lifeAsWeek', 'lifeAsDay', 'toBirthday', 'daysLeftInYear', 'wakingWeeks', 'wakingYears', 'usableWeeks'];

export type Saying = { face: string[]; caption: string };

export type SayingContext = { birth: CivilDate; horizonYears: number; today: CivilDate; sleepHours: number | null; usableYears?: number };

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const ASSUMED_SLEEP_HOURS = 8;

/** One saying per week; consecutive weeks differ whenever there are at least two ids. */
export function sayingIdFor(ids: readonly SayingId[], weeksLived: number): SayingId {
  return ids[((weeksLived % ids.length) + ids.length) % ids.length];
}

/** Minutes after midnight on a 24-hour clock: 5 -> 00:05, 780 -> 13:00. */
export function clock24(minutes: number): string {
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function renderSaying(id: SayingId, ctx: SayingContext): Saying {
  const s = lifeStats(ctx.birth, ctx.horizonYears, ctx.today);
  switch (id) {
    case 'mondaysLeft':
      return { face: [formatThousands(s.weeksLeft)], caption: 'Mondays left' };
    case 'percent':
      return { face: [`${(s.fraction * 100).toFixed(2)}%`], caption: 'of your weeks lived' };
    case 'weekOver':
      return { face: ['Week', formatThousands(s.weeksLived)], caption: 'is over' };
    case 'lifeAsWeek': {
      const m = Math.floor(s.fraction * 7 * 1440);
      return { face: [WEEKDAYS[Math.min(6, Math.floor(m / 1440))], clock24(m % 1440)], caption: `if ${ctx.horizonYears} years were one week` };
    }
    case 'lifeAsDay': {
      return { face: [clock24(Math.min(1439, Math.floor(s.fraction * 1440)))], caption: `if ${ctx.horizonYears} years were one day` };
    }
    case 'toBirthday': {
      let next = birthdayIn(ctx.birth, ctx.today.y);
      if (dayNumber(next) < dayNumber(ctx.today)) next = birthdayIn(ctx.birth, ctx.today.y + 1);
      const days = dayNumber(next) - dayNumber(ctx.today), age = next.y - ctx.birth.y;
      if (days === 0) return { face: [String(age)], caption: 'years old today' };
      if (days < 7) return { face: [String(days)], caption: `${days === 1 ? 'day' : 'days'} until you're ${age}` };
      const weeks = Math.floor(days / 7);
      return { face: [String(weeks)], caption: `${weeks === 1 ? 'week' : 'weeks'} until you're ${age}` };
    }
    case 'daysLeftInYear': {
      const y = ctx.today.y;
      const days = dayNumber({ y, m: 12, d: 31 }) - dayNumber(ctx.today);
      if (days === 0) return { face: ['last'], caption: `day of ${y}` };
      return { face: [String(days)], caption: `${days === 1 ? 'day' : 'days'} left in ${y}` };
    }
    case 'wakingWeeks': {
      const sleep = ctx.sleepHours ?? ASSUMED_SLEEP_HOURS;
      const caption = ctx.sleepHours === null ? `waking weeks left (${ASSUMED_SLEEP_HOURS} h sleep assumed)` : 'waking weeks left';
      return { face: [formatThousands(Math.round((s.weeksLeft * (24 - sleep)) / 24))], caption };
    }
    case 'usableWeeks': {
      if (ctx.usableYears === undefined) throw new Error('usableWeeks needs usableYears');
      const unusable = (rowStart(ctx.birth, ctx.horizonYears) - rowStart(ctx.birth, ctx.usableYears)) / 7;
      return { face: [formatThousands(Math.max(0, s.weeksLeft - unusable))], caption: 'usable weeks left' };
    }
    case 'wakingYears': {
      const sleep = ctx.sleepHours ?? ASSUMED_SLEEP_HOURS;
      const caption = ctx.sleepHours === null ? `waking years left (${ASSUMED_SLEEP_HOURS} h sleep assumed)` : 'waking years left';
      return { face: [((ctx.horizonYears * (1 - s.fraction) * (24 - sleep)) / 24).toFixed(1)], caption };
    }
  }
}
