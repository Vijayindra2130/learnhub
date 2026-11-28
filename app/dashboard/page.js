import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getEnrollments, summarize } from "@/lib/data";
import ProgressBar from "@/components/ProgressBar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard · LearnHub" };

export default async function Dashboard() {
  const user = await getSession();
  if (!user) redirect("/login?next=/dashboard");
  const enrollments = await getEnrollments(user.id);
  const s = summarize(enrollments);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Welcome, {user.name.split(" ")[0]} 👋</h1>
          <p>Here&apos;s how your learning is going.</p>
        </div>
        <Link href="/courses" className="btn btn-primary">+ Enroll in more courses</Link>
      </div>
      <div className="stats">
        <div className="stat"><div className="num">{s.total}</div><div className="lbl">Enrolled courses</div></div>
        <div className="stat"><div className="num">{s.inProgress}</div><div className="lbl">In progress</div></div>
        <div className="stat"><div className="num">{s.completed}</div><div className="lbl">Completed</div></div>
        <div className="stat"><div className="num">{s.averageProgress}%</div><div className="lbl">Average progress</div></div>
      </div>
      <h2 style={{ fontSize: "1.25rem", marginBottom: 16 }}>My courses</h2>
      {enrollments.length === 0 ? (
        <div className="card empty">
          <p className="muted">You haven&apos;t enrolled in any courses yet.</p>
          <Link href="/courses" className="btn btn-primary">Browse courses</Link>
        </div>
      ) : (
        <div className="grid">
          {enrollments.map((e) => (
            <div key={e.id} className="card course-card">
              <div className="badges">
                <span className="badge">{e.category}</span>
                {e.progress === 100 ? <span className="badge badge-green">Completed</span> : <span className="badge badge-gray">In progress</span>}
              </div>
              <h3>{e.title}</h3>
              <div className="course-meta">
                <span>👤 {e.instructor}</span>
                <span>✅ {e.completed_lessons}/{e.total_lessons} lessons</span>
              </div>
              <ProgressBar value={e.progress} />
              <div className="course-footer">
                <span className="muted" style={{ fontSize: "0.8rem" }}>Enrolled {new Date(e.enrolled_at).toLocaleDateString("en-IN")}</span>
                <Link href={`/courses/${e.id}`} className="btn btn-primary btn-sm">{e.progress === 100 ? "Review" : "Continue"}</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
