import { format, isValid, parse } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";

// Sessions happen at the school, so the time a form asks for is the school's clock, wherever the
// person scheduling is.
export const SESSION_TIME_ZONE = "Africa/Nairobi";

/**
 * The instant a session starts, from the day picked in a form's calendar and a start time such as
 * "9:00 AM" on the school's clock. Null when the start time does not parse.
 */
export function sessionStartAt(pickedDay: Date, startTime: string) {
  const time = parse(startTime.trim(), "h:mm a", pickedDay);
  if (!isValid(time)) return null;
  return fromZonedTime(
    `${format(pickedDay, "yyyy-MM-dd")}T${format(time, "HH:mm")}:00`,
    SESSION_TIME_ZONE,
  );
}

/** A session's start on the school's clock, as a Date whose local fields a form can show. */
export function sessionWallClock(sessionDate: Date) {
  return toZonedTime(sessionDate, SESSION_TIME_ZONE);
}
