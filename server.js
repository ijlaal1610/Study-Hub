const nodeCrypto = require('crypto');
/**
 * NIOS Study Hub — Backend Server v2
 * SQLite via better-sqlite3 (native driver) + Express.
 * Structured for future REST API consumption by Android / iOS clients.
 *
 * DB is persisted as a single binary file: data/study_hub.db
 * On first boot, existing JSON + Markdown files under data/ are
 * migrated in automatically so nothing is lost.
 */

'use strict';

const fs   = require('fs');
const path = require('path');

// Auto-load .env if present
try {
  const envFile = path.join(__dirname, '.env');
  if (fs.existsSync(envFile)) {
    fs.readFileSync(envFile, 'utf8').split('\n').forEach(line => {
      const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (m && !process.env[m[1]]) {
        let val = (m[2] || '').trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        process.env[m[1]] = val;
      }
    });
  }
} catch (_) {}

const express  = require('express');
const multer   = require('multer');
const pdfParse = require('pdf-parse');
const Database = require('better-sqlite3');
const { AiService } = require('./ai-service');

const app  = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 7000;

let aiService = null;

// ------------------------------------------------------------------ paths
const DATA_DIR     = path.join(__dirname, 'data');
const DB_FILE      = path.join(DATA_DIR, 'study_hub.db');
const UPLOAD_DIR   = path.join(DATA_DIR, 'uploads');
const SUBJECTS_FILE = path.join(DATA_DIR, 'subjects.json');
const PROGRESS_FILE = path.join(DATA_DIR, 'progress.json');
const NOTES_DIR    = path.join(DATA_DIR, 'notes');
const QA_DIR       = path.join(DATA_DIR, 'qa');
const MCQ_DIR      = path.join(DATA_DIR, 'mcq');

fs.mkdirSync(DATA_DIR,   { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ------------------------------------------------------------------ middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// multer — store uploads in memory (we only need the buffer for PDF parsing)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50 MB
});

let ADMIN_API_KEY = process.env.ADMIN_API_KEY || '';
const ADMIN_USER = process.env.ADMIN_USER || '';
let ADMIN_PASS = process.env.ADMIN_PASS || '';
if (!ADMIN_API_KEY && !(ADMIN_USER && ADMIN_PASS)) {
  console.warn('[security] WARNING: ADMIN_API_KEY / ADMIN_PASS not set in .env; admin routes will reject all requests.');
}

// Simple in-memory rate limiter for AI endpoints
const aiRateMap = new Map();
function aiRateLimit(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 5 * 60 * 1000;
  const maxReqs = 40;
  const entry = aiRateMap.get(ip);
  if (!entry || now - entry.start > windowMs) {
    aiRateMap.set(ip, { start: now, count: 1 });
    return next();
  }
  entry.count += 1;
  if (entry.count > maxReqs) {
    return res.status(429).json({ error: 'Too many AI requests. Please wait a few minutes.' });
  }
  return next();
}

const COOKIE_NAME = 'study_hub_admin';
function getSessionSecret() {
  const baseKey = ADMIN_API_KEY || ADMIN_PASS;
  return baseKey ? nodeCrypto.createHash('sha256').update('study-hub-session:' + baseKey).digest('hex') : '';
}

function makeAdminCookieValue() {
  const secret = getSessionSecret();
  if (!secret) return '';
  const exp = String(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const sig = nodeCrypto.createHmac('sha256', secret).update(exp).digest('hex');
  return `${exp}.${sig}`;
}

function verifyAdminCookie(req) {
  const secret = getSessionSecret();
  if (!secret) return false;
  const rawCookie = String(req.headers.cookie || '');
  const parts = rawCookie.split(';').map(s => s.trim());
  const match = parts.find(p => p.startsWith(COOKIE_NAME + '='));
  if (!match) return false;
  const val = decodeURIComponent(match.slice(COOKIE_NAME.length + 1));
  const [exp, sig] = val.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = nodeCrypto.createHmac('sha256', secret).update(exp).digest('hex');
  try {
    return nodeCrypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'));
  } catch (_) {
    return false;
  }
}

function isValidAdminKey(candidate) {
  if (!candidate) return false;
  if (ADMIN_API_KEY && candidate === ADMIN_API_KEY) return true;
  if (ADMIN_PASS && candidate === ADMIN_PASS) return true;
  return false;
}

function adminAuth(req, res, next) {
  if (!ADMIN_API_KEY && !ADMIN_PASS) {
    return res.status(500).json({ error: 'Admin authentication is not configured' });
  }

  if (verifyAdminCookie(req)) return next();

  const authHeader = String(req.headers.authorization || '').trim();
  const apiKeyHeader = String(req.headers['x-api-key'] || '').trim();
  let token = '';

  if (apiKeyHeader) token = apiKeyHeader;
  else if (authHeader.toLowerCase().startsWith('bearer ')) token = authHeader.slice(7).trim();
  else if (authHeader.toLowerCase().startsWith('basic ') && ADMIN_USER && ADMIN_PASS) {
    const credentials = Buffer.from(authHeader.slice(6).trim(), 'base64').toString('utf8');
    const [user, pass] = credentials.split(':');
    if (user === ADMIN_USER && pass === ADMIN_PASS) return next();
  }

  if (isValidAdminKey(token)) return next();
  return res.status(401).json({ error: 'Unauthorized' });
}

// ------------------------------------------------------------------ DB bootstrap
let db;

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS subjects (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  key        TEXT NOT NULL UNIQUE,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lessons (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  number     INTEGER NOT NULL,
  name       TEXT NOT NULL,
  has_qa     INTEGER NOT NULL DEFAULT 0,
  has_mcq    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(subject_id, number)
);

CREATE TABLE IF NOT EXISTS lesson_content (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  lesson_id  INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  type       TEXT NOT NULL CHECK(type IN ('notes','notes_old','qa','qa_old','mcq','textbook')),
  content    TEXT NOT NULL DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(lesson_id, type)
);

CREATE TABLE IF NOT EXISTS progress (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);
`;

// Migrate legacy file-based data into the DB (runs once on first boot).
function migrate() {
  const countRow = db.prepare('SELECT COUNT(*) AS n FROM subjects').get();
  if (countRow && countRow.n > 0) return;

  console.log('[migrate] First boot — importing existing Markdown files into DB…');

  let subjects = [];
  try { subjects = JSON.parse(fs.readFileSync(SUBJECTS_FILE, 'utf-8')); } catch (_) {}

  const insertSubject = db.prepare('INSERT OR IGNORE INTO subjects (name, key) VALUES (?, ?)');
  const insertLesson = db.prepare('INSERT OR IGNORE INTO lessons (subject_id, number, name, has_qa, has_mcq) VALUES (?, ?, ?, ?, ?)');
  const insertContent = db.prepare('INSERT OR REPLACE INTO lesson_content (lesson_id, type, content) VALUES (?, ?, ?)');

  for (const subj of subjects) {
    insertSubject.run(subj.name, subj.key);
    const subjRow = db.prepare('SELECT id FROM subjects WHERE key = ?').get(subj.key);
    if (!subjRow) continue;
    const subjId = subjRow.id;

    for (const lesson of (subj.lessons || [])) {
      insertLesson.run(subjId, lesson.number, lesson.name, lesson.hasQA ? 1 : 0, lesson.hasMCQ ? 1 : 0);
      const lesRow = db.prepare('SELECT id FROM lessons WHERE subject_id = ? AND number = ?').get(subjId, lesson.number);
      if (!lesRow) continue;
      const lesId = lesRow.id;

      const notesPath = path.join(NOTES_DIR, subj.key, lesson.noteFile);
      if (fs.existsSync(notesPath)) {
        insertContent.run(lesId, 'notes', fs.readFileSync(notesPath, 'utf-8'));
      }
      const qaFile = lesson.noteFile.replace(/_Notes\.md$/i, '_QA.md').replace(/Notes\.md$/i, 'QA.md');
      const qaPath = path.join(QA_DIR, subj.key, qaFile);
      if (fs.existsSync(qaPath)) {
        insertContent.run(lesId, 'qa', fs.readFileSync(qaPath, 'utf-8'));
      }
      const mcqFile = lesson.noteFile.replace(/_Notes\.md$/i, '_MCQ.md').replace(/Notes\.md$/i, 'MCQ.md');
      const mcqPath = path.join(MCQ_DIR, subj.key, mcqFile);
      if (fs.existsSync(mcqPath)) {
        insertContent.run(lesId, 'mcq', fs.readFileSync(mcqPath, 'utf-8'));
      }
    }
  }

  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      const prog = fs.readFileSync(PROGRESS_FILE, 'utf-8');
      db.prepare("INSERT OR REPLACE INTO progress (key, value) VALUES ('main', ?)").run(prog);
    }
  } catch (_) {}

  persistDb();
  console.log('[migrate] Done.');
}

// Native SQLite driver writes to disk automatically with WAL enabled.
function persistDb() {
  return;
}

// ------------------------------------------------------------------ helpers

function subjectsFromDb() {
  const rows = db.prepare(`
    SELECT s.id, s.name, s.key,
           l.id AS lesson_id, l.number, l.name AS lesson_name,
           l.has_qa, l.has_mcq,
           EXISTS(SELECT 1 FROM lesson_content lc WHERE lc.lesson_id = l.id AND lc.type = 'notes_old') AS has_old_notes
    FROM subjects s
    LEFT JOIN lessons l ON l.subject_id = s.id
    ORDER BY s.id, l.number
  `).all();
  if (!rows.length) return [];
  const subjects = {};
  for (const row of rows) {
    const { id: sid, name: sname, key: skey, lesson_id: lid, number: lnum, lesson_name: lname, has_qa: hasQA, has_mcq: hasMCQ, has_old_notes: hasOldNotes } = row;
    if (!subjects[sid]) subjects[sid] = { id: sid, name: sname, key: skey, lessons: [] };
    if (lid !== null) {
      subjects[sid].lessons.push({
        id: lid,
        number: lnum,
        name: lname,
        noteFile: `Lesson_${String(lnum).padStart(2, '0')}_Notes.md`,
        hasOldNotes: !!hasOldNotes,
        hasQA: !!hasQA,
        hasMCQ: !!hasMCQ,
        hasTextbook: true,
        textbookFile: `Lesson_${String(lnum).padStart(2, '0')}_Textbook.md`
      });
    }
  }
  return Object.values(subjects);
}

function getContent(lessonId, type) {
  const row = db.prepare(
    'SELECT content FROM lesson_content WHERE lesson_id = ? AND type = ?'
  ).get(Number(lessonId), type);
  return row ? row.content : null;
}

function upsertContent(lessonId, type, content) {
  db.prepare(`
    INSERT INTO lesson_content (lesson_id, type, content, updated_at)
    VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(lesson_id, type) DO UPDATE SET content=excluded.content, updated_at=excluded.updated_at
  `).run(Number(lessonId), type, content);
}

function lessonBySubjectKeyAndNumber(subjectKey, number) {
  const row = db.prepare(`
    SELECT l.id FROM lessons l
    JOIN subjects s ON s.id = l.subject_id
    WHERE s.key = ? AND l.number = ?
  `).get(subjectKey, Number(number));
  return row ? row.id : null;
}

// Parse lesson number from legacy filename pattern e.g. Lesson_01_Notes.md → 1
function lessonNumFromFilename(filename) {
  const m = filename.match(/Lesson_0*(\d+)_/i) || filename.match(/lesson_0*(\d+)/i);
  return m ? parseInt(m[1], 10) : null;
}

function safeKey(v) { return typeof v === 'string' && /^[a-zA-Z0-9_-]+$/.test(v); }
function safeInt(v) { return Number.isInteger(Number(v)) && Number(v) > 0; }

// ------------------------------------------------------------------ API: subjects (read)

app.get('/api/subjects', (req, res) => {
  res.json(subjectsFromDb());
});

// ------------------------------------------------------------------ API: progress

app.get('/api/progress', (req, res) => {
  const row = db.prepare("SELECT value FROM progress WHERE key='main'").get();
  const raw = row ? row.value : null;
  const DEFAULT = { completedLessons:{}, examCommencementDate:null,
    dailyStudyGoals:{ targetMinutes:60, completedToday:0, lastUpdated:null },
    annotations:{}, quizScores:{} };
  try { res.json(raw ? JSON.parse(raw) : DEFAULT); }
  catch (_) { res.json(DEFAULT); }
});

app.post('/api/progress', (req, res) => {
  if (!req.body || typeof req.body !== 'object')
    return res.status(400).json({ error: 'Invalid payload' });
  db.prepare("INSERT OR REPLACE INTO progress (key,value) VALUES ('main',?)").run(JSON.stringify(req.body));
  persistDb();
  res.json({ success: true });
});

// ------------------------------------------------------------------ API: content (legacy-compatible read)
// These routes keep the existing frontend reader working without changes.

function contentRoute(type) {
  return (req, res) => {
    const { subjectKey, filename } = req.params;
    if (!safeKey(subjectKey)) return res.status(400).json({ error: 'Invalid subject key' });
    const num = lessonNumFromFilename(filename);
    if (!num) return res.status(400).json({ error: 'Cannot parse lesson number from filename' });
    const lessonId = lessonBySubjectKeyAndNumber(subjectKey, num);
    if (!lessonId) return res.status(404).json({ error: 'Lesson not found' });
    let content = getContent(lessonId, type);
    if (content === null) {
      const fallbackDir = path.join(__dirname, 'data', type, subjectKey);
      const safeFilename = path.basename(filename);
      const filePath = path.join(fallbackDir, safeFilename);
      if (fs.existsSync(filePath)) {
        content = fs.readFileSync(filePath, 'utf-8');
        try { upsertContent(lessonId, type, content); } catch (_) {}
      }
    }
    if (content === null) return res.status(404).json({ error: `No ${type} content for this lesson` });
    res.type('text/plain').send(content);
  };
}

app.get('/api/notes/:subjectKey/:filename',     contentRoute('notes'));
app.get('/api/notes-old/:subjectKey/:filename', contentRoute('notes_old'));
app.get('/api/qa/:subjectKey/:filename',       contentRoute('qa'));
app.get('/api/qa-old/:subjectKey/:filename',   contentRoute('qa_old'));
app.get('/api/mcq/:subjectKey/:filename',      contentRoute('mcq'));
app.get('/api/textbook/:subjectKey/:filename', contentRoute('textbook'));

// ------------------------------------------------------------------ API: search

app.get('/api/search', (req, res) => {
  const q = ((req.query.q || '') + '').trim();
  if (!q) return res.json({ query: q, results: [] });

  const lower = q.toLowerCase();
  const rows = db.prepare(`
    SELECT s.name AS subject_name, s.key, l.number, l.name AS lesson_name,
           lc.content
    FROM lesson_content lc
    JOIN lessons l ON l.id = lc.lesson_id
    JOIN subjects s ON s.id = l.subject_id
    WHERE lc.type = 'notes'
  `).all();

  const results = [];
  for (const row of rows) {
    const { subject_name: subjectName, key: subjectKey, number: lessonNum, lesson_name: lessonName, content } = row;
    const lines = (content || '').split('\n');
    lines.forEach((line, idx) => {
      if (line.toLowerCase().includes(lower)) {
        results.push({
          subjectKey, subjectName, lessonNum, lessonName,
          filename: `Lesson_${String(lessonNum).padStart(2,'0')}_Notes.md`,
          line: idx + 1,
          preview: line.trim().slice(0, 220)
        });
      }
    });
    if (results.length >= 200) break;
  }
  res.json({ query: q, results: results.slice(0, 200) });
});

// ================================================================
//  ADMIN API  — all under /api/admin
// ================================================================

app.post('/api/admin/login', aiRateLimit, (req, res) => {
  if (!ADMIN_API_KEY && !ADMIN_PASS) {
    return res.status(500).json({ error: 'Admin authentication is not configured' });
  }
  const key = String((req.body && req.body.key) || '').trim();
  if (!isValidAdminKey(key)) {
    return res.status(401).json({ error: 'Invalid admin passkey' });
  }
  const cookieVal = encodeURIComponent(makeAdminCookieValue());
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${cookieVal}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`);
  res.json({ success: true });
});

app.post('/api/admin/logout', (req, res) => {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  res.json({ success: true });
});

app.use('/api/admin', adminAuth);

// GET /api/admin/subjects — full list with lesson count
app.post('/api/admin/change-passkey', adminAuth, (req, res) => {
  const newKey = String((req.body && req.body.newKey) || '').trim();
  if (newKey.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }
  ADMIN_API_KEY = newKey;
  ADMIN_PASS = newKey;
  process.env.ADMIN_API_KEY = newKey;
  process.env.ADMIN_PASS = newKey;

  try {
    const envFile = path.join(__dirname, '.env');
    const envMap = {};
    if (fs.existsSync(envFile)) {
      fs.readFileSync(envFile, 'utf8').split('\n').forEach(line => {
        const s = line.trim();
        if (s && !s.startsWith('#') && s.includes('=')) {
          const idx = s.indexOf('=');
          envMap[s.slice(0, idx).trim()] = s.slice(idx + 1).trim();
        }
      });
    }
    envMap.ADMIN_API_KEY = newKey;
    envMap.ADMIN_PASS = newKey;
    const out = Object.entries(envMap).map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
    fs.writeFileSync(envFile, out, { mode: 0o600 });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to save .env: ' + err.message });
  }

  const cookieVal = encodeURIComponent(makeAdminCookieValue());
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${cookieVal}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`);
  res.json({ success: true });
});

app.get('/api/admin/subjects', (req, res) => {
  res.json(subjectsFromDb());
});

// POST /api/admin/subjects — create subject
app.post('/api/admin/subjects', (req, res) => {
  const { name, key } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'name is required' });
  if (!safeKey((key || '').trim())) return res.status(400).json({ error: 'key must be alphanumeric/underscore/hyphen' });
  try {
    db.prepare('INSERT INTO subjects (name, key) VALUES (?, ?)').run(name.trim(), key.trim());
    persistDb();
    const row = db.prepare('SELECT id FROM subjects WHERE key = ?').get(key.trim());
    res.json({ success: true, id: row.id });
  } catch (err) {
    res.status(409).json({ error: 'Subject key already exists' });
  }
});

// DELETE /api/admin/subjects/:id
app.delete('/api/admin/subjects/:id', (req, res) => {
  if (!safeInt(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  db.prepare('DELETE FROM subjects WHERE id=?').run(Number(req.params.id));
  persistDb();
  res.json({ success: true });
});

// POST /api/admin/lessons
app.post('/api/admin/lessons', (req, res) => {
  const { subject_id, number, name, has_qa, has_mcq } = req.body || {};
  if (!safeInt(subject_id)) return res.status(400).json({ error: 'Invalid subject_id' });
  if (!safeInt(number)) return res.status(400).json({ error: 'Invalid lesson number' });
  if (!name || !name.trim()) return res.status(400).json({ error: 'name is required' });
  try {
    db.prepare('INSERT INTO lessons (subject_id, number, name, has_qa, has_mcq) VALUES (?, ?, ?, ?, ?)')
      .run(Number(subject_id), Number(number), name.trim(), has_qa ? 1 : 0, has_mcq ? 1 : 0);
    persistDb();
    const row = db.prepare('SELECT id FROM lessons WHERE subject_id = ? AND number = ?').get(Number(subject_id), Number(number));
    res.json({ success: true, id: row.id });
  } catch (err) {
    res.status(409).json({ error: 'Lesson number already exists in this subject' });
  }
});

// PATCH /api/admin/lessons/:id — update lesson meta
app.patch('/api/admin/lessons/:id', (req, res) => {
  if (!safeInt(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  const { name, has_qa, has_mcq } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'name is required' });
  db.prepare('UPDATE lessons SET name=?, has_qa=?, has_mcq=? WHERE id=?')
    .run(name.trim(), has_qa ? 1 : 0, has_mcq ? 1 : 0, Number(req.params.id));
  persistDb();
  res.json({ success: true });
});

// DELETE /api/admin/lessons/:id
app.delete('/api/admin/lessons/:id', (req, res) => {
  if (!safeInt(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  db.prepare('DELETE FROM lessons WHERE id=?').run(Number(req.params.id));
  persistDb();
  res.json({ success: true });
});

// GET /api/admin/lessons/:id/content/:type
app.get('/api/admin/lessons/:id/content/:type', (req, res) => {
  if (!safeInt(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  const type = req.params.type;
  if (!['notes','qa','mcq'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
  const content = getContent(Number(req.params.id), type) || '';
  res.json({ content });
});

// PUT /api/admin/lessons/:id/content/:type
app.put('/api/admin/lessons/:id/content/:type', (req, res) => {
  if (!safeInt(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  const type = req.params.type;
  if (!['notes','qa','mcq'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
  const { content } = req.body || {};
  if (typeof content !== 'string') return res.status(400).json({ error: 'content must be a string' });

  if (type === 'qa')  db.prepare('UPDATE lessons SET has_qa=1 WHERE id=?').run(Number(req.params.id));
  if (type === 'mcq') db.prepare('UPDATE lessons SET has_mcq=1 WHERE id=?').run(Number(req.params.id));

  upsertContent(Number(req.params.id), type, content);
  res.json({ success: true });
});

// POST /api/admin/upload-pdf  — multipart, field name "pdf"
app.post('/api/admin/upload-pdf', upload.single('pdf'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  if (!req.file.mimetype.includes('pdf') && !req.file.originalname.toLowerCase().endsWith('.pdf')) {
    return res.status(400).json({ error: 'File must be a PDF' });
  }
  try {
    const result = await pdfParse(req.file.buffer, {
      // normalise hyphenated line-breaks that pdfParse sometimes produces
      normalizeWhitespace: true
    });
    let text = result.text || '';
    // Clean up the raw extracted text slightly: collapse runs of blank lines
    text = text.replace(/\n{3,}/g, '\n\n').trim();
    res.json({
      success: true,
      pages: result.numpages,
      text
    });
  } catch (err) {
    console.error('PDF parse error:', err.message);
    res.status(500).json({ error: 'Failed to extract text from PDF: ' + err.message });
  }
});

// GET /api/guide — serve the GUIDE.md file as raw markdown
app.get('/api/guide', (req, res) => {
  const guidePath = path.join(__dirname, 'GUIDE.md');
  if (!fs.existsSync(guidePath)) return res.status(404).type('text/plain').send('# Guide not found');
  res.type('text/plain').send(fs.readFileSync(guidePath, 'utf-8'));
});

// ------------------------------------------------------------------ API: materials (PDFs, Mind Maps, PYQs)
function getMaterialsDir(subjectKey) {
  const localDir = path.join(DATA_DIR, 'materials', subjectKey);
  if (fs.existsSync(localDir)) return localDir;
  const VPS_MAP = {
    'Economics_Class12': '/home/ubuntu/nios_study_materials/Economics_NIOS_Class_12/Downloads',
    'Business_Studies_Class12': '/home/ubuntu/nios_study_materials/Business_Studies_NIOS_Class_12/Downloads',
    'Accountancy_Class12': '/home/ubuntu/nios_study_materials/Accountancy_NIOS_Class_12/Downloads',
    'English_Class12': '/home/ubuntu/nios_study_materials/English_NIOS_Class_12/Downloads',
    'Data_Entry_Class12': '/home/ubuntu/nios_study_materials/Data_Entry_Operations_NIOS_Class_12/Downloads'
  };
  return VPS_MAP[subjectKey] || localDir;
}

app.get('/api/materials/:subjectKey', (req, res) => {
  const { subjectKey } = req.params;
  if (!safeKey(subjectKey)) return res.status(400).json({ error: 'Invalid subject key' });
  const dir = getMaterialsDir(subjectKey);
  if (!fs.existsSync(dir)) return res.json({ materials: [] });

  const files = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.pdf')).map(filename => {
    const stat = fs.statSync(path.join(dir, filename));
    let category = 'other';
    let title = filename.replace(/\.pdf$/i, '').replace(/_/g, ' ');

    if (filename.toLowerCase().includes('mind_map')) {
      category = 'mindmap';
      title = 'Comprehensive Mind Maps & Concept Flowcharts';
    } else if (filename.toLowerCase().includes('short_notes')) {
      category = 'short_notes';
      title = 'High-Yield Short Revision Notes';
    } else if (filename.toLowerCase().startsWith('dpp_')) {
      category = 'dpp';
      // Format clean title e.g. "DPP Day 01: Measures of Central Tendency Ch-8"
      const clean = filename.replace(/^DPP_/i, '').replace(/\.pdf$/i, '').replace(/_/g, ' ');
      title = clean.replace(/Day (\d+)/i, (m, d) => `Day ${d.padStart(2, '0')}: `);
    } else if (filename.toLowerCase().startsWith('slide_')) {
      category = 'slide';
      const clean = filename.replace(/^Slide_/i, '').replace(/\.pdf$/i, '').replace(/_/g, ' ');
      title = clean.replace(/Day (\d+)/i, (m, d) => `Day ${d.padStart(2, '0')}: `);
    } else if (filename.toLowerCase().includes('commerce_stream')) {
      category = 'short_notes';
      title = 'Commerce Stream Important Chapters Guide';
    } else if (filename.toLowerCase().includes('pyq_april_2024')) {
      category = 'pyq_paper';
      title = 'April 2024 Question Paper (English)';
    } else if (filename.toLowerCase().includes('pyq_2024_april_oct')) {
      category = 'pyq_paper';
      title = '2024 Combined Question Papers (April + Oct)';
    } else if (filename.toLowerCase().includes('pyq_april_2025')) {
      category = 'pyq_paper';
      title = 'April 2025 Specimen & Question Paper';
    } else if (filename.toLowerCase().includes('solution_2024')) {
      category = 'pyq_solution';
      title = '2024 Exam Worked Solutions';
    } else if (filename.toLowerCase().includes('solution_master')) {
      category = 'pyq_solution';
      title = 'Comprehensive Solved PYQ Master Bank';
    } else if (filename.toLowerCase().includes('questions')) {
      category = 'questions';
      title = 'Chapter-Wise Question Bank';
    } else if (filename.toLowerCase().includes('chapter_wise_notes')) {
      category = 'full_notes';
      title = 'Complete Chapter-Wise Notes (Compiled)';
    }

    return {
      filename,
      title,
      category,
      sizeBytes: stat.size,
      sizeFormatted: (stat.size / (1024 * 1024)).toFixed(1) + ' MB'
    };
  });

  res.json({ materials: files });
});

app.get('/api/textbook-pdf/:subjectKey/:lessonNum', (req, res) => {
  const { subjectKey, lessonNum } = req.params;
  if (!safeKey(subjectKey)) return res.status(400).json({ error: 'Invalid subject key' });
  const num = parseInt(lessonNum, 10);
  if (!Number.isInteger(num) || num < 1 || num > 99) {
    return res.status(400).json({ error: 'Invalid lesson number' });
  }
  const chFile = `Ch-${String(num).padStart(2, '0')}.pdf`;
  const pdfPath = path.join('/mnt/oracle_sdc1/study_hub_materials', subjectKey, 'official_chapters', chFile);
  if (!fs.existsSync(pdfPath)) return res.status(404).send('Chapter PDF not found');
  res.sendFile(pdfPath, { headers: { 'Content-Type': 'application/pdf' } });
});

app.get('/api/materials/view/:subjectKey/:filename', (req, res) => {
  const { subjectKey, filename } = req.params;
  if (!safeKey(subjectKey)) return res.status(400).json({ error: 'Invalid subject key' });
  const safeFilename = path.basename(filename);
  const dir = getMaterialsDir(subjectKey);
  const filepath = path.join(dir, safeFilename);
  if (!fs.existsSync(filepath)) return res.status(404).send('File not found');

  res.sendFile(filepath, { headers: { 'Content-Type': 'application/pdf' } });
});

// ------------------------------------------------------------------ AI Engine & Services
app.get('/api/ai/config', adminAuth, (req, res) => {
  if (!aiService) return res.status(503).json({ error: 'AI Service not initialized yet' });
  res.json(aiService.getPublicConfig());
});

app.post('/api/ai/config', adminAuth, (req, res) => {
  if (!aiService) return res.status(503).json({ error: 'AI Service not initialized yet' });
  try {
    const updated = aiService.saveConfig(req.body);
    res.json({ ok: true, config: aiService.getPublicConfig() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/test', adminAuth, async (req, res) => {
  if (!aiService) return res.status(503).json({ error: 'AI Service not initialized yet' });
  try {
    const result = await aiService.testConnection(req.body.config || null);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/grade', aiRateLimit, async (req, res) => {
  if (!aiService) return res.status(503).json({ error: 'AI Service not initialized yet' });
  try {
    const { question, modelAnswer, userAnswer, maxMarks } = req.body;
    const result = await aiService.gradeAnswer({ question, modelAnswer, userAnswer, maxMarks });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/simplify', aiRateLimit, async (req, res) => {
  if (!aiService) return res.status(503).json({ error: 'AI Service not initialized yet' });
  try {
    const { text, context, mode } = req.body;
    const result = await aiService.simplifyConcept({ text, context, mode });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/generate-chapter', adminAuth, async (req, res) => {
  if (!aiService) return res.status(503).json({ error: 'AI Service not initialized yet' });
  try {
    const { rawText, subjectName, lessonName, lessonNumber } = req.body;
    const result = await aiService.generateChapterPackage({ rawText, subjectName, lessonName, lessonNumber });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------ Android APK download routes
app.get(['/download/apk', '/downloads/study-hub.apk', '/download/android'], (req, res) => {
  const apkPath = path.join(__dirname, 'public', 'downloads', 'study-hub.apk');
  const fallbackPath = path.join(__dirname, 'public', 'downloads', 'app-debug.apk');
  const target = fs.existsSync(apkPath) ? apkPath : (fs.existsSync(fallbackPath) ? fallbackPath : null);

  if (target) {
    res.download(target, 'study-hub.apk', {
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': 'attachment; filename="study-hub.apk"'
      }
    });
  } else {
    res.status(404).send('APK build not found.');
  }
});

// ------------------------------------------------------------------ SPA fallback
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ------------------------------------------------------------------ boot
function boot() {
  const exists = fs.existsSync(DB_FILE);
  db = new Database(DB_FILE);
  db.exec(SCHEMA);
  aiService = new AiService(db);
  if (!exists) {
    console.log('[db] New database created at', DB_FILE);
  } else {
    console.log('[db] Loaded existing database from', DB_FILE);
  }
  migrate();

  app.listen(PORT, () => {
    console.log(`Study Hub running at http://localhost:${PORT}`);
  });
}

try {
  boot();
} catch (err) {
  console.error('Boot failed:', err);
  process.exit(1);
}
