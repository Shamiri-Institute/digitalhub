"use server";

import { z } from "zod";

import { actionFailure } from "#/lib/actions/action-error";
import { getCachedSession } from "#/lib/auth";
import { UnauthenticatedError } from "#/lib/auth/require-auth-role";
import {
  countUnreadNotifications,
  listNotifications,
  markNotificationsRead,
  markSubjectRead,
  type NotificationItem,
} from "#/lib/notifications/inbox";
import { subjects, type SubjectType, type Viewer } from "#/lib/notifications/registry";
import type { ActionResponse } from "#/types/actions.types";

async function viewer(): Promise<Viewer> {
  const user = (await getCachedSession())?.user;
  if (!user?.id) throw new UnauthenticatedError();
  return { userId: user.id, membershipId: user.activeMembership?.id ?? null };
}

const IdSchema = z.string().min(1).max(255);
const SubjectTypeSchema = z.enum(Object.keys(subjects) as [SubjectType, ...SubjectType[]]);

export async function getNotifications(
  after?: string,
): Promise<ActionResponse<{ items: NotificationItem[]; next: string | null }>> {
  try {
    const data = await listNotifications(await viewer(), IdSchema.optional().parse(after));
    return { success: true, message: "", data };
  } catch (error) {
    return actionFailure(error, "Sorry, could not load your notifications.");
  }
}

export async function getUnreadNotificationCount(): Promise<ActionResponse<number>> {
  try {
    return { success: true, message: "", data: await countUnreadNotifications(await viewer()) };
  } catch (error) {
    return actionFailure(error, "Sorry, could not count your notifications.");
  }
}

/**
 * Marks read every notification up to `upTo`, the newest one the panel shows, so one that arrived
 * after it loaded stays unread. With no `upTo`, the panel showed none and all are marked.
 */
// no-refresh: no server-rendered page shows notification state; the bell updates its own
export async function readNotifications(upTo?: string): Promise<ActionResponse> {
  try {
    const { userId } = await viewer();
    await markNotificationsRead(userId, { upTo: IdSchema.optional().parse(upTo) });
    return { success: true, message: "Marked as read" };
  } catch (error) {
    return actionFailure(error, "Sorry, could not mark your notifications read.");
  }
}

// no-refresh: no server-rendered page shows notification state; the bell recounts on its own
export async function readSubjectNotifications(
  subjectType: SubjectType,
  subjectId: string,
): Promise<ActionResponse<number>> {
  try {
    const { userId } = await viewer();
    const marked = await markSubjectRead(
      userId,
      SubjectTypeSchema.parse(subjectType),
      IdSchema.parse(subjectId),
    );
    return { success: true, message: "Marked as read", data: marked };
  } catch (error) {
    return actionFailure(error, "Sorry, could not mark your notifications read.");
  }
}
