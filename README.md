# Study Hub

A distraction-free, local-first, offline-ready study platform and active-recall assistant for high school and university students. Built to host any subject or curriculum—combining verbatim official textbooks, structured revision notes, flashcards, self-assessment Q&A, interactive MCQ quizzes, concept mind maps, and past year question papers (PYQs)—with zero ads, trackers, logins, or wellness nags.

---

## 🌟 Core Features

- 📚 **Multi-Subject Architecture**
  - Host and organize any number of subjects (Economics, Accountancy, Business Studies, Physics, Mathematics, History, etc.).
  - Independent lesson indices, past year papers, and progress tracking for each subject.
  - Switch between subjects instantly from dropdown selectors on every tab.
- 📖 **Official Textbooks & In-App Reader**
  - **Clean Reader:** Distraction-free, clean typography view of official chapters with automatic interactive section outlines.
  - **In-App PDF Viewer:** Built-in Mozilla PDF.js canvas engine renders official textbook PDFs directly inside the app with page flipping, zoom, and width-fit controls—without handing off to external apps.
- 📝 **Structured Study Notes**
  - 3-column study layout: chapter outline & highlights log on the left, formatted lesson notes with margin rule in the center, and interactive recall tools on the right.
  - Native offline KaTeX math rendering for equations, formulas, and scientific notation.
  - Multi-color persistent text highlighting (Yellow, Green, Pink) saved directly to the database.
- 🧠 **Active Recall & Practice Lab**
  - **Flashcards:** Tap-to-flip cards generated automatically from bold terms and definitions in your notes.
  - **Interactive MCQ Quizzes:** Instant right/wrong feedback, detailed explanations, question progress tracking, and highest score history per lesson.
  - **Self-Assessment Q&A:** Test your memory by typing your answer before revealing and comparing it with the model answer.
- ✨ **High-Yield AI Study Engine (Zero Distraction / Zero Gimmicks)**
  - **Subjective Answer Grader:** Evaluates your typed practice answer against board-standard model solutions. Generates a breakdown score out of 4, tags key concepts captured vs missing keywords, and gives a 1-sentence examiner tip for securing full marks.
  - **Notes Micro-Tutor:** Highlight any text or formula in your notes to pop up an instant 2-sentence simplified explanation (`💡 Explain`) or everyday real-world analogy (`🦄 Analogy`) with KaTeX math rendering.
  - **1-Click Lesson Ingestion:** Paste text or drop a chapter PDF to automatically synthesize comprehensive Markdown study notes with bold flashcard terms, 6–8 model Q&As, and 8–10 MCQs in under 30 seconds.
  - **Multi-AI Engine:** Switch effortlessly between Google Gemini (Gemini 3.5 Flash-Lite), NVIDIA NIM (Llama 3.2), OpenAI (GPT-4o), DeepSeek (V3/R1), Groq, or local Ollama from the Manage panel. Includes a live connection latency tester.
- 🗺️ **Concept Mind Maps**
  - Visual summary flowcharts and concept trees for rapid high-yield chapter revision.
- 📜 **PYQ Vault (Past Papers & Worked Solutions)**
  - Archive of past year question papers, step-by-step worked master solutions, daily practice problem (DPP) sets, and revision slide decks.
  - Multi-category filtering and full in-app viewing.
- 💾 **100% In-App Offline Storage & Downloads**
  - Save any textbook, lesson package, or past paper directly to the browser's local sandbox storage (`CacheStorage` + `IndexedDB`).
  - Works entirely offline (in airplane mode) without kicking the user to external viewer apps.
  - Real-time offline indicator badges (`✓ Saved Offline` / `☁ Online`) across all tabs.
- ⚙️ **Offline Storage & Downloads Manager**
  - Located under the **Manage** page.
  - Real-time storage gauge showing total space used in MB across all subjects.
  - Itemized lists of cached textbooks, lessons, and PYQs with direct in-app reading and deletion buttons.
  - One-tap "Clear All" offline data option.
- 📱 **Progressive Web App (PWA) & Mobile Ready**
  - Responsive layout optimized for smartphones, tablets, and desktop displays.
  - Instant installation on iOS (iPhone/iPad) via Safari "Add to Home Screen".
  - One-tap "Install App" button for Android & desktop Chrome browsers.
  - Standalone signed Android APK with hardware-accelerated WebView shell.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm

### Installation & Launch

```bash
# Clone the repository
git clone https://github.com/ijlaal1610/Study-Hub.git
cd Study-Hub

# Install dependencies
npm install

# Start the server (default port 3000)
npm start
```

Open **`http://localhost:3000`** in your browser.

---

## 📂 Project Architecture

```
Study-Hub/
├── server.js                      # Express backend & REST API endpoints
├── data/
│   ├── study_hub.db               # SQLite database (subjects, lessons, content, highlights, scores)
│   ├── subjects.json              # Subject index & lesson metadata
│   ├── materials/<subject_key>/   # Subject PDFs, official books, PYQs, DPPs, Mind Maps
│   ├── notes/<subject_key>/       # Raw Markdown lesson notes
│   ├── qa/<subject_key>/          # Raw Markdown Q&A companion files
│   └── mcq/<subject_key>/         # Raw Markdown MCQ quiz files
├── public/
│   ├── index.html                 # Single-page application shell
│   ├── style.css                  # Custom styling (Sepia, Light, Dark themes)
│   ├── app.js                     # Core application logic, offline cache, PDF reader
│   ├── sw.js                      # Service Worker for offline shell and storage
│   ├── manifest.webmanifest       # PWA configuration manifest
│   ├── downloads/
│   │   └── study-hub.apk          # Production-signed release Android APK
│   └── libs/
│       ├── katex/                 # Offline KaTeX math rendering engine & fonts
│       ├── marked/                # Offline Markdown parser
│       └── pdfjs/                 # Offline Mozilla PDF.js canvas engine & worker
├── android/                       # Native Android Studio project (Kotlin + WebView)
└── .github/
    └── workflows/
        └── android.yml            # CI/CD workflow for building release APKs (manual trigger)
```

---

## 📚 Managing Subjects & Content

Study Hub is completely subject-agnostic. You can manage existing subjects or add brand new courses directly through the **Manage** page in the UI:

1. Click **Manage** in the top navigation bar.
2. Under **Subjects**, click **+** to add a new subject (e.g. `Accountancy`, `Physics`, `Mathematics`).
3. Select your subject and click **+** under **Lessons** to add chapters.
4. Write or paste notes in Markdown, or use the **PDF Upload** tool to extract chapter text directly from a digital PDF.
5. Add Q&A self-testing prompts and MCQ quizzes with explanations.

*(Note: NIOS Class 12 Economics 318 is included out of the box as a pre-populated reference subject).*

---

## 📱 Mobile Platforms & Installation

### Option 1: Progressive Web App (iOS & Android) — Recommended
Study Hub is a full PWA with standalone display and offline caching:
- **iPhone / iPad (Safari):**
  1. Open `https://study.lumeza.in` in Safari.
  2. Tap the **Share** button (square with arrow up).
  3. Tap **"Add to Home Screen"**.
  4. The app launches full-screen with no browser toolbars, complete offline support, and full KaTeX math.
- **Android / Desktop Chrome:**
  - Click the **"Install App"** button in the top navigation bar or select "Install Study Hub" from Chrome's menu.

### Option 2: Standalone Android App (APK)
- **Direct Download:** Download the signed production APK directly from **[https://study.lumeza.in/downloads/study-hub.apk](https://study.lumeza.in/downloads/study-hub.apk)** or tap **"Get App"** in the top navigation bar.
- **Features:** Hardware-accelerated full-screen WebView, pull-to-refresh (`SwipeRefreshLayout`), file upload integration for PDF extraction, and offline fallback screens.
- **Building from Source:**
  ```bash
  cd android
  ./gradlew assembleRelease
  ```
- **CI/CD Build Automation:**
  - Configured in `.github/workflows/android.yml` with manual execution mode (`workflow_dispatch`). Trigger builds on demand from the GitHub Actions tab.

---

## 📝 Markdown Content Formats

### 1. Lesson Notes (`data/notes/`)
- Headings (`#`, `##`, `###`) automatically generate the left-hand Table of Contents.
- Math expressions: Wrap inline math in `$ ... $` and block equations in `$$ ... $$`.
- Definitions: Format key terms as `* **Term**: Definition` or `* **Term—** Definition` to automatically generate flashcards.

### 2. Q&A Practice (`data/qa/`)
```markdown
## Q1. What is the fundamental problem of an economy?

**Answer:** The fundamental problem is the scarcity of resources in relation to unlimited human wants, requiring choices regarding what, how, and for whom to produce.
```

### 3. MCQ Quizzes (`data/mcq/`)
```markdown
## Q1. Which of the following is a direct tax?
A) Goods and Services Tax (GST)
B) Excise Duty
C) Income Tax
D) Customs Duty

**Answer:** C

**Explanation:** Direct taxes are paid directly by the individual or entity upon whom they are imposed, such as Income Tax and Corporate Tax.
```

---

## 🌐 REST API Endpoints

| Method | Endpoint | Description |
|:---|:---|:---|
| `GET` | `/api/subjects` | Retrieve master subject and lesson index |
| `GET` | `/api/notes/:subjectKey/:filename` | Retrieve raw Markdown notes for a lesson |
| `GET` | `/api/qa/:subjectKey/:filename` | Retrieve raw Markdown Q&A practice for a lesson |
| `GET` | `/api/mcq/:subjectKey/:filename` | Retrieve raw Markdown MCQ quiz for a lesson |
| `GET` | `/api/textbook/:subjectKey/:lesson` | Retrieve verbatim official textbook chapter |
| `GET` | `/api/materials/:subjectKey` | List all official PDFs, PYQs, DPPs, and mind maps for a subject |
| `GET` | `/api/materials/view/:subjectKey/:filename` | Stream or view a specific PDF document |
| `GET` | `/api/progress` | Get user study progress, highlights, and quiz scores |
| `POST` | `/api/progress` | Save updated user study progress |
| `GET` | `/api/search?q=:term` | Full-text search across all notes |
| `POST` | `/api/admin/subjects` | Create a new subject |
| `POST` | `/api/admin/lessons` | Create a new lesson under a subject |
| `POST` | `/api/admin/upload-pdf` | Extract raw text from an uploaded PDF |
| `GET` | `/download/apk` | Download the latest signed Android APK |

---

## 🔒 Offline & Data Privacy

- **Local Storage:** All progress, highlights, and downloaded offline materials stay completely inside your device (browser / app storage).
- **No Third-Party Trackers:** No Google Analytics, advertising SDKs, external fonts, or external CDNs. All libraries (KaTeX, Marked, PDF.js, FontAwesome) are bundled locally.
