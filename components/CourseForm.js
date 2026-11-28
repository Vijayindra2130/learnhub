"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const empty = { title: "", description: "", instructor: "", category: "", level: "Beginner", lessons: "" };

export default function CourseForm() {
  const router = useRouter();
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const res = await fetch("/api/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, lessons: form.lessons.split("\n") }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return setMsg({ type: "error", text: data.error || "Failed to create course" });
    setMsg({ type: "success", text: `Created "${data.course.title}"` });
    setForm(empty);
    router.refresh();
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="field"><label>Title</label><input name="title" value={form.title} onChange={update} required /></div>
      <div className="field"><label>Description</label><textarea name="description" value={form.description} onChange={update} required /></div>
      <div className="form-row">
        <div className="field"><label>Instructor</label><input name="instructor" value={form.instructor} onChange={update} required /></div>
        <div className="field"><label>Category</label><input name="category" value={form.category} onChange={update} placeholder="e.g. Web Development" /></div>
      </div>
      <div className="field">
        <label>Level</label>
        <select name="level" value={form.level} onChange={update}>
          <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
        </select>
      </div>
      <div className="field">
        <label>Lessons (one per line)</label>
        <textarea name="lessons" value={form.lessons} onChange={update} required placeholder={"Introduction\nCore concepts\nFinal project"} />
      </div>
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
      <button className="btn btn-primary" disabled={loading}>{loading ? "Saving…" : "Add course"}</button>
    </form>
  );
}
