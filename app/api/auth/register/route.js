import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { createToken, setAuthCookie } from "@/lib/auth";
import { ok, fail, handler } from "@/lib/api";

// POST /api/auth/register  { name, email, password }
export const POST = handler(async (request) => {
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (name.length < 2) return fail("Name must be at least 2 characters");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address");
  if (password.length < 6) return fail("Password must be at least 6 characters");

  const exists = await query("SELECT 1 FROM users WHERE email = $1", [email]);
  if (exists.rowCount) return fail("An account with this email already exists", 409);

  const role = email === (process.env.ADMIN_EMAIL || "").trim().toLowerCase() ? "admin" : "student";
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await query(
    "INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING id, name, email, role, created_at",
    [name, email, hash, role]
  );
  const user = rows[0];
  const token = await createToken(user);
  return setAuthCookie(ok({ user, token }, 201), token);
});
