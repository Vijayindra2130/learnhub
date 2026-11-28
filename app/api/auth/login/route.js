import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { createToken, setAuthCookie } from "@/lib/auth";
import { ok, fail, handler } from "@/lib/api";

// POST /api/auth/login  { email, password }
export const POST = handler(async (request) => {
  const body = await request.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!email || !password) return fail("Email and password are required");

  const { rows } = await query("SELECT * FROM users WHERE email = $1", [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return fail("Invalid email or password", 401);
  }
  const { password_hash, ...safe } = user;
  const token = await createToken(safe);
  return setAuthCookie(ok({ user: safe, token }), token);
});
