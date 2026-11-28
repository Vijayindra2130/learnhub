"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LessonList({ lessons, enrolled }) {
  const router = useRouter();
  const [items, setItems] = useState(lessons);
  const [busy, setBusy] = useState(null);

  async function toggle(lesson) {
    setBusy(lesson.id);
    const completed = !lesson.completed;
    setItems((prev) => prev.map((l) => (l.id === lesson.id ? { ...l, completed } : l)));
    const res = await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: lesson.id, completed }),
    });
    if (!res.ok) setItems((prev) => prev.map((l) => (l.id === lesson.id ? { ...l, completed: !completed } : l)));
    setBusy(null);
    router.refresh();
  }

  return (
    <ul className="lessons">
      {items.map((l) => (
        <li key={l.id} className={`lesson ${l.completed ? "completed" : ""}`}>
          <span className="lesson-num">{l.completed ? "✓" : l.position}</span>
          <span className="lesson-title">{l.title}</span>
          <span className="muted" style={{ fontSize: "0.85rem" }}>{l.duration_min} min</span>
          {enrolled && (
            <input type="checkbox" checked={l.completed} disabled={busy === l.id} onChange={() => toggle(l)}
              aria-label={`Mark "${l.title}" as complete`} title="Mark complete" />
          )}
        </li>
      ))}
    </ul>
  );
}
