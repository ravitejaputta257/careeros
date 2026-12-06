import { ValidationError } from "@/lib/errors";

const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const MONTH = /^(\d{4})-(\d{2})$/;

function invalid(message: string, field = "localDateTime"): never {
  throw new ValidationError([{ field, message }]);
}

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes): number => {
    const value = parts.find((entry) => entry.type === type)?.value;
    return value ? Number(value) : 0;
  };

  return (
    Date.UTC(
      part("year"),
      part("month") - 1,
      part("day"),
      part("hour"),
      part("minute"),
      part("second"),
    ) - date.getTime()
  );
}

export function zonedDateTimeToUtc(
  localDateTime: string,
  timeZone: string,
  allDay = false,
): Date {
  const match = LOCAL_DATE_TIME.exec(localDateTime);
  if (!match) invalid("Use a valid date and time.");
  if (!isValidTimeZone(timeZone)) invalid("Use a valid time zone.", "timezone");

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = allDay ? 0 : Number(match[4]);
  const minute = allDay ? 0 : Number(match[5]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    invalid("Use a valid date and time.");
  }

  const naiveUtc = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (
    naiveUtc.getUTCFullYear() !== year ||
    naiveUtc.getUTCMonth() !== month - 1 ||
    naiveUtc.getUTCDate() !== day
  ) {
    invalid("Use a valid date and time.");
  }

  const firstOffset = getTimeZoneOffsetMs(naiveUtc, timeZone);
  let utc = new Date(naiveUtc.getTime() - firstOffset);
  const secondOffset = getTimeZoneOffsetMs(utc, timeZone);
  if (secondOffset !== firstOffset) {
    utc = new Date(naiveUtc.getTime() - secondOffset);
  }
  return utc;
}

export function utcToLocalDateTime(value: Date | string, timeZone: string): string {
  const date = value instanceof Date ? value : new Date(value);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: isValidTimeZone(timeZone) ? timeZone : "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = formatter.formatToParts(date);
  const part = (type: "year" | "month" | "day" | "hour" | "minute"): string =>
    parts.find((entry) => entry.type === type)?.value ?? "00";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

export function dateKeyInTimeZone(value: Date, timeZone: string): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: isValidTimeZone(timeZone) ? timeZone : "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const parts = formatter.formatToParts(value);
  const part = (type: "year" | "month" | "day"): string =>
    parts.find((entry) => entry.type === type)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function monthBounds(month: string): { start: Date; end: Date } {
  const match = MONTH.exec(month);
  if (!match) invalid("Use a valid month.", "month");

  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  if (monthNumber < 1 || monthNumber > 12) invalid("Use a valid month.", "month");

  return {
    start: new Date(Date.UTC(year, monthNumber - 1, 1)),
    end: new Date(Date.UTC(year, monthNumber, 1)),
  };
}

export function currentMonth(timeZone = "UTC"): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: isValidTimeZone(timeZone) ? timeZone : "UTC",
    year: "numeric",
    month: "2-digit",
  });
  const parts = formatter.formatToParts(new Date());
  const year = parts.find((entry) => entry.type === "year")?.value ?? "1970";
  const month = parts.find((entry) => entry.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

export function shiftMonth(month: string, amount: number): string {
  const { start } = monthBounds(month);
  const shifted = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + amount, 1),
  );
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthLabel(month: string): string {
  const { start } = monthBounds(month);
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(start);
}
