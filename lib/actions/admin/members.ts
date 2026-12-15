import { and, eq, ne, or, sql } from "drizzle-orm";

import type { Transaction } from "#/db/client";
import type { ImplementerRole } from "#/db/enums";
import { implementerMember, user } from "#/db/schema";
import { ActionError } from "#/lib/actions/action-error";

// `email` must already be lowercase.
export async function addImplementerMember(
  tx: Transaction,
  member: {
    implementerId: string;
    email: string;
    name: string;
    role: ImplementerRole;
    identifier: string;
  },
) {
  const existingUser = await tx.query.user.findFirst({
    where: (u, { sql }) => sql`lower(${u.email}) = ${member.email}`,
    columns: { id: true, archivedAt: true },
    with: { memberships: { columns: { id: true }, limit: 1 } },
  });
  if (existingUser?.archivedAt) {
    throw new ActionError("This user has been archived");
  }

  let userId = existingUser?.id;
  if (!userId) {
    const [createdUser] = await tx
      .insert(user)
      .values({ email: member.email, name: member.name })
      .returning({ id: user.id });
    if (!createdUser) {
      throw new Error("Could not create the member's user");
    }
    userId = createdUser.id;
  }

  // The most recently updated membership is the active one, so a person who already has one keeps
  // it active: the new membership gets no updatedAt.
  const hasOtherMembership = (existingUser?.memberships.length ?? 0) > 0;
  await tx.insert(implementerMember).values({
    implementerId: member.implementerId,
    userId,
    role: member.role,
    identifier: member.identifier,
    ...(hasOtherMembership ? { updatedAt: null } : {}),
  });
}

// Google sign-in links to the user whose email matches, so whoever sets a user's email can sign in
// as them. A staff edit of one profile therefore moves the login email only when the user behind
// the profile signs in as nothing else.
export async function moveProfileLoginEmail(
  tx: Transaction,
  profile: { identifier: string; role: ImplementerRole; name: string },
  email: string,
) {
  const members = await tx
    .select({ userId: implementerMember.userId })
    .from(implementerMember)
    .where(
      and(
        eq(implementerMember.identifier, profile.identifier),
        eq(implementerMember.role, profile.role),
      ),
    );
  const profileUserIds = new Set(members.map((member) => member.userId));
  const [profileUserId] = profileUserIds;
  if (profileUserId === undefined) {
    throw new ActionError(`${profile.name} has no user to sign in with`);
  }
  const signsInForOthers = new ActionError(
    `${profile.name}'s sign-in is shared, so only an admin can change its email`,
  );
  if (profileUserIds.size > 1) {
    throw signsInForOthers;
  }

  // A membership added to this user before the commit waits on this lock (its foreign key check
  // takes a key share lock), so the check below sees every membership the user will have.
  await tx.select({ id: user.id }).from(user).where(eq(user.id, profileUserId)).for("update");
  const otherMembership = await tx.query.implementerMember.findFirst({
    where: (m, { and, eq }) =>
      and(
        eq(m.userId, profileUserId),
        or(ne(m.identifier, profile.identifier), ne(m.role, profile.role)),
      ),
    columns: { id: true },
  });
  if (otherMembership) {
    throw signsInForOthers;
  }

  const emailOwner = await tx.query.user.findFirst({
    where: (u, { and, ne }) =>
      and(sql`lower(${u.email}) = lower(${email})`, ne(u.id, profileUserId)),
    columns: { id: true },
  });
  if (emailOwner) {
    throw new ActionError("A user with this email already exists");
  }

  const movedUsers = await tx
    .update(user)
    .set({ email })
    .where(eq(user.id, profileUserId))
    .returning({ id: user.id });
  if (movedUsers.length === 0) {
    throw new Error(`User ${profileUserId} not found`);
  }
}
