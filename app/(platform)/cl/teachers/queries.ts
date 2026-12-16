import { db } from "#/db/client";

/** A hub's active schools, each with its active teacher if it has one. */
export async function fetchHubSchoolTeachers(hubId: string) {
  const schools = await db.query.school.findMany({
    where: (s, { and, eq, isNull, sql }) =>
      and(eq(s.hubId, hubId), isNull(s.archivedAt), sql`${s.droppedOut} is not true`),
    columns: {
      id: true,
      schoolName: true,
      pointPersonName: true,
      pointPersonEmail: true,
      pointPersonPhone: true,
    },
    with: {
      teachers: {
        where: (t, { isNull }) => isNull(t.archivedAt),
        columns: { id: true, teacherName: true, teacherEmail: true, cellNumber: true, title: true },
      },
    },
    orderBy: (s, { asc }) => [asc(s.schoolName), asc(s.id)],
  });
  return schools.map(({ teachers, ...school }) => ({ ...school, teacher: teachers[0] ?? null }));
}

export type HubSchoolTeacher = Awaited<ReturnType<typeof fetchHubSchoolTeachers>>[number];
export type ActiveTeacher = NonNullable<HubSchoolTeacher["teacher"]>;
