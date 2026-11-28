import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ok, fail, handler } from "@/lib/api";

// DELETE /api/enrollments/:courseId  -> unenroll (also clears that course's progress)
export const DELETE = handler(async (request, { params }) => {
  const session = await getSession(request);
  if (!session) return fail("Please log in first", 401);
  const courseId = Number((await params).courseId);
  const r = await query("DELETE FROM enrollments WHERE user_id = $1 AND course_id = $2", [session.id, courseId]);
  if (!r.rowCount) return fail("You are not enrolled in this course", 404);
  await query(
    "DELETE FROM lesson_progress WHERE user_id = $1 AND lesson_id IN (SELECT id FROM lessons WHERE course_id = $2)",
    [session.id, courseId]
  );
  return ok({ message: "Unenrolled" });
});
