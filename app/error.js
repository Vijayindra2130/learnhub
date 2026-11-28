"use client";
export default function Error({ error, reset }) {
  return (
    <div className="card empty">
      <h2>Something went wrong</h2>
      <p className="muted">{error?.message || "Unexpected error"}</p>
      <p className="muted" style={{ fontSize: "0.85rem" }}>If this is a fresh deploy, open <code>/api/health</code> to check the database and environment variables.</p>
      <button className="btn btn-outline" onClick={() => reset()}>Try again</button>
    </div>
  );
}
