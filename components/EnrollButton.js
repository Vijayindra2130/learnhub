"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function EnrollButton({ courseId, enrolled, loggedIn, block = false, size = "" }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const cls = `btn ${size} ${block ? "btn-block" : ""}`;

  if (!loggedIn) {
    return (
      <button className={`${cls} btn-primary`} onClick={() => router.push(`/login?next=/courses/${courseId}`)}>
        Log in to enroll
      </button>
    );
  }

  async function toggle() {
    if (enrolled && !confirm("Unenroll from this course? Your progress will be reset.")) return;
    setLoading(true);
    setError("");
    const res = enrolled
      ? await fetch(`/api/enrollments/${courseId}`, { method: "DELETE" })
      : await fetch("/api/enrollments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId }),
        });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setError(data.error || "Something went wrong");
    setLoading(false);
    router.refresh();
  }

  return (
    <>
      <button className={`${cls} ${enrolled ? "btn-outline" : "btn-primary"}`} onClick={toggle} disabled={loading}>
        {loading ? "…" : enrolled ? "Unenroll" : "Enroll now"}
      </button>
      {error && <div className="alert alert-error">{error}</div>}
    </>
  );
}
