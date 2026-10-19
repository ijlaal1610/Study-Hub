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

  const CACHE_DB_NAME = 'study-hub-offline-cache';
  const CACHE_DB_VERSION = 1;
  const CACHE_STORE_NAME = 'lessonContent';

  let cacheDbPromise = null;
  function openOfflineCacheDb() {
    if (cacheDbPromise) return cacheDbPromise;
    cacheDbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB is not supported in this browser'));
      const req = window.indexedDB.open(CACHE_DB_NAME, CACHE_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(CACHE_STORE_NAME)) {
          const store = db.createObjectStore(CACHE_STORE_NAME, { keyPath: 'id' });
          store.createIndex('byLesson', 'lessonId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).catch((err) => {
      console.warn('[offline cache] IndexedDB unavailable:', err && err.message);
      cacheDbPromise = null;
      return null;
    });
    return cacheDbPromise;
  }

  function lessonCacheId(subjectKey, lessonNumber, type) {
    return `${subjectKey}:${lessonNumber}:${type}`;
  }

  async function cachePut(subjectKey, lessonNumber, type, content) {
    const db = await openOfflineCacheDb();
    if (!db) return;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CACHE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(CACHE_STORE_NAME);
      const req = store.put({
        id: lessonCacheId(subjectKey, lessonNumber, type),
        subjectKey,
        lessonId: `${subjectKey}:${lessonNumber}`,
        lessonNumber,
        type,
        content,
        updatedAt: new Date().toISOString()
      });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async function cacheGet(subjectKey, lessonNumber, type) {
    const db = await openOfflineCacheDb();
    if (!db) return null;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CACHE_STORE_NAME, 'readonly');
      const store = tx.objectStore(CACHE_STORE_NAME);
      const req = store.get(lessonCacheId(subjectKey, lessonNumber, type));
      req.onsuccess = () => resolve(req.result ? req.result.content : null);
      req.onerror = () => reject(req.error);
    }).catch(() => null);
  }

  async function getCachedContentInfo(subjectKey, lessonNumber) {
    const has = { notes: false, qa: false, mcq: false };
    const db = await openOfflineCacheDb();
    if (!db) return has;
    for (const type of ['notes', 'qa', 'mcq']) {
      has[type] = !!(await cacheGet(subjectKey, lessonNumber, type));
    }
    return has;
  }

  async function getLessonContent(type, subjectKey, lesson, options = {}) {
    const { cacheFirst = false, cacheIfFetched = true } = options;
    const filename = type === 'notes'
      ? lesson.noteFile
      : lesson.noteFile.replace(/_Notes\.md$/i, `_${type.toUpperCase()}.md`).replace(/Notes\.md$/i, `${type.toUpperCase()}.md`);

    const cached = await cacheGet(subjectKey, lesson.number, type);
    if (cacheFirst && cached !== null) {
      return cached;
    }

    const url = `/api/${type}/${encodeURIComponent(subjectKey)}/${encodeURIComponent(filename)}`;
    if (!navigator.onLine && cached !== null) {
      return cached;
    }
    if (!navigator.onLine) {
      throw new Error('Offline and content is not cached');
    }

    try {
      const raw = await apiGet(url);
      if (cacheIfFetched && typeof raw === 'string' && raw.trim()) {
        await cachePut(subjectKey, lesson.number, type, raw);
      }
      return raw;
    } catch (err) {
      if (cached !== null) return cached;
      throw err;
    }
  }

  async function updateDownloadButtonState() {
    const btn = document.getElementById('download-lesson-btn');
    const status = document.getElementById('download-status');
    if (!btn || !status) return;

    if (!state.currentSubjectKey || !state.currentLesson) {
      btn.disabled = true;
      status.textContent = navigator.onLine ? 'Select a lesson to download' : 'Offline — select a cached lesson';
      return;
    }

    const cacheInfo = await getCachedContentInfo(state.currentSubjectKey, state.currentLesson.number);
    const hasAny = cacheInfo.notes || cacheInfo.qa || cacheInfo.mcq;
    const canDownload = navigator.onLine;
    btn.disabled = !canDownload;
    btn.innerHTML = hasAny
      ? '<i class="fa-solid fa-sync"></i> Update cache'
      : '<i class="fa-solid fa-download"></i> Download';
    status.textContent = canDownload
      ? hasAny
        ? 'Offline content available for this lesson'
        : 'Not downloaded for offline use'
      : hasAny
        ? 'Offline content available for this lesson'
        : 'Offline — lesson not cached';
  }

  async function downloadCurrentLesson() {
    if (!state.currentSubjectKey || !state.currentLesson) return;
    const status = document.getElementById('download-status');
    const btn = document.getElementById('download-lesson-btn');
    if (!status || !btn) return;

    try {
      btn.disabled = true;
      status.textContent = 'Downloading offline content…';

      const subjectKey = state.currentSubjectKey;
      const lesson = state.currentLesson;
      const notes = await apiGet(`/api/notes/${encodeURIComponent(subjectKey)}/${encodeURIComponent(lesson.noteFile)}`);
      await cachePut(subjectKey, lesson.number, 'notes', notes);

      for (const type of ['qa', 'mcq']) {
        try {
          const filename = lesson.noteFile.replace(/_Notes\.md$/i, `_${type.toUpperCase()}.md`).replace(/Notes\.md$/i, `${type.toUpperCase()}.md`);
          const raw = await apiGet(`/api/${type}/${encodeURIComponent(subjectKey)}/${encodeURIComponent(filename)}`);
          if (typeof raw === 'string' && raw.trim()) {
            await cachePut(subjectKey, lesson.number, type, raw);
          }
        } catch (err) {
          // Not all lessons contain QA or MCQ; ignore fetch failures for these.
        }
      }

      status.textContent = 'Lesson cached for offline use';
    } catch (err) {
      status.textContent = `Download failed: ${err.message}`;
    } finally {
      updateDownloadButtonState();
    }
  }

  async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    try {
      await navigator.serviceWorker.register('/sw.js');
      console.log('Service worker registered');
    } catch (err) {
      console.warn('Service worker registration failed:', err);
    }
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
    flashcardIndex: 0,

    // Practice page
    practiceSubjectKey: null,
    practiceLesson: null,
    practiceFlashcards: [],
    practiceFlashcardIndex: 0,
    quiz: {
      questions: [],
      index: 0,
      score: 0,
      review: []   // { question, picked, correct, isRight }
    }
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
    bindManage();
    bindPractice();

    window.addEventListener('online', updateDownloadButtonState);
    window.addEventListener('offline', updateDownloadButtonState);
    registerServiceWorker();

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
    populatePracticeSelectors();
    applySavedTheme();
    updateDownloadButtonState();
  }

  function normalizeProgress(p) {
    return {
      completedLessons: p.completedLessons || {},
      examCommencementDate: p.examCommencementDate || null,
      dailyStudyGoals: Object.assign(
        { targetMinutes: 60, completedToday: 0, lastUpdated: null },
        p.dailyStudyGoals || {}
      ),
      annotations: p.annotations || {},
      quizScores: p.quizScores || {}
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
    document.querySelectorAll('.page').forEach((p) => {
      const isActive = p.id === `page-${pageName}`;
      p.classList.toggle('active', isActive);
      if (isActive) p.scrollTop = 0;
    });
    if (pageName === 'dashboard') renderDashboard();
    if (pageName === 'textbook') loadTextbookPage();
    if (pageName === 'mindmaps') loadMindMapsPage();
    if (pageName === 'pyqs') loadPyqsPage();
    if (pageName === 'manage') loadManagePage();
    if (pageName === 'guide') loadGuidePage();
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
    const downloadBtn = document.getElementById('download-lesson-btn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', downloadCurrentLesson);
    }
    const tbBtn = document.getElementById('reader-open-textbook-btn');
    if (tbBtn) {
      tbBtn.addEventListener('click', () => {
        const num = state.currentLesson ? state.currentLesson.number : 1;
        navigateTo('textbook');
        loadTextbookPage(num);
      });
    }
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
      const raw = await getLessonContent('notes', subjectKey, lesson, { cacheFirst: true });
      state.currentNotesRaw = raw;
      renderNotes(raw);
      renderToc();
      renderHighlights();
      renderFlashcards(raw);
      updateMarkCompleteButton();
      updateDownloadButtonState();
      setReaderMobilePanel('middle'); // always land on notes after loading
    } catch (err) {
      viewer.innerHTML = `<p class="muted">Could not load notes for this lesson (${escapeHtml(err.message)}).</p>`;
      state.currentNotesRaw = '';
      updateDownloadButtonState();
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

    // Mobile bottom tab bar — switch which column is visible
    document.querySelectorAll('.rmn-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.show; // 'left' | 'middle' | 'right'
        document.querySelectorAll('.rmn-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.reader-col').forEach((col) => {
          const matches =
            (target === 'left'   && col.classList.contains('reader-left'))   ||
            (target === 'middle' && col.classList.contains('reader-middle'))  ||
            (target === 'right'  && col.classList.contains('reader-right'));
          col.classList.toggle('mobile-active', matches);
        });
      });
    });
    // Default active on mobile: middle (notes)
    setReaderMobilePanel('middle');
  }

  function setReaderMobilePanel(panel) {
    document.querySelectorAll('.reader-col').forEach((col) => {
      const matches =
        (panel === 'left'   && col.classList.contains('reader-left'))   ||
        (panel === 'middle' && col.classList.contains('reader-middle'))  ||
        (panel === 'right'  && col.classList.contains('reader-right'));
      col.classList.toggle('mobile-active', matches);
    });
    document.querySelectorAll('.rmn-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.show === panel);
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
    state.flashcards = extractFlashcards(rawMarkdown);
    state.flashcardIndex = 0;
    renderFlashcardNav();
    renderCurrentFlashcard();
  }

  function renderCurrentFlashcard() {
    const wrap = document.getElementById('flashcard-wrap');
    if (!state.flashcards.length) {
      wrap.innerHTML = '<p class="muted small">No key terms detected for this lesson yet.</p>';
      return;
    }
    const card = state.flashcards[state.flashcardIndex];
    wrap.innerHTML = `
      <div class="flashcard-inner">
        <div class="flashcard" id="flashcard-face" style="min-height:160px; display:flex; flex-direction:column; justify-content:center; position:relative;">
          <span class="fc-face-label" id="flashcard-face-label" style="position:absolute; top:8px; left:12px; font-size:0.65rem; font-weight:700; text-transform:uppercase; color:var(--accent);">Term</span>
          <span id="flashcard-text" style="padding:14px 6px; font-size:1.05rem; line-height:1.4;">${escapeHtml(card.term)}</span>
          <span class="fc-hint">Tap to flip</span>
        </div>
      </div>
    `;
    let flipped = false;
    document.getElementById('flashcard-face').addEventListener('click', function () {
      flipped = !flipped;
      document.getElementById('flashcard-text').textContent = flipped ? card.def : card.term;
      const label = document.getElementById('flashcard-face-label');
      if (label) label.textContent = flipped ? 'Definition' : 'Term';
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
  async function loadQA(subjectKey, lesson, containerId) {
    containerId = containerId || 'qa-wrap';
    const wrap = document.getElementById(containerId);
    wrap.innerHTML = '<p class="muted small">Loading questions…</p>';

    const qaFilename = lesson.noteFile.replace(/Notes\.md$/i, 'QA.md').replace(/_Notes\.md$/i, '_QA.md');
    try {
      const raw = await getLessonContent('qa', subjectKey, lesson, { cacheFirst: true });
      if (!raw || !raw.trim()) throw new Error('No QA content');
      renderQA(raw, containerId);
    } catch (err) {
      wrap.innerHTML = '<p class="muted small">No Q&amp;A available for this lesson.</p>';
    }
  }

  function renderQA(rawMarkdown, containerId) {
    containerId = containerId || 'qa-wrap';
    const wrap = document.getElementById(containerId);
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
        <div class="qa-question"><strong>Q${idx + 1}.</strong> ${escapeHtml(pair.question).replace(/\n/g, '<br>')}</div>
        <textarea class="recall-draft-input" placeholder="Write your answer from memory before revealing..."></textarea>
        <button class="reveal-btn">Reveal &amp; Compare</button>
        <div class="qa-compare" style="display:none;">
          <div class="qa-compare-col">
            <h5>Your draft</h5>
            <div class="qa-draft-display"></div>
          </div>
          <div class="qa-compare-col">
            <h5>Model answer</h5>
            <div class="qa-model-display"></div>
          </div>
        </div>
      `;

      const textarea = item.querySelector('.recall-draft-input');
      const revealBtn = item.querySelector('.reveal-btn');
      const compareBlock = item.querySelector('.qa-compare');
      const draftDisplay = item.querySelector('.qa-draft-display');
      const modelDisplay = item.querySelector('.qa-model-display');

      revealBtn.addEventListener('click', () => {
        draftDisplay.textContent = textarea.value.trim() || '(left blank)';
        textarea.style.display = 'none';
        revealBtn.style.display = 'none';

        const withMath = parseMathExpressions(pair.answer);
        const html = window.marked ? window.marked.parse(withMath) : escapeHtml(pair.answer).replace(/\n/g, '<br>');
        modelDisplay.innerHTML = html;
        compareBlock.style.display = 'grid';
      });

      wrap.appendChild(item);
    });
  }

  function parseQAMarkdown(raw) {
    if (!raw) return [];
    const pairs = [];
    // Split on markdown headings denoting questions: ## Q..., ### Q..., #### Q..., etc.
    const blocks = raw.split(/\n(?=#{2,5}\s*(?:Q\d+|Question\s*\d+|\d+\.))/i);
    blocks.forEach((block) => {
      const qMatch = block.match(/^#{2,5}\s*(?:Q\d+\.?|Question\s*\d+\.?|\d+\.)?\s*([^\n]+)([\s\S]*?)(?=\*\*Answer:?|\Z)/i);
      if (!qMatch) return;

      const title = qMatch[1].trim();
      const extra = (qMatch[2] || '').trim();
      let question = title;
      if (extra && !extra.startsWith('---')) {
        question += '\n' + extra;
      }

      const aMatch = block.match(/\*\*Answer:?\*\*\s*([\s\S]+?)(?=\n---\s*|\n#{2,5}|\Z)/i);
      if (!aMatch) return;

      let answer = aMatch[1].trim().replace(/\n---\s*$/, '').trim();
      pairs.push({ question: question.trim(), answer });
    });
    return pairs;
  }

  // ---------------------------------------------------------------
  // 14.5 Practice page — Flashcards / Quiz (MCQ) / Q&A, all on one
  //      dedicated page with its own subject + lesson selectors.
  // ---------------------------------------------------------------

  function bindPractice() {
    document.querySelectorAll('.practice-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.practice-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.practice-tab-panel').forEach((p) => p.classList.toggle('active', p.id === `practice-panel-${btn.dataset.practiceTab}`));
      });
    });

    document.getElementById('practice-flashcard-prev').addEventListener('click', () => {
      if (!state.practiceFlashcards.length) return;
      state.practiceFlashcardIndex = (state.practiceFlashcardIndex - 1 + state.practiceFlashcards.length) % state.practiceFlashcards.length;
      renderPracticeFlashcard();
    });
    document.getElementById('practice-flashcard-next').addEventListener('click', () => {
      if (!state.practiceFlashcards.length) return;
      state.practiceFlashcardIndex = (state.practiceFlashcardIndex + 1) % state.practiceFlashcards.length;
      renderPracticeFlashcard();
    });

    document.getElementById('quiz-start-btn').addEventListener('click', startQuiz);
    document.getElementById('quiz-retake-btn').addEventListener('click', startQuiz);
  }

  function populatePracticeSelectors() {
    const subjectSelect = document.getElementById('practice-subject-select');
    subjectSelect.innerHTML = state.subjects
      .map((s) => `<option value="${escapeAttr(s.key)}">${escapeHtml(s.name)}</option>`)
      .join('');

    subjectSelect.addEventListener('change', () => {
      populatePracticeLessonSelector(subjectSelect.value);
      const subject = state.subjects.find((s) => s.key === subjectSelect.value);
      if (subject && subject.lessons.length) {
        loadPracticeLesson(subject.key, subject.lessons[0].number);
      }
    });

    if (state.subjects.length) {
      subjectSelect.value = state.subjects[0].key;
      populatePracticeLessonSelector(state.subjects[0].key);
      if (state.subjects[0].lessons.length) {
        loadPracticeLesson(state.subjects[0].key, state.subjects[0].lessons[0].number);
      }
    }
  }

  function populatePracticeLessonSelector(subjectKey) {
    const subject = state.subjects.find((s) => s.key === subjectKey);
    const lessonSelect = document.getElementById('practice-lesson-select');
    if (!subject) { lessonSelect.innerHTML = ''; return; }

    lessonSelect.innerHTML = subject.lessons
      .map((l) => `<option value="${l.number}">Lesson ${l.number}: ${escapeHtml(l.name)}</option>`)
      .join('');

    lessonSelect.onchange = () => loadPracticeLesson(subjectKey, parseInt(lessonSelect.value, 10));
  }

  async function loadPracticeLesson(subjectKey, lessonNumber) {
    const subject = state.subjects.find((s) => s.key === subjectKey);
    if (!subject) return;
    const lesson = subject.lessons.find((l) => l.number === lessonNumber);
    if (!lesson) return;

    state.practiceSubjectKey = subjectKey;
    state.practiceLesson = lesson;

    // Flashcards — derived from the lesson's notes markdown.
    document.getElementById('practice-flashcard-wrap').innerHTML = '<p class="muted small">Loading…</p>';
    try {
      const raw = await getLessonContent('notes', subjectKey, lesson, { cacheFirst: true });
      state.practiceFlashcards = extractFlashcards(raw);
    } catch (err) {
      state.practiceFlashcards = [];
    }
    state.practiceFlashcardIndex = 0;
    renderPracticeFlashcard();

    // Q&A — full page version.
    if (lesson.hasQA) {
      loadQA(subjectKey, lesson, 'practice-qa-wrap');
    } else {
      document.getElementById('practice-qa-wrap').innerHTML = '<p class="muted small">No Q&amp;A available for this lesson.</p>';
    }

    // Quiz — reset to intro screen for the newly selected lesson.
    resetQuizToIntro();
  }

  // ---- Practice flashcards ----

  function renderPracticeFlashcard() {
    const wrap = document.getElementById('practice-flashcard-wrap');
    const nav = document.getElementById('practice-flashcard-nav');

    if (!state.practiceFlashcards.length) {
      wrap.innerHTML = '<p class="muted">No key terms detected for this lesson. Bold terms (<code>**term**</code>) in the notes become flashcards here.</p>';
      nav.style.display = 'none';
      return;
    }

    nav.style.display = 'flex';
    const card = state.practiceFlashcards[state.practiceFlashcardIndex];
    wrap.innerHTML = `
      <div class="practice-flashcard" id="practice-flashcard-face">
        <span class="fc-face-label" id="practice-flashcard-face-label">Term</span>
        <span id="practice-flashcard-text">${escapeHtml(card.term)}</span>
        <span class="fc-hint">Tap to flip</span>
      </div>
    `;
    let flipped = false;
    document.getElementById('practice-flashcard-face').addEventListener('click', () => {
      flipped = !flipped;
      document.getElementById('practice-flashcard-text').textContent = flipped ? card.def : card.term;
      document.getElementById('practice-flashcard-face-label').textContent = flipped ? 'Definition' : 'Term';
    });

    document.getElementById('practice-flashcard-counter').textContent = `${state.practiceFlashcardIndex + 1} / ${state.practiceFlashcards.length}`;
  }

  // Shared term extraction, used by both the reader sidebar and the practice page.
  function extractFlashcards(rawMarkdown) {
    if (!rawMarkdown) return [];
    const cards = [];
    const seen = new Set();

    // Strategy 1: Dedicated Definitions / Glossary / Key Terms section
    const defSectionMatch = rawMarkdown.match(/##\s*(?:\d+\.?\s*)?(?:Definitions|Key Terms|Glossary)[\s\S]*?(?=\n##|\Z)/i);
    if (defSectionMatch) {
      const sectionText = defSectionMatch[0];
      const bulletRegex = /^\s*[*+-]\s*\*\*([^*\n:]+?):?\*\*\s*[:\u2014-]?\s*([^\n]+)/gm;
      let m;
      while ((m = bulletRegex.exec(sectionText))) {
        const term = m[1].trim();
        const def = m[2].trim().replace(/\s+/g, ' ');
        const lower = term.toLowerCase();
        if (!seen.has(lower) && def.length > 5) {
          seen.add(lower);
          cards.push({ term, def });
        }
      }
    }

    // Strategy 2 fallback: if no definition section found, look for bullet-point definitions
    if (cards.length === 0) {
      const blacklist = new Set([
        'concept', 'status & comparisons', 'real-life example', 'demographic profile',
        'the demographic disbalance', 'socio-economic burden', 'structural mismatch',
        'low productivity causes', 'magnitude', 'the poverty line criterion',
        'wealth inequality', 'unemployment', 'shift from independence era',
        'current progress', 'the five-year plans', 'food supply', 'employment',
        'foreign exchange earnings', 'raw material provider', 'answer', 'explanation',
        'question', 'note', 'module', 'part', 'summary', 'step 1', 'step 2', 'step 3'
      ]);
      const generalBulletRegex = /^\s*[*+-]\s*\*\*([^*\n:]{2,50}?):?\*\*\s*[:\u2014-]?\s*([^\n]{20,350})/gm;
      let m;
      while ((m = generalBulletRegex.exec(rawMarkdown))) {
        const term = m[1].trim();
        const def = m[2].trim().replace(/\s+/g, ' ');
        const lower = term.toLowerCase();
        if (!seen.has(lower) && !blacklist.has(lower) && !lower.startsWith('part ') && !lower.startsWith('q')) {
          seen.add(lower);
          cards.push({ term, def });
        }
      }
    }

    return cards;
  }

  // ---- Quiz (MCQ) ----

  function resetQuizToIntro() {
    document.getElementById('quiz-intro').style.display = 'flex';
    document.getElementById('quiz-active').style.display = 'none';
    document.getElementById('quiz-results').style.display = 'none';

    const lesson = state.practiceLesson;
    const startBtn = document.getElementById('quiz-start-btn');
    const bestScoreEl = document.getElementById('quiz-best-score');

    if (!lesson || !lesson.hasMCQ) {
      startBtn.disabled = true;
      startBtn.textContent = 'No quiz for this lesson';
      bestScoreEl.textContent = '';
      return;
    }
    startBtn.disabled = false;
    startBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start Quiz';

    const saved = (state.progress.quizScores[state.practiceSubjectKey] || {})[lesson.number];
    bestScoreEl.textContent = saved ? `Best score: ${saved.correct}/${saved.total} (${Math.round((saved.correct / saved.total) * 100)}%)` : 'Not attempted yet.';
  }

  async function startQuiz() {
    const subjectKey = state.practiceSubjectKey;
    const lesson = state.practiceLesson;
    if (!subjectKey || !lesson || !lesson.hasMCQ) return;

    const mcqFilename = lesson.noteFile.replace(/_Notes\.md$/i, '_MCQ.md').replace(/Notes\.md$/i, 'MCQ.md');

    document.getElementById('quiz-intro').style.display = 'none';
    document.getElementById('quiz-results').style.display = 'none';
    document.getElementById('quiz-active').style.display = 'block';
    document.getElementById('quiz-question-wrap').innerHTML = '<p class="muted small">Loading questions…</p>';

    try {
      const raw = await getLessonContent('mcq', subjectKey, lesson, { cacheFirst: true });
      state.quiz.questions = parseMCQMarkdown(raw);
    } catch (err) {
      state.quiz.questions = [];
    }

    if (!state.quiz.questions.length) {
      document.getElementById('quiz-question-wrap').innerHTML = '<p class="muted small">No quiz questions found for this lesson.</p>';
      return;
    }

    state.quiz.index = 0;
    state.quiz.score = 0;
    state.quiz.review = [];
    renderQuizQuestion();
  }

  function parseMCQMarkdown(raw) {
    // Expected format per question:
    // ## Q1. Question text?
    // A) option
    // B) option
    // C) option
    // D) option
    // **Answer:** B
    // **Explanation:** optional text
    const questions = [];
    const blocks = raw.split(/\n(?=##\s)/g);

    blocks.forEach((block) => {
      const qMatch = block.match(/^##\s*Q?\d*\.?\s*(.+)/);
      if (!qMatch) return;
      const question = qMatch[1].trim();

      const optionMatches = [...block.matchAll(/^([A-D])\)\s*(.+)$/gm)];
      if (!optionMatches.length) return;
      const options = optionMatches.map((m) => ({ letter: m[1], text: m[2].trim() }));

      const answerMatch = block.match(/\*\*Answer:?\*\*\s*([A-D])/i);
      if (!answerMatch) return;
      const answerLetter = answerMatch[1].toUpperCase();

      const explanationMatch = block.match(/\*\*Explanation:?\*\*\s*([\s\S]+?)(?=\n##|\n*$)/i);
      const explanation = explanationMatch ? explanationMatch[1].trim().replace(/\n+/g, ' ') : '';

      questions.push({ question, options, answerLetter, explanation });
    });

    return questions;
  }

  function renderQuizQuestion() {
    const q = state.quiz.questions[state.quiz.index];
    const total = state.quiz.questions.length;

    document.getElementById('quiz-progress-label').textContent = `Question ${state.quiz.index + 1} of ${total} \u00b7 Score: ${state.quiz.score}`;
    document.getElementById('quiz-progress-fg').style.width = `${(state.quiz.index / total) * 100}%`;

    const wrap = document.getElementById('quiz-question-wrap');
    wrap.innerHTML = `
      <div class="quiz-question-card">
        <div class="quiz-question-text">${escapeHtml(q.question)}</div>
        <div class="quiz-options">
          ${q.options.map((opt) => `
            <button class="quiz-option-btn" data-letter="${opt.letter}">
              <span class="opt-letter">${opt.letter}</span>
              <span>${escapeHtml(opt.text)}</span>
            </button>
          `).join('')}
        </div>
        <div class="quiz-explanation" id="quiz-explanation" style="display:none;"></div>
        <button class="quiz-next-btn" id="quiz-next-btn" style="display:none;">
          ${state.quiz.index + 1 < total ? 'Next Question <i class="fa-solid fa-arrow-right"></i>' : 'See Results <i class="fa-solid fa-flag-checkered"></i>'}
        </button>
      </div>
    `;

    wrap.querySelectorAll('.quiz-option-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleQuizAnswer(btn.dataset.letter, q));
    });
  }

  function handleQuizAnswer(pickedLetter, question) {
    const isRight = pickedLetter === question.answerLetter;
    if (isRight) state.quiz.score += 1;

    state.quiz.review.push({
      question: question.question,
      picked: pickedLetter,
      correct: question.answerLetter,
      isRight
    });

    document.querySelectorAll('.quiz-option-btn').forEach((btn) => {
      btn.disabled = true;
      if (btn.dataset.letter === question.answerLetter) btn.classList.add('correct');
      if (btn.dataset.letter === pickedLetter && !isRight) btn.classList.add('incorrect');
    });

    if (question.explanation) {
      const expl = document.getElementById('quiz-explanation');
      expl.textContent = question.explanation;
      expl.style.display = 'block';
    }

    const nextBtn = document.getElementById('quiz-next-btn');
    nextBtn.style.display = 'inline-flex';
    nextBtn.addEventListener('click', advanceQuiz, { once: true });
  }

  function advanceQuiz() {
    state.quiz.index += 1;
    if (state.quiz.index >= state.quiz.questions.length) {
      finishQuiz();
    } else {
      renderQuizQuestion();
    }
  }

  function finishQuiz() {
    document.getElementById('quiz-active').style.display = 'none';
    document.getElementById('quiz-results').style.display = 'block';

    const total = state.quiz.questions.length;
    const score = state.quiz.score;
    const pct = Math.round((score / total) * 100);

    document.getElementById('quiz-score-headline').textContent = `You scored ${score} / ${total} (${pct}%)`;

    document.getElementById('quiz-review-list').innerHTML = state.quiz.review.map((r, i) => `
      <div class="quiz-review-item ${r.isRight ? 'right' : 'wrong'}">
        <div class="qri-status">${r.isRight ? 'Correct' : 'Incorrect'}</div>
        <div class="qri-q">Q${i + 1}. ${escapeHtml(r.question)}</div>
        <div class="muted small">Your answer: ${escapeHtml(r.picked)} ${r.isRight ? '' : `&middot; Correct answer: ${escapeHtml(r.correct)}`}</div>
      </div>
    `).join('');

    // Persist best score for this lesson.
    const subjectKey = state.practiceSubjectKey;
    const lessonNum = state.practiceLesson.number;
    if (!state.progress.quizScores[subjectKey]) state.progress.quizScores[subjectKey] = {};
    const existing = state.progress.quizScores[subjectKey][lessonNum];
    if (!existing || score > existing.correct) {
      state.progress.quizScores[subjectKey][lessonNum] = { correct: score, total, date: todayStr() };
      saveProgress();
    }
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
  // 14B. Official NIOS Textbook Reader
  // ---------------------------------------------------------------
  let textbookActiveSubject = null;
  let textbookActiveLesson = null;
  let textbookActiveMode = 'formatted'; // 'formatted' | 'pdf'

  async function loadTextbookPage(targetLessonNum = null) {
    const subjSel = document.getElementById('textbook-subject-select');
    const lesSel = document.getElementById('textbook-lesson-select');
    if (!subjSel || !lesSel) return;

    if (subjSel.options.length === 0 && state.subjects.length > 0) {
      subjSel.innerHTML = state.subjects.map(s => `<option value="${escapeAttr(s.key)}">${escapeHtml(s.name)}</option>`).join('');
      subjSel.addEventListener('change', () => {
        populateTextbookLessonSelector(subjSel.value);
        const subj = state.subjects.find(s => s.key === subjSel.value);
        if (subj && subj.lessons.length) loadTextbookLesson(subj.key, subj.lessons[0].number);
      });
    }

    const currentKey = subjSel.value || (state.subjects[0] ? state.subjects[0].key : 'Economics_Class12');
    subjSel.value = currentKey;

    populateTextbookLessonSelector(currentKey);

    // Setup mode pills
    const btnFormatted = document.getElementById('btn-tb-mode-formatted');
    const btnPdf = document.getElementById('btn-tb-mode-pdf');
    if (btnFormatted && !btnFormatted.dataset.bound) {
      btnFormatted.dataset.bound = 'true';
      btnFormatted.addEventListener('click', () => {
        textbookActiveMode = 'formatted';
        btnFormatted.classList.add('active');
        if (btnPdf) btnPdf.classList.remove('active');
        document.getElementById('textbook-formatted-wrap').style.display = 'grid';
        document.getElementById('textbook-pdf-wrap').style.display = 'none';
      });
    }
    if (btnPdf && !btnPdf.dataset.bound) {
      btnPdf.dataset.bound = 'true';
      btnPdf.addEventListener('click', () => {
        textbookActiveMode = 'pdf';
        btnPdf.classList.add('active');
        if (btnFormatted) btnFormatted.classList.remove('active');
        document.getElementById('textbook-formatted-wrap').style.display = 'none';
        document.getElementById('textbook-pdf-wrap').style.display = 'flex';
        updateTextbookPdf(currentKey, parseInt(lesSel.value, 10));
      });
    }

    // Switch to notes button
    const btnNotes = document.getElementById('btn-textbook-notes');
    if (btnNotes && !btnNotes.dataset.bound) {
      btnNotes.dataset.bound = 'true';
      btnNotes.addEventListener('click', () => {
        const num = parseInt(lesSel.value, 10);
        navigateTo('reader');
        const sSel = document.getElementById('reader-subject-select');
        if (sSel) sSel.value = currentKey;
        loadLesson(currentKey, num);
      });
    }

    const chosenNum = targetLessonNum || parseInt(lesSel.value, 10) || 1;
    lesSel.value = chosenNum;
    await loadTextbookLesson(currentKey, chosenNum);
  }

  function populateTextbookLessonSelector(subjectKey) {
    const lesSel = document.getElementById('textbook-lesson-select');
    if (!lesSel) return;
    const subj = state.subjects.find(s => s.key === subjectKey);
    if (!subj) { lesSel.innerHTML = ''; return; }

    lesSel.innerHTML = subj.lessons.map(l => {
      const bookLabel = l.number <= 17 ? 'Book 1' : 'Book 2';
      return `<option value="${l.number}">[${bookLabel}] Ch ${l.number}: ${escapeHtml(l.name)}</option>`;
    }).join('');

    lesSel.onchange = () => {
      loadTextbookLesson(subjectKey, parseInt(lesSel.value, 10));
    };
  }

  async function loadTextbookLesson(subjectKey, lessonNumber) {
    textbookActiveSubject = subjectKey;
    textbookActiveLesson = lessonNumber;

    const bookBadge = document.getElementById('textbook-book-badge');
    const isBook1 = lessonNumber <= 17;
    if (bookBadge) {
      bookBadge.textContent = isBook1 ? 'Book 1 (Lessons 1–17)' : 'Book 2 (Lessons 18–29)';
    }

    const articleEl = document.getElementById('textbook-article');
    const tocEl = document.getElementById('textbook-toc-list');
    if (articleEl) articleEl.innerHTML = '<p class="muted">Loading official textbook chapter…</p>';
    if (tocEl) tocEl.innerHTML = '<li class="muted small">Loading outline…</li>';

    updateTextbookPdf(subjectKey, lessonNumber);

    try {
      const numStr = String(lessonNumber).padStart(2, '0');
      const filename = `Lesson_${numStr}_Textbook.md`;
      const res = await fetch(`/api/textbook/${encodeURIComponent(subjectKey)}/${encodeURIComponent(filename)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const md = await res.text();

      const withMath = parseMathExpressions(md);
      const html = window.marked ? window.marked.parse(withMath) : withMath;
      articleEl.innerHTML = html;

      buildTextbookOutline(articleEl, tocEl);

    } catch (err) {
      if (articleEl) {
        articleEl.innerHTML = `<div class="card" style="border-left:4px solid var(--danger);">
          <h3>Could not load textbook chapter</h3>
          <p class="muted">${escapeHtml(err.message)}</p>
          <button class="btn btn-primary" onclick="loadTextbookLesson('${escapeAttr(subjectKey)}', ${lessonNumber})">Retry</button>
        </div>`;
      }
    }
  }

  function updateTextbookPdf(subjectKey, lessonNumber) {
    const isBook1 = lessonNumber <= 17;
    const pdfFilename = isBook1 ? 'Economics_Book_1_Official.pdf' : 'Economics_Book_2_Official.pdf';
    const pdfUrl = `/api/materials/view/${encodeURIComponent(subjectKey)}/${encodeURIComponent(pdfFilename)}`;
    const pdfIframe = document.getElementById('textbook-pdf-iframe');
    const pdfTitle = document.getElementById('textbook-pdf-title');
    const btnNewTab = document.getElementById('btn-textbook-pdf-newtab');
    const btnDownload = document.getElementById('btn-textbook-pdf-download');

    if (pdfIframe && pdfIframe.src !== window.location.origin + pdfUrl) {
      pdfIframe.src = pdfUrl;
    }
    if (pdfTitle) {
      pdfTitle.textContent = isBook1 
        ? 'Official NIOS Economics Book 1 (Modules I – IV, Lessons 1 to 17)'
        : 'Official NIOS Economics Book 2 (Modules V – IX, Lessons 18 to 29)';
    }
    if (btnNewTab) btnNewTab.href = pdfUrl;
    if (btnDownload) {
      btnDownload.href = pdfUrl;
      btnDownload.download = pdfFilename;
    }
  }

  function buildTextbookOutline(articleEl, tocEl) {
    if (!articleEl || !tocEl) return;
    const headings = articleEl.querySelectorAll('h2, h3, h4');
    if (!headings.length) {
      tocEl.innerHTML = '<li class="muted small">No section headings found.</li>';
      return;
    }

    let tocHtml = '';
    headings.forEach((h, idx) => {
      const id = 'tb-sec-' + idx;
      h.id = id;
      const text = h.textContent.trim();
      const levelClass = h.tagName.toLowerCase() === 'h2' ? 'tb-toc-h2' : (h.tagName.toLowerCase() === 'h3' ? 'tb-toc-h3' : 'tb-toc-h4');
      tocHtml += `<li class="${levelClass}"><a href="#${id}" class="tb-toc-link">${escapeHtml(text)}</a></li>`;
    });
    tocEl.innerHTML = tocHtml;

    tocEl.querySelectorAll('.tb-toc-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href').slice(1);
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          tocEl.querySelectorAll('.tb-toc-link').forEach(l => l.classList.remove('active'));
          link.classList.add('active');
        }
      });
    });
  }

  // ---------------------------------------------------------------
  // 15. Mind Maps & Concept Flowcharts
  // ---------------------------------------------------------------
  let mindmapsLoadedSubject = null;

  async function loadMindMapsPage() {
    const sel = document.getElementById('mindmap-subject-select');
    if (!sel) return;

    if (sel.options.length === 0 && state.subjects.length > 0) {
      sel.innerHTML = state.subjects.map(s => `<option value="${escapeAttr(s.key)}">${escapeHtml(s.name)}</option>`).join('');
      sel.addEventListener('change', () => renderMindMap(sel.value));
    }

    const activeKey = sel.value || (state.subjects[0] ? state.subjects[0].key : 'Economics_Class12');
    sel.value = activeKey;
    renderMindMap(activeKey);

    const btnFullscreen = document.getElementById('btn-mindmap-fullscreen');
    if (btnFullscreen && !btnFullscreen.dataset.bound) {
      btnFullscreen.dataset.bound = 'true';
      btnFullscreen.addEventListener('click', () => {
        const wrap = document.getElementById('mindmap-viewer-wrap');
        if (!document.fullscreenElement) {
          wrap.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      });
    }
  }

  async function renderMindMap(subjectKey) {
    if (mindmapsLoadedSubject === subjectKey) return;
    mindmapsLoadedSubject = subjectKey;

    const iframe = document.getElementById('mindmap-iframe');
    const btnNewTab = document.getElementById('btn-mindmap-newtab');
    const btnDownload = document.getElementById('btn-mindmap-download');

    try {
      const data = await apiGet(`/api/materials/${encodeURIComponent(subjectKey)}`);
      const mindmap = (data.materials || []).find(m => m.category === 'mindmap');
      if (mindmap) {
        const pdfUrl = `/api/materials/view/${encodeURIComponent(subjectKey)}/${encodeURIComponent(mindmap.filename)}`;
        iframe.src = pdfUrl;
        if (btnNewTab) btnNewTab.href = pdfUrl;
        if (btnDownload) {
          btnDownload.href = pdfUrl;
          btnDownload.download = mindmap.filename;
        }
      } else {
        iframe.src = 'about:blank';
        if (btnNewTab) btnNewTab.href = '#';
        if (btnDownload) btnDownload.href = '#';
      }
    } catch (err) {
      console.warn('Failed to load mind map:', err);
    }
  }

  // ---------------------------------------------------------------
  // 15B. PYQ Vault & Solved Papers
  // ---------------------------------------------------------------
  let pyqMaterials = [];
  let pyqActiveFilter = 'all';

  async function loadPyqsPage() {
    const sel = document.getElementById('pyq-subject-select');
    if (!sel) return;

    if (sel.options.length === 0 && state.subjects.length > 0) {
      sel.innerHTML = state.subjects.map(s => `<option value="${escapeAttr(s.key)}">${escapeHtml(s.name)}</option>`).join('');
      sel.addEventListener('change', () => fetchAndRenderPyqs(sel.value));
    }

    const activeKey = sel.value || (state.subjects[0] ? state.subjects[0].key : 'Economics_Class12');
    sel.value = activeKey;

    document.querySelectorAll('.pyq-filter-btn').forEach(btn => {
      if (!btn.dataset.bound) {
        btn.dataset.bound = 'true';
        btn.addEventListener('click', () => {
          document.querySelectorAll('.pyq-filter-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          pyqActiveFilter = btn.dataset.filter;
          renderPyqGrid();
        });
      }
    });

    const modal = document.getElementById('paper-modal');
    const btnClose = document.getElementById('paper-modal-close');
    if (btnClose && !btnClose.dataset.bound) {
      btnClose.dataset.bound = 'true';
      btnClose.addEventListener('click', () => {
        modal.style.display = 'none';
        document.getElementById('paper-modal-iframe').src = '';
      });
    }

    await fetchAndRenderPyqs(activeKey);
  }

  async function fetchAndRenderPyqs(subjectKey) {
    const container = document.getElementById('pyq-grid-container');
    if (!container) return;
    container.innerHTML = '<p class="muted">Loading past year papers and solutions…</p>';

    try {
      const data = await apiGet(`/api/materials/${encodeURIComponent(subjectKey)}`);
      pyqMaterials = (data.materials || []).filter(m => m.category !== 'mindmap');
      renderPyqGrid();
    } catch (err) {
      container.innerHTML = `<p class="error">Failed to load materials: ${escapeHtml(err.message)}</p>`;
    }
  }

  function renderPyqGrid() {
    const container = document.getElementById('pyq-grid-container');
    if (!container) return;

    const filtered = pyqMaterials.filter(item => {
      if (pyqActiveFilter === 'all') return true;
      if (pyqActiveFilter === 'dpp') return item.category === 'dpp';
      if (pyqActiveFilter === 'slide') return item.category === 'slide';
      if (pyqActiveFilter === 'pyq_paper') return item.category === 'pyq_paper';
      if (pyqActiveFilter === 'pyq_solution') return item.category === 'pyq_solution';
      if (pyqActiveFilter === 'short_notes') return item.category === 'short_notes';
      if (pyqActiveFilter === 'questions') return item.category === 'questions';
      return false;
    });

    if (filtered.length === 0) {
      container.innerHTML = '<p class="muted">No documents found matching this filter.</p>';
      return;
    }

    const subjectKey = document.getElementById('pyq-subject-select').value || 'Economics_Class12';

    container.innerHTML = filtered.map(item => {
      let icon = 'fa-file-lines';
      let tagClass = 'tag-paper';
      let tagLabel = 'Exam Paper';

      if (item.category === 'dpp') {
        icon = 'fa-pen-to-square';
        tagClass = 'tag-dpp';
        tagLabel = 'DPP Practice';
      } else if (item.category === 'slide') {
        icon = 'fa-chalkboard-user';
        tagClass = 'tag-slide';
        tagLabel = 'Class Slides';
      } else if (item.category === 'pyq_solution') {
        icon = 'fa-circle-check';
        tagClass = 'tag-solution';
        tagLabel = 'Worked Solution';
      } else if (item.category === 'short_notes') {
        icon = 'fa-bolt';
        tagClass = 'tag-fast';
        tagLabel = 'Fast Revision';
      } else if (item.category === 'questions') {
        icon = 'fa-list-check';
        tagClass = 'tag-question';
        tagLabel = 'Question Bank';
      }

      const viewUrl = `/api/materials/view/${encodeURIComponent(subjectKey)}/${encodeURIComponent(item.filename)}`;

      return `
        <div class="pyq-card">
          <div class="pyq-card-top">
            <span class="pyq-badge ${tagClass}"><i class="fa-solid ${icon}"></i> ${tagLabel}</span>
            <span class="pyq-size">${escapeHtml(item.sizeFormatted)}</span>
          </div>
          <h4 class="pyq-card-title">${escapeHtml(item.title)}</h4>
          <p class="pyq-filename small muted">${escapeHtml(item.filename)}</p>
          <div class="pyq-card-actions">
            <button class="btn btn-sm btn-primary open-paper-btn" data-url="${viewUrl}" data-title="${escapeAttr(item.title)}"><i class="fa-solid fa-eye"></i> View Document</button>
            <a class="btn btn-sm ghost" href="${viewUrl}" target="_blank" download="${escapeAttr(item.filename)}" title="Download PDF"><i class="fa-solid fa-download"></i></a>
            <a class="btn btn-sm ghost" href="${viewUrl}" target="_blank" title="Open in new tab"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.open-paper-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const url = btn.dataset.url;
        const title = btn.dataset.title;
        openPaperModal(url, title);
      });
    });
  }

  function openPaperModal(url, title) {
    const modal = document.getElementById('paper-modal');
    if (!modal) return;
    document.getElementById('paper-modal-title').textContent = title;
    document.getElementById('paper-modal-iframe').src = url;
    document.getElementById('paper-modal-download').href = url;
    document.getElementById('paper-modal-tab').href = url;
    modal.style.display = 'flex';
  }

  // ---------------------------------------------------------------
  // 16. Manage page — subjects, lessons, content editors, PDF upload
  // ---------------------------------------------------------------

  const manage = {
    subjects: [],
    selectedSubjectId: null,
    selectedLessonId: null,
    activeEditorTab: 'notes'
  };

  function bindManage() {
    document.getElementById('new-subject-btn').addEventListener('click', showNewSubjectModal);
    document.getElementById('new-lesson-btn').addEventListener('click', showNewLessonModal);
    document.getElementById('delete-lesson-btn').addEventListener('click', deleteSelectedLesson);

    // Mobile back button
    document.getElementById('manage-back-btn').addEventListener('click', manageGoBack);

    // editor tabs
    document.querySelectorAll('.editor-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        manage.activeEditorTab = btn.dataset.editorTab;
        document.querySelectorAll('.editor-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.editor-tab-panel').forEach(p => p.classList.toggle('active', p.id === `editor-panel-${btn.dataset.editorTab}`));
        if (manage.selectedLessonId) loadEditorContent(manage.selectedLessonId, manage.activeEditorTab);
      });
    });

    // save buttons
    document.getElementById('save-notes-btn').addEventListener('click', () => saveEditorContent('notes'));
    document.getElementById('save-qa-btn').addEventListener  ('click', () => saveEditorContent('qa'));
    document.getElementById('save-mcq-btn').addEventListener ('click', () => saveEditorContent('mcq'));

    // has_qa / has_mcq checkboxes
    document.getElementById('editor-has-qa').addEventListener('change', saveMetaFlags);
    document.getElementById('editor-has-mcq').addEventListener('change', saveMetaFlags);

    // PDF upload
    bindPdfUpload();

    // Ctrl+S shortcut in any content editor
    document.querySelectorAll('.content-editor').forEach(ta => {
      ta.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
          e.preventDefault();
          saveEditorContent(manage.activeEditorTab);
        }
      });
    });
  }

  async function loadManagePage() {
    try {
      manage.subjects = await apiGet('/api/admin/subjects');
    } catch (_) { manage.subjects = state.subjects; }
    renderManageSubjectsList();
    setManageMobileDepth(0);
  }

  function isMobile() { return window.innerWidth <= 640; }

  function setManageMobileDepth(depth) {
    const layout = document.querySelector('.manage-layout');
    const bar    = document.getElementById('manage-mobile-bar');
    const backLbl = document.getElementById('manage-back-label');
    const title   = document.getElementById('manage-mobile-title');
    if (!layout) return;
    layout.dataset.depth = depth;
    if (!isMobile()) { bar.style.display = 'none'; return; }
    bar.style.display = depth === 0 ? 'none' : 'flex';
    if (depth === 1) {
      backLbl.textContent = 'Subjects';
      const subj = manage.subjects.find(s => s.id === manage.selectedSubjectId);
      title.textContent = subj ? subj.name : '';
    } else if (depth === 2) {
      backLbl.textContent = 'Lessons';
      const lesson = findManageLesson(manage.selectedLessonId);
      title.textContent = lesson ? lesson.name : '';
    }
  }

  function manageGoBack() {
    const depth = parseInt(document.querySelector('.manage-layout').dataset.depth || '0', 10);
    if (depth === 2) {
      manage.selectedLessonId = null;
      document.getElementById('manage-editor-body').style.display = 'none';
      document.getElementById('manage-editor-placeholder').style.display = 'flex';
      setManageMobileDepth(1);
    } else if (depth === 1) {
      manage.selectedSubjectId = null;
      setManageMobileDepth(0);
      renderManageSubjectsList();
    }
  }

  function renderManageSubjectsList() {
    const ul = document.getElementById('manage-subjects-list');
    ul.innerHTML = '';
    manage.subjects.forEach(subj => {
      const li = document.createElement('li');
      li.dataset.id = subj.id;
      li.innerHTML = `
        <i class="fa-solid fa-book"></i>
        <span class="manage-item-name">${escapeHtml(subj.name)}</span>
        <button class="manage-item-del" title="Delete subject"><i class="fa-solid fa-trash"></i></button>
      `;
      li.classList.toggle('active', subj.id === manage.selectedSubjectId);
      li.querySelector('.manage-item-name').addEventListener('click', () => selectManageSubject(subj.id));
      li.querySelector('i.fa-solid.fa-book').addEventListener('click', () => selectManageSubject(subj.id));
      li.querySelector('.manage-item-del').addEventListener('click', e => { e.stopPropagation(); deleteSubject(subj.id, subj.name); });
      ul.appendChild(li);
    });
  }

  function selectManageSubject(id) {
    manage.selectedSubjectId = id;
    manage.selectedLessonId = null;
    renderManageSubjectsList();
    const subj = manage.subjects.find(s => s.id === id);
    document.getElementById('manage-lessons-title').textContent = subj ? subj.name : 'Lessons';
    renderManageLessonsList(subj ? subj.lessons : []);
    document.getElementById('manage-editor-body').style.display = 'none';
    document.getElementById('manage-editor-placeholder').style.display = 'flex';
    setManageMobileDepth(1);
  }

  function renderManageLessonsList(lessons) {
    const ul = document.getElementById('manage-lessons-list');
    const empty = document.getElementById('lessons-empty');
    ul.innerHTML = '';
    empty.style.display = lessons.length ? 'none' : 'block';
    lessons.forEach(l => {
      const li = document.createElement('li');
      li.dataset.id = l.id;
      li.innerHTML = `
        <span class="manage-item-name">L${l.number}: ${escapeHtml(l.name)}</span>
        <button class="manage-item-del" title="Delete lesson"><i class="fa-solid fa-trash"></i></button>
      `;
      li.classList.toggle('active', l.id === manage.selectedLessonId);
      li.querySelector('.manage-item-name').addEventListener('click', () => selectManageLesson(l));
      li.querySelector('.manage-item-del').addEventListener('click', e => { e.stopPropagation(); deleteLesson(l.id, l.name); });
      ul.appendChild(li);
    });
  }

  async function selectManageLesson(lesson) {
    manage.selectedLessonId = lesson.id;
    renderManageLessonsList(manage.subjects.find(s => s.id === manage.selectedSubjectId)?.lessons || []);

    document.getElementById('manage-editor-placeholder').style.display = 'none';
    document.getElementById('manage-editor-body').style.display = 'block';
    document.getElementById('manage-editor-title').textContent = `Lesson ${lesson.number}: ${lesson.name}`;
    document.getElementById('editor-has-qa').checked  = !!lesson.hasQA;
    document.getElementById('editor-has-mcq').checked = !!lesson.hasMCQ;

    // load active tab content
    await loadEditorContent(lesson.id, manage.activeEditorTab);
    setEditorStatus('');
    setManageMobileDepth(2);
  }

  async function loadEditorContent(lessonId, type) {
    const ta = document.getElementById(`editor-${type}`);
    ta.value = 'Loading…';
    try {
      const { content } = await apiGet(`/api/admin/lessons/${lessonId}/content/${type}`);
      ta.value = content || '';
    } catch (_) { ta.value = ''; }
  }

  async function saveEditorContent(type) {
    if (!manage.selectedLessonId) return;
    const ta = document.getElementById(`editor-${type}`);
    const status = document.getElementById('editor-save-status');
    status.textContent = 'Saving…';
    try {
      await apiPut(`/api/admin/lessons/${manage.selectedLessonId}/content/${type}`, { content: ta.value });
      status.textContent = `Saved at ${new Date().toLocaleTimeString()}`;
      // refresh state.subjects so reader/practice sees new content
      state.subjects = await apiGet('/api/subjects');
      populateReaderSelectors();
      populatePracticeSelectors();
      // update flags in manage.subjects
      await refreshManageSubjects();
    } catch (err) {
      status.textContent = `Save failed: ${err.message}`;
    }
  }

  async function saveMetaFlags() {
    if (!manage.selectedLessonId) return;
    const has_qa  = document.getElementById('editor-has-qa').checked;
    const has_mcq = document.getElementById('editor-has-mcq').checked;
    const lesson  = findManageLesson(manage.selectedLessonId);
    if (!lesson) return;
    try {
      await apiPatch(`/api/admin/lessons/${manage.selectedLessonId}`, { name: lesson.name, has_qa, has_mcq });
      await refreshManageSubjects();
    } catch (err) { console.error('saveMetaFlags', err); }
  }

  function findManageLesson(id) {
    for (const s of manage.subjects) {
      const l = s.lessons.find(l => l.id === id);
      if (l) return l;
    }
    return null;
  }

  async function refreshManageSubjects() {
    manage.subjects = await apiGet('/api/admin/subjects');
    state.subjects = manage.subjects;
    renderManageSubjectsList();
    if (manage.selectedSubjectId) {
      const subj = manage.subjects.find(s => s.id === manage.selectedSubjectId);
      if (subj) renderManageLessonsList(subj.lessons);
    }
    // keep mobile depth indicator consistent
    const depth = parseInt(document.querySelector('.manage-layout')?.dataset.depth || '0', 10);
    setManageMobileDepth(depth);
  }

  // ---- subject / lesson creation ----

  function showNewSubjectModal() {
    openSimpleModal({
      title: 'New Subject',
      fields: [
        { id: 'ns-name', label: 'Subject name', placeholder: 'e.g. Accountancy (Class 12)' },
        { id: 'ns-key',  label: 'Key (letters, numbers, underscores only)', placeholder: 'e.g. Accountancy_Class12' }
      ],
      submitLabel: 'Create Subject',
      onSubmit: async (vals) => {
        const [name, key] = vals;
        if (!name || !key) throw new Error('Both fields are required');
        await apiPost('/api/admin/subjects', { name, key });
        await refreshManageSubjects();
      }
    });
  }

  function showNewLessonModal() {
    if (!manage.selectedSubjectId) return alert('Select a subject first.');
    const subj = manage.subjects.find(s => s.id === manage.selectedSubjectId);
    const nextNum = subj ? Math.max(0, ...subj.lessons.map(l => l.number)) + 1 : 1;
    openSimpleModal({
      title: `Add lesson to: ${subj ? subj.name : ''}`,
      fields: [
        { id: 'nl-num',  label: 'Lesson number', placeholder: String(nextNum), value: String(nextNum) },
        { id: 'nl-name', label: 'Lesson name',   placeholder: 'e.g. Overview of Indian Economy' }
      ],
      submitLabel: 'Create Lesson',
      onSubmit: async (vals) => {
        const [num, name] = vals;
        if (!num || !name) throw new Error('Both fields are required');
        await apiPost('/api/admin/lessons', { subject_id: manage.selectedSubjectId, number: parseInt(num, 10), name, has_qa: false, has_mcq: false });
        await refreshManageSubjects();
        state.subjects = manage.subjects;
        populateReaderSelectors();
        populatePracticeSelectors();
      }
    });
  }

  async function deleteSubject(id, name) {
    if (!confirm(`Delete subject "${name}" and ALL its lessons and content? This cannot be undone.`)) return;
    await apiDelete(`/api/admin/subjects/${id}`);
    if (manage.selectedSubjectId === id) {
      manage.selectedSubjectId = null;
      manage.selectedLessonId = null;
    }
    await refreshManageSubjects();
    state.subjects = manage.subjects;
    populateReaderSelectors();
    populatePracticeSelectors();
    renderDashboard();
  }

  async function deleteLesson(id, name) {
    if (!confirm(`Delete lesson "${name}" and all its notes, Q&A, and MCQ content?`)) return;
    await apiDelete(`/api/admin/lessons/${id}`);
    if (manage.selectedLessonId === id) {
      manage.selectedLessonId = null;
      document.getElementById('manage-editor-body').style.display = 'none';
      document.getElementById('manage-editor-placeholder').style.display = 'flex';
    }
    await refreshManageSubjects();
    state.subjects = manage.subjects;
    populateReaderSelectors();
    populatePracticeSelectors();
  }

  async function deleteSelectedLesson() {
    if (!manage.selectedLessonId) return;
    const lesson = findManageLesson(manage.selectedLessonId);
    if (lesson) await deleteLesson(lesson.id, lesson.name);
  }

  // ---- Generic modal helper ----

  function openSimpleModal({ title, fields, submitLabel, onSubmit }) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.style.display = 'flex';

    const fieldHtml = fields.map(f => `
      <label>${escapeHtml(f.label)}</label>
      <input type="text" id="smodal-${f.id}" placeholder="${escapeAttr(f.placeholder || '')}" value="${escapeAttr(f.value || '')}">
    `).join('');

    backdrop.innerHTML = `
      <div class="modal">
        <h3>${escapeHtml(title)}</h3>
        ${fieldHtml}
        <div class="modal-actions">
          <button class="ghost" id="smodal-cancel">Cancel</button>
          <button id="smodal-submit">${escapeHtml(submitLabel)}</button>
        </div>
        <p class="muted small" id="smodal-status"></p>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.querySelector('#smodal-cancel').addEventListener('click', () => backdrop.remove());
    backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.remove(); });
    backdrop.querySelector('#smodal-submit').addEventListener('click', async () => {
      const vals = fields.map(f => backdrop.querySelector(`#smodal-${f.id}`).value.trim());
      const statusEl = backdrop.querySelector('#smodal-status');
      statusEl.textContent = 'Working…';
      try {
        await onSubmit(vals);
        backdrop.remove();
      } catch (err) {
        statusEl.textContent = err.message;
      }
    });

    // focus first input
    setTimeout(() => { const first = backdrop.querySelector('input'); if (first) first.focus(); }, 50);
  }

  // ---- PDF upload ----

  function bindPdfUpload() {
    const dropZone  = document.getElementById('pdf-drop-zone');
    const fileInput = document.getElementById('pdf-file-input');
    const progress  = document.getElementById('pdf-progress');
    const result    = document.getElementById('pdf-result');
    const extracted = document.getElementById('pdf-extracted-text');

    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', e => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file) uploadPdf(file);
    });
    fileInput.addEventListener('change', () => { if (fileInput.files[0]) uploadPdf(fileInput.files[0]); });

    document.getElementById('pdf-paste-notes').addEventListener('click', () => pasteExtractedTo('notes'));
    document.getElementById('pdf-paste-qa')   .addEventListener('click', () => pasteExtractedTo('qa'));
    document.getElementById('pdf-paste-mcq')  .addEventListener('click', () => pasteExtractedTo('mcq'));
    document.getElementById('pdf-clear').addEventListener('click', () => {
      result.style.display = 'none';
      dropZone.style.display = 'flex';
      extracted.value = '';
      fileInput.value = '';
    });

    async function uploadPdf(file) {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        alert('Please select a PDF file.'); return;
      }
      dropZone.style.display = 'none';
      result.style.display = 'none';
      progress.style.display = 'flex';
      document.getElementById('pdf-progress-text').textContent = `Extracting "${file.name}"…`;

      const formData = new FormData();
      formData.append('pdf', file);

      try {
        const res = await fetch(API_BASE + '/api/admin/upload-pdf', { method: 'POST', body: formData });
        if (!res.ok) { const e = await res.json(); throw new Error(e.error || res.status); }
        const data = await res.json();
        extracted.value = data.text;
        document.getElementById('pdf-result-meta').textContent = `${file.name} · ${data.pages} page${data.pages !== 1 ? 's' : ''} · ${data.text.length.toLocaleString()} characters extracted`;
        progress.style.display = 'none';
        result.style.display = 'block';
      } catch (err) {
        progress.style.display = 'none';
        dropZone.style.display = 'flex';
        alert('PDF extraction failed: ' + err.message);
      }
      fileInput.value = '';
    }

    function pasteExtractedTo(type) {
      const text = extracted.value;
      if (!text) { alert('No extracted text to paste.'); return; }

      // Switch to that editor tab
      const btn = document.querySelector(`.editor-tab-btn[data-editor-tab="${type}"]`);
      if (btn) btn.click();

      const ta = document.getElementById(`editor-${type}`);
      if (!ta.value.trim() || confirm('This will replace the existing content. Continue?')) {
        ta.value = text;
        setEditorStatus(`Pasted ${text.length.toLocaleString()} characters from PDF — review and save when ready.`);
      }
    }
  }

  function setEditorStatus(msg) {
    document.getElementById('editor-save-status').textContent = msg;
  }

  // ---- HTTP helpers ----

  async function apiPut(path, body) {
    const res = await fetch(API_BASE + path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || res.status); }
    return res.json();
  }

  async function apiPatch(path, body) {
    const res = await fetch(API_BASE + path, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || res.status); }
    return res.json();
  }

  async function apiDelete(path) {
    const res = await fetch(API_BASE + path, { method: 'DELETE' });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || res.status); }
    return res.json();
  }

  // ---------------------------------------------------------------
  // 18. Guide page — renders GUIDE.md inside the app
  // ---------------------------------------------------------------
  let guideLoaded = false;
  async function loadGuidePage() {
    if (guideLoaded) return;
    const container = document.getElementById('guide-container');
    try {
      const md = await apiGet('/api/guide');
      container.innerHTML = window.marked ? window.marked.parse(md) : md.replace(/\n/g,'<br>');
      guideLoaded = true;
    } catch (err) {
      container.innerHTML = '<p class="muted">Could not load guide.</p>';
    }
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
