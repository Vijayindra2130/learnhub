import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { listCourses } from "@/lib/data";
import CourseForm from "@/components/CourseForm";
import DeleteCourseButton from "@/components/DeleteCourseButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · LearnHub" };

export default async function Admin() {
  const user = await getSession();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/dashboard");
  const courses = await listCourses();
  const { rows } = await query(
    "SELECT (SELECT COUNT(*)::int FROM users) AS users, (SELECT COUNT(*)::int FROM enrollments) AS enrollments"
  );

  return (
    <>
      <div className="page-head"><div><h1>Admin panel</h1><p>Manage the course catalog.</p></div></div>
      <div className="stats">
        <div className="stat"><div className="num">{courses.length}</div><div className="lbl">Courses</div></div>
        <div className="stat"><div className="num">{rows[0].users}</div><div className="lbl">Registered users</div></div>
        <div className="stat"><div className="num">{rows[0].enrollments}</div><div className="lbl">Total enrollments</div></div>
      </div>
      <div className="detail" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <div className="card">
          <h2 style={{ fontSize: "1.15rem" }}>Add a course</h2>
          <CourseForm />
        </div>
        <div className="card">
          <h2 style={{ fontSize: "1.15rem" }}>All courses</h2>
          <table className="table">
            <thead><tr><th>Title</th><th>Lessons</th><th>Students</th><th></th></tr></thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/courses/${c.id}`}>{c.title}</Link></td>
                  <td>{c.lesson_count}</td>
                  <td>{c.student_count}</td>
                  <td><DeleteCourseButton id={c.id} title={c.title} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
