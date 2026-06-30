/**
 * NIOS Study Hub — Frontend Controller
 * Vanilla ES6. Handles SPA navigation, markdown + KaTeX rendering,
 * DOM-safe text highlighting, flashcards, Q&A recall tester, search,
 * and progress/state persistence via the backend API.
 */

(() => {
  'use strict';

  // ---------------------------------------------------------------
  // 0. API base — resolves correctly whether served by Express or
  //    opened directly as a local file:// document.
  // ---------------------------------------------------------------
  const API_BASE = window.location.protocol === 'file:' ? 'http://localhost:7000' : '';

  async function apiGet(path) {
    const res = await fetch(API_BASE + path);
    if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
    const ct = res.headers.get('content-type') || '';
    return ct.includes('application/json') ? res.json() : res.text();
  }

  async function apiPost(path, body) {
    const res = await fetch(API_BASE + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || `POST ${path} failed: ${res.status}`);
    }
    return res.json();
  }

  // ---------------------------------------------------------------
  // 1. App state
  // ---------------------------------------------------------------
  const state = {
    subjects: [],
    progress: null,
    currentSubjectKey: null,
    currentLesson: null,     // lesson object {number, name, noteFile, hasQA}
    currentNotesRaw: '',     // raw markdown for current lesson (for highlight matching)
    flashcards: [],
    flashcardIndex: 0
  };

  // Weightage blueprint is static reference data (NIOS board exam structure).
  const WEIGHTAGE_BLUEPRINT = [
    { module: 'Indian Economic Development', marks: 28 },
    { module: 'Money, Banking & Public Finance', marks: 22 },
    { module: 'Business Studies Fundamentals', marks: 20 },
    { module: 'Accountancy & Financial Statements', marks: 30 }
  ];

  // ---------------------------------------------------------------
  // 2. Bootstrapping
  // ---------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    bindTopNav();
    bindThemeSwitch();
    bindDashboardControls();
    bindReaderTabs();
    bindReaderControls();
    bindSelectionTooltip();
    bindSearch();
    bindImportModal();

    try {
      const [subjects, progress] = await Promise.all([
        apiGet('/api/subjects'),
        apiGet('/api/progress')
      ]);
      state.subjects = subjects;
      state.progress = normalizeProgress(progress);
    } catch (err) {
      console.error('Failed to load initial data', err);
      state.subjects = [];
      state.progress = normalizeProgress({});
    }

    renderWeightageBlueprint();
    renderDashboard();
    populateReaderSelectors();
    applySavedTheme();
  }

  function normalizeProgress(p) {
    return {
      completedLessons: p.completedLessons || {},
      examCommencementDate: p.examCommencementDate || null,
      dailyStudyGoals: Object.assign(
        { targetMinutes: 60, completedToday: 0, lastUpdated: null },
        p.dailyStudyGoals || {}
      ),
      annotations: p.annotations || {}
    };
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  async function saveProgress() {
    try {
      await apiPost('/api/progress', state.progress);
    } catch (err) {
      console.error('Failed to save progress', err);
    }
  }

  // ---------------------------------------------------------------
  // 3. Top navigation / theme switch
  // ---------------------------------------------------------------
  function bindTopNav() {
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.page));
    });
  }

  function navigateTo(pageName) {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.page === pageName));
    document.querySelectorAll('.page').forEach((p) => p.classList.toggle('active', p.id === `page-${pageName}`));
    if (pageName === 'dashboard') renderDashboard();
  }

  function bindThemeSwitch() {
    document.querySelectorAll('.theme-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.dataset.themeChoice;
        document.body.dataset.theme = theme;
        localStorage_safeSet('nios-theme', theme);
        document.querySelectorAll('.theme-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
  }

  function applySavedTheme() {
    const saved = localStorage_safeGet('nios-theme') || 'sepia';
    document.body.dataset.theme = saved;
    document.querySelectorAll('.theme-btn').forEach((b) => b.classList.toggle('active', b.dataset.themeChoice === saved));
  }

  // Artifacts/sandboxed contexts may not allow localStorage — fail gracefully.
  function localStorage_safeGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function localStorage_safeSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* no-op */ }
  }

  // ---------------------------------------------------------------
  // 4. Dashboard
  // ---------------------------------------------------------------
  function bindDashboardControls() {
    document.getElementById('goal-add-5').addEventListener('click', () => addStudyMinutes(5));
    document.getElementById('goal-add-15').addEventListener('click', () => addStudyMinutes(15));
    document.getElementById('goal-reset').addEventListener('click', () => {
      state.progress.dailyStudyGoals.completedToday = 0;
      state.progress.dailyStudyGoals.lastUpdated = todayStr();
      renderDashboard();
      saveProgress();
    });
    document.getElementById('goal-target-input').addEventListener('change', (e) => {
      const val = Math.max(5, parseInt(e.target.value, 10) || 60);
      state.progress.dailyStudyGoals.targetMinutes = val;
      renderDashboard();
      saveProgress();
    });
    document.getElementById('exam-date-input').addEventListener('change', (e) => {
      state.progress.examCommencementDate = e.target.value || null;
      renderDashboard();
      saveProgress();
    });
  }

  function addStudyMinutes(mins) {
    const goal = state.progress.dailyStudyGoals;
    // Reset the daily counter automatically if the date has rolled over.
    if (goal.lastUpdated !== todayStr()) {
      goal.completedToday = 0;
    }
    goal.completedToday += mins;
    goal.lastUpdated = todayStr();
    renderDashboard();
    saveProgress();
  }

  function renderDashboard() {
    if (!state.progress) return;
    const goal = state.progress.dailyStudyGoals;
    if (goal.lastUpdated !== todayStr()) {
      // Visually show 0 for a new day without mutating state until user acts.
    }
    const completedToday = goal.lastUpdated === todayStr() ? goal.completedToday : 0;
    const target = goal.targetMinutes || 60;
    const pct = Math.min(1, completedToday / target);

    document.getElementById('goal-minutes').textContent = completedToday;
    document.getElementById('goal-target').textContent = target;
    document.getElementById('goal-target-input').value = target;

    const circumference = 326.7; // 2 * PI * 52
    const fg = document.getElementById('goal-radial-fg');
    fg.style.strokeDashoffset = String(circumference * (1 - pct));

    // Exam countdown
    const examInput = document.getElementById('exam-date-input');
    const daysEl = document.getElementById('exam-days');
    if (state.progress.examCommencementDate) {
      examInput.value = state.progress.examCommencementDate;
      const target = new Date(state.progress.examCommencementDate + 'T00:00:00');
      const now = new Date();
      const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
      daysEl.textContent = diffDays >= 0 ? diffDays : 'Past';
    } else {
      daysEl.textContent = '--';
    }

    renderSubjectsGrid();
  }

  function renderSubjectsGrid() {
    const grid = document.getElementById('subjects-grid');
    grid.innerHTML = '';

    let totalLessons = 0;
    let totalCompleted = 0;

    state.subjects.forEach((subject) => {
      const completed = (state.progress.completedLessons[subject.key] || []);
      const lessonCount = subject.lessons.length;
      totalLessons += lessonCount;
      totalCompleted += completed.length;

      const pct = lessonCount ? Math.round((completed.length / lessonCount) * 100) : 0;

      const card = document.createElement('div');
      card.className = 'subject-card';
      card.innerHTML = `
        <h4>${escapeHtml(subject.name)}</h4>
        <div class="sub-progress-bar"><div class="sub-progress-fg" style="width:${pct}%"></div></div>
        <div class="sub-meta">
          <span>${completed.length}/${lessonCount} lessons</span>
          <span>${pct}%</span>
        </div>
      `;
      card.addEventListener('click', () => {
        state.currentSubjectKey = subject.key;
        navigateTo('reader');
        document.getElementById('reader-subject-select').value = subject.key;
        populateLessonSelector(subject.key);
        if (subject.lessons.length) {
          loadLesson(subject.key, subject.lessons[0].number);
        }
      });
      grid.appendChild(card);
    });

    const overallPct = totalLessons ? Math.round((totalCompleted / totalLessons) * 100) : 0;
    document.getElementById('overall-bar-fg').style.width = `${overallPct}%`;
    document.getElementById('overall-bar-label').textContent = `${overallPct}%`;
    document.getElementById('overall-bar-sub').textContent = `${totalCompleted} of ${totalLessons} lessons completed`;
  }

  // ---------------------------------------------------------------
  // 5. Reader: subject/lesson selectors
  // ---------------------------------------------------------------
  function populateReaderSelectors() {
    const subjectSelect = document.getElementById('reader-subject-select');
    subjectSelect.innerHTML = state.subjects
      .map((s) => `<option value="${escapeAttr(s.key)}">${escapeHtml(s.name)}</option>`)
      .join('');

    subjectSelect.addEventListener('change', () => {
      populateLessonSelector(subjectSelect.value);
      const subject = state.subjects.find((s) => s.key === subjectSelect.value);
      if (subject && subject.lessons.length) {
        loadLesson(subject.key, subject.lessons[0].number);
      }
    });

    if (state.subjects.length) {
      subjectSelect.value = state.subjects[0].key;
      populateLessonSelector(state.subjects[0].key);
    }
  }

  function populateLessonSelector(subjectKey) {
    const subject = state.subjects.find((s) => s.key === subjectKey);
    const lessonSelect = document.getElementById('reader-lesson-select');
    if (!subject) { lessonSelect.innerHTML = ''; return; }

    const completed = state.progress.completedLessons[subjectKey] || [];

    lessonSelect.innerHTML = subject.lessons
      .map((l) => `<option value="${l.number}">${completed.includes(l.number) ? '\u2713 ' : ''}Lesson ${l.number}: ${escapeHtml(l.name)}</option>`)
      .join('');

    lessonSelect.onchange = () => loadLesson(subjectKey, parseInt(lessonSelect.value, 10));
  }

  function bindReaderControls() {
    document.getElementById('mark-complete-btn').addEventListener('click', toggleLessonComplete);
  }

  // ---------------------------------------------------------------
  // 6. Loading + rendering a lesson
  // ---------------------------------------------------------------
  async function loadLesson(subjectKey, lessonNumber) {
    const subject = state.subjects.find((s) => s.key === subjectKey);
    if (!subject) return;
    const lesson = subject.lessons.find((l) => l.number === lessonNumber);
    if (!lesson) return;

    state.currentSubjectKey = subjectKey;
    state.currentLesson = lesson;

    document.getElementById('reader-lesson-title').textContent = `Lesson ${lesson.number}: ${lesson.name}`;
    document.getElementById('reader-subject-select').value = subjectKey;
    const lessonSelect = document.getElementById('reader-lesson-select');
    if (lessonSelect.value !== String(lessonNumber)) lessonSelect.value = lessonNumber;

    const viewer = document.getElementById('notes-viewer');
    viewer.innerHTML = '<p class="muted">Loading notes…</p>';

    try {
      const raw = await apiGet(`/api/notes/${encodeURIComponent(subjectKey)}/${encodeURIComponent(lesson.noteFile)}`);
      state.currentNotesRaw = raw;
      renderNotes(raw);
      renderToc();
      renderHighlights();
      renderFlashcards(raw);
      updateMarkCompleteButton();
    } catch (err) {
      viewer.innerHTML = `<p class="muted">Could not load notes for this lesson (${escapeHtml(err.message)}).</p>`;
      state.currentNotesRaw = '';
    }

    if (lesson.hasQA) {
      loadQA(subjectKey, lesson);
    } else {
      document.getElementById('qa-wrap').innerHTML = '<p class="muted small">No Q&amp;A available for this lesson.</p>';
    }
  }

  function renderNotes(rawMarkdown) {
    const viewer = document.getElementById('notes-viewer');
    const withMath = parseMathExpressions(rawMarkdown);
    const html = window.marked ? window.marked.parse(withMath) : withMath;
    viewer.innerHTML = html;
    // re-apply any saved highlights for this lesson
    applySavedHighlightsToDom();
  }

  // ---------------------------------------------------------------
  // 7. Math (KaTeX) rendering — intercept LaTeX before markdown parse
  // ---------------------------------------------------------------
  function parseMathExpressions(text) {
    if (!window.katex) return text;

    // 1. Block formulas: $$ ... $$
    text = text.replace(/\$\$([\s\S]+?)\$\$/g, (match, expression) => {
      try {
        return katex.renderToString(expression.trim(), { displayMode: true, throwOnError: false });
      } catch (e) {
        return match;
      }
    });

    // 2. Inline formulas: $ ... $ (single line, no internal $)
    text = text.replace(/\$([^\$\n]+)\$/g, (match, expression) => {
      try {
        return katex.renderToString(expression.trim(), { displayMode: false, throwOnError: false });
      } catch (e) {
        return match;
      }
    });

    return text;
  }

  // ---------------------------------------------------------------
  // 8. Table of contents
  // ---------------------------------------------------------------
  function renderToc() {
    const viewer = document.getElementById('notes-viewer');
    const headings = viewer.querySelectorAll('h1, h2');
    const tocList = document.getElementById('toc-list');
    tocList.innerHTML = '';

    headings.forEach((h, idx) => {
      const id = `toc-heading-${idx}`;
      h.id = id;
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${id}`;
      a.textContent = h.textContent;
      a.className = h.tagName === 'H2' ? 'toc-h2' : 'toc-h1';
      a.addEventListener('click', (e) => {
        e.preventDefault();
        h.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      li.appendChild(a);
      tocList.appendChild(li);
    });

    if (!headings.length) {
      tocList.innerHTML = '<li class="muted small">No headings found.</li>';
    }
  }

  // ---------------------------------------------------------------
  // 9. Weightage blueprint
  // ---------------------------------------------------------------
  function renderWeightageBlueprint() {
    const wrap = document.getElementById('weightage-blueprint');
    wrap.innerHTML = WEIGHTAGE_BLUEPRINT.map((row) => `
      <div class="weightage-row">
        <span>${escapeHtml(row.module)}</span>
        <span class="weightage-marks">${row.marks}</span>
      </div>
    `).join('');
  }

  // ---------------------------------------------------------------
  // 10. Mark lesson complete
  // ---------------------------------------------------------------
  function toggleLessonComplete() {
    if (!state.currentSubjectKey || !state.currentLesson) return;
    const key = state.currentSubjectKey;
    const num = state.currentLesson.number;
    if (!state.progress.completedLessons[key]) state.progress.completedLessons[key] = [];

    const arr = state.progress.completedLessons[key];
    const idx = arr.indexOf(num);
    if (idx === -1) {
      arr.push(num);
    } else {
      arr.splice(idx, 1);
    }

    updateMarkCompleteButton();
    populateLessonSelector(key);
    saveProgress();
  }

  function updateMarkCompleteButton() {
    const btn = document.getElementById('mark-complete-btn');
    if (!state.currentSubjectKey || !state.currentLesson) return;
    const completed = (state.progress.completedLessons[state.currentSubjectKey] || []).includes(state.currentLesson.number);
    btn.classList.toggle('completed', completed);
    btn.innerHTML = completed
      ? '<i class="fa-solid fa-circle-check"></i> Completed'
      : '<i class="fa-regular fa-circle-check"></i> Mark complete';
  }

  // ---------------------------------------------------------------
  // 11. Left/Right tab switching
  // ---------------------------------------------------------------
  function bindReaderTabs() {
    document.querySelectorAll('.left-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.left-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.left-tab-panel').forEach((p) => p.classList.toggle('active', p.id === `left-panel-${btn.dataset.leftTab}`));
      });
    });
    document.querySelectorAll('.right-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.right-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.right-tab-panel').forEach((p) => p.classList.toggle('active', p.id === `right-panel-${btn.dataset.rightTab}`));
      });
    });
  }

  // ---------------------------------------------------------------
  // 12. Selection tooltip + DOM-safe recursive highlighting
  // ---------------------------------------------------------------
  let pendingSelectionText = '';

  function bindSelectionTooltip() {
    const viewer = document.getElementById('notes-viewer');
    const tooltip = document.getElementById('selection-tooltip');

    document.addEventListener('mouseup', (e) => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';

      if (!text || !viewer.contains(sel.anchorNode)) {
        tooltip.style.display = 'none';
        return;
      }

      pendingSelectionText = text;
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const containerRect = document.body.getBoundingClientRect();

      tooltip.style.display = 'flex';
      tooltip.style.top = `${rect.top - containerRect.top - 38}px`;
      tooltip.style.left = `${rect.left - containerRect.left + rect.width / 2 - 60}px`;
    });

    document.addEventListener('mousedown', (e) => {
      if (!tooltip.contains(e.target)) {
        tooltip.style.display = 'none';
      }
    });

    tooltip.querySelectorAll('.swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        const color = btn.dataset.color;
        if (color === 'clear') {
          removeHighlightForSelection();
        } else if (pendingSelectionText) {
          addHighlight(pendingSelectionText, color);
        }
        tooltip.style.display = 'none';
        window.getSelection().removeAllRanges();
      });
    });
  }

  function addHighlight(text, color) {
    if (!state.currentSubjectKey || !state.currentLesson) return;
    const subjKey = state.currentSubjectKey;
    const lessonNum = String(state.currentLesson.number);

    if (!state.progress.annotations[subjKey]) state.progress.annotations[subjKey] = {};
    if (!state.progress.annotations[subjKey][lessonNum]) state.progress.annotations[subjKey][lessonNum] = [];

    state.progress.annotations[subjKey][lessonNum].push({ text, color });
    applyHighlightToDom(text, color);
    renderHighlights();
    saveProgress();
  }

  function removeHighlightForSelection() {
    if (!pendingSelectionText) return;
    removeHighlightByText(pendingSelectionText);
  }

  function removeHighlightByText(text) {
    if (!state.currentSubjectKey || !state.currentLesson) return;
    const subjKey = state.currentSubjectKey;
    const lessonNum = String(state.currentLesson.number);
    const list = (state.progress.annotations[subjKey] || {})[lessonNum] || [];
    const idx = list.findIndex((a) => a.text === text);
    if (idx !== -1) list.splice(idx, 1);

    // Re-render notes from scratch and re-apply remaining highlights
    // (simplest reliable way to "unwrap" a <mark>).
    renderNotes(state.currentNotesRaw);
    renderToc();
    renderHighlights();
    saveProgress();
  }

  function applySavedHighlightsToDom() {
    if (!state.currentSubjectKey || !state.currentLesson) return;
    const subjKey = state.currentSubjectKey;
    const lessonNum = String(state.currentLesson.number);
    const list = (state.progress.annotations[subjKey] || {})[lessonNum] || [];
    list.forEach((a) => applyHighlightToDom(a.text, a.color));
  }

  /**
   * DOM-safe recursive text highlighting.
   * Walks text nodes under the notes viewer and wraps the first
   * matching occurrence of `text` in a <mark>, without touching
   * markup (so KaTeX spans / existing <mark> tags survive intact).
   */
  function applyHighlightToDom(text, color) {
    const viewer = document.getElementById('notes-viewer');
    if (!text) return;

    const walker = document.createTreeWalker(viewer, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parentTag = node.parentNode && node.parentNode.nodeName;
        if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'MARK') {
          return NodeFilter.FILTER_REJECT;
        }
        // Skip KaTeX-rendered math nodes entirely.
        if (node.parentNode && node.parentNode.closest && node.parentNode.closest('.katex')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    let node;
    while ((node = walker.nextNode())) {
      const idx = node.nodeValue.indexOf(text);
      if (idx === -1) continue;

      const range = document.createRange();
      range.setStart(node, idx);
      range.setEnd(node, idx + text.length);

      const mark = document.createElement('mark');
      mark.className = `user-highlight ${color}`;
      try {
        range.surroundContents(mark);
      } catch (e) {
        // Range spans multiple nodes unexpectedly — skip rather than corrupt DOM.
        continue;
      }
      return; // only wrap first occurrence per call
    }
  }

  function renderHighlights() {
    const list = document.getElementById('highlights-list');
    const empty = document.getElementById('highlights-empty');
    list.innerHTML = '';

    if (!state.currentSubjectKey || !state.currentLesson) {
      empty.style.display = 'block';
      return;
    }

    const subjKey = state.currentSubjectKey;
    const lessonNum = String(state.currentLesson.number);
    const items = (state.progress.annotations[subjKey] || {})[lessonNum] || [];

    if (!items.length) {
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';

    items.forEach((item) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span class="hl-swatch" style="background:var(--highlight-${escapeAttr(item.color)})"></span>
        <span class="hl-text">${escapeHtml(item.text)}</span>
        <button class="hl-delete" title="Remove"><i class="fa-solid fa-xmark"></i></button>
      `;
      li.querySelector('.hl-delete').addEventListener('click', () => removeHighlightByText(item.text));
      list.appendChild(li);
    });
  }

  // ---------------------------------------------------------------
  // 13. Flashcards (Key Terms) — derived from **bold** terms in notes
  // ---------------------------------------------------------------
  function renderFlashcards(rawMarkdown) {
    // Extract **Term**: definition-ish patterns, falling back to bare bold terms.
    const termRegex = /\*\*([^*\n]{2,60})\*\*(?:\s*[:\u2014-]\s*([^\n]{0,260}))?/g;
    const seen = new Set();
    const cards = [];
    let match;
    while ((match = termRegex.exec(rawMarkdown))) {
      const term = match[1].trim();
      const def = (match[2] || '').trim();
      if (seen.has(term.toLowerCase())) continue;
      seen.add(term.toLowerCase());
      cards.push({ term, def: def || 'No inline definition found in notes — use this as a recall cue.' });
    }

    state.flashcards = cards;
    state.flashcardIndex = 0;
    renderFlashcardNav();
    renderCurrentFlashcard();
  }

  function renderCurrentFlashcard() {
    const wrap = document.getElementById('flashcard-wrap');
    if (!state.flashcards.length) {
      wrap.innerHTML = '<p class="muted small">No key terms detected for this lesson yet. Bold terms (<code>**term**</code>) found in notes will appear here as flashcards.</p>';
      return;
    }
    const card = state.flashcards[state.flashcardIndex];
    wrap.innerHTML = `
      <div class="flashcard-inner">
        <div class="flashcard" id="flashcard-face">
          <span id="flashcard-text">${escapeHtml(card.term)}</span>
          <span class="fc-hint">Tap to flip</span>
        </div>
      </div>
    `;
    let flipped = false;
    document.getElementById('flashcard-face').addEventListener('click', function () {
      flipped = !flipped;
      document.getElementById('flashcard-text').textContent = flipped ? card.def : card.term;
    });
  }

  function renderFlashcardNav() {
    const nav = document.getElementById('flashcard-nav');
    const counter = document.getElementById('flashcard-counter');
    if (!state.flashcards.length) {
      nav.style.display = 'none';
      return;
    }
    nav.style.display = 'flex';
    counter.textContent = `${state.flashcardIndex + 1} / ${state.flashcards.length}`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('flashcard-prev').addEventListener('click', () => {
      if (!state.flashcards.length) return;
      state.flashcardIndex = (state.flashcardIndex - 1 + state.flashcards.length) % state.flashcards.length;
      renderCurrentFlashcard();
      renderFlashcardNav();
    });
    document.getElementById('flashcard-next').addEventListener('click', () => {
      if (!state.flashcards.length) return;
      state.flashcardIndex = (state.flashcardIndex + 1) % state.flashcards.length;
      renderCurrentFlashcard();
      renderFlashcardNav();
    });
  });

  // ---------------------------------------------------------------
  // 14. Q&A — Write-to-Compare active recall tester
  // ---------------------------------------------------------------
  async function loadQA(subjectKey, lesson) {
    const wrap = document.getElementById('qa-wrap');
    wrap.innerHTML = '<p class="muted small">Loading questions…</p>';

    const qaFilename = lesson.noteFile.replace(/Notes\.md$/i, 'QA.md').replace(/_Notes\.md$/i, '_QA.md');
    try {
      const raw = await apiGet(`/api/qa/${encodeURIComponent(subjectKey)}/${encodeURIComponent(qaFilename)}`);
      renderQA(raw);
    } catch (err) {
      wrap.innerHTML = '<p class="muted small">No Q&amp;A available for this lesson.</p>';
    }
  }

  function renderQA(rawMarkdown) {
    const wrap = document.getElementById('qa-wrap');
    wrap.innerHTML = '';

    const pairs = parseQAMarkdown(rawMarkdown);
    if (!pairs.length) {
      wrap.innerHTML = '<p class="muted small">No questions found in this Q&amp;A file.</p>';
      return;
    }

    pairs.forEach((pair, idx) => {
      const item = document.createElement('div');
      item.className = 'qa-item';
      item.innerHTML = `
        <div class="qa-question">Q${idx + 1}. ${escapeHtml(pair.question)}</div>
        <textarea class="recall-draft-input" placeholder="Write your answer from memory before revealing..."></textarea>
        <button class="reveal-btn">Reveal &amp; Compare</button>
        <div class="qa-compare" style="display:none;">
          <div class="qa-compare-col">
            <h5>Your draft</h5>
            <div class="qa-draft-display"></div>
          </div>
          <div class="qa-compare-col">
            <h5>Model answer</h5>
            <div class="qa-model-display">${escapeHtml(pair.answer)}</div>
          </div>
        </div>
      `;

      const textarea = item.querySelector('.recall-draft-input');
      const revealBtn = item.querySelector('.reveal-btn');
      const compareBlock = item.querySelector('.qa-compare');
      const draftDisplay = item.querySelector('.qa-draft-display');

      revealBtn.addEventListener('click', () => {
        draftDisplay.textContent = textarea.value.trim() || '(left blank)';
        textarea.style.display = 'none';
        revealBtn.style.display = 'none';
        compareBlock.style.display = 'grid';
      });

      wrap.appendChild(item);
    });
  }

  function parseQAMarkdown(raw) {
    // Expected format: "## Q1. <question>" followed by "**Answer:** <answer>"
    const pairs = [];
    const blocks = raw.split(/\n(?=##\s)/g);
    blocks.forEach((block) => {
      const qMatch = block.match(/^##\s*Q?\d*\.?\s*(.+)/);
      if (!qMatch) return;
      const aMatch = block.match(/\*\*Answer:?\*\*\s*([\s\S]+)/i);
      const question = qMatch[1].trim();
      const answer = aMatch ? aMatch[1].trim().replace(/\n+/g, ' ') : '(No answer text found)';
      pairs.push({ question, answer });
    });
    return pairs;
  }

  // ---------------------------------------------------------------
  // 15. Search
  // ---------------------------------------------------------------
  function bindSearch() {
    const input = document.getElementById('search-input');
    let debounceTimer = null;
    input.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => runSearch(input.value.trim()), 300);
    });
  }

  async function runSearch(query) {
    const status = document.getElementById('search-status');
    const resultsEl = document.getElementById('search-results');

    if (!query) {
      status.textContent = '';
      resultsEl.innerHTML = '';
      return;
    }

    status.textContent = 'Searching…';
    try {
      const data = await apiGet(`/api/search?q=${encodeURIComponent(query)}`);
      status.textContent = `${data.results.length} match${data.results.length === 1 ? '' : 'es'} for "${query}"`;
      resultsEl.innerHTML = data.results.map((r) => {
        const subject = state.subjects.find((s) => s.key === r.subjectKey);
        const subjectName = subject ? subject.name : r.subjectKey;
        const highlighted = highlightTerm(escapeHtml(r.preview), query);
        return `
          <li data-subject-key="${escapeAttr(r.subjectKey)}" data-filename="${escapeAttr(r.filename)}">
            <div class="sr-meta">${escapeHtml(subjectName)} &middot; ${escapeHtml(r.filename)} &middot; line ${r.line}</div>
            <div class="sr-preview">${highlighted}</div>
          </li>
        `;
      }).join('');

      resultsEl.querySelectorAll('li').forEach((li) => {
        li.addEventListener('click', () => jumpToSearchResult(li.dataset.subjectKey, li.dataset.filename));
      });
    } catch (err) {
      status.textContent = 'Search failed.';
      resultsEl.innerHTML = '';
    }
  }

  function highlightTerm(text, term) {
    const safeTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text.replace(new RegExp(`(${safeTerm})`, 'ig'), '<mark>$1</mark>');
  }

  function jumpToSearchResult(subjectKey, filename) {
    const subject = state.subjects.find((s) => s.key === subjectKey);
    if (!subject) return;
    const lesson = subject.lessons.find((l) => l.noteFile === filename);
    if (!lesson) return;

    navigateTo('reader');
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.page === 'reader'));
    document.getElementById('reader-subject-select').value = subjectKey;
    populateLessonSelector(subjectKey);
    loadLesson(subjectKey, lesson.number);
  }

  // ---------------------------------------------------------------
  // 16. Import modal
  // ---------------------------------------------------------------
  function bindImportModal() {
    const fab = document.getElementById('import-fab');
    const modal = document.getElementById('import-modal');
    const cancelBtn = document.getElementById('import-cancel');
    const submitBtn = document.getElementById('import-submit');
    const statusEl = document.getElementById('import-status');

    fab.addEventListener('click', () => { modal.style.display = 'flex'; statusEl.textContent = ''; });
    cancelBtn.addEventListener('click', () => { modal.style.display = 'none'; });
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });

    submitBtn.addEventListener('click', async () => {
      const subjectKey = document.getElementById('import-subject-key').value.trim();
      const type = document.getElementById('import-type').value;
      const filename = document.getElementById('import-filename').value.trim();
      const content = document.getElementById('import-content').value;

      if (!subjectKey || !filename || !content) {
        statusEl.textContent = 'Please fill in all fields.';
        return;
      }

      statusEl.textContent = 'Importing…';
      try {
        await apiPost('/api/import', { subjectKey, type, filename, content });
        statusEl.textContent = 'Imported successfully. Add this lesson to data/subjects.json to see it in the reader.';
      } catch (err) {
        statusEl.textContent = `Import failed: ${err.message}`;
      }
    });
  }

  // ---------------------------------------------------------------
  // 17. Utilities
  // ---------------------------------------------------------------
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

})();
