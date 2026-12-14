"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { ImplementerRole } from "#/db/enums";
import { actionFailure } from "#/lib/actions/action-error";
import { requireAuthRole } from "#/lib/auth/require-auth-role";
import {
  countUnreadNotifications as countUnread,
  listNotificationPage as listPage,
  listNotifications,
  markNotificationsRead as markRead,
  markTicketNotificationsRead as markTicketRead,
  type NotificationPage,
  type Notifications,
  type NotificationView,
} from "#/lib/notifications";
import type { ActionResponse } from "#/types/actions.types";

export async function markNotificationsRead(): Promise<ActionResponse> {
  try {
    const { userId } = await requireAuthRole(...Object.values(ImplementerRole));
    await markRead(userId);
    refresh();
    return { success: true, message: "Marked as read" };
  } catch (error) {
    return actionFailure(error, "Couldn't mark notifications as read. Please try again.");
  }
}

/** The caller's notifications once their unread count is no longer `known`, else null: the cheap
 * count runs on every check, the full list only when something changed. */
export async function notificationsIfChanged(
  known: number,
): Promise<ActionResponse<Notifications | null>> {
  try {
    const { userId } = await requireAuthRole(...Object.values(ImplementerRole));
    const changed = (await countUnread(userId)) !== z.number().int().parse(known);
    return {
      success: true,
      message: "Checked",
      data: changed ? await listNotifications(userId) : null,
    };
  } catch (error) {
    return actionFailure(error, "Something went wrong. Please try again.");
  }
}

/** The page of the caller's notifications in `view` after the one with id `before`. */
export async function listEarlierNotifications(
  view: NotificationView,
  before: string,
): Promise<ActionResponse<NotificationPage>> {
  try {
    const { userId } = await requireAuthRole(...Object.values(ImplementerRole));
    const data = await listPage(userId, {
      view: z.enum(["unread", "read"]).parse(view),
      before: z.string().max(255).parse(before),
    });
    return { success: true, message: "Listed", data };
  } catch (error) {
    return actionFailure(error, "Couldn't load earlier notifications. Please try again.");
  }
}

/** Marks the caller's notifications about a ticket read as they open it. */
export async function markTicketNotificationsRead(ticketId: string): Promise<ActionResponse> {
  try {
    const { userId } = await requireAuthRole(...Object.values(ImplementerRole));
    // Most visits find nothing unread; only a change needs the bell re-rendered.
    if ((await markTicketRead(userId, z.string().max(255).parse(ticketId))) > 0) refresh();
    return { success: true, message: "Marked as read" };
  } catch (error) {
    return actionFailure(error, "Something went wrong. Please try again.");
  }
}
