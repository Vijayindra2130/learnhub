import Link from "next/link";
import { getSession } from "@/lib/auth";
import { listCourses } from "@/lib/data";
import EnrollButton from "@/components/EnrollButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Courses · LearnHub" };

export default async function CoursesPage({ searchParams }) {
  const search = ((await searchParams).search || "").trim();
  const user = await getSession().catch(() => null);
  const courses = await listCourses(user?.id ?? null, search);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Course catalog</h1>
          <p>{courses.length} course{courses.length === 1 ? "" : "s"}{search && ` matching "${search}"`}</p>
        </div>
        <form className="search" action="/courses">
          <input name="search" defaultValue={search} placeholder="Search title, category, instructor…" />
          <button className="btn btn-outline">Search</button>
        </form>
      </div>
      {courses.length === 0 ? (
        <div className="card empty"><p>No courses found.</p><Link href="/courses" className="btn btn-outline">Clear search</Link></div>
      ) : (
        <div className="grid">
          {courses.map((c) => (
            <div key={c.id} className="card course-card">
              <div className="badges">
                <span className="badge">{c.category}</span>
                <span className="badge badge-gray">{c.level}</span>
                {c.enrolled && <span className="badge badge-green">Enrolled</span>}
              </div>
              <Link href={`/courses/${c.id}`}><h3>{c.title}</h3></Link>
              <p className="desc">{c.description}</p>
              <div className="course-meta">
                <span>👤 {c.instructor}</span><span>📖 {c.lesson_count} lessons</span><span>🎓 {c.student_count} enrolled</span>
              </div>
              <div className="course-footer">
                <Link href={`/courses/${c.id}`} className="btn btn-outline btn-sm">View details</Link>
                {c.enrolled
                  ? <Link href={`/courses/${c.id}`} className="btn btn-primary btn-sm">Continue</Link>
                  : <EnrollButton courseId={c.id} enrolled={false} loggedIn={!!user} size="btn-sm" />}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
