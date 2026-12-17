import { format } from "date-fns";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

function plural(count: number, unit: string) {
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}

/**
 * How long ago a notification arrived: `short` for the list ("5m", "3h"), `long` for screen
 * readers ("5 minutes ago"). Both come from one calculation, so they always agree. A clock that
 * runs behind the server's reads as "now" rather than a time in the future.
 */
export function timeAgo(date: Date, now = new Date()) {
  const elapsed = Math.max(0, now.getTime() - date.getTime());
  if (elapsed < MINUTE) return { short: "now", long: "just now" };
  if (elapsed < HOUR) {
    const minutes = Math.floor(elapsed / MINUTE);
    return { short: `${minutes}m`, long: plural(minutes, "minute") };
  }
  if (elapsed < DAY) {
    const hours = Math.floor(elapsed / HOUR);
    return { short: `${hours}h`, long: plural(hours, "hour") };
  }
  if (elapsed < WEEK) {
    const days = Math.floor(elapsed / DAY);
    return { short: `${days}d`, long: plural(days, "day") };
  }
  if (elapsed < 8 * WEEK) {
    const weeks = Math.floor(elapsed / WEEK);
    return { short: `${weeks}w`, long: plural(weeks, "week") };
  }
  // An older date names its year once it isn't this year's, so it can't pass for a recent one.
  const sameYear = date.getFullYear() === now.getFullYear();
  const day = format(date, sameYear ? "d MMM" : "d MMM yyyy");
  return { short: day, long: `on ${day}` };
}
