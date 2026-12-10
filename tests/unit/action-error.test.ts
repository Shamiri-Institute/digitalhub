// @vitest-environment node
import { redirect } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { actionFailure, ActionError } from "#/lib/actions/action-error";
import { ForbiddenRoleError, NotFoundError } from "#/lib/auth/require-auth-role";

const fallback = "Sorry, could not save.";

describe("actionFailure", () => {
  it("shows an expected failure's own message", () => {
    expect(actionFailure(new ActionError("Group g1 not found"), fallback)).toEqual({
      success: false,
      message: "Group g1 not found",
    });
    expect(actionFailure(new NotFoundError("Student"), fallback).message).toBe("Student not found");
    expect(actionFailure(new ForbiddenRoleError("No hub"), fallback).message).toBe("No hub");
  });

  it("shows a validation failure's first issue, not the whole Zod report", () => {
    const parsed = z
      .object({ name: z.string().min(1, "Name is required") })
      .safeParse({ name: "" });
    expect(actionFailure(parsed.error, fallback).message).toBe("Name is required");
  });

  it("hides an unexpected error's message behind the fallback", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(actionFailure(new Error("Failed query: select secret"), fallback)).toEqual({
      success: false,
      message: fallback,
    });
  });

  it("lets Next carry out a redirect", () => {
    let thrown: unknown;
    try {
      redirect("/login");
    } catch (error) {
      thrown = error;
    }
    expect(() => actionFailure(thrown, fallback)).toThrow(thrown);
  });
});
