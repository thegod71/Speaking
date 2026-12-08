require("dotenv").config();

const fs = require("fs");
const path = require("path");
const express = require("express");
const { TOPICS } = require("./src/topics");
const {
  initDb,
  getDbStatus,
  findUserByEmail,
  findUserById,
  createUser,
  getProgress,
  saveProgress,
  sanitizeProgressForClient
} = require("./src/db");
const {
  hashPassword,
  verifyPassword,
  getAuthTokenFromRequest,
  verifyToken,
  setSessionCookie,
  clearSessionCookie,
  createSessionToken
} = require("./src/auth");
const {
  analyzeScript,
  extractTextFromImages,
  analyzeVideoFrames,
  generateDailyQuiz
} = require("./src/gemini");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set("trust proxy", 1);
app.use(express.json({ limit: "25mb" }));

// Ensure DB is initialized lazily for serverless environments (Vercel) as well as local/VPS
app.use("/api", async (req, res, next) => {
  try {
    await initDb();
    next();
  } catch (err) {
    next(err);
  }
});

function validYmd(input) {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  return new Date().toISOString().slice(0, 10);
}

function addActivityDate(doc, dateStr) {
  const arr = Array.isArray(doc.activityDates) ? doc.activityDates : [];
  if (!arr.includes(dateStr)) {
    arr.push(dateStr);
    arr.sort();
  }
  doc.activityDates = arr;
}

const SKILL_META = {
  eyeContact: {
    label: "Eye contact",
    fix: "Place a small bright sticker right next to your camera lens and lock your gaze on it for the first 15 seconds and every main takeaway."
  },
  pace: {
    label: "Pace",
    fix: "Mark slash pauses ('/') after every key claim in your notes and count two silent beats ('one-two') before starting the next sentence."
  },
  fillerWords: {
    label: "Filler words",
    fix: "Whenever you feel an 'um', 'uh', or 'like' coming tomorrow, close your lips for a crisp half-second pause instead—silence sounds confident."
  },
  voiceEnergy: {
    label: "Voice energy",
    fix: "Stand up, smile slightly on your opening line, and deliberately push 20% more volume and vocal contrast on verbs and numbers."
  },
  structure: {
    label: "Structure",
    fix: "State a 3-part roadmap in the first 30 seconds ('First..., Second..., Finally...') and signpost each transition out loud."
  },
  bodyLanguage: {
    label: "Body language",
    fix: "Keep both hands unclasped around chest height in the 'power box' and use one open-palm gesture per point instead of fidgeting."
  }
};

function evaluateTalkSession(ratings, previousTalk) {
  const keys = Object.keys(SKILL_META);
  const clean = {};
  let sum = 0;
  for (const k of keys) {
    const val = Math.max(1, Math.min(5, Math.round(Number(ratings?.[k]) || 3)));
    clean[k] = val;
    sum += val;
  }
  const average = Number((sum / keys.length).toFixed(2));

  let strongestKey = keys[0];
  let weakestKey = keys[0];
  for (const k of keys) {
    if (clean[k] > clean[strongestKey]) strongestKey = k;
    if (clean[k] < clean[weakestKey]) weakestKey = k;
  }

  let comparison = null;
  if (previousTalk && previousTalk.ratings) {
    const prevAvg = Number(previousTalk.average || 0);
    const deltaAvg = Number((average - prevAvg).toFixed(2));
    const skillDeltas = {};
    for (const k of keys) {
      skillDeltas[k] = clean[k] - (Number(previousTalk.ratings[k]) || 0);
    }
    comparison = {
      previousDate: previousTalk.date,
      previousTopic: previousTalk.topic,
      previousAverage: prevAvg,
      deltaAverage: deltaAvg,
      skillDeltas
    };
  }

  return {
    ratings: clean,
    average,
    strongest: {
      key: strongestKey,
      label: SKILL_META[strongestKey].label,
      score: clean[strongestKey]
    },
    weakest: {
      key: weakestKey,
      label: SKILL_META[weakestKey].label,
      score: clean[weakestKey]
    },
    fixForTomorrow: SKILL_META[weakestKey].fix,
    comparison
  };
}

async function resolveAuthUser(req) {
  const token = getAuthTokenFromRequest(req);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload?.sub) return null;
  const user = await findUserById(payload.sub);
  if (!user) return null;
  return { id: user.id, email: user.email, name: user.name };
}

async function requireAuth(req, res, next) {
  try {
    const user = await resolveAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: "Please sign in to save to your account." });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

// Health check
app.get("/api/health", (req, res) => {
  const dbStatus = getDbStatus();
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY.trim() &&
      process.env.GEMINI_API_KEY.trim() !== "your_gemini_api_key_here"
  );
  res.json({
    ok: true,
    ...dbStatus,
    geminiConfigured: hasGemini
  });
});

// Auth endpoints
app.post("/api/auth/register", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const name = String(req.body?.name || "").trim();
    const password = String(req.body?.password || "");

    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const user = await createUser({
      email,
      name: name || email.split("@")[0],
      passwordHash: hashPassword(password)
    });

    const token = createSessionToken(user);
    setSessionCookie(res, token);
    res.status(201).json({ user, token });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    console.error("[Auth register]", err);
    res.status(500).json({ error: "Could not create account." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    const user = await findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const safeUser = { id: user.id, email: user.email, name: user.name };
    const token = createSessionToken(safeUser);
    setSessionCookie(res, token);
    res.json({ user: safeUser, token });
  } catch (err) {
    console.error("[Auth login]", err);
    res.status(500).json({ error: "Could not sign in." });
  }
});

app.post("/api/auth/logout", (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get("/api/auth/me", async (req, res) => {
  const user = await resolveAuthUser(req);
  res.json({ user: user || null });
});

// Progress & state
app.get("/api/state", requireAuth, async (req, res) => {
  try {
    const today = validYmd(req.query.date);
    const doc = await getProgress(req.user.id);
    res.json({
      state: sanitizeProgressForClient(doc, today),
      db: getDbStatus()
    });
  } catch (err) {
    console.error("[GET /api/state]", err);
    res.status(500).json({ error: "Failed to load progress." });
  }
});

app.post("/api/theme", requireAuth, async (req, res) => {
  try {
    const theme = req.body?.theme === "dark" ? "dark" : "light";
    const doc = await getProgress(req.user.id);
    doc.theme = theme;
    await saveProgress(req.user.id, doc);
    res.json({ ok: true, theme });
  } catch (err) {
    res.status(500).json({ error: "Failed to save theme." });
  }
});

// Merge guest local progress into newly logged-in account (only additive, never wipes!)
app.post("/api/state/sync-backup", requireAuth, async (req, res) => {
  try {
    const today = validYmd(req.body?.date);
    const local = req.body?.localState;
    const doc = await getProgress(req.user.id);

    if (local && typeof local === "object") {
      // Only merge if account has fewer talks/draws than local guest backup
      if (Array.isArray(local.talksHistory)) {
        const existingIds = new Set((doc.talksHistory || []).map((t) => t.id));
        for (const t of local.talksHistory) {
          if (t && t.id && !existingIds.has(t.id)) {
            doc.talksHistory.push(t);
            existingIds.add(t.id);
          }
        }
      }
      if (Array.isArray(local.quizHistory)) {
        const existingQuizIds = new Set((doc.quizHistory || []).map((q) => q.id));
        for (const q of local.quizHistory) {
          if (q && q.id && !existingQuizIds.has(q.id)) {
            doc.quizHistory.push(q);
            existingQuizIds.add(q.id);
          }
        }
      }
      if (Array.isArray(local.activityDates)) {
        for (const d of local.activityDates) {
          if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
            addActivityDate(doc, d);
          }
        }
      }
      if (!doc.dailyDraw && local.dailyDraw && local.dailyDraw.date === today) {
        doc.dailyDraw = local.dailyDraw;
        // Remove drawn topic from server pool if still present
        const idx = doc.remainingTopics.indexOf(local.dailyDraw.topic);
        if (idx >= 0) {
          doc.remainingTopics.splice(idx, 1);
          doc.topicsUsedTotal = (doc.topicsUsedTotal || 0) + 1;
        }
      }
      if (!doc.quizToday && local.quizToday && local.quizToday.date === today) {
        doc.quizToday = local.quizToday;
      }
      if (Array.isArray(local.recentQuizQuestions)) {
        const mergedRecent = new Set([
          ...(doc.recentQuizQuestions || []),
          ...local.recentQuizQuestions
        ]);
        doc.recentQuizQuestions = Array.from(mergedRecent).slice(-80);
      }
      await saveProgress(req.user.id, doc);
    }

    res.json({
      state: sanitizeProgressForClient(doc, today),
      saved: true
    });
  } catch (err) {
    console.error("[Sync backup]", err);
    res.status(500).json({ error: "Failed to sync local backup." });
  }
});

// Topic Draw: 1 per day, removes from hidden pool immediately, auto-starts new round after 80
app.post("/api/topic/draw", requireAuth, async (req, res) => {
  try {
    const today = validYmd(req.body?.date);
    const doc = await getProgress(req.user.id);

    if (doc.dailyDraw && doc.dailyDraw.date === today) {
      return res.status(409).json({
        error: "You already drew today's topic. Come back tomorrow!",
        state: sanitizeProgressForClient(doc, today)
      });
    }

    if (!Array.isArray(doc.remainingTopics) || doc.remainingTopics.length === 0) {
      doc.remainingTopics = TOPICS.slice();
      doc.roundNumber = (doc.roundNumber || 1) + 1;
    }

    const randomIndex = Math.floor(Math.random() * doc.remainingTopics.length);
    const [drawnTopic] = doc.remainingTopics.splice(randomIndex, 1);

    doc.topicsUsedTotal = (doc.topicsUsedTotal || 0) + 1;
    doc.dailyDraw = {
      date: today,
      topic: drawnTopic,
      checklist: {
        define: false,
        origin: false,
        examples: false,
        misconception: false,
        hookClosing: false
      },
      talkCompleted: false
    };
    addActivityDate(doc, today);

    // If that was the 80th topic, keep leftThisRound = 0 for today so user sees 0 left,
    // and next day's draw automatically refills & increments roundNumber.
    await saveProgress(req.user.id, doc);

    res.json({
      topic: drawnTopic,
      state: sanitizeProgressForClient(doc, today),
      saved: true
    });
  } catch (err) {
    console.error("[Topic draw]", err);
    res.status(500).json({ error: "Failed to draw topic." });
  }
});

// Update 5-step research checklist
app.post("/api/checklist", requireAuth, async (req, res) => {
  try {
    const today = validYmd(req.body?.date);
    const checklist = req.body?.checklist;
    const doc = await getProgress(req.user.id);

    if (!doc.dailyDraw || doc.dailyDraw.date !== today) {
      return res.status(400).json({ error: "Draw today's topic first." });
    }

    doc.dailyDraw.checklist = {
      define: Boolean(checklist?.define),
      origin: Boolean(checklist?.origin),
      examples: Boolean(checklist?.examples),
      misconception: Boolean(checklist?.misconception),
      hookClosing: Boolean(checklist?.hookClosing)
    };
    addActivityDate(doc, today);
    await saveProgress(req.user.id, doc);

    res.json({
      state: sanitizeProgressForClient(doc, today),
      saved: true
    });
  } catch (err) {
    console.error("[Checklist]", err);
    res.status(500).json({ error: "Failed to save checklist." });
  }
});

// Save post-talk self-rating & return coaching feedback
app.post("/api/talk", requireAuth, async (req, res) => {
  try {
    const today = validYmd(req.body?.date);
    const doc = await getProgress(req.user.id);
    const topic =
      String(req.body?.topic || "").trim() ||
      (doc.dailyDraw && doc.dailyDraw.date === today ? doc.dailyDraw.topic : "Free Practice Topic");
    const note = String(req.body?.note || "").trim().slice(0, 600);

    const talks = Array.isArray(doc.talksHistory) ? doc.talksHistory : [];
    const previousTalk = talks.length > 0 ? talks[talks.length - 1] : null;

    const evaluation = evaluateTalkSession(req.body?.ratings, previousTalk);
    const entry = {
      id: `talk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      date: today,
      createdAt: new Date().toISOString(),
      topic,
      note,
      ...evaluation
    };

    talks.push(entry);
    doc.talksHistory = talks;
    if (doc.dailyDraw && doc.dailyDraw.date === today) {
      doc.dailyDraw.talkCompleted = true;
    }
    addActivityDate(doc, today);

    await saveProgress(req.user.id, doc);
    res.json({
      entry,
      state: sanitizeProgressForClient(doc, today),
      saved: true
    });
  } catch (err) {
    console.error("[Save talk]", err);
    res.status(500).json({ error: "Failed to save talk reflection." });
  }
});

// Daily Quiz: start or resume today's 8-question quiz
app.post("/api/quiz/start", requireAuth, async (req, res) => {
  try {
    const today = validYmd(req.body?.date);
    const doc = await getProgress(req.user.id);

    if (doc.quizToday && doc.quizToday.date === today && Array.isArray(doc.quizToday.questions) && doc.quizToday.questions.length === 8) {
      return res.json({
        quiz: doc.quizToday,
        state: sanitizeProgressForClient(doc, today),
        saved: true
      });
    }

    const recentQuestions = Array.isArray(doc.recentQuizQuestions)
      ? doc.recentQuizQuestions
      : [];
    const generated = await generateDailyQuiz(recentQuestions);

    doc.quizToday = {
      date: today,
      source: generated.source,
      fallbackReason: generated.fallbackReason || null,
      questions: generated.questions,
      answers: {},
      completed: false,
      score: 0,
      completedAt: null
    };

    const updatedRecent = [
      ...recentQuestions,
      ...generated.questions.map((q) => q.question)
    ].slice(-80);
    doc.recentQuizQuestions = updatedRecent;

    await saveProgress(req.user.id, doc);
    res.json({
      quiz: doc.quizToday,
      state: sanitizeProgressForClient(doc, today),
      saved: true
    });
  } catch (err) {
    console.error("[Quiz start]", err);
    res.status(500).json({ error: "Failed to generate today's quiz." });
  }
});

// Daily Quiz: record an answer and finalize permanent history on Q8
app.post("/api/quiz/answer", requireAuth, async (req, res) => {
  try {
    const today = validYmd(req.body?.date);
    const questionIndex = Number(req.body?.questionIndex);
    const selectedIndex = Number(req.body?.selectedIndex);

    const doc = await getProgress(req.user.id);
    if (!doc.quizToday || doc.quizToday.date !== today) {
      return res.status(400).json({ error: "No active quiz for today." });
    }
    if (
      !Number.isInteger(questionIndex) ||
      questionIndex < 0 ||
      questionIndex >= doc.quizToday.questions.length ||
      !Number.isInteger(selectedIndex) ||
      selectedIndex < 0 ||
      selectedIndex > 3
    ) {
      return res.status(400).json({ error: "Invalid question or option." });
    }

    doc.quizToday.answers = doc.quizToday.answers || {};
    if (doc.quizToday.answers[questionIndex] === undefined) {
      doc.quizToday.answers[questionIndex] = selectedIndex;
    }

    // Check if all 8 answered
    const total = doc.quizToday.questions.length;
    const answeredCount = Object.keys(doc.quizToday.answers).length;
    if (answeredCount === total && !doc.quizToday.completed) {
      let score = 0;
      const missed = [];
      doc.quizToday.questions.forEach((q, idx) => {
        const chosenIdx = Number(doc.quizToday.answers[idx]);
        if (chosenIdx === q.correctIndex) {
          score += 1;
        } else {
          missed.push({
            category: q.category,
            question: q.question,
            chosen: q.options[chosenIdx] || "",
            correct: q.options[q.correctIndex] || "",
            explanation: q.explanation
          });
        }
      });

      doc.quizToday.completed = true;
      doc.quizToday.score = score;
      doc.quizToday.completedAt = new Date().toISOString();

      doc.quizHistory = Array.isArray(doc.quizHistory) ? doc.quizHistory : [];
      doc.quizHistory.push({
        id: `quiz_${Date.now()}`,
        date: today,
        completedAt: doc.quizToday.completedAt,
        source: doc.quizToday.source,
        score,
        total,
        missed
      });
      addActivityDate(doc, today);
    }

    await saveProgress(req.user.id, doc);
    res.json({
      quiz: doc.quizToday,
      state: sanitizeProgressForClient(doc, today),
      saved: true
    });
  } catch (err) {
    console.error("[Quiz answer]", err);
    res.status(500).json({ error: "Failed to save quiz answer." });
  }
});

// Public / Guest-friendly AI endpoints (also persist summary if signed in)
app.post("/api/quiz/generate-guest", async (req, res) => {
  try {
    const recent = Array.isArray(req.body?.recentQuestions)
      ? req.body.recentQuestions
      : [];
    const generated = await generateDailyQuiz(recent);
    res.json(generated);
  } catch (err) {
    console.error("[Guest quiz]", err);
    res.status(500).json({ error: "Failed to generate quiz." });
  }
});

app.post("/api/script/analyze", async (req, res) => {
  try {
    const scriptText = String(req.body?.scriptText || "");
    const topic = String(req.body?.topic || "").trim();
    const today = validYmd(req.body?.date);

    if (!scriptText.trim()) {
      return res.status(400).json({ error: "Please paste or upload a script first." });
    }

    const analysis = await analyzeScript(scriptText, topic);

    const user = await resolveAuthUser(req);
    let saved = false;
    if (user) {
      const doc = await getProgress(user.id);
      doc.scriptAnalysesHistory = Array.isArray(doc.scriptAnalysesHistory)
        ? doc.scriptAnalysesHistory
        : [];
      doc.scriptAnalysesHistory.push({
        id: `scr_${Date.now()}`,
        date: today,
        createdAt: new Date().toISOString(),
        topic: topic || "General",
        wordCount: analysis.metrics.wordCount,
        scores: analysis.scores,
        strongerOpeningLine: analysis.strongerOpeningLine
      });
      // Keep last 50 summaries in history
      if (doc.scriptAnalysesHistory.length > 50) {
        doc.scriptAnalysesHistory = doc.scriptAnalysesHistory.slice(-50);
      }
      await saveProgress(user.id, doc);
      saved = true;
    }

    res.json({ analysis, saved });
  } catch (err) {
    console.error("[Script analyze]", err);
    res.status(500).json({ error: err.message || "Script analysis failed." });
  }
});

app.post("/api/script/ocr", async (req, res) => {
  try {
    const images = req.body?.images;
    const result = await extractTextFromImages(images);
    res.json(result);
  } catch (err) {
    console.error("[Script OCR]", err);
    const status = err.code === "NO_GEMINI_KEY" ? 400 : 500;
    res.status(status).json({ error: err.message || "Failed to read text from photos." });
  }
});

app.post("/api/video/analyze", async (req, res) => {
  try {
    const frames = req.body?.frames;
    const topic = String(req.body?.topic || "").trim();
    const today = validYmd(req.body?.date);

    const analysis = await analyzeVideoFrames(frames, topic);

    const user = await resolveAuthUser(req);
    let saved = false;
    if (user) {
      const doc = await getProgress(user.id);
      doc.videoAnalysesHistory = Array.isArray(doc.videoAnalysesHistory)
        ? doc.videoAnalysesHistory
        : [];
      doc.videoAnalysesHistory.push({
        id: `vid_${Date.now()}`,
        date: today,
        createdAt: new Date().toISOString(),
        topic: topic || "General",
        scores: analysis.scores,
        strengths: analysis.strengths,
        fixes: analysis.fixes
      });
      if (doc.videoAnalysesHistory.length > 50) {
        doc.videoAnalysesHistory = doc.videoAnalysesHistory.slice(-50);
      }
      await saveProgress(user.id, doc);
      saved = true;
    }

    res.json({ analysis, saved });
  } catch (err) {
    console.error("[Video analyze]", err);
    const status = err.code === "NO_GEMINI_KEY" ? 400 : 500;
    res.status(status).json({ error: err.message || "Failed to analyze video frames." });
  }
});

// Single self-contained page delivery
const INDEX_HTML_PATH = path.join(__dirname, "public", "index.html");
let cachedIndexHtml = null;

app.get("/", (req, res, next) => {
  try {
    if (!cachedIndexHtml || process.env.NODE_ENV !== "production") {
      cachedIndexHtml = fs.readFileSync(INDEX_HTML_PATH, "utf8");
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(cachedIndexHtml);
  } catch (err) {
    next(err);
  }
});

app.use(express.static(path.join(__dirname, "public")));

app.use((err, req, res, next) => {
  console.error("[Server error]", err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: err.message || "Internal server error" });
});

if (require.main === module && !process.env.VERCEL) {
  initDb()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`5-Minute Speaking Practice running at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error("Fatal startup error:", err);
      process.exit(1);
    });
}

module.exports = app;
