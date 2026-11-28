import Link from "next/link";
import { getSession } from "@/lib/auth";

export default async function Home() {
  const user = await getSession().catch(() => null);
  return (
    <>
      <section className="hero">
        <span className="badge">Online Course Management System</span>
        <h1 style={{ marginTop: 16 }}>Learn smarter with <span>LearnHub</span></h1>
        <p>Register, enroll in courses, and track your progress lesson by lesson, all from one dashboard.</p>
        <div className="hero-actions">
          <Link href="/courses" className="btn btn-primary">Browse courses</Link>
          <Link href={user ? "/dashboard" : "/register"} className="btn btn-outline">
            {user ? "Go to dashboard" : "Create free account"}
          </Link>
        </div>
      </section>
      <section className="features">
        <div className="feature"><div className="feature-icon">📝</div><h3>Student registration</h3><p>Secure sign-up and login with hashed passwords and JWT sessions.</p></div>
        <div className="feature"><div className="feature-icon">📚</div><h3>Course enrollment</h3><p>Browse and search the catalog, then enroll with one click.</p></div>
        <div className="feature"><div className="feature-icon">📊</div><h3>Progress dashboard</h3><p>See every enrolled course and how far along you are.</p></div>
        <div className="feature"><div className="feature-icon">🔌</div><h3>REST API</h3><p>All data lives in Postgres and is available through JSON API endpoints.</p></div>
      </section>
    </>
  );
}
