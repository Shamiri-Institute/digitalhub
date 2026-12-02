"use client";

import { getLocalTimeZone } from "@internationalized/date";
import { createContext, useContext } from "react";

/**
 * The zone the schedule places and labels sessions in. The server renders the schedule too, so
 * reading the process's zone there would put sessions on other hours and days than the browser.
 */
export const ScheduleTimeZoneContext = createContext<string | null>(null);

/** The schedule's zone, or the process's zone outside a schedule. */
export function useSessionTimeZone() {
  return useContext(ScheduleTimeZoneContext) ?? getLocalTimeZone();
}
