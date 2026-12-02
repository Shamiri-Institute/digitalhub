import { Client } from "pg";

import { previewDatabaseName } from "#/db/url";

const ownerComment = (branch: string) => `preview of branch ${branch}`;

/**
 * Recreates `branch`'s preview database: a preview branch owns its whole database, so this also
 * covers its first build. Two branches can share a database name (`fix/a` and `fix-a`), so the
 * database carries its branch in a comment, and one that names another branch is refused rather
 * than dropped. A database from before the comment has none and is taken over.
 */
export async function recreatePreviewDatabase(serverUrl: URL, branch: string) {
  const name = previewDatabaseName(branch);
  const adminUrl = new URL(serverUrl);
  adminUrl.pathname = "/postgres";
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    const {
      rows: [existing],
    } = await admin.query<{ owner: string | null }>(
      "select shobj_description(oid, 'pg_database') as owner from pg_database where datname = $1",
      [name],
    );
    if (existing?.owner && existing.owner !== ownerComment(branch)) {
      throw new Error(
        `The preview database ${name} is the ${existing.owner}, which shares its name with ${branch}. Rename this branch.`,
      );
    }
    await admin.query(`drop database if exists ${admin.escapeIdentifier(name)} with (force)`);
    await admin.query(`create database ${admin.escapeIdentifier(name)}`);
    await admin.query(
      `comment on database ${admin.escapeIdentifier(name)} is ${admin.escapeLiteral(ownerComment(branch))}`,
    );
  } finally {
    await admin.end();
  }
}
