import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ok, fail, handler } from "@/lib/api";

// POST /api/progress  { lessonId, completed: true|false }
export const POST = handler(async (request) => {
  const session = await getSession(request);
  if (!session) return fail("Please log in first", 401);
  const { lessonId, completed = true } = await request.json().catch(() => ({}));

  const l = await query(
    `SELECT l.course_id FROM lessons l
       JOIN enrollments e ON e.course_id = l.course_id AND e.user_id = $2
      WHERE l.id = $1`,
    [Number(lessonId), session.id]
  );
  if (!l.rowCount) return fail("Enroll in this course before tracking progress", 403);
  const courseId = l.rows[0].course_id;

  if (completed) {
    await query("INSERT INTO lesson_progress (user_id, lesson_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [session.id, lessonId]);
  } else {
    await query("DELETE FROM lesson_progress WHERE user_id = $1 AND lesson_id = $2", [session.id, lessonId]);
  }

  const p = await query(
    `SELECT COUNT(*)::int AS total, COUNT(lp.lesson_id)::int AS done
       FROM lessons l LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = $2
      WHERE l.course_id = $1`,
    [courseId, session.id]
  );
  const { total, done } = p.rows[0];
  return ok({ courseId, completedLessons: done, totalLessons: total, progress: total ? Math.round((100 * done) / total) : 0 });
});
