# Study Hub — Complete User & Architecture Guide

Welcome to **Study Hub** — a distraction-free, local-first study assistant and exam revision platform.

Study Hub is designed to host **any subject or curriculum** (with NIOS Class 12 Economics 318 included as an out-of-the-box pre-populated reference subject). You can add new subjects, upload chapters, write notes, practice quizzes, and organize past exam papers for any course.

This guide explains how every screen works, how to use the built-in offline tools, how content is authored and formatted, and how the app is structured.

---

## 📑 Table of Contents

1. [Quick Overview & Philosophy](#1-quick-overview--philosophy)
2. [Tour of the App Screens](#2-tour-of-the-app-screens)
   - [Dashboard](#dashboard)
   - [Official Textbooks](#official-textbooks)
   - [Notes Reader & Micro-Tutor](#notes-reader--micro-tutor)
   - [Concept Mind Maps](#concept-mind-maps)
   - [PYQ Vault (Past Papers & Solutions)](#pyq-vault-past-papers--solutions)
   - [Practice Lab & AI Answer Grader](#practice-lab--ai-answer-grader)
   - [Full-Text Search](#full-text-search)
   - [Manage (Content Editor, Offline Storage & AI Engine)](#manage)
   - [Guide](#guide)
3. [High-Yield AI Study Engine](#3-high-yield-ai-study-engine)
   - [Subjective Answer Grader](#subjective-answer-grader)
   - [Notes Micro-Tutor](#notes-micro-tutor)
   - [1-Click Lesson Ingestion (Auto-Builder)](#1-click-lesson-ingestion-auto-builder)
   - [Configuring Google Gemini, NVIDIA NIM & Other Providers](#configuring-google-gemini-nvidia-nim--other-providers)
4. [Multi-Subject Architecture](#4-multi-subject-architecture)
5. [In-App Offline Storage & Downloads](#5-in-app-offline-storage--downloads)
6. [Mobile Installation (iOS & Android)](#6-mobile-installation-ios--android)
7. [Content Formatting & Markdown Standards](#7-content-formatting--markdown-standards)
8. [Database, Backup & Administration](#8-database-backup--administration)

---

## 1. Quick Overview & Philosophy

Study Hub is built around three core principles:
1. **Zero Distraction:** No notifications, advertisements, tracking analytics, or social feeds. Every second spent in the app is focused entirely on learning.
2. **Active Recall & Testing:** Rather than passive reading, every chapter is paired with flashcards, self-assessment question-and-answer prompts, and interactive quizzes.
3. **Local-First & Offline-Ready:** Your notes, highlights, quiz scores, and downloaded books live directly inside your device's browser/app storage. You can study in airplane mode without internet access.

---

## 2. Tour of the App Screens

### Dashboard
The central overview of your exam preparation across all subjects:
- **Study Goal Radial:** Log daily study time with `+5 min` or `+15 min` buttons. Set your daily target in minutes. The progress ring fills as you hit your goal and resets daily.
- **Exam Countdown:** Displays days remaining until your exam start date.
- **Subject Cards:** Overview of total lessons, completed lessons percentage, and quick-launch buttons to continue reading for each registered subject.

---

### Official Textbooks
Read official textbooks and reference books with two viewing modes:
1. **Clean Reader Mode:**
   - Distraction-free, beautifully formatted reading view of textbook chapters with clean typography.
   - Includes a sticky **Chapter Outline** on the left for one-tap navigation across sections.
2. **Original PDF Mode (In-App Canvas Viewer):**
   - Renders official textbook PDFs directly inside the app using a built-in Mozilla PDF.js canvas engine.
   - Features page navigation (`< Prev` / `Next >`), page count indicators, Zoom In/Out, and **Fit to Width**.
   - **Save Book Offline Button:** Downloads and caches the full book inside the app for offline reading. Shows a **`✓ Saved Offline`** badge when available.

---

### Notes Reader & Micro-Tutor
A 3-column study desk layout:
- **Left Column:**
  - **Contents Tab:** Interactive Table of Contents generated from `#` and `##` headings.
  - **Highlights Log:** Review all highlighted passages from the lesson with one-tap jump and delete controls.
  - **Blueprint Tab:** Exam blueprint showing marks weightage breakdown.
- **Middle Column:**
  - Formatted revision notes with paper margin rule styling.
  - **KaTeX Math Engine:** Renders mathematical formulas and scientific notation locally with precision.
  - **Interactive Highlighting:** Select any text to highlight in **Yellow**, **Green**, or **Pink**. Highlights are saved automatically and reappear whenever you return to the lesson.
  - **AI Micro-Tutor on Text Selection:** Highlighting any passage shows a floating tooltip with two instant study aids:
    - **`💡 Explain`**: Delivers a 2-sentence simplified, jargon-free breakdown formatted with KaTeX math equations.
    - **`🦄 Analogy`**: Generates a memorable real-world analogy to anchor difficult conceptual terms in memory.
- **Right Column (Recall Sidebar):**
  - **Key Terms:** Tap-to-flip flashcards extracted from the lesson's key definitions.
  - **Q&A Practice:** Type your recall answer into the textarea, then click **Reveal & Compare** or **Grade with AI**.

---

### Concept Mind Maps
Visual summary flowcharts and concept trees for rapid high-yield revision:
- Explores high-level frameworks and chapter relationships.
- Fullscreen and Zoom controls for exploring complex diagrams.

---

### PYQ Vault (Past Papers & Solutions)
A curated archive of examination materials for the selected subject:
- **Exam Papers:** Official past year question papers.
- **Worked Solutions:** Step-by-step master solutions with marking scheme points.
- **DPPs & Slides:** Daily Practice Problem sets and doubt class slide decks.
- **Filter Pills:** Quickly filter by `All`, `Exam Papers`, `Solutions`, `DPP`, or `Class Slides`.
- **In-App Document Viewer:** Tapping **Read In App** opens the document in our canvas viewer. Tapping **Save Offline** caches the paper locally.

---

### Practice Lab & AI Answer Grader
A dedicated full-screen self-testing environment with three sub-tabs:
1. **Flashcards & Leitner Spaced-Repetition:** Full-page cards for active recall. Tap to flip between Term and Definition. Rate cards into **Box 1 (Hard · Daily)**, **Box 2 (Good · 3 Days)**, or **Box 3 (Mastered)**. Use the top filter pills to focus your practice strictly on terms you need to review.
2. **Quiz (MCQ) & Timed Mock Exam Mode:** Practice multi-choice questions with instant feedback and explanations, or test exam readiness in **Timed Mock Exam Mode** (15m Speed Drill, 30m Test, or 60m Board Simulation). Includes a live countdown timer and detailed post-exam scorecard showing accuracy, marks lost, and time taken.
3. **Automatic Revision Queue:** Any question missed during a quiz is automatically queued into your **Revision Queue** on the Dashboard. One tap on **"Practice Mistakes"** starts a targeted recovery quiz until every question is mastered.
4. **Q&A & Subjective Answer Grader:** Full-width self-assessment testing. Type your answers from memory and choose:
   - **Reveal & Compare:** Reveals model answer for manual self-comparison (100% offline).
   - **Grade with AI:** Senior board examiner AI grades your handwritten/typed draft against official marking schemes. Awards a score out of 4, tags key concepts captured vs missing terms, and provides a 1-sentence examiner pro-tip for full marks.

---

### Full-Text Search
Instant search across all lesson notes:
- Type any term to search across all chapters in the active subject.
- Results show matching lesson names and excerpts. Click any result to jump directly to that chapter.

---

### Manage
The administration and offline maintenance workspace with three views:

#### View 1: Content & Lessons Editor
- Create, edit, or delete subjects and lessons.
- **PDF Text Extractor:** Drag and drop a chapter PDF to extract raw text.
- **AI Auto-Build Lesson Package:** With one click, transforms extracted textbook text into structured Markdown notes (with bold terms that automatically become flashcards), 6–8 model Q&As, and 8–10 MCQs.
- Full Markdown editor with **Ctrl+S** shortcut for saving.

#### View 2: Offline Storage & Downloads Manager
- **Storage Gauge:** Displays total MB cached inside the app across all materials.
- **Official Textbooks:** Check download status of books, read directly in app, or delete offline cache to save space.
- **Lesson Packages:** Lists all cached lesson notes, Q&A, and MCQs with one-tap removal.
- **Past Year Papers:** Lists all offline PYQ documents with direct read and delete buttons.
- **Clear All:** Safely remove all cached offline files in a single click.

#### View 3: AI Engine & Models Configuration
- Choose your active AI provider: **NVIDIA NIM**, **Google Gemini**, **OpenAI**, **DeepSeek**, **Groq**, or **Custom/Local Ollama**.
- Pick a model or type a custom model ID.
- Enter your API Key (safely stored in the SQLite database on the server, masked in the UI).
- Built-in **Test Connection** button (`⚡ Test Connection`) to check model availability and round-trip latency in milliseconds.

---

### Guide
This documentation tab, rendered directly from `GUIDE.md` so updates are immediately available to every user.

---

## 3. High-Yield AI Study Engine

Study Hub's AI features are built with zero clutter, zero floating avatars, and single-click utility:

### Subjective Answer Grader
- **Evaluation Criteria:** Grades your answer out of 4 marks (or question weightage).
- **Keyword Auditing:** Identifies which essential concepts were stated and explicitly highlights missing technical terms (e.g., *ceteris paribus*, *diminishing marginal returns*).
- **Examiner Pro-Tip:** Provides the precise board-marking rule needed to convert a 3/4 score into a full 4/4 score.

### Notes Micro-Tutor
- **On-Demand:** Appears only when you select text in your lesson notes.
- **Explain Simply:** Breaks down complex academic jargon into 2 crystal-clear sentences.
- **Analogy:** Links abstract concepts to intuitive daily-life situations.

### 1-Click Lesson Ingestion (Auto-Builder)
- Converts raw chapter PDFs or pasted lecture notes into a fully realized Study Hub chapter in under 30 seconds.
- Automatically creates:
  1. Notes with bolded terms.
  2. Spaced repetition flashcards (auto-derived from bold terms).
  3. Structured Q&As with marking brackets.
  4. 10 interactive MCQs with right/wrong explanations.

### Configuring Google Gemini, NVIDIA NIM & Other Providers
You can configure your preferred AI provider in **Manage -> AI Models & Engine**:

1. **Google Gemini (Recommended for Free Tier):**
   - **Recommended Model:** `gemini-3.5-flash-lite` (or `gemini-flash-lite-latest`).
   - **Why Flash-Lite?**
     - Generous free tier quotas: **15 requests/min** and **1,500 requests/day** completely free.
     - Ultra-low latency (~1 second response time) perfect for text selection popovers.
     - 1 Million Token context window, easily processing entire 50-page chapters for the 1-Click Lesson Builder.
   - **Endpoint:** `https://generativelanguage.googleapis.com/v1beta/openai` (Pre-filled automatically).
   - **API Key:** Paste your key obtained from [Google AI Studio](https://aistudio.google.com/app/apikey).
2. **NVIDIA NIM:**
   - Pre-configured out of the box with `meta/llama-3.2-11b-vision-instruct`.
   - Runs on NVIDIA cloud GPUs with sub-second response times.
3. **OpenAI, DeepSeek & Groq:**
   - OpenAI: `gpt-4o-mini` or `gpt-4o`.
   - DeepSeek: `deepseek-chat` (V3) or `deepseek-reasoner` (R1).
   - Groq: `llama-3.3-70b-versatile` for near-instant LPU inference.
4. **Local / Private Ollama:**
   - Run completely offline by setting Base URL to `http://localhost:11434/v1` and selecting `llama3:latest` or `mistral:latest`.

---

## 4. Multi-Subject Architecture

Study Hub is completely modular and subject-agnostic. You can manage existing subjects or add brand new courses directly through the **Manage** page:

1. Click **Manage** in the top navigation bar.
2. In the **Subjects** panel, click **+** to add a new subject (e.g. `Accountancy`, `Physics`, `Mathematics`, `Business Studies`).
3. Fill in:
   - **Name:** The human-friendly display name (e.g., `Accountancy (Class 12)`).
   - **Key:** A unique identifier containing only letters, numbers, and underscores (e.g., `Accountancy_Class12`).
4. Select the newly created subject and click **+** in the **Lessons** panel to add chapters.
5. Drop matching PDFs, PYQ papers, and mind maps into `data/materials/<subject_key>/`.
6. All dropdown selectors across the app (Textbooks, Notes, Practice, PYQs) automatically adapt to the active subject.

---

## 5. In-App Offline Storage & Downloads

### How It Works
- Study Hub uses modern browser sandboxed storage (**Cache API** + **IndexedDB**).
- When you tap **"Save Book Offline"** or **"Save Offline"**, the file is downloaded directly into the app's internal cache.
- The app **never** kicks you out to a third-party application or dumps files in random device directories.
- All documents render right inside the app using our embedded canvas engine.

### Checking Offline Status
- **Textbook Page:** Shows **`✓ Saved Offline`** (green) or **`☁ Online`**.
- **PYQ Vault:** Shows a **`✓ Offline`** badge on cards saved to your device.
- **Manage Page:** The **Offline Storage & Downloads** subtab provides a complete breakdown of every cached item and total storage used.

---

## 6. Mobile Installation (iOS & Android)

### iOS (iPhone & iPad)
1. Open **`https://study.lumeza.in`** in **Safari**.
2. Tap the **Share** button (box with an upward arrow at the bottom of Safari).
3. Scroll down and tap **"Add to Home Screen"**.
4. Tap **Add**.
- *Experience:* Launches full-screen like a native iOS app with high-resolution app icons, offline caching, and no Safari address bar.

### Android
- **PWA Installation:** Open the site in Chrome and tap the **"Install App"** button in the header bar.
- **Native Signed Release APK:** Download the APK directly from **[https://study.lumeza.in/downloads/study-hub.apk](https://study.lumeza.in/downloads/study-hub.apk)** (or tap **"Get App"** in the top navigation).
  - Open the downloaded APK and follow the installation prompt.
  - The Android app provides a hardware-accelerated WebView shell with pull-to-refresh.

---

## 7. Content Formatting & Markdown Standards

### 1. Notes Formatting (`data/notes/`)
```markdown
# Chapter Title

## Section Heading

General explanatory text goes here. Highlight important concepts with bolding.

### Key Concepts & Definitions
* **Gross Domestic Product (GDP)**: The total monetary value of all final goods and services produced within a country's borders in a specific time period.
* **Inflation**: A sustained increase in the general price level of goods and services in an economy over time.

### Formulas & Mathematical Equations
Wrap inline formulas in `$ ... $` and display blocks in `$$ ... $$`:

$$ Y = C + I + G + (X - M) $$
```

### 2. Q&A Practice Formatting (`data/qa/`)
```markdown
## Q1. What is the fundamental problem of an economy?

**Answer:** The fundamental problem is the scarcity of productive resources relative to unlimited human wants, necessitating choices regarding allocation and distribution.
```

### 3. MCQ Quiz Formatting (`data/mcq/`)
```markdown
## Q1. Which institution in India regulates monetary policy?
A) Ministry of Finance
B) Reserve Bank of India (RBI)
C) NITI Aayog
D) Securities and Exchange Board of India (SEBI)

**Answer:** B

**Explanation:** The Reserve Bank of India controls monetary policy, liquidity, and interest rates.
```

---

## 8. Database, Backup & Administration

### SQLite Database
All application data (subjects, lessons, content, highlights, user progress, quiz scores) is stored in a single SQLite database:
```
data/study_hub.db
```

### How to Backup
To create a complete backup of all lessons, user highlights, and quiz scores:
```bash
cp /home/ubuntu/nios_study_materials/nios-study-hub/data/study_hub.db /backup/study_hub_$(date +%F).db
```

### Managing the Background Service
On the production server, Study Hub runs as a `systemd` service:
```bash
# Check service status
sudo systemctl status nios-study-hub

# Restart service
sudo systemctl restart nios-study-hub

# View server logs
journalctl -u nios-study-hub -f
```

---

*Study Hub — Built for high-efficiency, distraction-free study and exam preparation.*
