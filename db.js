const path = require("path");
const crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");

const DB_PATH = path.join(__dirname, "devprep.db");
const db = new DatabaseSync(DB_PATH);

db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    college_sub TEXT DEFAULT 'B.Tech CSE • 3rd Year',
    track TEXT DEFAULT 'Full-Stack & Placements 2027',
    skills TEXT DEFAULT 'JavaScript, React, Python, Node.js, DSA, SQL',
    github TEXT DEFAULT 'https://github.com',
    x_url TEXT DEFAULT 'https://x.com',
    linkedin TEXT DEFAULT 'https://linkedin.com',
    portfolio TEXT DEFAULT 'https://devprep.dev',
    bio TEXT DEFAULT 'Full-stack & AI developer building DSA consistency, open-source tools, and winning hackathon products.',
    coding_platforms_json TEXT DEFAULT '[]',
    settings_json TEXT DEFAULT '{}',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS arena_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    problem_id INTEGER NOT NULL,
    language TEXT NOT NULL,
    code TEXT NOT NULL,
    verdict TEXT NOT NULL,
    accepted INTEGER NOT NULL DEFAULT 0,
    runtime_ms INTEGER NOT NULL DEFAULT 25,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS arena_stars (
    user_id INTEGER NOT NULL,
    problem_id INTEGER NOT NULL,
    PRIMARY KEY (user_id, problem_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS saved_opportunities (
    user_id INTEGER NOT NULL,
    opp_key TEXT NOT NULL,
    PRIMARY KEY (user_id, opp_key),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS teamforge_listings (
    id TEXT PRIMARY KEY,
    creator_user_id INTEGER,
    hackathon TEXT NOT NULL,
    project TEXT NOT NULL,
    lead TEXT NOT NULL,
    current_members INTEGER NOT NULL DEFAULT 1,
    max_members INTEGER NOT NULL DEFAULT 4,
    mode TEXT NOT NULL DEFAULT 'Online',
    deadline TEXT NOT NULL DEFAULT 'Open',
    needed_roles_json TEXT NOT NULL DEFAULT '[]',
    skills_json TEXT NOT NULL DEFAULT '[]',
    description TEXT NOT NULL,
    contact TEXT DEFAULT '',
    applicants INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT DEFAULT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS teamforge_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    listing_id TEXT NOT NULL,
    applicant_user_id INTEGER NOT NULL,
    applicant_name TEXT NOT NULL,
    role_applied TEXT NOT NULL,
    note TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(listing_id, applicant_user_id),
    FOREIGN KEY (listing_id) REFERENCES teamforge_listings(id) ON DELETE CASCADE,
    FOREIGN KEY (applicant_user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL DEFAULT 'hackathon',
    title TEXT NOT NULL,
    desc TEXT NOT NULL,
    time_label TEXT NOT NULL DEFAULT 'Just now',
    nav TEXT NOT NULL DEFAULT 'dashboard',
    unread INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS skillpath_roadmaps (
    user_id INTEGER PRIMARY KEY,
    has_generated INTEGER NOT NULL DEFAULT 0,
    title TEXT DEFAULT '',
    level TEXT DEFAULT 'Beginner',
    timeline TEXT DEFAULT '4 Weeks',
    modules_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || "").split(":");
  if (parts.length !== 2) return false;
  const [salt, origHash] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const origBuf = Buffer.from(origHash, "hex");
  return derived.length === origBuf.length && crypto.timingSafeEqual(derived, origBuf);
}

function generateToken() {
  return crypto.randomBytes(32).toString("hex");
}

function safeParseJson(str, fallback) {
  try {
    const val = JSON.parse(str);
    return val ?? fallback;
  } catch (_) {
    return fallback;
  }
}

const DEFAULT_PLATFORMS = [
  { name: "LeetCode", handle: "150+ Problems Solved", url: "https://leetcode.com" },
  { name: "HackerRank", handle: "5★ Problem Solving", url: "https://www.hackerrank.com" },
];

const DEFAULT_SETTINGS = {
  defaultLang: "javascript",
  fontSize: "13.5px",
  geminiApiKey: "",
  alertHack: true,
  alertTeam: true,
  publicProfile: true,
};

function seedInitialListings() {
  const countRow = db.prepare("SELECT COUNT(*) AS cnt FROM teamforge_listings").get();
  if (countRow && countRow.cnt > 0) return;

  const defaults = [
    {
      id: "tf-1",
      hackathon: "Twilio Voice AI Hackathon",
      project: "Squad: MediVoice AI",
      lead: "Aarav Verma",
      currentMembers: 2,
      maxMembers: 4,
      mode: "Online",
      deadline: "25 Jan 2027",
      neededRoles: ["Backend Dev", "AI / ML Engineer"],
      skills: ["Python", "FastAPI", "Twilio Voice", "OpenAI"],
      description:
        "We are building a multilingual voice triage assistant for rural clinics for Twilio Voice AI Hackathon and need 1 Backend Dev + 1 AI/ML Engineer.",
      contact: "discord: @aarav_ml",
      applicants: 4,
    },
    {
      id: "tf-2",
      hackathon: "JustCodeIt National Hackathon",
      project: "Squad: FinNova UPI Coach",
      lead: "Ananya Roy",
      currentMembers: 2,
      maxMembers: 4,
      mode: "Online",
      deadline: "26 Dec 2026",
      neededRoles: ["UI/UX Designer", "Frontend Dev"],
      skills: ["React", "Tailwind", "Figma", "TypeScript"],
      description:
        "Forming a team for JustCodeIt to ship a smart student expense & UPI savings coach. Looking for a UI/UX Designer and React Frontend Dev.",
      contact: "ananya.roy@devprep.in",
      applicants: 6,
    },
    {
      id: "tf-3",
      hackathon: "Open Agentic Web Challenge",
      project: "Squad: AutoApply Agents",
      lead: "Kabir Mehta",
      currentMembers: 1,
      maxMembers: 4,
      mode: "Online",
      deadline: "11 Jan 2027",
      neededRoles: ["Full Stack Dev", "AI / ML Engineer"],
      skills: ["Next.js", "Playwright", "LangGraph", "Node.js"],
      description:
        "Creating a safe browser-automation research assistant for Open Agentic Web Challenge. Need 2 builders experienced in Node.js or LLM tool calling.",
      contact: "discord: @kabir_web",
      applicants: 3,
    },
    {
      id: "tf-4",
      hackathon: "HackOdisha 6.0",
      project: "Squad: AgroPulse Drones",
      lead: "Priya Nair",
      currentMembers: 3,
      maxMembers: 5,
      mode: "Online",
      deadline: "22 Dec 2026",
      neededRoles: ["App Developer", "Backend Dev"],
      skills: ["Flutter", "Firebase", "PyTorch", "REST API"],
      description:
        "Building an instant crop-disease & mandi price predictor for HackOdisha 6.0. ML model is ready — need 1 Flutter App Dev & 1 Backend Dev.",
      contact: "priya.nair@nit.ac.in",
      applicants: 5,
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO teamforge_listings
      (id, creator_user_id, hackathon, project, lead, current_members, max_members, mode, deadline, needed_roles_json, skills_json, description, contact, applicants)
    VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const d of defaults) {
    stmt.run(
      d.id,
      d.hackathon,
      d.project,
      d.lead,
      d.currentMembers,
      d.maxMembers,
      d.mode,
      d.deadline,
      JSON.stringify(d.neededRoles),
      JSON.stringify(d.skills),
      d.description,
      d.contact,
      d.applicants
    );
  }
}

function seedUserDefaults(userId) {
  db.prepare("INSERT OR IGNORE INTO arena_stars (user_id, problem_id) VALUES (?, 1)").run(userId);
  db.prepare("INSERT OR IGNORE INTO saved_opportunities (user_id, opp_key) VALUES (?, ?)").run(userId, "hack:hack-1");
  db.prepare("INSERT OR IGNORE INTO saved_opportunities (user_id, opp_key) VALUES (?, ?)").run(userId, "job:job-1");

  const notifs = [
    [
      `n-${userId}-1`,
      "hackathon",
      "Twilio Voice AI Hackathon ($30,000 Pool) is Live!",
      "Registration & submissions are open until Jan 25, 2027. Build voice AI apps or find teammates on TeamForge.",
      "15m ago",
      "opportunities",
      1,
    ],
    [
      `n-${userId}-2`,
      "team",
      "JustCodeIt Hackathon — Squads Recruiting Now",
      "Team Lead Ananya Roy needs a UI/UX Designer and Frontend Dev on TeamForge.",
      "1h ago",
      "teamforge",
      1,
    ],
    [
      `n-${userId}-3`,
      "team",
      "Daily Coding Challenge Streak: 7 Days 🔥",
      "Solve 1 Easy or Medium problem from 100 LeetCode questions in Coding Arena.",
      "3h ago",
      "arena",
      1,
    ],
  ];

  const nStmt = db.prepare(`
    INSERT OR IGNORE INTO notifications (id, user_id, type, title, desc, time_label, nav, unread)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const n of notifs) {
    nStmt.run(n[0], userId, n[1], n[2], n[3], n[4], n[5], n[6]);
  }
}

function ensureDemoUser() {
  const email = "rohan@devprep.dev";
  let row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!row) {
    const info = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, coding_platforms_json, settings_json)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(
        "Rohan Sharma",
        email,
        hashPassword("devprep-demo-123"),
        JSON.stringify(DEFAULT_PLATFORMS),
        JSON.stringify(DEFAULT_SETTINGS)
      );
    row = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
    seedUserDefaults(row.id);
  }
  return row;
}

seedInitialListings();

function serializeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    sub: row.college_sub,
    track: row.track,
    skills: row.skills,
    github: row.github,
    xUrl: row.x_url,
    linkedin: row.linkedin,
    portfolio: row.portfolio,
    bio: row.bio,
    codingPlatforms: safeParseJson(row.coding_platforms_json, DEFAULT_PLATFORMS),
    settings: { ...DEFAULT_SETTINGS, ...safeParseJson(row.settings_json, {}) },
  };
}

module.exports = {
  db,
  hashPassword,
  verifyPassword,
  generateToken,
  safeParseJson,
  DEFAULT_PLATFORMS,
  DEFAULT_SETTINGS,
  seedUserDefaults,
  ensureDemoUser,
  serializeUser,
};
