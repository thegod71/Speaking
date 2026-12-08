const fs = require("fs");
const path = require("path");
const { MongoClient, ObjectId } = require("mongodb");
const { TOPICS } = require("./topics");

const DATA_DIR = process.env.VERCEL
  ? "/tmp/fmsp-data"
  : path.join(__dirname, "..", "data");
const LOCAL_DB_PATH = path.join(DATA_DIR, "local-db.json");

let mongoClient = null;
let mongoDb = null;
let storageMode = "local-file"; // "mongodb" | "local-file"
let mongoError = null;
let initPromise = null;

function createInitialProgress(userId) {
  return {
    userId: String(userId),
    theme: "light",
    roundNumber: 1,
    remainingTopics: TOPICS.slice(),
    topicsUsedTotal: 0,
    dailyDraw: null,
    talksHistory: [],
    quizToday: null,
    quizHistory: [],
    recentQuizQuestions: [],
    scriptAnalysesHistory: [],
    videoAnalysesHistory: [],
    activityDates: [],
    updatedAt: new Date().toISOString()
  };
}

function readLocalDb() {
  try {
    if (!fs.existsSync(LOCAL_DB_PATH)) {
      return { users: [], progress: [] };
    }
    const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      progress: Array.isArray(parsed.progress) ? parsed.progress : []
    };
  } catch {
    return { users: [], progress: [] };
  }
}

function writeLocalDb(db) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

async function initDb() {
  if (mongoDb) {
    return { storageMode, mongoError: null };
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    const uri = (process.env.MONGODB_URI || "").trim();
    const dbName = (process.env.MONGODB_DB_NAME || "speaking_practice").trim();

    if (!uri || uri.includes("<username>") || uri.includes("<password>")) {
      storageMode = "local-file";
      mongoError = uri
        ? "MONGODB_URI still contains placeholder credentials; using local file storage."
        : "MONGODB_URI not set; using local file storage.";
      console.log(`[DB] ${mongoError}`);
      return { storageMode, mongoError };
    }

    try {
      mongoClient = new MongoClient(uri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10
      });
      await mongoClient.connect();
      mongoDb = mongoClient.db(dbName);
      await mongoDb.collection("users").createIndex({ email: 1 }, { unique: true });
      await mongoDb.collection("progress").createIndex({ userId: 1 }, { unique: true });
      storageMode = "mongodb";
      mongoError = null;
      console.log(`[DB] Connected to MongoDB (${dbName})`);
      return { storageMode, mongoError: null };
    } catch (err) {
      storageMode = "local-file";
      mongoError = `MongoDB connection failed (${err.message}); using local file storage.`;
      console.warn(`[DB] ${mongoError}`);
      initPromise = null;
      return { storageMode, mongoError };
    }
  })();

  return initPromise;
}

function getDbStatus() {
  return {
    storageMode,
    mongoConnected: storageMode === "mongodb",
    mongoError
  };
}

async function findUserByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized) return null;

  if (storageMode === "mongodb" && mongoDb) {
    const user = await mongoDb.collection("users").findOne({ email: normalized });
    if (!user) return null;
    return { ...user, id: String(user._id) };
  }

  const db = readLocalDb();
  const user = db.users.find((u) => u.email === normalized);
  return user ? { ...user } : null;
}

async function findUserById(userId) {
  const idStr = String(userId || "").trim();
  if (!idStr) return null;

  if (storageMode === "mongodb" && mongoDb) {
    let query;
    try {
      query = { _id: new ObjectId(idStr) };
    } catch {
      return null;
    }
    const user = await mongoDb.collection("users").findOne(query);
    if (!user) return null;
    return { ...user, id: String(user._id) };
  }

  const db = readLocalDb();
  const user = db.users.find((u) => u.id === idStr);
  return user ? { ...user } : null;
}

async function createUser({ email, name, passwordHash }) {
  const normalized = String(email || "").trim().toLowerCase();
  const cleanName = String(name || "").trim() || normalized.split("@")[0];
  const now = new Date().toISOString();

  if (storageMode === "mongodb" && mongoDb) {
    const doc = {
      email: normalized,
      name: cleanName,
      passwordHash,
      createdAt: now
    };
    const res = await mongoDb.collection("users").insertOne(doc);
    const userId = String(res.insertedId);
    await mongoDb.collection("progress").insertOne(createInitialProgress(userId));
    return { id: userId, email: normalized, name: cleanName, createdAt: now };
  }

  const db = readLocalDb();
  if (db.users.some((u) => u.email === normalized)) {
    const err = new Error("Duplicate email");
    err.code = 11000;
    throw err;
  }
  const userId = `u_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const user = {
    id: userId,
    email: normalized,
    name: cleanName,
    passwordHash,
    createdAt: now
  };
  db.users.push(user);
  db.progress.push(createInitialProgress(userId));
  writeLocalDb(db);
  return { id: userId, email: normalized, name: cleanName, createdAt: now };
}

async function getProgress(userId) {
  const idStr = String(userId);
  if (storageMode === "mongodb" && mongoDb) {
    let doc = await mongoDb.collection("progress").findOne({ userId: idStr });
    if (!doc) {
      doc = createInitialProgress(idStr);
      await mongoDb.collection("progress").insertOne(doc);
    }
    return doc;
  }

  const db = readLocalDb();
  let doc = db.progress.find((p) => p.userId === idStr);
  if (!doc) {
    doc = createInitialProgress(idStr);
    db.progress.push(doc);
    writeLocalDb(db);
  }
  return doc;
}

async function saveProgress(userId, updatedDoc) {
  const idStr = String(userId);
  const toSave = {
    ...updatedDoc,
    userId: idStr,
    updatedAt: new Date().toISOString()
  };
  delete toSave._id;

  if (storageMode === "mongodb" && mongoDb) {
    await mongoDb
      .collection("progress")
      .updateOne({ userId: idStr }, { $set: toSave }, { upsert: true });
    return toSave;
  }

  const db = readLocalDb();
  const idx = db.progress.findIndex((p) => p.userId === idStr);
  if (idx >= 0) {
    db.progress[idx] = toSave;
  } else {
    db.progress.push(toSave);
  }
  writeLocalDb(db);
  return toSave;
}

function computeDayStreak(activityDates, referenceDateStr) {
  const set = new Set((activityDates || []).filter(Boolean));
  if (set.size === 0) return 0;

  const parseYmd = (ymd) => {
    const [y, m, d] = ymd.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  };
  const formatYmd = (dt) => {
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  let cursor = parseYmd(referenceDateStr);
  // If user hasn't done anything yet today, streak can still continue from yesterday
  if (!set.has(formatYmd(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!set.has(formatYmd(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (set.has(formatYmd(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

function sanitizeProgressForClient(doc, todayDateStr) {
  const remaining = Array.isArray(doc.remainingTopics) ? doc.remainingTopics : [];
  const streak = computeDayStreak(doc.activityDates || [], todayDateStr);
  return {
    theme: doc.theme || "light",
    roundNumber: doc.roundNumber || 1,
    leftThisRound: remaining.length,
    topicsUsedTotal: doc.topicsUsedTotal || 0,
    talksGiven: Array.isArray(doc.talksHistory) ? doc.talksHistory.length : 0,
    dayStreak: streak,
    dailyDraw: doc.dailyDraw || null,
    talksHistory: Array.isArray(doc.talksHistory) ? doc.talksHistory : [],
    quizToday: doc.quizToday || null,
    quizHistory: Array.isArray(doc.quizHistory) ? doc.quizHistory : [],
    scriptAnalysesHistory: Array.isArray(doc.scriptAnalysesHistory)
      ? doc.scriptAnalysesHistory
      : [],
    videoAnalysesHistory: Array.isArray(doc.videoAnalysesHistory)
      ? doc.videoAnalysesHistory
      : [],
    activityDates: Array.isArray(doc.activityDates) ? doc.activityDates : [],
    updatedAt: doc.updatedAt || new Date().toISOString()
  };
}

module.exports = {
  initDb,
  getDbStatus,
  findUserByEmail,
  findUserById,
  createUser,
  getProgress,
  saveProgress,
  computeDayStreak,
  sanitizeProgressForClient
};
