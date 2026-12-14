export interface ActionResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

/** A server action result whose `success` flag stays a literal, so a failure's `message` is readable. */
export type ActionOutcome = { success: true } | { success: false; message: string };
