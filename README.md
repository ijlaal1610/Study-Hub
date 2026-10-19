# Study Hub — NIOS Class 12 Economics (318)

A distraction-free, local-first, offline-ready study platform built specifically for NIOS Class 12 Senior Secondary students. Combines verbatim official textbooks, structured revision notes, active-recall flashcards, self-assessment Q&A, interactive MCQ quizzes, concept mind maps, and past year question papers (PYQs)—with zero ads, trackers, logins, or wellness nags.

---

## 🌟 Core Features

- 📖 **Official NIOS Textbooks**
  - **Clean Reader:** All 29 chapters of Book 1 & Book 2 formatted for distraction-free reading with interactive outlines.
  - **In-App PDF Viewer:** Built-in Mozilla PDF.js canvas engine renders official textbook PDFs directly inside the app with page flipping, zoom, and width-fit controls—without handing off to external apps.
- 📝 **Structured Study Notes**
  - 3-column study layout: chapter outline & highlights log on the left, formatted lesson notes with margin rule in the center, and interactive recall tools on the right.
  - Native offline KaTeX math rendering for all economic equations and formulas.
  - Multi-color persistent text highlighting (Yellow, Green, Pink) saved directly to the database.
- 🧠 **Practice Lab**
  - **Flashcards:** Flip cards generated automatically from `**bold terms**` and key definitions.
  - **Interactive MCQ Quiz:** Instant right/wrong feedback, detailed explanations, question progress tracking, and highest score history per lesson.
  - **Self-Assessment Q&A:** Test your memory by typing your answer before revealing and comparing it with the model answer.
- 🗺️ **Concept Mind Maps**
  - Visual summary flowcharts and concept trees for rapid high-yield chapter revision.
- 📜 **PYQ Vault (Past Papers & Worked Solutions)**
  - Past question papers (April 2024, Oct 2024, April 2025) and step-by-step worked master solutions.
  - Daily Practice Problems (DPP) and doubt class slide decks.
  - Multi-category filtering and full in-app viewing.
- 💾 **100% In-App Offline Storage & Downloads**
  - Save any official book, lesson package, or past paper directly to the browser's local sandbox storage (`CacheStorage` + `IndexedDB`).
  - Works entirely offline (in airplane mode) without kicking the user to external viewer apps.
  - Real-time offline indicator badges (`✓ Saved Offline` / `☁ Online`) across all tabs.
- ⚙️ **Offline Storage & Downloads Manager**
  - Located under the **Manage** page.
  - Real-time storage gauge showing total space used in MB.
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
│   ├── study_hub.db               # SQLite database (lessons, content, highlights, scores)
│   ├── subjects.json              # Subject metadata and lesson index
│   ├── materials/
│   │   └── Economics_Class12/     # Official Book PDFs, PYQs, DPPs, Mind Maps
│   ├── notes/                     # Raw Markdown lesson notes
│   ├── qa/                        # Raw Markdown Q&A companion files
│   └── mcq/                       # Raw Markdown MCQ quiz files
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
## Q1. What is a mixed economy?

**Answer:** An economic system that combines private enterprise with government regulation and public sector ownership.
```

### 3. MCQ Quizzes (`data/mcq/`)
```markdown
## Q1. Which sector contributes the highest share to India's GDP?
A) Agriculture
B) Industry
C) Services
D) Mining

**Answer:** C

**Explanation:** The tertiary (services) sector contributes over 53% to India's Gross Value Added (GVA).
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
| `GET` | `/api/materials/:subjectKey` | List all official PDFs, PYQs, DPPs, and mind maps |
| `GET` | `/api/materials/view/:subjectKey/:filename` | Stream or view a specific PDF document |
| `GET` | `/api/progress` | Get user study progress, highlights, and quiz scores |
| `POST` | `/api/progress` | Save updated user study progress |
| `GET` | `/api/search?q=:term` | Full-text search across all notes |
| `POST` | `/api/admin/upload-pdf` | Extract raw text from an uploaded PDF |
| `GET` | `/download/apk` | Download the latest signed Android APK |

---

## 🔒 Offline & Data Privacy

- **Local Storage:** All progress, highlights, and downloaded offline materials stay completely inside your device (browser / app storage).
- **No Third-Party Trackers:** No Google Analytics, advertising SDKs, external fonts, or external CDNs. All libraries (KaTeX, Marked, PDF.js, FontAwesome) are bundled locally.
