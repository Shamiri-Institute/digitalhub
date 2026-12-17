"use server";

import { refresh } from "next/cache";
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

/** Marks the given notifications read, or all of them when none are given. */
export async function readNotifications(ids?: string[]): Promise<ActionResponse> {
  try {
    const { userId } = await viewer();
    await markNotificationsRead(userId, z.array(IdSchema).max(100).optional().parse(ids));
    refresh();
    return { success: true, message: "Marked as read" };
  } catch (error) {
    return actionFailure(error, "Sorry, could not mark your notifications read.");
  }
}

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
    // Opening a subject usually has nothing to mark, and a refresh would re-render the page for nothing.
    if (marked > 0) refresh();
    return { success: true, message: "Marked as read", data: marked };
  } catch (error) {
    return actionFailure(error, "Sorry, could not mark your notifications read.");
  }
}
