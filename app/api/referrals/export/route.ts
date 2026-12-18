import { ImplementerRole } from "#/db/enums";
import {
  ForbiddenRoleError,
  requireAuthRole,
  UnauthenticatedError,
} from "#/lib/auth/require-auth-role";
import { kenyaDate } from "#/lib/teacher-referrals/form";
import { fetchReferralExport } from "#/lib/teacher-referrals/clinical-queries";
import { referralCsv } from "#/lib/teacher-referrals/export";

// A page on another site could send the clinical team's browser here and save the referrals to its
// disk. A browser marks such a request `cross-site` or `same-site`; the button's is `same-origin`.
const FOREIGN_FETCH_SITES = new Set(["cross-site", "same-site"]);

// Without it, Excel on Windows reads UTF-8 as its legacy code page and garbles accented names.
const UTF8_BYTE_ORDER_MARK = "﻿";

/** The referrals the clinical team sees, as CSV, one row each. */
export async function GET(request: Request) {
  if (FOREIGN_FETCH_SITES.has(request.headers.get("sec-fetch-site") ?? "")) {
    return new Response("Download the file from the referrals page", { status: 403 });
  }
  try {
    await requireAuthRole(ImplementerRole.CLINICAL_TEAM);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return new Response("Sign in to download this file", { status: 401 });
    }
    if (error instanceof ForbiddenRoleError) {
      return new Response("Only the clinical team can export referrals", { status: 403 });
    }
    throw error;
  }
  const now = new Date();
  const csv = referralCsv(await fetchReferralExport(), now);
  return new Response(`${UTF8_BYTE_ORDER_MARK}${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="referrals-${kenyaDate(now)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
