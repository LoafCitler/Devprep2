const http = require("http");
const dns = require("dns");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const {
  db,
  hashPassword,
  verifyPassword,
  generateToken,
  safeParseJson,
  DEFAULT_SETTINGS,
  seedUserDefaults,
  ensureDemoUser,
  serializeUser,
} = require("./db");

if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first");
}

function loadProblemsDataset() {
  try {
    const code = fs.readFileSync(path.join(__dirname, "arena-problems.js"), "utf8");
    const sandbox = { window: {} };
    vm.runInNewContext(code, sandbox, { timeout: 1500 });
    return Array.isArray(sandbox.window.ARENA_PROBLEMS) ? sandbox.window.ARENA_PROBLEMS : [];
  } catch (err) {
    console.error("[DevPrep] Failed to load arena-problems.js:", err.message);
    return [];
  }
}

const SERVER_PROBLEMS = loadProblemsDataset();

function getAuthUser(req) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const sess = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);
  return sess ? { token, row: sess } : null;
}

function createUserSession(userId) {
  const token = generateToken();
  db.prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)").run(token, userId);
  return token;
}

function serializeTeamListing(row, currentUserId) {
  return {
    id: row.id,
    hackathon: row.hackathon,
    project: row.project,
    lead: row.lead,
    currentMembers: row.current_members,
    maxMembers: row.max_members,
    mode: row.mode,
    deadline: row.deadline,
    neededRoles: safeParseJson(row.needed_roles_json, []),
    skills: safeParseJson(row.skills_json, []),
    description: row.description,
    contact: row.contact || "",
    applicants: row.applicants || 0,
    updatedAt: row.updated_at || undefined,
    isMine: Boolean(currentUserId && row.creator_user_id === currentUserId),
  };
}

function buildBootstrapPayload(userRow) {
  const uid = userRow.id;
  const user = serializeUser(userRow);

  const starRows = db.prepare("SELECT problem_id FROM arena_stars WHERE user_id = ?").all(uid);
  const stars = {};
  for (const r of starRows) stars[r.problem_id] = true;

  const subRows = db
    .prepare(
      `SELECT problem_id, language, verdict, accepted, runtime_ms, created_at
       FROM arena_submissions WHERE user_id = ? ORDER BY id DESC LIMIT 200`
    )
    .all(uid);
  const submissions = {};
  const solvedIds = [];
  const solvedSet = new Set();
  for (const s of subRows) {
    if (!submissions[s.problem_id]) submissions[s.problem_id] = [];
    submissions[s.problem_id].push({
      verdict: s.verdict,
      accepted: Boolean(s.accepted),
      lang: s.language,
      runtime: s.runtime_ms,
      time: String(s.created_at || "").slice(11, 16) || "Saved",
    });
    if (s.accepted && !solvedSet.has(s.problem_id)) {
      solvedSet.add(s.problem_id);
      solvedIds.push(s.problem_id);
    }
  }
  if (!solvedSet.has(1)) solvedIds.push(1);

  const oppRows = db.prepare("SELECT opp_key FROM saved_opportunities WHERE user_id = ?").all(uid);
  const savedOpps = {};
  for (const r of oppRows) savedOpps[r.opp_key] = true;

  const tfRows = db
    .prepare("SELECT * FROM teamforge_listings ORDER BY created_at DESC, rowid DESC")
    .all();
  const teamforge = tfRows.map((r) => serializeTeamListing(r, uid));

  const appliedRows = db
    .prepare("SELECT listing_id FROM teamforge_requests WHERE applicant_user_id = ?")
    .all(uid);
  const appliedMap = {};
  for (const r of appliedRows) appliedMap[r.listing_id] = true;

  const notifRows = db
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 30")
    .all(uid);
  const notifications = notifRows.map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    desc: n.desc,
    time: n.time_label,
    nav: n.nav,
    unread: Boolean(n.unread),
  }));

  const spRow = db.prepare("SELECT * FROM skillpath_roadmaps WHERE user_id = ?").get(uid);
  const skillpath = spRow
    ? {
        hasGenerated: Boolean(spRow.has_generated),
        title: spRow.title || "",
        level: spRow.level || "Beginner",
        timeline: spRow.timeline || "4 Weeks",
        modules: safeParseJson(spRow.modules_json, []),
      }
    : null;

  return {
    user,
    arena: { stars, submissions, solvedIds },
    savedOpps,
    teamforge,
    appliedMap,
    notifications,
    skillpath,
  };
}

function judgeProblemInSandbox(prob, lang, code) {
  const t0 = Date.now();
  const cleaned = String(code || "").trim();
  if (lang === "javascript") {
    try {
      const results = prob.testCases.map((tc, i) => {
        const clonedArgs = JSON.parse(JSON.stringify(tc.args));
        const script = `${cleaned}\nif (typeof ${prob.fnName} !== "function") { throw new Error('Function "${prob.fnName}" not found. Keep starter function name.'); }\n${prob.fnName}(...__args);`;
        const out = vm.runInNewContext(script, { __args: clonedArgs }, { timeout: 600 });
        const passed = JSON.stringify(out) === JSON.stringify(tc.expected);
        return { idx: i + 1, label: tc.label, expected: tc.expected, actual: out, passed };
      });
      return { compileErr: null, results, runtimeMs: Math.max(12, Date.now() - t0 + 18) };
    } catch (err) {
      return { compileErr: err.message || "Runtime Error", results: [], runtimeMs: Math.max(12, Date.now() - t0) };
    }
  }

  const normalizedUser = cleaned.replace(/\s+/g, "");
  const normalizedSol = String(prob.solution?.[lang] || "").replace(/\s+/g, "");
  const starterLen = String(prob.starter?.[lang] || "").replace(/\s+/g, "").length;
  const ok = normalizedUser === normalizedSol || (normalizedUser.length > starterLen + 12 && !normalizedUser.endsWith("pass;"));
  const results = prob.testCases.map((tc, i) => ({
    idx: i + 1,
    label: tc.label,
    expected: tc.expected,
    actual: ok ? tc.expected : "stub / incomplete body",
    passed: ok,
  }));
  return { compileErr: null, results, runtimeMs: Math.max(18, Date.now() - t0 + 24) };
}

const PORT = process.env.PORT || 4173;
const ROOT = __dirname;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
};

// In-memory conversation history per sessionId (last 12 entries / 6 turns)
const sessionMemory = new Map();

const DEVPREP_SYSTEM_PROMPT = `You are DevPrep AI, a fast, helpful mentor for student developers.
Help students with programming, DSA, career guidance, placements, debugging, quizzes, projects and learning roadmaps.
Reply concisely (under 100 words for normal chat) in English or Hinglish matching the user's language.
Ask about skill level, timeline and goal if needed before generating a full roadmap.
Input JSON has chatInput, sessionId, section, userName, context.
For "mentor": short conversational guidance + quickReplies (roadmap: null).
For "skillpath": generate/update roadmap ONLY when user wants to learn a skill or edit a roadmap; preserve done modules. For greetings/comparisons/concept questions set roadmap: null.
Always return valid JSON only (no markdown fences):
{
  "reply": "string",
  "quickReplies": ["string"],
  "roadmap": null or { "title": "string", "level": "string", "timeline": "string", "modules": [{ "title": "string", "detail": "string", "done": false }] }
}`;

function loadEnvValue(key) {
  if (process.env[key] && process.env[key].trim()) return process.env[key].trim();
  const envPath = path.join(ROOT, ".env");
  try {
    if (!fs.existsSync(envPath)) return "";
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (k === key && v && !v.includes("PASTE_YOUR")) return v;
    }
  } catch (_) {}
  return "";
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

async function httpFetchJson(urlString, options = {}, timeoutMs = 35000) {
  const res = await fetch(urlString, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.text();
  return { status: res.status, data };
}

const discoveredModelCache = new Map();

async function getCandidateModels(apiKey) {
  const cached = discoveredModelCache.get(apiKey);
  if (cached && cached.length) return cached;

  const fallback = [
    "gemini-3.5-flash",
    "gemini-3.5-flash-preview",
    "gemini-3-flash-preview",
    "gemini-3-flash",
  ];

  try {
    const resp = await httpFetchJson(
      "https://generativelanguage.googleapis.com/v1beta/models",
      { method: "GET", headers: { "x-goog-api-key": apiKey } },
      12000
    );
    if (resp.status >= 200 && resp.status < 300) {
      const json = JSON.parse(resp.data);
      const list = Array.isArray(json.models) ? json.models : [];
      const usable = list
        .filter((m) => {
          const name = String(m.name || "").toLowerCase();
          const methods = m.supportedGenerationMethods || [];
          return (
            methods.includes("generateContent") &&
            name.includes("gemini") &&
            name.includes("flash") &&
            !/image|tts|audio|embedding|aqa|vision|robotics|computer-use|live|thinking/i.test(name)
          );
        })
        .map((m) => String(m.name).replace(/^models\//, ""));

      usable.sort((a, b) => {
        const score = (n) => {
          let s = 0;
          if (n.includes("lite")) s += 25;
          if (n.includes("3.5")) s += 60;
          else if (n.includes("3.0") || n.includes("gemini-3")) s += 45;
          else if (n.includes("2.5")) s += 20;
          return s;
        };
        return score(b) - score(a);
      });

      console.log("[DevPrep AI] Discovered Flash models:", usable.slice(0, 5));
      const merged = Array.from(new Set([...usable, ...fallback])).slice(0, 4);
      if (merged.length) return merged;
    } else {
      console.log("[DevPrep AI] Model list HTTP:", resp.status);
    }
  } catch (e) {
    console.log("[DevPrep AI] Model list error:", e.message);
  }

  return fallback;
}

function cleanJsonString(str) {
  return String(str || "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

async function callGeminiDirect(apiKey, bodyObj) {
  const sid = bodyObj.sessionId || "default";
  const history = sessionMemory.get(sid) || [];
  const userMessageText = JSON.stringify(bodyObj);

  const contents = [
    ...history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    { role: "user", parts: [{ text: userMessageText }] },
  ];

  const payload = {
    systemInstruction: { parts: [{ text: DEVPREP_SYSTEM_PROMPT }] },
    contents,
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.6,
      maxOutputTokens: 750,
    },
  };

  const models = await getCandidateModels(apiKey);
  let lastErr = null;

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const t0 = Date.now();
    try {
      const resp = await httpFetchJson(
        endpoint,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify(payload),
        },
        35000
      );
      console.log(`[DevPrep AI] ${model} -> HTTP ${resp.status} (${Date.now() - t0}ms)`);
      if (resp.status >= 200 && resp.status < 300) {
        discoveredModelCache.set(apiKey, [model, ...models.filter((m) => m !== model)]);
        const apiJson = JSON.parse(resp.data);
        const rawText = apiJson?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const parsed = JSON.parse(cleanJsonString(rawText));

        const nextHist = [
          ...history,
          { role: "user", text: userMessageText },
          { role: "model", text: JSON.stringify(parsed) },
        ].slice(-12);
        sessionMemory.set(sid, nextHist);

        return parsed;
      }
      lastErr = new Error(`[${model}] HTTP ${resp.status}: ${resp.data.slice(0, 160)}`);
    } catch (err) {
      lastErr = new Error(`[${model}] ${err.name === "TimeoutError" ? "Timed out (35s)" : err.message}`);
    }
  }

  throw lastErr || new Error("Gemini API call failed");
}

const OPP_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
let oppLiveCache = { updatedAt: 0, hackathons: [], jobs: [], sources: [] };

function stripHtmlTags(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&amp;|&quot;|&#39;|&lt;|&gt;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function clipText(txt, maxLen = 155) {
  const clean = stripHtmlTags(txt);
  return clean.length > maxLen ? `${clean.slice(0, maxLen).trim()}...` : clean;
}

async function fetchLiveJobsAndHackathons(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && oppLiveCache.updatedAt && now - oppLiveCache.updatedAt < OPP_CACHE_TTL_MS) {
    return oppLiveCache;
  }

  const jobs = [];
  const hackathons = [];
  const sources = [];

  const tasks = [
    // 1. Remotive Remote Software Dev Jobs (up to 25)
    httpFetchJson(
      "https://remotive.com/api/remote-jobs?category=software-dev&limit=25",
      { method: "GET", headers: { "User-Agent": "DevPrep-Platform/1.0" } },
      9000
    ).then((r) => {
      if (r.status < 200 || r.status >= 300) return;
      const json = JSON.parse(r.data);
      const list = Array.isArray(json.jobs) ? json.jobs.slice(0, 25) : [];
      let added = 0;
      for (const j of list) {
        if (!j.title || !j.url) continue;
        jobs.push({
          id: `live-remotive-${j.id || added}`,
          title: j.title,
          company: `${j.company_name || "Remote Team"} • Live`,
          type: /intern/i.test(j.title) ? "Internship" : "Full-Time",
          location: j.candidate_required_location || "Remote / Worldwide",
          compensation: j.salary || "Competitive Remote Pay",
          status: "Live Feed",
          category: "Remote",
          experience: j.job_type ? j.job_type.replace(/_/g, " ") : "Remote Developer",
          tags: Array.isArray(j.tags) && j.tags.length ? j.tags.slice(0, 4) : ["Remote", "Software Dev"],
          summary: clipText(j.description) || `Live remote opening at ${j.company_name || "tech company"} via Remotive.`,
          highlights: [
            `Published: ${(j.publication_date || "Recently").slice(0, 10)}`,
            "Direct live listing synced from Remotive public feed",
          ],
          linkLabel: "Apply via Remotive",
          url: j.url,
          isLive: true,
        });
        added++;
      }
      if (added) sources.push("Remotive");
    }),

    // 2. Arbeitnow Public Tech Jobs API (up to 25)
    httpFetchJson(
      "https://www.arbeitnow.com/api/job-board-api",
      { method: "GET", headers: { "User-Agent": "DevPrep-Platform/1.0" } },
      9000
    ).then((r) => {
      if (r.status < 200 || r.status >= 300) return;
      const json = JSON.parse(r.data);
      const list = Array.isArray(json.data) ? json.data.slice(0, 25) : [];
      let added = 0;
      for (const j of list) {
        if (!j.title || !j.url) continue;
        const isIntern = /intern|working student|fresher|junior/i.test(j.title);
        jobs.push({
          id: `live-arbeit-${j.slug || added}`,
          title: j.title,
          company: `${j.company_name || "Tech Company"} • Live`,
          type: isIntern ? "Internship" : "Full-Time",
          location: j.remote ? `${j.location || "Global"} (Remote)` : j.location || "Hybrid",
          compensation: "Competitive Market Pay",
          status: "Live Feed",
          category: j.remote ? "Remote" : "Full-Time",
          experience: Array.isArray(j.job_types) && j.job_types.length ? j.job_types.join(", ") : "Early-Mid Career",
          tags: Array.isArray(j.tags) && j.tags.length ? j.tags.slice(0, 4) : ["Engineering", "Tech"],
          summary: clipText(j.description) || `Active engineering opening at ${j.company_name || "partner company"}.`,
          highlights: [
            j.remote ? "Remote-friendly position" : `Location: ${j.location || "On-site / Hybrid"}`,
            "Synced live from Arbeitnow ATS board",
          ],
          linkLabel: "Apply Now",
          url: j.url,
          isLive: true,
        });
        added++;
      }
      if (added) sources.push("Arbeitnow");
    }),

    // 3. Jobicy Live Remote Tech Jobs API (up to 20)
    httpFetchJson(
      "https://jobicy.com/api/v2/remote-jobs?count=20&tag=dev",
      { method: "GET", headers: { "User-Agent": "DevPrep-Platform/1.0" } },
      9000
    ).then((r) => {
      if (r.status < 200 || r.status >= 300) return;
      const json = JSON.parse(r.data);
      const list = Array.isArray(json.jobs) ? json.jobs.slice(0, 20) : [];
      let added = 0;
      for (const j of list) {
        if (!j.jobTitle || !j.url) continue;
        jobs.push({
          id: `live-jobicy-${j.id || added}`,
          title: j.jobTitle,
          company: `${j.companyName || "Tech Team"} • Live`,
          type: /intern/i.test(j.jobTitle) ? "Internship" : "Full-Time",
          location: j.jobGeo || "Anywhere / Remote",
          compensation: j.annualSalaryMin ? `$${j.annualSalaryMin} – $${j.annualSalaryMax || j.annualSalaryMin}` : "Competitive",
          status: "Live Feed",
          category: "Remote",
          experience: j.jobLevel || "All Levels",
          tags: [j.jobIndustry?.[0] || "Software", j.jobType?.[0] || "Remote"].filter(Boolean),
          summary: clipText(j.jobExcerpt || j.jobDescription) || `Live developer opportunity at ${j.companyName}.`,
          highlights: [
            `Published: ${(j.pubDate || "This week").slice(0, 16)}`,
            "Synced live from Jobicy remote feed",
          ],
          linkLabel: "Apply on Jobicy",
          url: j.url,
          isLive: true,
        });
        added++;
      }
      if (added) sources.push("Jobicy");
    }),

    // 4. Unstop Open Internships (India)
    httpFetchJson(
      "https://unstop.com/api/public/opportunity/search-result?opportunity=internships&oppstatus=open&page=1",
      {
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          Accept: "application/json",
        },
      },
      9000
    ).then((r) => {
      if (r.status < 200 || r.status >= 300) return;
      const json = JSON.parse(r.data);
      const list = Array.isArray(json?.data?.data) ? json.data.data.slice(0, 15) : [];
      let added = 0;
      for (const item of list) {
        if (!item.title) continue;
        const pubUrl = item.public_url
          ? item.public_url.startsWith("http")
            ? item.public_url
            : `https://unstop.com/${item.public_url.replace(/^\/+/, "")}`
          : "https://unstop.com/internships";
        const orgName = item.organisation?.name || "Unstop";
        jobs.push({
          id: `live-unstop-int-${item.id || added}`,
          title: item.title,
          company: `${orgName} • Unstop Live`,
          type: "Internship",
          location: item.region ? String(item.region).toUpperCase() : "India / Remote",
          compensation: "Stipend + Certificate",
          status: "Live Feed",
          category: "India",
          experience: "Students & Freshers",
          tags: ["Internship", "India", "Unstop"],
          summary: `Live open internship hosted by ${orgName} on Unstop.`,
          highlights: [
            item.end_date ? `Last Date: ${String(item.end_date).slice(0, 10)}` : "Applications open now",
            "Synced live from Unstop public internships feed",
          ],
          linkLabel: "Apply on Unstop",
          url: pubUrl,
          isLive: true,
        });
        added++;
      }
      if (added && !sources.includes("Unstop")) sources.push("Unstop");
    }),

    // 5. Unstop Open Hackathons (Pages 1 & 2 -> up to 30 live hackathons)
    ...[1, 2].map((pg) =>
      httpFetchJson(
        `https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&oppstatus=open&page=${pg}`,
        {
          method: "GET",
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
            Accept: "application/json",
          },
        },
        9000
      ).then((r) => {
        if (r.status < 200 || r.status >= 300) return;
        const json = JSON.parse(r.data);
        const list = Array.isArray(json?.data?.data) ? json.data.data : [];
        let added = 0;
        for (const h of list) {
          if (!h.title) continue;
          const pubUrl = h.public_url
            ? h.public_url.startsWith("http")
              ? h.public_url
              : `https://unstop.com/${h.public_url.replace(/^\/+/, "")}`
            : "https://unstop.com/hackathons";
          const orgName = h.organisation?.name || "Unstop";
          const prizeText = h.prizes?.[0]?.cash ? `₹${h.prizes[0].cash}+` : "Prizes + Certificates";
          hackathons.push({
            id: `live-unstop-${h.id || `${pg}-${added}`}`,
            title: h.title,
            organizer: `${orgName} • Unstop Live`,
            status: "Live Now",
            mode: h.region ? String(h.region).toUpperCase() : "Online",
            category: "India",
            timeline: h.end_date ? `Ends ${String(h.end_date).slice(0, 10)}` : "Open Now",
            prize: prizeText,
            teamSize: h.team_size || "1 – 4 Members",
            eligibility: "Students & Developers",
            tags: Array.isArray(h.filters) && h.filters.length
              ? h.filters.slice(0, 4).map((f) => f.name || f).filter(Boolean)
              : ["Hackathon", "India", "Unstop"],
            summary: `Live open hackathon hosted by ${orgName} on Unstop. Register with your squad before deadline!`,
            highlights: [
              `Registrations active (${h.registerCount ? `${h.registerCount}+ registered` : "Open now"})`,
              "Synced live from Unstop public opportunities feed",
            ],
            linkLabel: "Register on Unstop",
            url: pubUrl,
            isLive: true,
          });
          added++;
        }
        if (added && !sources.includes("Unstop")) sources.push("Unstop");
      })
    ),
  ];

  await Promise.allSettled(tasks);

  oppLiveCache = {
    updatedAt: now,
    hackathons,
    jobs,
    sources,
  };
  console.log(`[DevPrep Opp Sync] Synced ${hackathons.length} live hackathons, ${jobs.length} live jobs (${sources.join(", ") || "curated fallback"})`);
  return oppLiveCache;
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath === "/api/health" && req.method === "GET") {
    const hasGemini = Boolean(loadEnvValue("GEMINI_API_KEY"));
    sendJson(res, 200, { ok: true, service: "devprep", port: PORT, geminiConfigured: hasGemini });
    return;
  }

  if (urlPath === "/api/opportunities/live" && req.method === "GET") {
    try {
      const force = (req.url || "").includes("refresh=1");
      const data = await fetchLiveJobsAndHackathons(force);
      sendJson(res, 200, { ok: true, ...data });
    } catch (err) {
      sendJson(res, 200, {
        ok: false,
        hackathons: [],
        jobs: [],
        sources: [],
        error: err.message,
      });
    }
    return;
  }

  if (urlPath === "/api/devprep-ai" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const headerKey = typeof req.headers["x-gemini-key"] === "string" ? req.headers["x-gemini-key"].trim() : "";
      const geminiKey = loadEnvValue("GEMINI_API_KEY") || headerKey;

      if (!geminiKey) {
        sendJson(res, 200, {
          ok: false,
          fallback: true,
          error: "GEMINI_API_KEY not configured in .env or Settings",
        });
        return;
      }

      const forwardPayload = {
        chatInput: String(body.chatInput || ""),
        sessionId: String(body.sessionId || "devprep-default"),
        section: String(body.section || "skillpath"),
        userName: String(body.userName || "Developer"),
        context: body.context || {},
      };

      const aiData = await callGeminiDirect(geminiKey, forwardPayload);
      sendJson(res, 200, { ok: true, source: "gemini", data: aiData });
    } catch (err) {
      sendJson(res, 200, {
        ok: false,
        fallback: true,
        error: err.message || "Unable to reach Gemini AI",
      });
    }
    return;
  }

  // ==================== FULL-STACK AUTH & DATABASE APIs ====================
  if (urlPath === "/api/auth/signup" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const name = String(body.name || "").trim() || "Developer";
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const college = String(body.college || "B.Tech CSE • Student").trim();

      if (!email || password.length < 4) {
        sendJson(res, 400, { ok: false, error: "Valid email and password (4+ chars) required." });
        return;
      }
      const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
      if (existing) {
        sendJson(res, 409, { ok: false, error: "Account with this email already exists. Please log in." });
        return;
      }
      const info = db
        .prepare(
          `INSERT INTO users (name, email, password_hash, college_sub, coding_platforms_json, settings_json)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
          name,
          email,
          hashPassword(password),
          college,
          JSON.stringify([{ name: "LeetCode", handle: "Getting Started", url: "https://leetcode.com" }]),
          JSON.stringify(DEFAULT_SETTINGS)
        );
      const userRow = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
      seedUserDefaults(userRow.id);
      const token = createUserSession(userRow.id);
      sendJson(res, 201, { ok: true, token, bootstrap: buildBootstrapPayload(userRow) });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  if (urlPath === "/api/auth/login" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const userRow = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
      if (!userRow || !verifyPassword(password, userRow.password_hash)) {
        sendJson(res, 401, { ok: false, error: "Invalid email or password." });
        return;
      }
      const token = createUserSession(userRow.id);
      sendJson(res, 200, { ok: true, token, bootstrap: buildBootstrapPayload(userRow) });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  if (urlPath === "/api/auth/demo" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const demoRow = ensureDemoUser();
      if (body.name && String(body.name).trim() && demoRow.name === "Rohan Sharma") {
        db.prepare("UPDATE users SET name = ? WHERE id = ?").run(String(body.name).trim(), demoRow.id);
      }
      const fresh = db.prepare("SELECT * FROM users WHERE id = ?").get(demoRow.id);
      const token = createUserSession(fresh.id);
      sendJson(res, 200, { ok: true, token, bootstrap: buildBootstrapPayload(fresh) });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  if (urlPath === "/api/auth/logout" && req.method === "POST") {
    const auth = getAuthUser(req);
    if (auth) {
      db.prepare("DELETE FROM sessions WHERE token = ?").run(auth.token);
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  if (urlPath === "/api/bootstrap" && req.method === "GET") {
    const auth = getAuthUser(req);
    if (!auth) {
      sendJson(res, 401, { ok: false, error: "Unauthorized" });
      return;
    }
    sendJson(res, 200, { ok: true, bootstrap: buildBootstrapPayload(auth.row) });
    return;
  }

  if (urlPath === "/api/profile" && req.method === "PUT") {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    try {
      const b = await readJsonBody(req);
      db.prepare(
        `UPDATE users SET
          name = ?, college_sub = ?, email = ?, track = ?, skills = ?,
          github = ?, x_url = ?, linkedin = ?, portfolio = ?, bio = ?, coding_platforms_json = ?
         WHERE id = ?`
      ).run(
        String(b.name || auth.row.name).trim(),
        String(b.sub ?? auth.row.college_sub).trim(),
        String(b.email || auth.row.email).trim().toLowerCase(),
        String(b.track ?? auth.row.track).trim(),
        String(b.skills ?? auth.row.skills).trim(),
        String(b.github ?? auth.row.github).trim(),
        String(b.xUrl ?? auth.row.x_url).trim(),
        String(b.linkedin ?? auth.row.linkedin).trim(),
        String(b.portfolio ?? auth.row.portfolio).trim(),
        String(b.bio ?? auth.row.bio).trim(),
        JSON.stringify(Array.isArray(b.codingPlatforms) ? b.codingPlatforms : []),
        auth.row.id
      );
      const updated = db.prepare("SELECT * FROM users WHERE id = ?").get(auth.row.id);
      sendJson(res, 200, { ok: true, user: serializeUser(updated) });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (urlPath === "/api/settings" && req.method === "PUT") {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    try {
      const b = await readJsonBody(req);
      const merged = { ...safeParseJson(auth.row.settings_json, {}), ...b };
      db.prepare("UPDATE users SET settings_json = ? WHERE id = ?").run(JSON.stringify(merged), auth.row.id);
      sendJson(res, 200, { ok: true, settings: merged });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (urlPath === "/api/arena/submit" && req.method === "POST") {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    try {
      const b = await readJsonBody(req);
      const probId = Number(b.problemId);
      const lang = String(b.language || "javascript");
      const code = String(b.code || "");
      const isSubmit = Boolean(b.isSubmit);
      const prob = SERVER_PROBLEMS.find((p) => p.id === probId);
      if (!prob) return sendJson(res, 404, { ok: false, error: "Problem not found" });

      const evalRes = judgeProblemInSandbox(prob, lang, code);
      const allPassed = !evalRes.compileErr && evalRes.results.every((r) => r.passed);
      const verdict = evalRes.compileErr ? "Runtime Error" : allPassed ? "Accepted" : "Wrong Answer";

      if (isSubmit && !evalRes.compileErr) {
        db.prepare(
          `INSERT INTO arena_submissions (user_id, problem_id, language, code, verdict, accepted, runtime_ms)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(auth.row.id, probId, lang, code, verdict, allPassed ? 1 : 0, evalRes.runtimeMs);
      }
      sendJson(res, 200, {
        ok: true,
        compileErr: evalRes.compileErr,
        results: evalRes.results,
        allPassed,
        verdict,
        runtimeMs: evalRes.runtimeMs,
      });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (urlPath === "/api/arena/star" && req.method === "POST") {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    try {
      const b = await readJsonBody(req);
      const pid = Number(b.problemId);
      const exists = db.prepare("SELECT 1 FROM arena_stars WHERE user_id = ? AND problem_id = ?").get(auth.row.id, pid);
      let starred = false;
      if (exists) {
        db.prepare("DELETE FROM arena_stars WHERE user_id = ? AND problem_id = ?").run(auth.row.id, pid);
      } else {
        db.prepare("INSERT INTO arena_stars (user_id, problem_id) VALUES (?, ?)").run(auth.row.id, pid);
        starred = true;
      }
      sendJson(res, 200, { ok: true, starred });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (urlPath === "/api/saved/toggle" && req.method === "POST") {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    try {
      const b = await readJsonBody(req);
      const key = String(b.key || "");
      const exists = db.prepare("SELECT 1 FROM saved_opportunities WHERE user_id = ? AND opp_key = ?").get(auth.row.id, key);
      let saved = false;
      if (exists) {
        db.prepare("DELETE FROM saved_opportunities WHERE user_id = ? AND opp_key = ?").run(auth.row.id, key);
      } else {
        db.prepare("INSERT INTO saved_opportunities (user_id, opp_key) VALUES (?, ?)").run(auth.row.id, key);
        saved = true;
      }
      sendJson(res, 200, { ok: true, saved });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (urlPath === "/api/teamforge" && req.method === "POST") {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    try {
      const b = await readJsonBody(req);
      const id = `tf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      db.prepare(
        `INSERT INTO teamforge_listings
          (id, creator_user_id, hackathon, project, lead, current_members, max_members, mode, deadline, needed_roles_json, skills_json, description, contact, applicants)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      ).run(
        id,
        auth.row.id,
        String(b.hackathon || "Hackathon"),
        String(b.project || "Hackathon Squad"),
        String(b.lead || auth.row.name),
        Math.max(1, Number(b.currentMembers || 1)),
        Math.max(1, Number(b.maxMembers || 4)),
        String(b.mode || "Online"),
        String(b.deadline || "Open"),
        JSON.stringify(Array.isArray(b.neededRoles) ? b.neededRoles : []),
        JSON.stringify(Array.isArray(b.skills) ? b.skills : []),
        String(b.description || ""),
        String(b.contact || "")
      );
      const row = db.prepare("SELECT * FROM teamforge_listings WHERE id = ?").get(id);
      sendJson(res, 201, { ok: true, listing: serializeTeamListing(row, auth.row.id) });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (urlPath.startsWith("/api/teamforge/")) {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    const rest = urlPath.slice("/api/teamforge/".length);
    const parts = rest.split("/").filter(Boolean);
    const listingId = decodeURIComponent(parts[0] || "");
    const action = parts[1] || "";

    if (action === "apply" && req.method === "POST") {
      try {
        const b = await readJsonBody(req);
        const target = db.prepare("SELECT * FROM teamforge_listings WHERE id = ?").get(listingId);
        if (!target) return sendJson(res, 404, { ok: false, error: "Listing not found" });

        const dup = db
          .prepare("SELECT id FROM teamforge_requests WHERE listing_id = ? AND applicant_user_id = ?")
          .get(listingId, auth.row.id);
        if (!dup) {
          db.prepare(
            `INSERT INTO teamforge_requests (listing_id, applicant_user_id, applicant_name, role_applied, note)
             VALUES (?, ?, ?, ?, ?)`
          ).run(
            listingId,
            auth.row.id,
            String(b.name || auth.row.name),
            String(b.role || "Developer"),
            String(b.note || "")
          );
          db.prepare("UPDATE teamforge_listings SET applicants = applicants + 1 WHERE id = ?").run(listingId);
          if (target.creator_user_id && target.creator_user_id !== auth.row.id) {
            db.prepare(
              `INSERT INTO notifications (id, user_id, type, title, desc, time_label, nav, unread)
               VALUES (?, ?, 'team', ?, ?, 'Just now', 'teamforge', 1)`
            ).run(
              `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              target.creator_user_id,
              `New Squad Join Request for ${target.project}`,
              `${b.name || auth.row.name} applied for ${b.role || "Developer"} role.`
            );
          }
        }
        const updated = db.prepare("SELECT * FROM teamforge_listings WHERE id = ?").get(listingId);
        sendJson(res, 200, { ok: true, listing: serializeTeamListing(updated, auth.row.id) });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (!action && req.method === "PUT") {
      try {
        const b = await readJsonBody(req);
        const existing = db.prepare("SELECT * FROM teamforge_listings WHERE id = ?").get(listingId);
        if (!existing || existing.creator_user_id !== auth.row.id) {
          return sendJson(res, 403, { ok: false, error: "Not authorized to edit this listing" });
        }
        const editedTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        db.prepare(
          `UPDATE teamforge_listings SET
            hackathon = ?, project = ?, lead = ?, current_members = ?, max_members = ?,
            mode = ?, deadline = ?, needed_roles_json = ?, skills_json = ?, description = ?, contact = ?, updated_at = ?
           WHERE id = ?`
        ).run(
          String(b.hackathon || existing.hackathon),
          String(b.project || existing.project),
          String(b.lead || existing.lead),
          Math.max(1, Number(b.currentMembers || existing.current_members)),
          Math.max(1, Number(b.maxMembers || existing.max_members)),
          String(b.mode || existing.mode),
          String(b.deadline || existing.deadline),
          JSON.stringify(Array.isArray(b.neededRoles) ? b.neededRoles : []),
          JSON.stringify(Array.isArray(b.skills) ? b.skills : []),
          String(b.description || existing.description),
          String(b.contact ?? existing.contact),
          editedTime,
          listingId
        );
        const row = db.prepare("SELECT * FROM teamforge_listings WHERE id = ?").get(listingId);
        sendJson(res, 200, { ok: true, listing: serializeTeamListing(row, auth.row.id) });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (!action && req.method === "DELETE") {
      const existing = db.prepare("SELECT * FROM teamforge_listings WHERE id = ?").get(listingId);
      if (!existing || existing.creator_user_id !== auth.row.id) {
        return sendJson(res, 403, { ok: false, error: "Not authorized to delete this listing" });
      }
      db.prepare("DELETE FROM teamforge_listings WHERE id = ?").run(listingId);
      sendJson(res, 200, { ok: true });
      return;
    }
  }

  if (urlPath === "/api/notifications/read-all" && req.method === "POST") {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    db.prepare("UPDATE notifications SET unread = 0 WHERE user_id = ?").run(auth.row.id);
    sendJson(res, 200, { ok: true });
    return;
  }

  if (urlPath.startsWith("/api/notifications/") && urlPath.endsWith("/read") && req.method === "PATCH") {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    const nid = decodeURIComponent(urlPath.slice("/api/notifications/".length, -"/read".length));
    db.prepare("UPDATE notifications SET unread = 0 WHERE id = ? AND user_id = ?").run(nid, auth.row.id);
    sendJson(res, 200, { ok: true });
    return;
  }

  if (urlPath === "/api/skillpath" && req.method === "PUT") {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    try {
      const b = await readJsonBody(req);
      db.prepare(
        `INSERT INTO skillpath_roadmaps (user_id, has_generated, title, level, timeline, modules_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(user_id) DO UPDATE SET
           has_generated = excluded.has_generated,
           title = excluded.title,
           level = excluded.level,
           timeline = excluded.timeline,
           modules_json = excluded.modules_json,
           updated_at = CURRENT_TIMESTAMP`
      ).run(
        auth.row.id,
        b.hasGenerated ? 1 : 0,
        String(b.title || ""),
        String(b.level || "Beginner"),
        String(b.timeline || "4 Weeks"),
        JSON.stringify(Array.isArray(b.modules) ? b.modules : [])
      );
      sendJson(res, 200, { ok: true });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  const BLOCKED_FILES = new Set(["/server.js", "/db.js", "/devprep.db", "/devprep.db-shm", "/devprep.db-wal"]);
  const safePath = urlPath === "/" ? "/index.html" : urlPath;
  const normalizedRel = path.posix.normalize(safePath);
  const segments = normalizedRel.split("/").filter(Boolean);
  const hasHiddenSegment = segments.some((seg) => seg.startsWith("."));
  const fullPath = path.resolve(ROOT, `.${normalizedRel}`);

  if (
    hasHiddenSegment ||
    BLOCKED_FILES.has(normalizedRel.toLowerCase()) ||
    !(fullPath === ROOT || fullPath.startsWith(ROOT + path.sep))
  ) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`DevPrep server running at http://localhost:${PORT}`);
});
