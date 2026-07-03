# NIOS Study Hub — Complete Guide

This is the one document you need. It covers the database setup, the Manage page, PDF uploading, every Markdown format the app understands, and how each screen uses what you write.

---

## 1. The short version (TL;DR)

1. Run `npm install && npm start` once.
2. Open `http://localhost:7000`.
3. Click **Manage** in the top nav.
4. Create a subject → create a lesson → upload a PDF or type your notes → save.
5. Done. The lesson appears in **Notes**, **Practice**, and **Search** immediately — no JSON editing, no file management, no server restart.

The old `data/notes/`, `data/qa/`, and `data/mcq/` Markdown files you had before are automatically imported into the database on first boot and then not needed again.

---

## 2. Architecture

```
nios-study-hub/
├── server.js              Express + sql.js SQLite server (port 7000)
├── data/
│   └── study_hub.db       SQLite database — the single source of truth for all content
├── public/                Frontend — HTML, CSS, JS, vendored KaTeX + Marked
└── GUIDE.md               This file
```

There is one database file. Everything — subjects, lessons, notes, Q&A, MCQ, progress, highlights, quiz scores — lives there. Back it up by copying `data/study_hub.db`. Restore by replacing it with your backup.

No separate database server. No environment setup beyond `npm install`. Runs on your Oracle VM out of the box.

The API is REST JSON and designed for future Android/iOS consumption. Every `/api/*` route returns proper status codes and `{ error: "message" }` on failure.

---

## 3. The Manage page — your main workspace

Click **Manage** in the top nav. It's a three-panel layout:

```
[ Subjects list ] [ Lessons list ] [ Content editor + PDF uploader ]
```

### Creating a subject
Click the **+** button at the top of the Subjects panel. Fill in:
- **Name** — displayed everywhere (e.g. "Economics (Class 12)")
- **Key** — used internally as an identifier (e.g. `Economics_Class12`). Letters, numbers, and underscores only. Must be unique. You set this once and don't change it.

### Creating a lesson
Select a subject, then click the **+** button at the top of the Lessons panel. Fill in:
- **Lesson number** — determines sort order and progress tracking. Defaults to the next available number.
- **Lesson name** — displayed in dropdowns and the reader header.

### Has Q&A / Has MCQ checkboxes
In the content editor header, two checkboxes control whether the Q&A and MCQ tabs appear for this lesson in the reader and practice pages. These are set automatically when you save content to those tabs, so you usually don't need to touch them manually.

### Deleting
Each subject and lesson has a small delete icon. Deleting a subject also deletes all its lessons and content. Deleting a lesson deletes its notes, Q&A, and MCQ. Both require confirmation.

---

## 4. Uploading a PDF

After selecting a lesson in the Manage page, the content editor shows a **PDF Upload** card at the top.

1. Drag a PDF onto the drop zone, or click "browse" to pick a file. Accepts PDFs up to 50 MB.
2. The server extracts all text from the PDF and returns it. You can see the raw extracted text in the preview area.
3. Click **→ Notes**, **→ Q&A**, or **→ MCQ** to paste the extracted text into that editor tab (you'll get a confirmation prompt if that tab already has content).
4. Clean up the pasted text — PDF extraction isn't magic; it gets the words right but formatting (headers, bold, bullet points) won't carry over. That's the editing step.
5. Hit **Save** or press **Ctrl+S** in any editor.

**Tips for PDF extraction:**
- Text-based PDFs (digitally created) extract cleanly. Scanned image PDFs will give you garbage or nothing — you'd need OCR, which this app doesn't do.
- Extract one chapter at a time rather than an entire book. Long extractions are slow and harder to clean up.
- If the PDF has two-column layout, the extracted text may interleave both columns line by line. Just reorder it while editing.

---

## 5. Writing Notes

Select a lesson → **Notes** tab → write or paste Markdown → **Save** (or Ctrl+S).

### Headings → Table of Contents
`#` and `##` headings automatically populate the left sidebar's Contents tab in the Notes Reader.

```markdown
# Lesson Title

## First Section

## Second Section
```

### Bold terms → Flashcards
`**Bold terms**` become flip cards on the Practice page and the Notes Reader sidebar.

```markdown
**GDP**: Total value of goods and services produced within a country's borders in a year.
```
→ Front: "GDP". Back: "Total value of goods and services…"

Without a `:` or `—` after the term, the card still gets created but the back side is a generic recall prompt.

### Math → KaTeX
Inline: `$expression$` — e.g. `$C + I + G + (X - M)$`
Block: `$$expression$$` on its own line.

```markdown
The national income identity is:

$$ Y = C + I + G + (X - M) $$

where $Y$ is national income and $C$ is consumption.
```

Both render locally offline (no internet required).

### Full example

```markdown
# Overview of Indian Economy

## Meaning of Economy

An economy refers to the system of production, distribution, and consumption of goods and services.
India is classified as a **developing, mixed economy** — combining public sector regulation with private enterprise.

## Key Concepts

- **GDP** — Gross Domestic Product: total value of goods and services produced within a country's borders.
- **GNP** — Gross National Product: GDP plus net income earned from abroad.

The GDP formula at market price:

$$ GDP_{MP} = C + I + G + (X - M) $$

where $C$ is consumption, $I$ is investment, $G$ is government spending, and $(X - M)$ is net exports.

## Summary

India's economy has transitioned from agriculture-dominated to services-led, while facing ongoing challenges of poverty and unemployment.
```

---

## 6. Writing Q&A

Select a lesson → **Q&A** tab → write → **Save**.

Each question is a `##` heading. The model answer immediately follows a `**Answer:**` line inside that same block.

```markdown
# Lesson 1 — Q&A Practice

## Q1. What is a mixed economy?

**Answer:** A mixed economy combines both public sector (government) and private sector activity. The government regulates key industries while private enterprise drives most production and trade.

## Q2. Differentiate between GDP and GNP.

**Answer:** GDP measures the total value of goods and services produced within a country's geographic borders regardless of who produces them. GNP adds net income earned by residents from investments abroad.

## Q3. Why has the tertiary sector grown fastest?

**Answer:** Growth in IT, banking, telecommunications, and tourism — accelerated by 1991 liberalization reforms — has driven rapid service sector expansion that outpaced agriculture and industry.
```

**Rules:**
- One `##` heading = one question. The text right after `##` becomes the question prompt.
- `**Answer:**` must appear somewhere in that question's block. Everything after it (until the next `##`) becomes the model answer.
- Multi-line answers are fine — they get joined for display.
- The `Q1.`, `Q2.` numbers are cosmetic. The app re-numbers questions based on their order.

The student sees the question, writes their own answer from memory, then clicks "Reveal & Compare" to see their draft alongside your model answer. No right/wrong scoring — it's a self-assessment tool.

---

## 7. Writing MCQ quizzes

Select a lesson → **MCQ Quiz** tab → write → **Save**. Also check the "Has MCQ Quiz" checkbox if it isn't already checked (it auto-checks when you save).

```markdown
# Lesson 1 — MCQ Quiz

## Q1. India's economy is best classified as a:
A) Purely capitalist economy
B) Purely socialist economy
C) Mixed economy
D) Barter economy

**Answer:** C

**Explanation:** India combines public sector regulation with private enterprise, making it a mixed economy.

## Q2. GDP stands for:
A) Gross Domestic Profit
B) Gross Domestic Product
C) General Development Plan
D) Gross Development Product

**Answer:** B

**Explanation:** GDP, or Gross Domestic Product, measures the total value of goods and services produced within a country's borders in a given period.
```

**Rules:**
- One `##` heading = one question.
- Options must be on their own lines, format exactly: `A) text`, `B) text`, `C) text`, `D) text`. Capital letter + `)` + space. You can have 2–4 options.
- `**Answer:** <letter>` is required. Must match one of your option letters (case-insensitive).
- `**Explanation:**` is optional but recommended — shown after the student answers whether they got it right or wrong.
- A question block with no recognizable options or no `**Answer:**` line is silently skipped.

The quiz shows one question at a time, highlights the correct option in green and the wrong pick in red, shows the explanation, then lets the student advance. At the end: score screen + full review. Best score per lesson is saved automatically.

---

## 8. How flashcards work

Flashcards come from `**bold terms**` in the Notes file. You don't write a separate flashcard file.

Two patterns on the Practice page:
- Tap the card → flips between Term (front) and Definition (back)
- Previous/Next arrows → cycle through all terms in the lesson

The definition (back of card) is whatever immediately follows `**term**:` or `**term**—` on the same line. Without a colon/dash after the closing `**`, the front still gets a card but the back shows a generic "recall prompt" message.

---

## 9. What each screen does

| Screen | What it shows |
|---|---|
| **Dashboard** | Study goal radial, exam countdown, subject completion cards with progress bars |
| **Notes** | 3-column reader: left sidebar (contents, highlights, weightage blueprint), middle (notes with margin rule), right sidebar (key terms flashcards, Q&A recall) |
| **Practice** | Full-page: Flashcards tab, Quiz (MCQ) tab, Q&A tab — all with their own subject/lesson selector |
| **Search** | Full-text search across all lesson notes; click a result to jump to that lesson in the reader |
| **Manage** | Create/delete subjects and lessons; edit notes/Q&A/MCQ; upload PDFs |

---

## 10. Text highlighting (Notes Reader)

Select any text in the notes pane → a small toolbar appears → pick Yellow, Green, or Pink, or clear an existing highlight. Highlights are saved per-lesson in the database and reapplied automatically next time you open that lesson. The Highlights log in the left sidebar lists all your current highlights with a delete button for each.

---

## 11. Themes

Light, Sepia (default, warm paper tone), Dark. Toggle in the top-right of the header. Preference is saved in your browser.

---

## 12. Daily study goal & exam countdown (Dashboard)

- Click **+5 min** or **+15 min** to log study time. The radial chart fills as you hit your target.
- Set your **target minutes/day** using the input at the bottom of the goal card.
- Set your **Exam start date** in the exam card — the countdown shows automatically.
- All saved automatically, resets daily at midnight.

---

## 13. REST API reference (for future Android/iOS apps)

All endpoints return JSON. Errors return `{ "error": "message" }` with an appropriate HTTP status code.

| Method | Route | What it does |
|---|---|---|
| GET | `/api/subjects` | All subjects with their lesson lists |
| GET | `/api/progress` | User progress JSON (completed lessons, highlights, quiz scores, study goal) |
| POST | `/api/progress` | Save updated progress JSON |
| GET | `/api/notes/:subjectKey/:filename` | Raw Markdown notes for a lesson |
| GET | `/api/qa/:subjectKey/:filename` | Raw Markdown Q&A for a lesson |
| GET | `/api/mcq/:subjectKey/:filename` | Raw Markdown MCQ for a lesson |
| GET | `/api/search?q=term` | Full-text search across all notes |
| GET | `/api/admin/subjects` | Admin: all subjects (same as `/api/subjects`, authenticated separately later) |
| POST | `/api/admin/subjects` | Admin: create subject `{ name, key }` |
| DELETE | `/api/admin/subjects/:id` | Admin: delete subject + all its content |
| POST | `/api/admin/lessons` | Admin: create lesson `{ subject_id, number, name, has_qa, has_mcq }` |
| PATCH | `/api/admin/lessons/:id` | Admin: update lesson meta `{ name, has_qa, has_mcq }` |
| DELETE | `/api/admin/lessons/:id` | Admin: delete lesson + all its content |
| GET | `/api/admin/lessons/:id/content/:type` | Admin: get notes/qa/mcq content → `{ content }` |
| PUT | `/api/admin/lessons/:id/content/:type` | Admin: save content `{ content }` |
| POST | `/api/admin/upload-pdf` | Admin: multipart PDF upload → `{ text, pages }` |

`:type` is one of `notes`, `qa`, or `mcq`.

The `:subjectKey/:filename` pattern on the public content routes is kept for backwards compatibility with the existing frontend. When building mobile clients, prefer the admin `/api/admin/lessons/:id/content/:type` routes which use stable integer IDs.

---

## 14. Backup & migration

**Backup:** copy `data/study_hub.db`. That's it — one file contains everything.

**Move to a new server:** copy the entire project folder (including `data/study_hub.db`), run `npm install`, run `npm start`.

**First-boot migration from old file-based format:** if you're upgrading from the file-based version and still have Markdown files under `data/notes/`, `data/qa/`, and `data/mcq/`, they're imported into the database automatically on first boot (when the database is new/empty). After import, the Markdown files are no longer read — the DB is the source of truth.

---

## 15. Running on Oracle VM (Linux)

```bash
# Install Node.js 18+ if not already present
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Clone or upload the project
cd /home/ubuntu/nios-study-hub

# Install dependencies
npm install

# Run (foreground, for testing)
npm start

# Run as a background service with PM2 (recommended for production)
sudo npm install -g pm2
pm2 start server.js --name "nios-study-hub"
pm2 save
pm2 startup  # follow the output instructions to auto-start on reboot
```

To access from your phone or another device on the same network, use the VM's IP address: `http://<vm-ip>:7000`. Open port 7000 on your Oracle Cloud security list if needed (Ingress rule: TCP, port 7000, source 0.0.0.0/0 or your specific IP range).

To run on port 80 (no port number in URL): `sudo PORT=80 node server.js`, or use `pm2` with `PORT=80` in the env, or set up an Nginx reverse proxy.
