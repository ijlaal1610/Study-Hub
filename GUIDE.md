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
   - [Notes Reader](#notes-reader)
   - [Concept Mind Maps](#concept-mind-maps)
   - [PYQ Vault (Past Papers & Solutions)](#pyq-vault-past-papers--solutions)
   - [Practice Lab (Flashcards, MCQ Quiz, Q&A)](#practice-lab)
   - [Full-Text Search](#full-text-search)
   - [Manage (Content Editor & Offline Storage)](#manage)
   - [Guide](#guide)
3. [Multi-Subject Architecture](#3-multi-subject-architecture)
4. [In-App Offline Storage & Downloads](#4-in-app-offline-storage--downloads)
5. [Mobile Installation (iOS & Android)](#5-mobile-installation-ios--android)
6. [Content Formatting & Markdown Standards](#6-content-formatting--markdown-standards)
7. [Database, Backup & Administration](#7-database-backup--administration)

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

### Notes Reader
A 3-column study desk layout:
- **Left Column:**
  - **Contents Tab:** Interactive Table of Contents generated from `#` and `##` headings.
  - **Highlights Log:** Review all highlighted passages from the lesson with one-tap jump and delete controls.
  - **Blueprint Tab:** Exam blueprint showing marks weightage breakdown.
- **Middle Column:**
  - Formatted revision notes with paper margin rule styling.
  - **KaTeX Math Engine:** Renders mathematical formulas and scientific notation locally with precision.
  - **Interactive Highlighting:** Select any text to highlight in **Yellow**, **Green**, or **Pink**. Highlights are saved automatically and reappear whenever you return to the lesson.
- **Right Column (Recall Sidebar):**
  - **Key Terms:** Tap-to-flip flashcards extracted from the lesson's key definitions.
  - **Q&A Practice:** Type your recall answer into the textarea, then click **Reveal & Compare** to check against the model answer.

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

### Practice Lab
A dedicated full-screen self-testing environment with three sub-tabs:
1. **Flashcards:** Full-page cards for active recall. Tap to flip between Term and Definition. Use Previous/Next buttons or keyboard arrows to review.
2. **Quiz (MCQ):** Practice multi-choice questions one by one. Instant feedback with correct answer highlights and detailed explanations. Tracks best score per lesson.
3. **Q&A:** Full-width self-assessment testing. Type your answers from memory and compare with model answers.

---

### Full-Text Search
Instant search across all lesson notes:
- Type any term to search across all chapters in the active subject.
- Results show matching lesson names and excerpts. Click any result to jump directly to that chapter.

---

### Manage
The administration and offline maintenance workspace with two views:

#### View 1: Content & Lessons Editor
- Create, edit, or delete subjects and lessons.
- **PDF Text Extractor:** Drag and drop a chapter PDF to extract raw text and paste it directly into Notes, Q&A, or MCQ editors.
- Full Markdown editor with **Ctrl+S** shortcut for saving.

#### View 2: Offline Storage & Downloads Manager
- **Storage Gauge:** Displays total MB cached inside the app across all materials.
- **Official Textbooks:** Check download status of books, read directly in app, or delete offline cache to save space.
- **Lesson Packages:** Lists all cached lesson notes, Q&A, and MCQs with one-tap removal.
- **Past Year Papers:** Lists all offline PYQ documents with direct read and delete buttons.
- **Clear All:** Safely remove all cached offline files in a single click.

---

### Guide
This documentation tab, rendered directly from `GUIDE.md` so updates are immediately available to every user.

---

## 3. Multi-Subject Architecture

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

## 4. In-App Offline Storage & Downloads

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

## 5. Mobile Installation (iOS & Android)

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

## 6. Content Formatting & Markdown Standards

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

## 7. Database, Backup & Administration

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
