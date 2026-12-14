"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { ImplementerRole } from "#/db/enums";
import { actionFailure } from "#/lib/actions/action-error";
import { requireAuthRole } from "#/lib/auth/require-auth-role";
import {
  countUnreadNotifications as countUnread,
  markNotificationsRead as markRead,
  markTicketNotificationsRead as markTicketRead,
} from "#/lib/notifications";
import type { ActionResponse } from "#/types/actions.types";

export async function markNotificationsRead(): Promise<ActionResponse> {
  try {
    const { userId } = await requireAuthRole(...Object.values(ImplementerRole));
    await markRead(userId);
    refresh();
    return { success: true, message: "Marked as read" };
  } catch (error) {
    return actionFailure(error, "Something went wrong. Please try again.");
  }
}

/** The caller's unread count, so the bell can notice notifications that arrive between pages. */
export async function unreadNotificationCount(): Promise<ActionResponse<number>> {
  try {
    const { userId } = await requireAuthRole(...Object.values(ImplementerRole));
    return { success: true, message: "Counted", data: await countUnread(userId) };
  } catch (error) {
    return actionFailure(error, "Something went wrong. Please try again.");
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
