import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { listCourses } from "@/lib/data";
import { ok, fail, handler } from "@/lib/api";

// GET /api/courses?search=python
export const GET = handler(async (request) => {
  const session = await getSession(request);
  const search = new URL(request.url).searchParams.get("search") || "";
  return ok({ courses: await listCourses(session?.id ?? null, search.trim()) });
});

// POST /api/courses (admin)  { title, description, instructor, category, level, lessons: ["..."] }
export const POST = handler(async (request) => {
  const session = await getSession(request);
  if (!session) return fail("Please log in first", 401);
  if (session.role !== "admin") return fail("Admins only", 403);

  const b = await request.json().catch(() => ({}));
  const title = String(b.title || "").trim();
  const description = String(b.description || "").trim();
  const instructor = String(b.instructor || "").trim();
  const category = String(b.category || "General").trim() || "General";
  const level = ["Beginner", "Intermediate", "Advanced"].includes(b.level) ? b.level : "Beginner";
  const lessons = (Array.isArray(b.lessons) ? b.lessons : String(b.lessons || "").split("\n"))
    .map((l) => String(l).trim()).filter(Boolean);

  if (!title || !description || !instructor) return fail("Title, description and instructor are required");
  if (!lessons.length) return fail("Add at least one lesson");

  const { rows } = await query(
    "INSERT INTO courses (title, description, instructor, category, level) VALUES ($1,$2,$3,$4,$5) RETURNING *",
    [title, description, instructor, category, level]
  );
  const course = rows[0];
  for (let i = 0; i < lessons.length; i++) {
    await query("INSERT INTO lessons (course_id, title, position) VALUES ($1,$2,$3)", [course.id, lessons[i], i + 1]);
  }
  return ok({ course }, 201);
});
