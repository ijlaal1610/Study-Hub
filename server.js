/**
 * NIOS Study Hub — Backend Server v2
 * SQLite via sql.js (pure-JS, no native compile needed) + Express.
 * Structured for future REST API consumption by Android / iOS clients.
 *
 * DB is persisted as a single binary file: data/study_hub.db
 * On first boot, existing JSON + Markdown files under data/ are
 * migrated in automatically so nothing is lost.
 */

'use strict';

const express  = require('express');
const multer   = require('multer');
const pdfParse = require('pdf-parse');
const initSqlJs = require('sql.js');
const fs   = require('fs');
const path = require('path');

const app  = express();
const PORT = process.env.PORT || 7000;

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

// ------------------------------------------------------------------ DB bootstrap
let db; // will be set after initSqlJs resolves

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
  type       TEXT NOT NULL CHECK(type IN ('notes','qa','mcq')),
  content    TEXT NOT NULL DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(lesson_id, type)
);

CREATE TABLE IF NOT EXISTS progress (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

// Migrate legacy file-based data into the DB (runs once on first boot).
function migrate(SQL) {
  // Only migrate if the subjects table is empty.
  const count = db.exec('SELECT COUNT(*) AS n FROM subjects')[0];
  if (count && count.values[0][0] > 0) return;

  console.log('[migrate] First boot — importing existing Markdown files into DB…');

  let subjects = [];
  try { subjects = JSON.parse(fs.readFileSync(SUBJECTS_FILE, 'utf-8')); } catch (_) {}

  const insertSubject = db.prepare(
    'INSERT OR IGNORE INTO subjects (name, key) VALUES (?, ?)'
  );
  const insertLesson = db.prepare(
    'INSERT OR IGNORE INTO lessons (subject_id, number, name, has_qa, has_mcq) VALUES (?, ?, ?, ?, ?)'
  );
  const insertContent = db.prepare(
    'INSERT OR REPLACE INTO lesson_content (lesson_id, type, content) VALUES (?, ?, ?)'
  );

  for (const subj of subjects) {
    insertSubject.run([subj.name, subj.key]);
    const subjRow = db.exec(`SELECT id FROM subjects WHERE key = '${subj.key.replace(/'/g,"''")}'`);
    if (!subjRow.length) continue;
    const subjId = subjRow[0].values[0][0];

    for (const lesson of (subj.lessons || [])) {
      insertLesson.run([subjId, lesson.number, lesson.name, lesson.hasQA ? 1 : 0, lesson.hasMCQ ? 1 : 0]);
      const lesRow = db.exec(
        `SELECT id FROM lessons WHERE subject_id=${subjId} AND number=${lesson.number}`
      );
      if (!lesRow.length) continue;
      const lesId = lesRow[0].values[0][0];

      // notes
      const notesPath = path.join(NOTES_DIR, subj.key, lesson.noteFile);
      if (fs.existsSync(notesPath)) {
        insertContent.run([lesId, 'notes', fs.readFileSync(notesPath, 'utf-8')]);
      }
      // qa
      const qaFile = lesson.noteFile.replace(/_Notes\.md$/i, '_QA.md').replace(/Notes\.md$/i, 'QA.md');
      const qaPath = path.join(QA_DIR, subj.key, qaFile);
      if (fs.existsSync(qaPath)) {
        insertContent.run([lesId, 'qa', fs.readFileSync(qaPath, 'utf-8')]);
      }
      // mcq
      const mcqFile = lesson.noteFile.replace(/_Notes\.md$/i, '_MCQ.md').replace(/Notes\.md$/i, 'MCQ.md');
      const mcqPath = path.join(MCQ_DIR, subj.key, mcqFile);
      if (fs.existsSync(mcqPath)) {
        insertContent.run([lesId, 'mcq', fs.readFileSync(mcqPath, 'utf-8')]);
      }
    }
  }

  // Migrate progress JSON
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      const prog = fs.readFileSync(PROGRESS_FILE, 'utf-8');
      db.run("INSERT OR REPLACE INTO progress (key, value) VALUES ('main', ?)", [prog]);
    }
  } catch (_) {}

  persistDb();
  console.log('[migrate] Done.');
}

// Persist the in-memory sql.js DB back to disk.
function persistDb() {
  const data = db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

// ------------------------------------------------------------------ helpers

function subjectsFromDb() {
  const rows = db.exec(`
    SELECT s.id, s.name, s.key,
           l.id AS lesson_id, l.number, l.name AS lesson_name,
           l.has_qa, l.has_mcq
    FROM subjects s
    LEFT JOIN lessons l ON l.subject_id = s.id
    ORDER BY s.id, l.number
  `);
  if (!rows.length) return [];
  const subjects = {};
  for (const row of rows[0].values) {
    const [sid, sname, skey, lid, lnum, lname, hasQA, hasMCQ] = row;
    if (!subjects[sid]) subjects[sid] = { id: sid, name: sname, key: skey, lessons: [] };
    if (lid !== null) {
      subjects[sid].lessons.push({
        id: lid,
        number: lnum,
        name: lname,
        noteFile: `Lesson_${String(lnum).padStart(2, '0')}_Notes.md`,
        hasQA: !!hasQA,
        hasMCQ: !!hasMCQ
      });
    }
  }
  return Object.values(subjects);
}

function getContent(lessonId, type) {
  const r = db.exec(
    `SELECT content FROM lesson_content WHERE lesson_id=${Number(lessonId)} AND type='${type}'`
  );
  return r.length && r[0].values.length ? r[0].values[0][0] : null;
}

function upsertContent(lessonId, type, content) {
  db.run(
    `INSERT INTO lesson_content (lesson_id, type, content, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(lesson_id, type) DO UPDATE SET content=excluded.content, updated_at=excluded.updated_at`,
    [lessonId, type, content]
  );
  persistDb();
}

function lessonBySubjectKeyAndNumber(subjectKey, number) {
  const r = db.exec(`
    SELECT l.id FROM lessons l
    JOIN subjects s ON s.id = l.subject_id
    WHERE s.key = '${subjectKey.replace(/'/g,"''")}' AND l.number = ${Number(number)}
  `);
  return r.length && r[0].values.length ? r[0].values[0][0] : null;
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
  const r = db.exec("SELECT value FROM progress WHERE key='main'");
  const raw = r.length && r[0].values.length ? r[0].values[0][0] : null;
  const DEFAULT = { completedLessons:{}, examCommencementDate:null,
    dailyStudyGoals:{ targetMinutes:60, completedToday:0, lastUpdated:null },
    annotations:{}, quizScores:{} };
  try { res.json(raw ? JSON.parse(raw) : DEFAULT); }
  catch (_) { res.json(DEFAULT); }
});

app.post('/api/progress', (req, res) => {
  if (!req.body || typeof req.body !== 'object')
    return res.status(400).json({ error: 'Invalid payload' });
  db.run("INSERT OR REPLACE INTO progress (key,value) VALUES ('main',?)", [JSON.stringify(req.body)]);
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
    const content = getContent(lessonId, type);
    if (content === null) return res.status(404).json({ error: `No ${type} content for this lesson` });
    res.type('text/plain').send(content);
  };
}

app.get('/api/notes/:subjectKey/:filename', contentRoute('notes'));
app.get('/api/qa/:subjectKey/:filename',    contentRoute('qa'));
app.get('/api/mcq/:subjectKey/:filename',   contentRoute('mcq'));

// ------------------------------------------------------------------ API: search

app.get('/api/search', (req, res) => {
  const q = ((req.query.q || '') + '').trim();
  if (!q) return res.json({ query: q, results: [] });

  const lower = q.toLowerCase();
  const rows = db.exec(`
    SELECT s.name AS subject_name, s.key, l.number, l.name AS lesson_name,
           lc.content
    FROM lesson_content lc
    JOIN lessons l ON l.id = lc.lesson_id
    JOIN subjects s ON s.id = l.subject_id
    WHERE lc.type = 'notes'
  `);

  const results = [];
  if (rows.length) {
    for (const row of rows[0].values) {
      const [subjectName, subjectKey, lessonNum, lessonName, content] = row;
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
      if (results.length >= 200) return;
    }
  }
  res.json({ query: q, results: results.slice(0, 200) });
});

// ================================================================
//  ADMIN API  — all under /api/admin
// ================================================================

// GET /api/admin/subjects — full list with lesson count
app.get('/api/admin/subjects', (req, res) => {
  res.json(subjectsFromDb());
});

// POST /api/admin/subjects — create subject
app.post('/api/admin/subjects', (req, res) => {
  const { name, key } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'name is required' });
  if (!safeKey((key || '').trim())) return res.status(400).json({ error: 'key must be alphanumeric/underscore/hyphen' });
  try {
    db.run('INSERT INTO subjects (name, key) VALUES (?, ?)', [name.trim(), key.trim()]);
    persistDb();
    const r = db.exec(`SELECT id FROM subjects WHERE key='${key.trim().replace(/'/g,"''")}'`);
    res.json({ success: true, id: r[0].values[0][0] });
  } catch (err) {
    res.status(409).json({ error: 'Subject key already exists' });
  }
});

// DELETE /api/admin/subjects/:id
app.delete('/api/admin/subjects/:id', (req, res) => {
  if (!safeInt(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  db.run('DELETE FROM subjects WHERE id=?', [Number(req.params.id)]);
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
    db.run('INSERT INTO lessons (subject_id, number, name, has_qa, has_mcq) VALUES (?,?,?,?,?)',
      [Number(subject_id), Number(number), name.trim(), has_qa ? 1 : 0, has_mcq ? 1 : 0]);
    persistDb();
    const r = db.exec(`SELECT id FROM lessons WHERE subject_id=${Number(subject_id)} AND number=${Number(number)}`);
    res.json({ success: true, id: r[0].values[0][0] });
  } catch (err) {
    res.status(409).json({ error: 'Lesson number already exists in this subject' });
  }
});

// PATCH /api/admin/lessons/:id — update lesson meta
app.patch('/api/admin/lessons/:id', (req, res) => {
  if (!safeInt(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  const { name, has_qa, has_mcq } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'name is required' });
  db.run('UPDATE lessons SET name=?, has_qa=?, has_mcq=? WHERE id=?',
    [name.trim(), has_qa ? 1 : 0, has_mcq ? 1 : 0, Number(req.params.id)]);
  persistDb();
  res.json({ success: true });
});

// DELETE /api/admin/lessons/:id
app.delete('/api/admin/lessons/:id', (req, res) => {
  if (!safeInt(req.params.id)) return res.status(400).json({ error: 'Invalid id' });
  db.run('DELETE FROM lessons WHERE id=?', [Number(req.params.id)]);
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

  // Also sync has_qa / has_mcq flags when content is saved
  if (type === 'qa')  db.run('UPDATE lessons SET has_qa=1  WHERE id=?', [Number(req.params.id)]);
  if (type === 'mcq') db.run('UPDATE lessons SET has_mcq=1 WHERE id=?', [Number(req.params.id)]);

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

// ------------------------------------------------------------------ SPA fallback
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ------------------------------------------------------------------ boot
async function boot() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_FILE)) {
    db = new SQL.Database(fs.readFileSync(DB_FILE));
    console.log('[db] Loaded existing database from', DB_FILE);
  } else {
    db = new SQL.Database();
    console.log('[db] New database created at', DB_FILE);
  }
  db.run(SCHEMA);
  migrate(SQL);

  app.listen(PORT, () => {
    console.log(`NIOS Study Hub running at http://localhost:${PORT}`);
  });
}

boot().catch(err => { console.error('Boot failed:', err); process.exit(1); });
