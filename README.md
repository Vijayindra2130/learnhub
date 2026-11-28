# LearnHub — Online Course Management System

A course portal built with **Next.js 15 (App Router)** and **PostgreSQL**, ready to deploy on **Vercel**.

**Features**
- Student registration and login (bcrypt-hashed passwords, JWT in an httpOnly cookie)
- Course catalog with search, course details and lessons
- One-click enrollment / unenrollment
- Dashboard showing enrolled courses, per-course progress bars and summary stats
- Lesson-by-lesson progress tracking
- Admin panel to add and delete courses
- REST API for everything (see below)
- Tables are created automatically and 6 sample courses are seeded on first run

## Tech stack
Next.js 15 · React 19 · PostgreSQL (`pg`) · `jose` (JWT) · `bcryptjs` · plain CSS

## Project structure
```
app/
  page.js                 Landing page
  login/, register/       Auth pages
  courses/                Catalog + course detail (/courses/[id])
  dashboard/              Enrolled courses & progress
  admin/                  Add / delete courses (admin only)
  api/                    REST API route handlers
components/               UI components (forms, buttons, progress bar…)
lib/
  db.js                   Postgres pool, auto schema + seed data
  auth.js                 JWT + cookie helpers
  data.js                 Shared queries (courses, enrollments, progress)
middleware.js             Protects /dashboard and /admin
```

## Database schema
| Table | Columns |
|---|---|
| users | id, name, email (unique), password_hash, role (`student`/`admin`), created_at |
| courses | id, title, description, instructor, category, level, created_at |
| lessons | id, course_id → courses, title, position, duration_min |
| enrollments | user_id → users, course_id → courses, enrolled_at (PK: user_id + course_id) |
| lesson_progress | user_id → users, lesson_id → lessons, completed_at |

Progress % for a course = completed lessons ÷ total lessons.

## REST API
All responses are JSON. Authenticated routes use the login cookie automatically, or send `Authorization: Bearer <token>` (the token is returned by register/login).

| Method | Endpoint | Auth | Body / Query | Description |
|---|---|---|---|---|
| POST | `/api/auth/register` | – | `{ name, email, password }` | Create account, logs you in |
| POST | `/api/auth/login` | – | `{ email, password }` | Log in |
| POST | `/api/auth/logout` | – | – | Log out |
| GET | `/api/auth/me` | user | – | Current user |
| GET | `/api/courses` | optional | `?search=python` | List courses (`enrolled` flag if logged in) |
| GET | `/api/courses/:id` | optional | – | Course + lessons (+ your progress) |
| POST | `/api/courses` | admin | `{ title, description, instructor, category, level, lessons: [] }` | Create course |
| DELETE | `/api/courses/:id` | admin | – | Delete course |
| GET | `/api/enrollments` | user | – | Your courses with progress + summary |
| POST | `/api/enrollments` | user | `{ courseId }` | Enroll |
| DELETE | `/api/enrollments/:courseId` | user | – | Unenroll |
| POST | `/api/progress` | user | `{ lessonId, completed }` | Mark lesson done / not done |
| GET | `/api/health` | – | – | Checks env vars + database connection |

## Environment variables
| Name | Example | Notes |
|---|---|---|
| `DATABASE_URL` | `postgresql://…?sslmode=require` | Postgres connection string (Neon pooled URL recommended) |
| `JWT_SECRET` | output of `openssl rand -base64 32` | Any long random string. **Login fails without it.** |
| `ADMIN_EMAIL` | `admin@learnhub.com` | The account registered with this email becomes admin |

## Run locally (no setup needed)
1. Install Node.js 20 or 22 from https://nodejs.org (LTS).
2. Open the `learnhub` folder in VS Code, then open a terminal (**Terminal → New Terminal**) and run:
   ```bash
   npm install
   npm run dev
   ```
3. Open http://localhost:3000.

With no `.env.local`, the app uses a built-in local Postgres (PGlite) stored in the `.data/` folder, plus a built-in dev secret. Your data stays between restarts. Delete `.data/` to reset.

- **Admin panel:** register with `admin@learnhub.com` (or set `ADMIN_EMAIL` in `.env.local`).
- **Use a real Postgres locally** (optional): `cp .env.example .env.local` and fill in `DATABASE_URL`.

## Deploy to Vercel
Vercel's serverless functions can't keep a local database file, so the app uses a hosted Postgres database. Follow the steps in this order:

1. **Push to GitHub**
   ```bash
   git init && git add . && git commit -m "LearnHub"
   git branch -M main
   git remote add origin https://github.com/<your-username>/learnhub.git
   git push -u origin main
   ```
2. **Import the project.** Go to [vercel.com/new](https://vercel.com/new), pick the `learnhub` repo. The framework is detected as Next.js automatically; don't change the build settings.
3. **Add environment variables** (on the import screen, under *Environment Variables*):
   - `JWT_SECRET` = a long random string
   - `ADMIN_EMAIL` = your admin email
   - `DATABASE_URL` = your Neon connection string. *Or* skip it and do step 4.
4. **(Option) Create the database from Vercel.** Open the project, go to **Storage**, click **Create Database**, choose **Neon (Postgres)** and connect it to the project. Vercel adds `DATABASE_URL` for you.
5. **Deploy, then redeploy if you added variables after the first build.** Go to **Deployments**, open the **⋯** menu on the latest deployment and click **Redeploy**. Environment variables only apply to deployments made after you add them.
6. **Check it.** Open `https://<your-app>.vercel.app/api/health`. You should see `"status":"ok"` and `"courses":6`. Then register and log in.

### Troubleshooting
- **Login/register shows an error after deploy.** Open `/api/health`. It tells you whether `JWT_SECRET` or `DATABASE_URL` is missing, or why the database connection failed. Fix the variable in *Settings → Environment Variables*, then **Redeploy**.
- **"password authentication failed" / timeout.** Re-copy the connection string from Neon and make sure it ends with `?sslmode=require`.
