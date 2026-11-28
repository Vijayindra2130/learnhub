import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getCourse } from "@/lib/data";
import { ok, fail, handler } from "@/lib/api";

// GET /api/courses/:id  (includes lessons + your progress if logged in)
export const GET = handler(async (request, { params }) => {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return fail("Invalid course id");
  const session = await getSession(request);
  const course = await getCourse(id, session?.id ?? null);
  if (!course) return fail("Course not found", 404);
  return ok({ course });
});

// DELETE /api/courses/:id (admin)
export const DELETE = handler(async (request, { params }) => {
  const session = await getSession(request);
  if (!session) return fail("Please log in first", 401);
  if (session.role !== "admin") return fail("Admins only", 403);
  const id = Number((await params).id);
  const r = await query("DELETE FROM courses WHERE id = $1", [id]);
  if (!r.rowCount) return fail("Course not found", 404);
  return ok({ message: "Course deleted" });
});
