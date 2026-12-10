/**
 * Romanian holiday email schedule (Europe/Bucharest).
 * Used by Admin UI; Edge Function mirrors the same rules.
 */

export const HOLIDAY_CAMPAIGN_KEYS = [
  'holiday_christmas',
  'holiday_new_year',
  'holiday_easter',
  'holiday_national_day',
  'holiday_labour_day',
] as const;

export type HolidayCampaignKey = (typeof HOLIDAY_CAMPAIGN_KEYS)[number];

export const HOLIDAY_SEND_HOUR_BUCHAREST = 12;
/** Continue multi-day fan-out for this many days after the holiday (free-tier pacing). */
export const HOLIDAY_SEND_WINDOW_DAYS = 14;

const TZ = 'Europe/Bucharest';

export type HolidayScheduleEntry = {
  campaignKey: HolidayCampaignKey;
  /** Calendar date of the holiday (YYYY-MM-DD) in Bucharest for the next/upcoming occurrence. */
  holidayDate: string;
  /** Next scheduled send moment (ISO), noon Bucharest on holidayDate (or today if in window). */
  nextSendAt: string;
  /** Whole days from Bucharest today until holidayDate (0 = today or in progress window). */
  daysUntil: number;
  /** Year associated with this occurrence. */
  campaignYear: number;
  /** True when today is within [holidayDate, holidayDate + WINDOW). */
  inSendWindow: boolean;
};

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

/** YYYY-MM-DD in Europe/Bucharest for an instant. */
export function bucharestYmd(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function ymdParts(ymd: string): { y: number; m: number; d: number } {
  const [y, m, d] = ymd.split('-').map(Number);
  return { y, m, d };
}

function ymdFromParts(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/** Compare YYYY-MM-DD lexicographically. */
function cmpYmd(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function addDaysYmd(ymd: string, days: number): string {
  const { y, m, d } = ymdParts(ymd);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return ymdFromParts(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate());
}

function diffDaysYmd(from: string, to: string): number {
  const a = ymdParts(from);
  const b = ymdParts(to);
  const t0 = Date.UTC(a.y, a.m - 1, a.d);
  const t1 = Date.UTC(b.y, b.m - 1, b.d);
  return Math.round((t1 - t0) / 86_400_000);
}

/**
 * Orthodox Easter (Gregorian date) — Meeus algorithm used in Romania.
 */
export function orthodoxEasterYmd(year: number): string {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31); // 3 = March, 4 = April (Julian)
  const day = ((d + e + 114) % 31) + 1;
  // Julian → Gregorian: +13 days for 1900–2099
  const julian = new Date(Date.UTC(year, month - 1, day));
  julian.setUTCDate(julian.getUTCDate() + 13);
  return ymdFromParts(julian.getUTCFullYear(), julian.getUTCMonth() + 1, julian.getUTCDate());
}

function fixedHolidayYmd(year: number, month: number, day: number): string {
  return ymdFromParts(year, month, day);
}

function holidayDateForYear(key: HolidayCampaignKey, year: number): string {
  switch (key) {
    case 'holiday_christmas':
      return fixedHolidayYmd(year, 12, 25);
    case 'holiday_new_year':
      return fixedHolidayYmd(year, 1, 1);
    case 'holiday_national_day':
      return fixedHolidayYmd(year, 12, 1);
    case 'holiday_labour_day':
      return fixedHolidayYmd(year, 5, 1);
    case 'holiday_easter':
      return orthodoxEasterYmd(year);
    default:
      return fixedHolidayYmd(year, 1, 1);
  }
}

/** Noon Bucharest as ISO UTC for a calendar YMD. */
export function noonBucharestIso(ymd: string): string {
  // Europe/Bucharest is UTC+2 or UTC+3; format via locale parts then approximate with offset probe.
  const { y, m, d } = ymdParts(ymd);
  // Start from UTC noon and adjust until Bucharest local hour is 12.
  let guess = new Date(Date.UTC(y, m - 1, d, 10, 0, 0)); // often UTC+2 → 12:00
  for (let i = 0; i < 6; i += 1) {
    const hour = Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: TZ,
        hour: 'numeric',
        hour12: false,
      }).format(guess),
    );
    const day = bucharestYmd(guess);
    if (day === ymd && hour === HOLIDAY_SEND_HOUR_BUCHAREST) return guess.toISOString();
    const delta = HOLIDAY_SEND_HOUR_BUCHAREST - hour;
    guess = new Date(guess.getTime() + delta * 3_600_000);
    // If day drifted, nudge back
    if (bucharestYmd(guess) < ymd) guess = new Date(guess.getTime() + 3_600_000);
    if (bucharestYmd(guess) > ymd) guess = new Date(guess.getTime() - 3_600_000);
  }
  return guess.toISOString();
}

/**
 * Next occurrence of a holiday on or after `todayYmd` (Bucharest).
 * If today is inside the post-holiday send window, returns that occurrence.
 */
export function nextOccurrence(
  key: HolidayCampaignKey,
  todayYmd = bucharestYmd(),
): { holidayDate: string; campaignYear: number; inSendWindow: boolean } {
  const todayYear = ymdParts(todayYmd).y;
  for (let y = todayYear - 1; y <= todayYear + 1; y += 1) {
    const holidayDate = holidayDateForYear(key, y);
    const windowEnd = addDaysYmd(holidayDate, HOLIDAY_SEND_WINDOW_DAYS);
    if (cmpYmd(todayYmd, holidayDate) >= 0 && cmpYmd(todayYmd, windowEnd) < 0) {
      return { holidayDate, campaignYear: y, inSendWindow: true };
    }
    if (cmpYmd(holidayDate, todayYmd) >= 0) {
      return { holidayDate, campaignYear: y, inSendWindow: false };
    }
  }
  const holidayDate = holidayDateForYear(key, todayYear + 1);
  return { holidayDate, campaignYear: todayYear + 1, inSendWindow: false };
}

export function getHolidayScheduleEntry(
  key: HolidayCampaignKey,
  now = new Date(),
): HolidayScheduleEntry {
  const todayYmd = bucharestYmd(now);
  const { holidayDate, campaignYear, inSendWindow } = nextOccurrence(key, todayYmd);
  const daysUntil = Math.max(0, diffDaysYmd(todayYmd, holidayDate));
  const sendYmd = inSendWindow ? todayYmd : holidayDate;
  return {
    campaignKey: key,
    holidayDate,
    nextSendAt: noonBucharestIso(sendYmd),
    daysUntil: inSendWindow ? 0 : daysUntil,
    campaignYear,
    inSendWindow,
  };
}

export function listHolidaySchedule(now = new Date()): HolidayScheduleEntry[] {
  return HOLIDAY_CAMPAIGN_KEYS.map((key) => getHolidayScheduleEntry(key, now)).sort((a, b) =>
    a.holidayDate.localeCompare(b.holidayDate),
  );
}

/** Campaigns that should run a fan-out batch today (Bucharest). */
export function openCampaignsToday(todayYmd = bucharestYmd()): {
  campaignKey: HolidayCampaignKey;
  campaignYear: number;
  holidayDate: string;
}[] {
  const out: { campaignKey: HolidayCampaignKey; campaignYear: number; holidayDate: string }[] = [];
  for (const key of HOLIDAY_CAMPAIGN_KEYS) {
    const occ = nextOccurrence(key, todayYmd);
    if (occ.inSendWindow) {
      out.push({
        campaignKey: key,
        campaignYear: occ.campaignYear,
        holidayDate: occ.holidayDate,
      });
    }
  }
  return out;
}

export function isHolidayCampaignKey(key: string | null | undefined): key is HolidayCampaignKey {
  return !!key && (HOLIDAY_CAMPAIGN_KEYS as readonly string[]).includes(key);
}
