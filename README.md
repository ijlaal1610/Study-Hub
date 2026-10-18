# Study Hub

A distraction-free, local-first study assistant for Class 12 students — textbook notes, active-recall self-testing, and board-marks weightage planning, with no logins, ads, wellness nags, or timers.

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
│   ├── progress.json         Completion state, exam date, study goal, highlights, quiz scores
│   ├── notes/<subject_key>/  Markdown notes per chapter
│   ├── qa/<subject_key>/     Markdown Q&A companion files
│   └── mcq/<subject_key>/    Markdown MCQ quiz files
└── public/
    ├── index.html
    ├── style.css
    ├── app.js
    └── libs/marked, libs/katex   (vendored offline copies — no CDN dependency)
```

## Practice page

A dedicated **Practice** tab in the top nav, separate from the Notes Reader, with its own subject/lesson picker and three sub-tabs:

- **Flashcards** — full-page flip cards built from `**bold terms**` in the lesson notes, with prev/next navigation.
- **Quiz (MCQ)** — one question at a time, instant right/wrong feedback with explanations, a progress bar, a results screen with a full review, and your best score saved per lesson.
- **Question & Answers** — the same write-to-compare active recall tester as the Notes Reader's sidebar, but full width as its own page.

## Adding your own subjects & lessons

1. Edit `data/subjects.json` and add a subject block:
   ```json
   {
     "name": "Accountancy (Class 12)",
     "key": "Accountancy_Class12",
     "lessons": [
       { "number": 1, "name": "Introduction to Accounting", "noteFile": "Lesson_01_Notes.md", "hasQA": true, "hasMCQ": true }
     ]
   }
   ```
2. Drop the matching Markdown file at `data/notes/Accountancy_Class12/Lesson_01_Notes.md`.
3. If `hasQA` is true, add the matching Q&A file at `data/qa/Accountancy_Class12/Lesson_01_QA.md`, using this format:
   ```markdown
   ## Q1. Your question here?

   **Answer:** The model answer here.
   ```
4. If `hasMCQ` is true, add the matching quiz file at `data/mcq/Accountancy_Class12/Lesson_01_MCQ.md`, using this format:
   ```markdown
   ## Q1. Your question here?
   A) First option
   B) Second option
   C) Third option
   D) Fourth option

   **Answer:** B

   **Explanation:** Optional one-line explanation shown after the user answers.
   ```
5. Restart the server (or just refresh — subjects/progress are read fresh on every page load).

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
| GET | `/api/mcq/:subjectKey/:filename` | Raw Markdown for a lesson's MCQ quiz |
| POST | `/api/import` | Write a new Markdown file to `data/notes`, `data/qa`, or `data/mcq` |
| GET | `/api/search?q=term` | Full-text search across all notes |

All of these read/write directly to disk under `data/` — there is no external database.

---

## Android app

The `android/` folder contains a native Kotlin app. It wraps the web app in a WebView and connects to your server over your local network or the internet.

### What it does
- First launch: prompts for your server URL (e.g. `http://<oracle-vm-ip>:7000`)
- Full-screen WebView with pull-to-refresh
- PDF file picker wired to the PDF upload zone in the Manage page
- Back button navigates inside the web app
- Reload and URL-change buttons (floating, bottom-right)
- Offline error screen with retry
- Follows system dark/light mode

### Build locally (needs Android Studio or CLI)

```bash
cd android
# Linux/Mac
./gradlew assembleDebug

# Windows
gradlew.bat assembleDebug
```

APK is at `android/app/build/outputs/apk/debug/app-debug.apk`.

### Downloading & Installing the Android App

1. **Direct Download from Live Server:**
   Visit **[https://study.lumeza.in/download/apk](https://study.lumeza.in/download/apk)** on your Android phone (or tap **"Get App"** in the top navigation bar of Study Hub).
2. **Install APK:**
   Open the downloaded `study-hub.apk`. If prompted, enable *"Install unknown apps"* for your browser.
3. **Connect:**
   When prompted on first launch, enter your server URL:
   ```
   https://study.lumeza.in
   ```
   Your notes, mind maps, DPPs, and practice quizzes will load natively.

### Build via GitHub Actions (CI/CD)

Every push to `main` builds a **debug APK** automatically and uploads it as a workflow artifact under the [GitHub Actions tab](https://github.com/ijlaal1610/Study-Hub/actions).

**Release APK** (signed, installable without "Unknown sources" warning):

1. **Generate a keystore once:**
   ```bash
   keytool -genkey -v -keystore nios-release.keystore \
     -alias nios -keyalg RSA -keysize 2048 -validity 10000
   ```

2. **Add these 4 secrets** in your GitHub repo → Settings → Secrets → Actions:

   | Secret | Value |
   |---|---|
   | `KEYSTORE_BASE64` | `base64 -w 0 nios-release.keystore` output |
   | `KEYSTORE_PASSWORD` | password you chose in keytool |
   | `KEY_ALIAS` | `nios` (or whatever alias you used) |
   | `KEY_PASSWORD` | key password you chose |

3. **Push a version tag** to trigger the release build:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

   GitHub Actions will:
   - Build the signed release APK
   - Name it `nios-study-hub-1.0.0.apk`
   - Create a GitHub Release with the APK attached

### Network requirements

The Android app connects to your server over HTTP. Your phone and server must be on the same Wi-Fi network (for LAN), or port 7000 must be exposed on your Oracle VM's public IP with a security-list ingress rule for TCP 7000.
