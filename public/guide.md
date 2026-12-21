# 📘 NIOS Class 12 Study Hub & Revision Portal

Welcome to your offline-first, premium **Study Hub & Exam Revision Portal**! This app is designed to help you organize notes, take quizzes, run flashcard sessions, and study with a Pomodoro focus timer.

---

## 📂 System Directory Mapping
The portal runs on a local Node.js Express server that directly scans your computer's folders to load materials. Your directories are structured as follows:

- 💻 **Study Portal Codebase**: [nios-study-hub](file:///C:/Users/Sumair/nios-study-hub)
- 📊 **Economics (29 Lessons)**: [Economics_NIOS_Class_12](file:///C:/Users/Sumair/Economics_NIOS_Class_12)
  - 📝 Notes: [Notes](file:///C:/Users/Sumair/Economics_NIOS_Class_12/Notes)
  - ❓ Q&A Banks: [Extended_QA](file:///C:/Users/Sumair/Economics_NIOS_Class_12/Extended_QA)
- 💼 **Business Studies**: [Business_Studies_NIOS_Class_12](file:///C:/Users/Sumair/Business_Studies_NIOS_Class_12)
- 🧮 **Accountancy**: [Accountancy_NIOS_Class_12](file:///C:/Users/Sumair/Accountancy_NIOS_Class_12)
- ⌨️ **Data Entry Operations**: [Data_Entry_Operations_NIOS_Class_12](file:///C:/Users/Sumair/Data_Entry_Operations_NIOS_Class_12)
- 🇬🇧 **English**: [English_NIOS_Class_12](file:///C:/Users/Sumair/English_NIOS_Class_12)

---

## ⚡ How to Start the Study Portal
The Node.js Express server runs in the background. It is running on:
👉 **[http://localhost:7000](http://localhost:7000)**

To run it yourself in the future:
1. Open PowerShell or Terminal.
2. Run the command:
   ```pwsh
   node C:\Users\Sumair\nios-study-hub\server.js
   ```
3. Open your browser and navigate to `http://localhost:7000`.

---

## 📋 Markdown Structure Specification (AI Prompts)
Copy-paste these exact instructions and feed them to the other AI models when asking them to write notes or Q&As from your book PDFs. This ensures the files parse perfectly into flashcards and quizzes.

### 📝 Prompt for generating Study Notes:
```text
Please generate comprehensive study notes for NIOS Class 12 Chapter XX.
Output the result in standard Markdown format matching this exact layout:

# Lesson XX: [Lesson Title]
**[Module Description/Name]**

---

## 1. Introduction
[Introduction text...]

## 2. Core Concepts & Explanations
### A. [Topic A]
- **[Concept Name]**: [Concept details...]

## 3. Definitions
Include a vocabulary/definitions list. You MUST format it exactly like this for the flashcard generator to parse it:
* **[Term 1]**: [Clear, concise definition here.]
* **[Term 2]**: [Clear, concise definition here.]

## 4. Formulas & Mathematical Relations
(If math exists, use LaTeX formatting):
$$\text{Formula Name} = \frac{\text{Numerator}}{\text{Denominator}}$$
Use inline math like $\text{Income}$ inside paragraphs.
```

### ❓ Prompt for generating Q&A Banks:
```text
Please generate a question bank for NIOS Class 12 Chapter XX.
Output the result in standard Markdown format matching this exact layout:

# Lesson XX: [Lesson Title] — Q&A Bank

---

## Part A: Multiple Choice Questions (MCQs)
For MCQs, you MUST use this exact formatting:

### Q1. [Question text here...]
A. [Choice A]
B. [Choice B]
C. [Choice C]
D. [Choice D]

**Answer:** [Letter, e.g., A]
**Explanation:** [Step-by-step reasoning details...]

### Q2. [Next Question...]
...

---

## Part B: Short/Long Answer Questions
For written questions, you MUST use this exact formatting:

### Q3. [Question text here...]
**Answer:**
[Detailed model answer paragraph, list points, or explanations...]

### Q4. [Next Question...]
...
```

---

## 🚀 Key Portal Features

### 1. 📊 Interactive Dashboard
- Tracks your overall syllabus revision percentage.
- **Exam Countdown**: Displays days remaining. Click the countdown timer in the header to configure the date.
- **Daily Study Goals**: Track minutes studied today against your daily target (e.g. 120 minutes).

### 2. 📖 Rich Notes Reader (LaTeX Support)
- View notes with a clean layout.
- Features a **Dynamic Table of Contents (TOC)** sidebar that automatically extracts your notes' headings.
- Includes built-in support for Math equations and formulas (using **KaTeX** library rendering).

### 3. ❓ Active Recall Quiz Center
- **MCQs**: Click options, check correctness, and view explanations.
- **Short Answer Questions**: Compare your response and self-grade yourself (*"Completely Missed"*, *"Partially Recalled"*, or *"Mastered"*).

### 4. 🗂️ Vocab Flashcards (Leitner System)
- Automatically scans the "Definitions" and bold lists from your notes files to generate interactive flipping cards.

### 5. 🧠 Focus Study Space (Zen Mode)
- Built-in **Pomodoro Timer** (25m study / 5m break / 15m break).
- **Focus Soundscapes**: Synthesized cozy rain, waves, forest, and white noise loops playing directly offline.
- **Quick Notepad**: Take quick scratchpad notes, auto-saving to local storage.

### 6. 🔍 Global Search Engine
- Search keywords across every lesson and subject notes instantly. Highlights occurrences with matching lines. Click to open that chapter!

### 7. 📥 Import Notes
- Paste or import new AI-generated notes/Q&A sheets directly. It writes them directly to your local subject folder on disk.
