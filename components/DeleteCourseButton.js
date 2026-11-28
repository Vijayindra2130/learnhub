"use client";
import { useRouter } from "next/navigation";

export default function DeleteCourseButton({ id, title }) {
  const router = useRouter();
  async function del() {
    if (!confirm(`Delete "${title}"? This removes all its enrollments too.`)) return;
    await fetch(`/api/courses/${id}`, { method: "DELETE" });
    router.refresh();
  }
  return <button className="btn btn-danger btn-sm" onClick={del}>Delete</button>;
}
