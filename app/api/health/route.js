import { Pool } from "pg";

// Reuse one pool per serverless instance (and across hot reloads in dev).
const globalForDb = globalThis;

function connectionString() {
  const env = process.env;
  const known = env.DATABASE_URL || env.POSTGRES_URL || env.POSTGRES_PRISMA_URL;
  if (known) return known;
  // Vercel integrations may add a custom prefix (e.g. STORAGE_URL, NEON_DATABASE_URL).
  // Pick any variable holding a postgres:// connection string, preferring pooled ones.
  const candidates = Object.entries(env)
    .filter(([, v]) => typeof v === "string" && /^postgres(ql)?:\/\//.test(v))
    .sort(([a], [b]) => /UNPOOLED|NON_POOLING/.test(a) - /UNPOOLED|NON_POOLING/.test(b));
  return candidates[0]?.[1];
}

export function databaseVarName() {
  const url = connectionString();
  return url ? Object.keys(process.env).find((k) => process.env[k] === url) : null;
}

function createPgPool(url) {
  const isLocal = /localhost|127\.0\.0\.1/.test(url);
  return new Pool({
    connectionString: url,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 10_000,
  });
}

/**
 * Zero-setup local database: when DATABASE_URL is not set (and we're not on Vercel),
 * use PGlite — real Postgres compiled to WebAssembly — saved in the ./.data folder.
 */
async function createLocalPool() {
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  const dir = `${process.cwd()}/.data/pglite`;
  mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir);
  await db.waitReady;
  const run = async (text, params = []) => {
    if (!params.length && text.trim().replace(/;\s*$/, "").includes(";")) {
      const results = await db.exec(text);
      const last = results[results.length - 1] || { rows: [] };
      return { rows: last.rows, rowCount: last.affectedRows ?? last.rows.length };
    }
    const r = await db.query(text, params);
    return { rows: r.rows, rowCount: r.affectedRows || r.rows.length };
  };
  console.log("[LearnHub] DATABASE_URL not set — using local database in ./.data/pglite");
  return { query: run, connect: async () => ({ query: run, release() {} }) };
}

async function getPool() {
  if (!globalForDb._learnhubPool) {
    const url = connectionString();
    if (url) {
      globalForDb._learnhubPool = Promise.resolve(createPgPool(url));
    } else if (process.env.VERCEL) {
      throw new Error(
        "DATABASE_URL is not set. In Vercel open Project → Storage → connect a Neon Postgres database (or add DATABASE_URL in Settings → Environment Variables), then redeploy."
      );
    } else {
      globalForDb._learnhubPool = createLocalPool().catch((e) => {
        globalForDb._learnhubPool = null;
        throw e;
      });
    }
  }
  return globalForDb._learnhubPool;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  instructor TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  level TEXT NOT NULL DEFAULT 'Beginner',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS lessons (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  position INTEGER NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 10
);
CREATE TABLE IF NOT EXISTS enrollments (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, course_id)
);
CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, lesson_id)
);
CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id);
`;

const SEED_COURSES = [
  {
    title: "Full Stack Web Development with Next.js",
    description: "Build modern web apps with React, Next.js App Router, API routes and a Postgres database, then deploy to Vercel.",
    instructor: "Ananya Rao", category: "Web Development", level: "Intermediate",
    lessons: ["Introduction to Next.js", "Routing & Layouts", "Server Components", "API Route Handlers", "Connecting Postgres", "Authentication with JWT", "Deploying to Vercel"],
  },
  {
    title: "Python for Data Science",
    description: "Learn Python, NumPy and Pandas to clean, explore and visualise real-world datasets.",
    instructor: "Rahul Menon", category: "Data Science", level: "Beginner",
    lessons: ["Python Basics", "NumPy Arrays", "Pandas DataFrames", "Data Cleaning", "Visualisation with Matplotlib", "Mini Project"],
  },
  {
    title: "Machine Learning Fundamentals",
    description: "Supervised and unsupervised learning with Scikit-learn: regression, classification, clustering and model evaluation.",
    instructor: "Dr. Kavya Iyer", category: "AI & ML", level: "Intermediate",
    lessons: ["What is ML?", "Linear Regression", "Classification", "Decision Trees & Random Forests", "Clustering", "Model Evaluation"],
  },
  {
    title: "Cybersecurity Essentials",
    description: "Core security concepts: threats, cryptography, network security, OWASP Top 10 and secure coding practices.",
    instructor: "Arjun Shetty", category: "Cybersecurity", level: "Beginner",
    lessons: ["Security Fundamentals", "Cryptography Basics", "Network Security", "OWASP Top 10", "Secure Coding", "Incident Response"],
  },
  {
    title: "Java Programming Masterclass",
    description: "Object-oriented programming in Java: classes, inheritance, collections, exceptions and multithreading.",
    instructor: "Sneha Kulkarni", category: "Programming", level: "Beginner",
    lessons: ["Java Setup & Syntax", "OOP Concepts", "Inheritance & Polymorphism", "Collections Framework", "Exception Handling", "Multithreading"],
  },
  {
    title: "Database Design & SQL",
    description: "Design relational schemas, normalise data and write efficient SQL queries with joins, indexes and transactions.",
    instructor: "Vikram Nair", category: "Databases", level: "Beginner",
    lessons: ["Relational Model", "ER Diagrams", "Normalisation", "SELECT & JOINs", "Indexes", "Transactions"],
  },
];

async function initSchema(pool) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Serialise concurrent cold starts so the seed runs exactly once.
    await client.query("SELECT pg_advisory_xact_lock(424242)");
    await client.query(SCHEMA);
    const { rows } = await client.query("SELECT COUNT(*)::int AS n FROM courses");
    if (rows[0].n === 0) {
      for (const c of SEED_COURSES) {
        const r = await client.query(
          "INSERT INTO courses (title, description, instructor, category, level) VALUES ($1,$2,$3,$4,$5) RETURNING id",
          [c.title, c.description, c.instructor, c.category, c.level]
        );
        for (let i = 0; i < c.lessons.length; i++) {
          await client.query(
            "INSERT INTO lessons (course_id, title, position, duration_min) VALUES ($1,$2,$3,$4)",
            [r.rows[0].id, c.lessons[i], i + 1, 10 + ((i * 7) % 25)]
          );
        }
      }
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/** Run a query. Tables are created (and sample courses seeded) automatically on first use. */
export async function query(text, params = []) {
  const pool = await getPool();
  if (!globalForDb._learnhubSchema) {
    globalForDb._learnhubSchema = initSchema(pool).catch((e) => {
      globalForDb._learnhubSchema = null;
      throw e;
    });
  }
  await globalForDb._learnhubSchema;
  return pool.query(text, params);
}