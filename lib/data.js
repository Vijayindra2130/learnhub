import { query } from "./db";

const PROGRESS_SQL = `
  COUNT(DISTINCT l.id)::int AS total_lessons,
  COUNT(DISTINCT lp.lesson_id)::int AS completed_lessons,
  CASE WHEN COUNT(DISTINCT l.id) = 0 THEN 0
       ELSE ROUND(100.0 * COUNT(DISTINCT lp.lesson_id) / COUNT(DISTINCT l.id))::int END AS progress`;

/** All courses, with lesson/student counts and (if userId given) whether that user is enrolled. */
export async function listCourses(userId = null, search = "") {
  const { rows } = await query(
    `SELECT c.*,
            (SELECT COUNT(*)::int FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
            (SELECT COUNT(*)::int FROM enrollments e WHERE e.course_id = c.id) AS student_count,
            EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.user_id = $1) AS enrolled
       FROM courses c
      WHERE ($2 = '' OR c.title ILIKE '%' || $2 || '%' OR c.category ILIKE '%' || $2 || '%' OR c.instructor ILIKE '%' || $2 || '%')
      ORDER BY c.id`,
    [userId, search]
  );
  return rows;
}

/** One course with its lessons; lessons carry `completed` for the given user. */
export async function getCourse(courseId, userId = null) {
  const { rows } = await query(
    `SELECT c.*,
            (SELECT COUNT(*)::int FROM enrollments e WHERE e.course_id = c.id) AS student_count,
            EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.user_id = $2) AS enrolled
       FROM courses c WHERE c.id = $1`,
    [courseId, userId]
  );
  if (!rows[0]) return null;
  const lessons = await query(
    `SELECT l.*, (lp.lesson_id IS NOT NULL) AS completed
       FROM lessons l
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = $2
      WHERE l.course_id = $1 ORDER BY l.position`,
    [courseId, userId]
  );
  const course = rows[0];
  course.lessons = lessons.rows;
  const done = course.lessons.filter((l) => l.completed).length;
  course.progress = course.lessons.length ? Math.round((100 * done) / course.lessons.length) : 0;
  return course;
}

/** Courses the user is enrolled in, with progress %. */
export async function getEnrollments(userId) {
  const { rows } = await query(
    `SELECT c.id, c.title, c.instructor, c.category, c.level, e.enrolled_at, ${PROGRESS_SQL}
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       LEFT JOIN lessons l ON l.course_id = c.id
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = e.user_id
      WHERE e.user_id = $1
      GROUP BY c.id, e.enrolled_at
      ORDER BY e.enrolled_at DESC`,
    [userId]
  );
  return rows;
}

export function summarize(enrollments) {
  const total = enrollments.length;
  const completed = enrollments.filter((e) => e.progress === 100).length;
  const avg = total ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / total) : 0;
  const lessonsDone = enrollments.reduce((s, e) => s + e.completed_lessons, 0);
  return { total, completed, inProgress: total - completed, averageProgress: avg, lessonsDone };
}
