import Link from "next/link";
import { getSession } from "@/lib/auth";
import LogoutButton from "./LogoutButton";

export default async function Navbar() {
  let user = null;
  try {
    user = await getSession();
  } catch {
    user = null;
  }
  return (
    <nav className="nav">
      <div className="container nav-inner">
        <Link href="/" className="brand">
          <span className="brand-logo">L</span> LearnHub
        </Link>
        <div className="nav-links">
          <Link href="/courses">Courses</Link>
          {user ? (
            <>
              <Link href="/dashboard">Dashboard</Link>
              {user.role === "admin" && <Link href="/admin">Admin</Link>}
              <span className="nav-user">Hi, {user.name.split(" ")[0]}</span>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link href="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
