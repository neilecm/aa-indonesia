export interface SobrietyMilestones {
  sobrietyDateIso: string;
  daysSober: number;
  years: number;
  months: number;
  days: number;
  durationLabel: string;
  nextMonthlyMilestone: string;
  nextYearlyMilestone: string;
  upcomingThisMonth: boolean;
  upcomingType: "YEARLY" | "MONTHLY" | null;
}

function getWibTodayParts(now = new Date()): { year: number; month: number; day: number } {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [y, m, d] = fmt.format(now).split("-").map(Number);
  return { year: y, month: m, day: d };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function computeSobrietyMilestones(
  sobrietyStartDate: Date,
  now = new Date()
): SobrietyMilestones {
  const startY = sobrietyStartDate.getUTCFullYear();
  const startM = sobrietyStartDate.getUTCMonth() + 1;
  const startD = sobrietyStartDate.getUTCDate();
  const sobrietyDateIso = toIsoDate(startY, startM, startD);

  const today = getWibTodayParts(now);
  const startUtcMs = Date.UTC(startY, startM - 1, startD);
  const todayUtcMs = Date.UTC(today.year, today.month - 1, today.day);
  const daysSober = Math.max(0, Math.floor((todayUtcMs - startUtcMs) / 86400000));

  // Calendar years, months, days
  let years = 0;
  let months = 0;
  let days = 0;
  if (todayUtcMs > startUtcMs) {
    years = today.year - startY;
    months = today.month - startM;
    days = today.day - startD;
    if (days < 0) {
      months -= 1;
      const prevMonth = today.month === 1 ? 12 : today.month - 1;
      const prevYear = today.month === 1 ? today.year - 1 : today.year;
      days += daysInMonth(prevYear, prevMonth);
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
  }

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "yr" : "yrs"}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? "mo" : "mos"}`);
  parts.push(`${days} ${days === 1 ? "day" : "days"}`);
  const durationLabel = daysSober === 0 && todayUtcMs < startUtcMs ? "Upcoming start" : parts.join(", ");

  // Next monthly milestone (same calendar day of month)
  let nextMonY = today.year;
  let nextMonM = today.month;
  let nextMonD = Math.min(startD, daysInMonth(nextMonY, nextMonM));
  if (Date.UTC(nextMonY, nextMonM - 1, nextMonD) < todayUtcMs) {
    nextMonM += 1;
    if (nextMonM > 12) {
      nextMonM = 1;
      nextMonY += 1;
    }
    nextMonD = Math.min(startD, daysInMonth(nextMonY, nextMonM));
  }
  const nextMonthlyMilestone = toIsoDate(nextMonY, nextMonM, nextMonD);

  // Next yearly milestone (same month & day)
  let nextYrY = today.year;
  let nextYrD = Math.min(startD, daysInMonth(nextYrY, startM));
  if (Date.UTC(nextYrY, startM - 1, nextYrD) < todayUtcMs) {
    nextYrY += 1;
    nextYrD = Math.min(startD, daysInMonth(nextYrY, startM));
  }
  const nextYearlyMilestone = toIsoDate(nextYrY, startM, nextYrD);

  // Upcoming this WIB month
  const isYearlyThisMonth = nextYrY === today.year && startM === today.month && daysSober > 0;
  const isMonthlyThisMonth = nextMonY === today.year && nextMonM === today.month && daysSober > 0;
  const upcomingType: "YEARLY" | "MONTHLY" | null = isYearlyThisMonth
    ? "YEARLY"
    : isMonthlyThisMonth
      ? "MONTHLY"
      : null;

  return {
    sobrietyDateIso,
    daysSober,
    years,
    months,
    days,
    durationLabel,
    nextMonthlyMilestone,
    nextYearlyMilestone,
    upcomingThisMonth: upcomingType !== null,
    upcomingType,
  };
}
