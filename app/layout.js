import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata = {
  title: "LearnHub — Online Course Management System",
  description: "Register, enroll in courses and track your learning progress.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main className="container">{children}</main>
        <footer>© {new Date().getFullYear()} LearnHub · Online Course Management System</footer>
      </body>
    </html>
  );
}
