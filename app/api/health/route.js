import { query } from "@/lib/db";

// GET /api/health  -> quick check that env vars and the database are working
export async function GET() {
  const checks = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL),
    JWT_SECRET: Boolean(process.env.JWT_SECRET) || !process.env.VERCEL,
    mode: process.env.DATABASE_URL || process.env.POSTGRES_URL ? "postgres" : "local (.data/pglite)",
    database: false,
  };
  try {
    const r = await query("SELECT COUNT(*)::int AS courses FROM courses");
    checks.database = true;
    checks.courses = r.rows[0].courses;
  } catch (e) {
    checks.error = e.message;
  }
  const healthy = checks.JWT_SECRET && checks.database;
  return Response.json({ status: healthy ? "ok" : "error", ...checks }, { status: healthy ? 200 : 500 });
}
