import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const COOKIE_NAME = "learnhub_token";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const DEV_SECRET = "learnhub-local-dev-secret-not-for-production";

export function getSecret() {
  // Locally a built-in secret is used so `npm run dev` works with no setup; on Vercel JWT_SECRET is required.
  const secret = process.env.JWT_SECRET || (process.env.VERCEL ? null : DEV_SECRET);
  if (!secret) {
    throw new Error(
      "JWT_SECRET is not set. Add it in .env.local (local) or Vercel → Project → Settings → Environment Variables, then redeploy."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function createToken(user) {
  return new SignJWT({ name: user.name, email: user.email, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(getSecret());
}

export async function verifyToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return { id: Number(payload.sub), name: payload.name, email: payload.email, role: payload.role };
  } catch {
    return null;
  }
}

/** Current logged-in user (from the httpOnly cookie or an Authorization: Bearer header), or null. */
export async function getSession(request) {
  let token;
  const header = request?.headers?.get("authorization");
  if (header?.startsWith("Bearer ")) token = header.slice(7);
  if (!token) token = (await cookies()).get(COOKIE_NAME)?.value;
  return verifyToken(token);
}

export function setAuthCookie(response, token) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return response;
}

export function clearAuthCookie(response) {
  response.cookies.set(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
