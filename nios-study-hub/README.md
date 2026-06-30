# NIOS Study Hub

A distraction-free, local-first study assistant for NIOS Class 12 students — textbook notes, active-recall self-testing, and board-marks weightage planning, with no logins, ads, wellness nags, or timers.

## Quick start

```bash
npm install
npm start
```

Then open **http://localhost:7000** in your browser.

That's it — no database, no signup. Everything is stored as JSON and Markdown files under `data/`.

## Project layout

```
nios-study-hub/
├── server.js                 Express server & API endpoints
├── data/
│   ├── subjects.json         Master list of subjects + lessons
│   ├── progress.json         Completion state, exam date, study goal, highlights
│   ├── notes/<subject_key>/  Markdown notes per chapter
│   └── qa/<subject_key>/     Markdown Q&A companion files
└── public/
    ├── index.html
    ├── style.css
    ├── app.js
    └── libs/marked, libs/katex   (vendored offline copies — no CDN dependency)
```

## Adding your own subjects & lessons

1. Edit `data/subjects.json` and add a subject block:
   ```json
   {
     "name": "Accountancy (Class 12)",
     "key": "Accountancy_Class12",
     "lessons": [
       { "number": 1, "name": "Introduction to Accounting", "noteFile": "Lesson_01_Notes.md", "hasQA": true }
     ]
   }
   ```
2. Drop the matching Markdown file at `data/notes/Accountancy_Class12/Lesson_01_Notes.md`.
3. If `hasQA` is true, add the matching Q&A file at `data/qa/Accountancy_Class12/Lesson_01_QA.md`, using this format:
   ```markdown
   ## Q1. Your question here?

   **Answer:** The model answer here.
   ```
4. Restart the server (or just refresh — subjects/progress are read fresh on every page load).

You can also use the **Import** button (bottom-right floating button in the app) to write a Markdown file via the API directly — you'll still need to register the lesson in `subjects.json` afterward so it shows up in the reader.

## Notes formatting

- Headings `#` and `##` are picked up automatically into the left-hand Table of Contents.
- `**Bold terms**` in your notes become flashcards in the right-hand "Key Terms" tab. If you follow a bold term with `:` or `—` and a short phrase, that becomes the flashcard's back side.
- Math: wrap inline expressions in single `$...$` and block/display expressions in `$$...$$` — both are rendered locally with KaTeX (no internet connection required).
- Select any text in the notes pane to highlight it in yellow, green, or pink. Highlights persist in `data/progress.json` and reapply automatically next time you open that lesson.

## Search

The Search tab does a full-text scan across every Markdown file in `data/notes/` and jumps you straight to the matching lesson.

## Themes

Light, sepia (default), and dark — toggle from the top-right of the header. Your choice is remembered locally in your browser.

## Notes on the API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/subjects` | List all subjects/lessons |
| GET | `/api/progress` | Load saved progress/highlights/goals |
| POST | `/api/progress` | Save updated progress JSON |
| GET | `/api/notes/:subjectKey/:filename` | Raw Markdown for a lesson |
| GET | `/api/qa/:subjectKey/:filename` | Raw Markdown for a lesson's Q&A |
| POST | `/api/import` | Write a new Markdown file to `data/notes` or `data/qa` |
| GET | `/api/search?q=term` | Full-text search across all notes |

All of these read/write directly to disk under `data/` — there is no external database.
