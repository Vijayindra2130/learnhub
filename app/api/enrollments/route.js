import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getEnrollments, summarize } from "@/lib/data";
import { ok, fail, handler } from "@/lib/api";

// GET /api/enrollments  -> your enrolled courses with progress + summary
export const GET = handler(async (request) => {
  const session = await getSession(request);
  if (!session) return fail("Please log in first", 401);
  const enrollments = await getEnrollments(session.id);
  return ok({ enrollments, summary: summarize(enrollments) });
});

// POST /api/enrollments  { courseId }
export const POST = handler(async (request) => {
  const session = await getSession(request);
  if (!session) return fail("Please log in first", 401);
  const { courseId } = await request.json().catch(() => ({}));
  const id = Number(courseId);
  const c = await query("SELECT id FROM courses WHERE id = $1", [id]);
  if (!c.rowCount) return fail("Course not found", 404);
  const r = await query(
    "INSERT INTO enrollments (user_id, course_id) VALUES ($1,$2) ON CONFLICT DO NOTHING",
    [session.id, id]
  );
  return ok({ message: r.rowCount ? "Enrolled successfully" : "Already enrolled", courseId: id }, r.rowCount ? 201 : 200);
});
