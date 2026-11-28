import Link from "next/link";
export default function NotFound() {
  return <div className="card empty"><h2>Course not found</h2><Link href="/courses" className="btn btn-outline">Back to courses</Link></div>;
}
