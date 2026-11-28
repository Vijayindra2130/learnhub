import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getCourse } from "@/lib/data";
import EnrollButton from "@/components/EnrollButton";
import LessonList from "@/components/LessonList";
import ProgressBar from "@/components/ProgressBar";

export const dynamic = "force-dynamic";

export default async function CoursePage({ params }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const user = await getSession().catch(() => null);
  const course = await getCourse(id, user?.id ?? null);
  if (!course) notFound();
  const totalMin = course.lessons.reduce((s, l) => s + l.duration_min, 0);

  return (
    <>
      <p><Link href="/courses" className="muted">← All courses</Link></p>
      <div className="detail">
        <div className="card">
          <div className="badges" style={{ marginBottom: 10 }}>
            <span className="badge">{course.category}</span>
            <span className="badge badge-gray">{course.level}</span>
          </div>
          <h1>{course.title}</h1>
          <p className="muted">{course.description}</p>
          <h2 style={{ fontSize: "1.15rem", marginTop: 24 }}>Lessons</h2>
          {course.enrolled
            ? <p className="muted" style={{ fontSize: "0.9rem" }}>Tick a lesson when you finish it to update your progress.</p>
            : <p className="muted" style={{ fontSize: "0.9rem" }}>Enroll to start tracking your progress.</p>}
          <LessonList key={course.lessons.map((l) => `${l.id}${l.completed}`).join()} lessons={course.lessons} enrolled={course.enrolled} />
        </div>
        <aside className="card side">
          <div className="course-meta" style={{ flexDirection: "column", gap: 6 }}>
            <span>👤 Instructor: <strong>{course.instructor}</strong></span>
            <span>📖 {course.lessons.length} lessons · {Math.round(totalMin / 6) / 10} hrs</span>
            <span>🎓 {course.student_count} students enrolled</span>
          </div>
          {course.enrolled && <ProgressBar value={course.progress} />}
          {course.enrolled && course.progress === 100 && <div className="alert alert-success">🎉 Course completed!</div>}
          <EnrollButton courseId={course.id} enrolled={course.enrolled} loggedIn={!!user} block />
        </aside>
      </div>
    </>
  );
}
