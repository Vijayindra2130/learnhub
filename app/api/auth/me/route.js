import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ok, fail, handler } from "@/lib/api";

// GET /api/auth/me
export const GET = handler(async (request) => {
  const session = await getSession(request);
  if (!session) return fail("Not logged in", 401);
  const { rows } = await query("SELECT id, name, email, role, created_at FROM users WHERE id = $1", [session.id]);
  if (!rows[0]) return fail("User not found", 404);
  return ok({ user: rows[0] });
});
