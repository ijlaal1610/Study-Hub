/**
 * NIOS Study Hub — Backend Server
 * Node.js + Express. File-based CMS / persistence layer.
 * No database — everything lives under /data as JSON + Markdown files.
 */

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 7000;

const DATA_DIR = path.join(__dirname, 'data');
const SUBJECTS_FILE = path.join(DATA_DIR, 'subjects.json');
const PROGRESS_FILE = path.join(DATA_DIR, 'progress.json');
const NOTES_DIR = path.join(DATA_DIR, 'notes');
const QA_DIR = path.join(DATA_DIR, 'qa');

const DEFAULT_PROGRESS = {
  completedLessons: {},
  examCommencementDate: null,
  dailyStudyGoals: {
    targetMinutes: 60,
    completedToday: 0,
    lastUpdated: null
  },
  annotations: {}
};

app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- helpers ----------

function safeKey(value) {
  // Prevent path traversal in route params used as filesystem path segments
  return typeof value === 'string' && /^[a-zA-Z0-9_\-]+$/.test(value);
}

function safeFilename(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_\-]+\.md$/.test(value);
}

function readJSON(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Failed to read ${filePath}:`, err.message);
    return fallback;
  }
}

function writeJSON(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// ---------- API: subjects ----------

app.get('/api/subjects', (req, res) => {
  const subjects = readJSON(SUBJECTS_FILE, []);
  res.json(subjects);
});

// ---------- API: progress ----------

app.get('/api/progress', (req, res) => {
  const progress = readJSON(PROGRESS_FILE, DEFAULT_PROGRESS);
  res.json(progress);
});

app.post('/api/progress', (req, res) => {
  const incoming = req.body;
  if (!incoming || typeof incoming !== 'object') {
    return res.status(400).json({ error: 'Invalid progress payload' });
  }
  try {
    writeJSON(PROGRESS_FILE, incoming);
    res.json({ success: true, progress: incoming });
  } catch (err) {
    console.error('Failed to save progress:', err.message);
    res.status(500).json({ error: 'Failed to save progress' });
  }
});

// ---------- API: notes ----------

app.get('/api/notes/:subjectKey/:filename', (req, res) => {
  const { subjectKey, filename } = req.params;
  if (!safeKey(subjectKey) || !safeFilename(filename)) {
    return res.status(400).json({ error: 'Invalid subject key or filename' });
  }
  const filePath = path.join(NOTES_DIR, subjectKey, filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Notes file not found' });
  }
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    res.type('text/plain').send(content);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read notes file' });
  }
});

// ---------- API: Q&A ----------

app.get('/api/qa/:subjectKey/:filename', (req, res) => {
  const { subjectKey, filename } = req.params;
  if (!safeKey(subjectKey) || !safeFilename(filename)) {
    return res.status(400).json({ error: 'Invalid subject key or filename' });
  }
  const filePath = path.join(QA_DIR, subjectKey, filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Q&A file not found' });
  }
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    res.type('text/plain').send(content);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read Q&A file' });
  }
});

// ---------- API: import ----------

app.post('/api/import', (req, res) => {
  const { subjectKey, type, filename, content } = req.body || {};

  if (!safeKey(subjectKey)) {
    return res.status(400).json({ error: 'Invalid subjectKey' });
  }
  if (type !== 'notes' && type !== 'qa') {
    return res.status(400).json({ error: 'type must be "notes" or "qa"' });
  }
  if (!safeFilename(filename)) {
    return res.status(400).json({ error: 'filename must be alphanumeric/underscore/hyphen and end in .md' });
  }
  if (typeof content !== 'string') {
    return res.status(400).json({ error: 'content must be a string' });
  }

  const baseDir = type === 'notes' ? NOTES_DIR : QA_DIR;
  const targetDir = path.join(baseDir, subjectKey);
  const targetPath = path.join(targetDir, filename);

  try {
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(targetPath, content, 'utf-8');
    res.json({ success: true, path: `/${path.relative(DATA_DIR, targetPath).split(path.sep).join('/')}` });
  } catch (err) {
    console.error('Failed to import file:', err.message);
    res.status(500).json({ error: 'Failed to write file' });
  }
});

// ---------- API: search ----------

app.get('/api/search', (req, res) => {
  const q = (req.query.q || '').toString().trim();
  if (!q) {
    return res.json({ query: q, results: [] });
  }

  const results = [];
  const lowerQ = q.toLowerCase();

  function walk(dir, subjectKey) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath, entry.name);
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        let lines;
        try {
          lines = fs.readFileSync(fullPath, 'utf-8').split('\n');
        } catch (err) {
          continue;
        }
        lines.forEach((line, idx) => {
          if (line.toLowerCase().includes(lowerQ)) {
            results.push({
              subjectKey,
              filename: entry.name,
              line: idx + 1,
              preview: line.trim().slice(0, 220)
            });
          }
        });
      }
    }
  }

  walk(NOTES_DIR, null);

  res.json({ query: q, results: results.slice(0, 200) });
});

// ---------- SPA fallback ----------

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------- bootstrap default data files ----------

function ensureDataFiles() {
  fs.mkdirSync(NOTES_DIR, { recursive: true });
  fs.mkdirSync(QA_DIR, { recursive: true });
  if (!fs.existsSync(SUBJECTS_FILE)) writeJSON(SUBJECTS_FILE, []);
  if (!fs.existsSync(PROGRESS_FILE)) writeJSON(PROGRESS_FILE, DEFAULT_PROGRESS);
}

ensureDataFiles();

app.listen(PORT, () => {
  console.log(`NIOS Study Hub running at http://localhost:${PORT}`);
});
