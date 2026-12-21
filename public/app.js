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

  let pendingUnlockPromise = null;
  function promptAdminUnlock() {
    if (pendingUnlockPromise) return pendingUnlockPromise;
    pendingUnlockPromise = new Promise((resolve) => {
      const modal = document.getElementById('admin-login-modal');
      const form = document.getElementById('admin-login-form');
      const input = document.getElementById('admin-login-input');
      const errEl = document.getElementById('admin-login-error');
      const eyeBtn = document.getElementById('admin-login-eye');
      const closeBtn = document.getElementById('admin-login-close');
      const cancelBtn = document.getElementById('admin-login-cancel');
      const submitBtn = document.getElementById('admin-login-submit');

      if (!modal || !form || !input) {
        pendingUnlockPromise = null;
        return resolve(false);
      }

      errEl.style.display = 'none';
      errEl.textContent = '';
      input.value = '';
      input.type = 'password';
      modal.style.display = 'flex';
      setTimeout(() => input.focus(), 50);

      function cleanup(result) {
        modal.style.display = 'none';
        form.onsubmit = null;
        closeBtn.onclick = null;
        cancelBtn.onclick = null;
        eyeBtn.onclick = null;
        pendingUnlockPromise = null;
        resolve(result);
      }

      eyeBtn.onclick = () => {
        input.type = input.type === 'password' ? 'text' : 'password';
      };
      closeBtn.onclick = () => cleanup(false);
      cancelBtn.onclick = () => cleanup(false);

      form.onsubmit = async (e) => {
        e.preventDefault();
        const key = input.value.trim();
        if (!key) {
          errEl.textContent = 'Please enter your Admin Passkey.';
          errEl.style.display = 'block';
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = 'Checking…';
        try {
          const r = await fetch(API_BASE + '/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ key })
          });
          if (!r.ok) {
            const d = await r.json().catch(() => ({}));
            errEl.textContent = d.error || 'Invalid passkey.';
            errEl.style.display = 'block';
            submitBtn.disabled = false;
            submitBtn.textContent = 'Unlock';
            return;
          }
          localStorage.removeItem('study_hub_admin_key');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Unlock';
          cleanup(true);
        } catch (err) {
          errEl.textContent = 'Network error. Please try again.';
          errEl.style.display = 'block';
          submitBtn.disabled = false;
          submitBtn.textContent = 'Unlock';
        }
      };
    });
    return pendingUnlockPromise;
  }

  function getAdminApiKey() {
    return localStorage.getItem('study_hub_admin_key') || '';
  }

  function getAdminHeaders() {
    return {
      'Content-Type': 'application/json',
      'x-api-key': getAdminApiKey()
    };
  }

  async function apiGet(path) {
    const headers = {};
    if (path.startsWith('/api/admin') || path.startsWith('/api/ai/config') || path.startsWith('/api/ai/test')) {
      headers['x-api-key'] = getAdminApiKey();
    }
    let res = await fetch(API_BASE + path, { headers });
    if (res.status === 401 && (path.startsWith('/api/admin') || path.startsWith('/api/ai/config') || path.startsWith('/api/ai/test'))) {
      if (await promptAdminUnlock()) {
        delete headers['x-api-key'];
        res = await fetch(API_BASE + path, { headers });
      }
    }
    if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
    const ct = res.headers.get('content-type') || '';
    return ct.includes('application/json') ? res.json() : res.text();
  }

  async function apiPost(path, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (path.startsWith('/api/admin') || path.startsWith('/api/ai/config') || path.startsWith('/api/ai/test') || path.startsWith('/api/ai/generate-chapter')) {
      headers['x-api-key'] = getAdminApiKey();
    }
    let res = await fetch(API_BASE + path, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });
    if (res.status === 401 && (path.startsWith('/api/admin') || path.startsWith('/api/ai/config') || path.startsWith('/api/ai/test') || path.startsWith('/api/ai/generate-chapter'))) {
      if (await promptAdminUnlock()) {
        delete headers['x-api-key'];
        res = await fetch(API_BASE + path, {
          method: 'POST',
          headers,
          body: JSON.stringify(body)
        });
      }
    }
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || `POST ${path} failed: ${res.status}`);
    }
    return res.json();
  }

  const CACHE_DB_NAME = 'study-hub-offline-cache';
  const CACHE_DB_VERSION = 2;
  const CACHE_STORE_NAME = 'lessonContent';
  const FILES_STORE_NAME = 'offlineFiles';

  let cacheDbPromise = null;
  function openOfflineCacheDb() {
    if (cacheDbPromise) return cacheDbPromise;
    cacheDbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB is not supported in this browser'));
      const req = window.indexedDB.open(CACHE_DB_NAME, CACHE_DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = req.result;
        if (!db.objectStoreNames.contains(CACHE_STORE_NAME)) {
          const store = db.createObjectStore(CACHE_STORE_NAME, { keyPath: 'id' });
          store.createIndex('byLesson', 'lessonId', { unique: false });
        }
        if (!db.objectStoreNames.contains(FILES_STORE_NAME)) {
          const fileStore = db.createObjectStore(FILES_STORE_NAME, { keyPath: 'id' });
          fileStore.createIndex('byCategory', 'category', { unique: false });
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

  // ---------------------------------------------------------------
  // Universal Offline Storage Helpers (Cache API + IndexedDB Meta)
  // ---------------------------------------------------------------
  async function saveOfflineFile(item) {
    // item: { id, title, category, url, filename }
    const res = await fetch(item.url);
    if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);

    if (window.caches) {
      const cache = await caches.open('study-hub-offline-v1');
      await cache.put(item.url, res.clone());
    }

    const blob = await res.blob();
    const sizeBytes = blob.size;
    const db = await openOfflineCacheDb();
    if (db) {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FILES_STORE_NAME, 'readwrite');
        const store = tx.objectStore(FILES_STORE_NAME);
        store.put({
          id: item.id || item.url,
          title: item.title,
          category: item.category || 'other',
          url: item.url,
          filename: item.filename || item.title,
          sizeBytes: sizeBytes,
          downloadedAt: new Date().toISOString()
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }

    window.dispatchEvent(new CustomEvent('offline-storage-updated'));
    return sizeBytes;
  }

  async function isOfflineFileSaved(url) {
    if (!url) return false;
    if (window.caches) {
      const cache = await caches.open('study-hub-offline-v1');
      const match = await cache.match(url);
      if (match) return true;
    }
    const db = await openOfflineCacheDb();
    if (db) {
      return new Promise((resolve) => {
        const tx = db.transaction(FILES_STORE_NAME, 'readonly');
        const store = tx.objectStore(FILES_STORE_NAME);
        const req = store.get(url);
        req.onsuccess = () => resolve(!!req.result);
        req.onerror = () => resolve(false);
      });
    }
    return false;
  }

  async function deleteOfflineFile(id, url) {
    if (window.caches && url) {
      const cache = await caches.open('study-hub-offline-v1');
      await cache.delete(url);
    }
    const db = await openOfflineCacheDb();
    if (db) {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FILES_STORE_NAME, 'readwrite');
        const store = tx.objectStore(FILES_STORE_NAME);
        store.delete(id || url);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
    window.dispatchEvent(new CustomEvent('offline-storage-updated'));
  }

  async function getAllOfflineFiles() {
    const db = await openOfflineCacheDb();
    if (!db) return [];
    return new Promise((resolve) => {
      const tx = db.transaction(FILES_STORE_NAME, 'readonly');
      const store = tx.objectStore(FILES_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  async function getAllCachedLessons() {
    const db = await openOfflineCacheDb();
    if (!db) return [];
    return new Promise((resolve) => {
      const tx = db.transaction(CACHE_STORE_NAME, 'readonly');
      const store = tx.objectStore(CACHE_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = req.result || [];
        const byLesson = {};
        for (const it of items) {
          if (!byLesson[it.lessonId]) {
            byLesson[it.lessonId] = {
              lessonId: it.lessonId,
              subjectKey: it.subjectKey,
              lessonNumber: it.lessonNumber,
              types: [],
              updatedAt: it.updatedAt,
              sizeBytes: 0
            };
          }
          byLesson[it.lessonId].types.push(it.type);
          byLesson[it.lessonId].sizeBytes += (it.content ? it.content.length : 0);
        }
        resolve(Object.values(byLesson));
      };
      req.onerror = () => resolve([]);
    });
  }

  async function deleteOfflineLesson(lessonId) {
    const db = await openOfflineCacheDb();
    if (!db) return;
    return new Promise((resolve) => {
      const tx = db.transaction(CACHE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(CACHE_STORE_NAME);
      for (const type of ['notes', 'qa', 'mcq']) {
        store.delete(`${lessonId}:${type}`);
      }
      tx.oncomplete = () => {
        window.dispatchEvent(new CustomEvent('offline-storage-updated'));
        resolve();
      };
      tx.onerror = () => resolve();
    });
  }

  async function clearAllOfflineStorage() {
    if (window.caches) {
      await caches.delete('study-hub-offline-v1');
      await caches.delete('study-hub-runtime-v1');
    }
    const db = await openOfflineCacheDb();
    if (db) {
      await new Promise((resolve) => {
        const tx = db.transaction([CACHE_STORE_NAME, FILES_STORE_NAME], 'readwrite');
        tx.objectStore(CACHE_STORE_NAME).clear();
        tx.objectStore(FILES_STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    window.dispatchEvent(new CustomEvent('offline-storage-updated'));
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
    const filename = (type === 'notes' || type === 'notes-old')
      ? lesson.noteFile
      : (type === 'qa-old'
          ? lesson.noteFile.replace(/_Notes\.md$/i, '_QA.md').replace(/Notes\.md$/i, 'QA.md')
          : lesson.noteFile.replace(/_Notes\.md$/i, `_${type.toUpperCase()}.md`).replace(/Notes\.md$/i, `${type.toUpperCase()}.md`));

    const cached = await cacheGet(subjectKey, lesson.number, type);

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

  let deferredInstallPrompt = null;
  function initPwaInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      const btn = document.getElementById('btn-install-pwa');
      if (btn) btn.style.display = 'inline-flex';
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      const btn = document.getElementById('btn-install-pwa');
      if (btn) btn.style.display = 'none';
      console.log('[PWA] Study Hub was installed successfully');
    });

    const installBtn = document.getElementById('btn-install-pwa');
    if (installBtn && !installBtn.dataset.bound) {
      installBtn.dataset.bound = 'true';
      installBtn.addEventListener('click', async () => {
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          const { outcome } = await deferredInstallPrompt.userChoice;
          if (outcome === 'accepted') {
            installBtn.style.display = 'none';
          }
          deferredInstallPrompt = null;
        } else {
          const isIOS = /ipad|iphone|ipod/.test(navigator.userAgent.toLowerCase());
          if (isIOS) {
            alert("To install Study Hub on iOS (iPhone/iPad):\n1. Tap the Share button (square with arrow) at the bottom of Safari.\n2. Scroll down and tap 'Add to Home Screen'.");
          } else {
            alert("To install Study Hub:\nOpen your browser menu (⋮) and tap 'Install app' or 'Add to Home Screen'.");
          }
        }
      });
    }

    const isIOS = /ipad|iphone|ipod/.test(navigator.userAgent.toLowerCase());
    const isStandalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
    if (isIOS && !isStandalone) {
      const btn = document.getElementById('btn-install-pwa');
      if (btn) btn.style.display = 'inline-flex';
    }
  }

  async function registerServiceWorker() {
    initPwaInstall();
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
    notesVersion: localStorage_safeGet('study_hub_notes_version') || 'new',
    flashcards: [],
    flashcardIndex: 0,

    // Practice page
    practiceSubjectKey: null,
    practiceLesson: null,
    practiceFlashcards: [],
    practiceFlashcardIndex: 0,
    practiceFcFilter: 'all', // 'all' | '1' | '2' | '3'
    quiz: {
      questions: [],
      index: 0,
      score: 0,
      review: [],   // { question, picked, correct, isRight, options, explanation }
      mode: 'standard', // 'standard' | 'timed-15' | 'timed-30' | 'timed-60'
      timedMode: false,
      timeLimitSeconds: 0,
      timeRemainingSeconds: 0,
      timerInterval: null,
      startTime: null,
      isWeakReview: false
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

    window.addEventListener('online', () => {
      updateDownloadButtonState();
      flushSyncQueue();
    });
    window.addEventListener('offline', updateDownloadButtonState);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        flushSyncQueue();
      }
    });
    registerServiceWorker();

    // 1. Immediately hydrate from localStorage backup for 0ms startup and full offline reliability
    const localSaved = localStorage_safeGet('study_hub_progress_local');
    if (localSaved) {
      try {
        state.progress = normalizeProgress(JSON.parse(localSaved));
      } catch (_) {}
    }

    try {
      const [subjects, remoteProgress] = await Promise.all([
        apiGet('/api/subjects'),
        apiGet('/api/progress').catch(() => null)
      ]);
      state.subjects = subjects;
      if (remoteProgress) {
        state.progress = mergeProgress(state.progress, remoteProgress);
        saveProgressLocal();
        if (localStorage_safeGet('study_hub_sync_pending')) {
          flushSyncQueue();
        }
      } else if (!state.progress) {
        state.progress = normalizeProgress({});
      }
    } catch (err) {
      console.warn('Network offline or initial fetch failed, using local/cached state:', err);
      if (!state.subjects) state.subjects = [];
      if (!state.progress) state.progress = normalizeProgress({});
    }

    renderWeightageBlueprint();
    renderDashboard();
    populateReaderSelectors();
    populatePracticeSelectors();
    applySavedTheme();
    const srvUrlEl = document.getElementById('app-server-url');
    if (srvUrlEl) srvUrlEl.textContent = window.location.origin;
    updateDownloadButtonState();
  }

  function normalizeProgress(p) {
    p = p || {};
    return {
      completedLessons: p.completedLessons || {},
      examCommencementDate: p.examCommencementDate || null,
      dailyStudyGoals: Object.assign(
        { targetMinutes: 60, completedToday: 0, lastUpdated: null },
        p.dailyStudyGoals || {}
      ),
      annotations: p.annotations || {},
      textbookAnnotations: p.textbookAnnotations || {},
      quizScores: p.quizScores || {},
      flashcardMastery: p.flashcardMastery || {},
      weakQuestions: Array.isArray(p.weakQuestions) ? p.weakQuestions : []
    };
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  // Local storage safe utilities
  function localStorage_safeGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function localStorage_safeSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* no-op */ }
  }
  function localStorage_safeRemove(key) {
    try { window.localStorage.removeItem(key); } catch (e) { /* no-op */ }
  }

  function saveProgressLocal() {
    if (!state.progress) return;
    localStorage_safeSet('study_hub_progress_local', JSON.stringify(state.progress));
  }

  async function saveProgress() {
    saveProgressLocal();
    if (navigator.onLine) {
      try {
        await apiPost('/api/progress', state.progress);
        localStorage_safeRemove('study_hub_sync_pending');
      } catch (err) {
        console.warn('[Sync] Failed to sync progress to server; stored locally for retry:', err);
        localStorage_safeSet('study_hub_sync_pending', 'true');
      }
    } else {
      localStorage_safeSet('study_hub_sync_pending', 'true');
    }
  }

  async function flushSyncQueue() {
    if (!navigator.onLine || !state.progress) return;
    const hasPending = localStorage_safeGet('study_hub_sync_pending');
    if (!hasPending) return;
    try {
      await apiPost('/api/progress', state.progress);
      localStorage_safeRemove('study_hub_sync_pending');
      console.log('[Sync] Offline progress successfully flushed to server');
    } catch (err) {
      console.warn('[Sync] Flush sync failed, will retry later:', err);
    }
  }

  function mergeProgress(local, remote) {
    if (!remote) return local || normalizeProgress({});
    if (!local) return normalizeProgress(remote);

    const merged = normalizeProgress(remote);

    // 1. Completed lessons union
    merged.completedLessons = Object.assign({}, remote.completedLessons || {}, local.completedLessons || {});

    // 2. Exam commencement date
    merged.examCommencementDate = local.examCommencementDate || remote.examCommencementDate || null;

    // 3. Daily study goals (take highest for today)
    const rGoal = remote.dailyStudyGoals || {};
    const lGoal = local.dailyStudyGoals || {};
    const target = lGoal.targetMinutes || rGoal.targetMinutes || 60;
    let completed = 0;
    let lastDate = lGoal.lastUpdated || rGoal.lastUpdated || todayStr();

    if (lGoal.lastUpdated === todayStr() && rGoal.lastUpdated === todayStr()) {
      completed = Math.max(lGoal.completedToday || 0, rGoal.completedToday || 0);
    } else if (lGoal.lastUpdated === todayStr()) {
      completed = lGoal.completedToday || 0;
      lastDate = todayStr();
    } else if (rGoal.lastUpdated === todayStr()) {
      completed = rGoal.completedToday || 0;
      lastDate = todayStr();
    }
    merged.dailyStudyGoals = {
      targetMinutes: target,
      completedToday: completed,
      lastUpdated: lastDate
    };

    // 4. Annotations & textbookAnnotations
    merged.annotations = mergeAnnotationMaps(remote.annotations, local.annotations);
    merged.textbookAnnotations = mergeAnnotationMaps(remote.textbookAnnotations, local.textbookAnnotations);

    // 5. Quiz scores (keep highest score)
    merged.quizScores = Object.assign({}, remote.quizScores || {});
    if (local.quizScores) {
      for (const [subj, lessons] of Object.entries(local.quizScores)) {
        if (!merged.quizScores[subj]) merged.quizScores[subj] = {};
        for (const [lnum, lscore] of Object.entries(lessons)) {
          const rscore = merged.quizScores[subj][lnum];
          if (!rscore || (lscore && lscore.correct > rscore.correct)) {
            merged.quizScores[subj][lnum] = lscore;
          }
        }
      }
    }

    // 6. Flashcard mastery
    merged.flashcardMastery = Object.assign({}, remote.flashcardMastery || {});
    if (local.flashcardMastery) {
      for (const [subj, terms] of Object.entries(local.flashcardMastery)) {
        if (!merged.flashcardMastery[subj]) merged.flashcardMastery[subj] = {};
        for (const [term, data] of Object.entries(terms)) {
          const rData = merged.flashcardMastery[subj][term];
          if (!rData || (data && (!rData.date || data.date >= rData.date))) {
            merged.flashcardMastery[subj][term] = data;
          }
        }
      }
    }

    // 7. Weak questions revision queue
    const weakMap = new Map();
    (remote.weakQuestions || []).forEach(q => { if (q && q.question) weakMap.set(q.question, q); });
    (local.weakQuestions || []).forEach(q => { if (q && q.question) weakMap.set(q.question, q); });
    merged.weakQuestions = Array.from(weakMap.values());

    return merged;
  }

  function mergeAnnotationMaps(remoteMap, localMap) {
    const res = Object.assign({}, remoteMap || {});
    if (!localMap) return res;
    for (const [subj, lessons] of Object.entries(localMap)) {
      if (!res[subj]) res[subj] = {};
      for (const [lnum, arr] of Object.entries(lessons)) {
        if (!res[subj][lnum]) {
          res[subj][lnum] = arr;
        } else if (Array.isArray(arr)) {
          const seen = new Set((res[subj][lnum] || []).map(a => a.id || `${a.text}_${a.occurrence}`));
          for (const item of arr) {
            const key = item.id || `${item.text}_${item.occurrence}`;
            if (!seen.has(key)) {
              seen.add(key);
              res[subj][lnum].push(item);
            }
          }
        }
      }
    }
    return res;
  }

  // Weak Question Revision Queue Helpers
  function addWeakQuestion(item) {
    if (!state.progress) return;
    if (!state.progress.weakQuestions) state.progress.weakQuestions = [];
    const idx = state.progress.weakQuestions.findIndex(q => q.question === item.question && q.subjectKey === item.subjectKey);
    if (idx >= 0) {
      state.progress.weakQuestions[idx] = item;
    } else {
      state.progress.weakQuestions.push(item);
    }
    saveProgress();
    renderRevisionQueueWidget();
  }

  function removeWeakQuestion(subjectKey, questionText) {
    if (!state.progress || !state.progress.weakQuestions) return;
    const initialLen = state.progress.weakQuestions.length;
    state.progress.weakQuestions = state.progress.weakQuestions.filter(q => 
      !(q.question === questionText && (!subjectKey || q.subjectKey === subjectKey))
    );
    if (state.progress.weakQuestions.length !== initialLen) {
      saveProgress();
      renderRevisionQueueWidget();
    }
  }

  function getWeakQuestionsCount(subjectKey) {
    if (!state.progress || !state.progress.weakQuestions) return 0;
    if (!subjectKey) return state.progress.weakQuestions.length;
    return state.progress.weakQuestions.filter(q => q.subjectKey === subjectKey).length;
  }

  // Leitner Spaced Repetition Flashcard Helpers
  function getTermMastery(subjectKey, term) {
    if (!state.progress || !state.progress.flashcardMastery || !subjectKey || !term) return null;
    const subjMap = state.progress.flashcardMastery[subjectKey];
    return subjMap ? subjMap[term.toLowerCase()] : null;
  }

  function setTermMastery(subjectKey, term, box) {
    if (!state.progress) return;
    if (!state.progress.flashcardMastery) state.progress.flashcardMastery = {};
    if (!state.progress.flashcardMastery[subjectKey]) state.progress.flashcardMastery[subjectKey] = {};
    state.progress.flashcardMastery[subjectKey][term.toLowerCase()] = {
      box: Number(box),
      date: todayStr()
    };
    saveProgress();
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
    document.querySelectorAll('.nav-btn').forEach((b) => {
      const isTarget = b.dataset.page === pageName;
      b.classList.toggle('active', isTarget);
      if (isTarget) {
        try {
          b.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        } catch (_) {}
      }
    });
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

    const weakBtn = document.getElementById('btn-practice-weak-areas');
    if (weakBtn && !weakBtn.dataset.bound) {
      weakBtn.dataset.bound = 'true';
      weakBtn.addEventListener('click', startWeakAreasQuiz);
    }

    bindAutoTimerControls();
  }

  function renderRevisionQueueWidget() {
    const countEl = document.getElementById('revision-queue-count');
    const badgeEl = document.getElementById('revision-badge');
    const btnCountEl = document.getElementById('revision-btn-count');
    const subEl = document.getElementById('revision-queue-sub');
    const total = getWeakQuestionsCount();

    if (countEl) countEl.textContent = total;
    if (badgeEl) badgeEl.textContent = total === 1 ? '1 Question' : `${total} Questions`;
    if (btnCountEl) btnCountEl.textContent = total;
    if (subEl) {
      subEl.textContent = total === 0 
        ? 'All caught up! No mistakes currently queued.' 
        : `${total} question${total === 1 ? '' : 's'} flagged for practice from quizzes.`;
    }
    const btn = document.getElementById('btn-practice-weak-areas');
    if (btn) btn.disabled = total === 0;
  }

  function startWeakAreasQuiz() {
    const list = state.progress.weakQuestions || [];
    if (!list.length) {
      showToast('Revision Queue is empty! Great job.');
      return;
    }
    navigateTo('practice');
    // Switch to Quiz tab
    const quizTabBtn = document.querySelector('.practice-tab-btn[data-practice-tab="quiz"]');
    if (quizTabBtn) quizTabBtn.click();

    // Setup quiz state from weak questions
    state.quiz.questions = list.map(q => ({
      question: q.question,
      options: q.options && q.options.length ? q.options : [
        { letter: 'A', text: 'Option A' },
        { letter: 'B', text: 'Option B' },
        { letter: 'C', text: 'Option C' },
        { letter: 'D', text: 'Option D' }
      ],
      answerLetter: q.answerLetter || q.correct || 'A',
      explanation: q.explanation || '',
      subjectKey: q.subjectKey,
      lessonNumber: q.lessonNumber
    }));
    state.quiz.isWeakReview = true;
    state.quiz.timedMode = false;
    state.quiz.index = 0;
    state.quiz.score = 0;
    state.quiz.review = [];

    document.getElementById('quiz-intro').style.display = 'none';
    document.getElementById('quiz-results').style.display = 'none';
    document.getElementById('quiz-active').style.display = 'block';

    const timerBanner = document.getElementById('quiz-timer-banner');
    if (timerBanner) timerBanner.style.display = 'none';

    renderQuizQuestion();
    showToast(`Started revision quiz with ${list.length} questions!`);
  }

  let autoTimerInterval = null;
  let autoTimerTotalSeconds = 25 * 60;
  let autoTimerRemainingSeconds = 25 * 60;
  let autoTimerState = 'idle'; // 'idle' | 'running' | 'paused'

  function playStudyChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.18); // A5
      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
      osc.start();
      osc.stop(ctx.currentTime + 0.9);
    } catch (_) {}
  }

  function notifyTimerComplete(mins) {
    playStudyChime();
    if (navigator.vibrate) {
      try { navigator.vibrate([200, 100, 200, 100, 300]); } catch (_) {}
    }
    if (window.Notification && Notification.permission === 'granted') {
      try {
        new Notification('🎯 Study Session Completed!', {
          body: `Great job! You finished your ${mins} min focus session. +${mins}m added to your daily study goal.`,
          icon: '/icons/icon-192.png'
        });
      } catch (_) {}
    }
    showToast(`🎉 Focus session completed! +${mins} min added to daily goal.`);
  }

  function formatTimerDigits(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function updateTimerDisplay() {
    const el = document.getElementById('auto-timer-digits');
    if (el) el.textContent = formatTimerDigits(autoTimerRemainingSeconds);
    const startBtn = document.getElementById('btn-auto-timer-start');
    if (startBtn) {
      if (autoTimerState === 'running') {
        startBtn.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
        startBtn.style.background = 'var(--ink-muted)';
      } else if (autoTimerState === 'paused') {
        startBtn.innerHTML = '<i class="fa-solid fa-play"></i> Resume';
        startBtn.style.background = 'var(--accent)';
      } else {
        startBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start';
        startBtn.style.background = 'var(--accent)';
      }
    }
  }

  function bindAutoTimerControls() {
    const btnModeManual = document.getElementById('btn-timer-mode-manual');
    const btnModeAuto = document.getElementById('btn-timer-mode-auto');
    const panelManual = document.getElementById('goal-controls-manual');
    const panelAuto = document.getElementById('goal-controls-auto');

    if (btnModeManual && btnModeAuto && panelManual && panelAuto && !btnModeManual.dataset.bound) {
      btnModeManual.dataset.bound = 'true';
      btnModeManual.addEventListener('click', () => {
        btnModeManual.classList.add('active');
        btnModeAuto.classList.remove('active');
        panelManual.style.display = 'flex';
        panelAuto.style.display = 'none';
      });
      btnModeAuto.addEventListener('click', () => {
        btnModeAuto.classList.add('active');
        btnModeManual.classList.remove('active');
        panelManual.style.display = 'none';
        panelAuto.style.display = 'flex';
      });
    }

    const presetSelect = document.getElementById('auto-timer-preset');
    const startTimerBtn = document.getElementById('btn-auto-timer-start');
    const resetTimerBtn = document.getElementById('btn-auto-timer-reset');

    if (presetSelect && !presetSelect.dataset.bound) {
      presetSelect.dataset.bound = 'true';
      presetSelect.addEventListener('change', () => {
        if (autoTimerState === 'running') {
          if (!confirm('A timer is currently running. Switch duration and reset?')) {
            presetSelect.value = String(Math.round(autoTimerTotalSeconds / 60));
            return;
          }
          clearInterval(autoTimerInterval);
        }
        autoTimerState = 'idle';
        const mins = parseInt(presetSelect.value, 10) || 25;
        autoTimerTotalSeconds = mins * 60;
        autoTimerRemainingSeconds = autoTimerTotalSeconds;
        updateTimerDisplay();
      });
    }

    if (startTimerBtn && !startTimerBtn.dataset.bound) {
      startTimerBtn.dataset.bound = 'true';
      startTimerBtn.addEventListener('click', () => {
        if (window.Notification && Notification.permission === 'default') {
          Notification.requestPermission().catch(() => {});
        }

        if (autoTimerState === 'running') {
          clearInterval(autoTimerInterval);
          autoTimerState = 'paused';
          updateTimerDisplay();
          return;
        }

        autoTimerState = 'running';
        updateTimerDisplay();

        clearInterval(autoTimerInterval);
        autoTimerInterval = setInterval(() => {
          if (autoTimerRemainingSeconds > 0) {
            autoTimerRemainingSeconds--;
            updateTimerDisplay();
          } else {
            clearInterval(autoTimerInterval);
            autoTimerState = 'idle';
            const completedMins = Math.round(autoTimerTotalSeconds / 60);
            addStudyMinutes(completedMins);
            notifyTimerComplete(completedMins);
            autoTimerRemainingSeconds = autoTimerTotalSeconds;
            updateTimerDisplay();
          }
        }, 1000);
      });
    }

    if (resetTimerBtn && !resetTimerBtn.dataset.bound) {
      resetTimerBtn.dataset.bound = 'true';
      resetTimerBtn.addEventListener('click', () => {
        clearInterval(autoTimerInterval);
        autoTimerState = 'idle';
        autoTimerRemainingSeconds = autoTimerTotalSeconds;
        updateTimerDisplay();
      });
    }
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
    renderRevisionQueueWidget();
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
    document.querySelectorAll('.notes-ver-btn').forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = 'true';
      btn.addEventListener('click', () => {
        const ver = btn.dataset.notesVer === 'old' ? 'old' : 'new';
        if (state.notesVersion === ver) return;
        state.notesVersion = ver;
        localStorage_safeSet('study_hub_notes_version', ver);
        if (state.currentSubjectKey && state.currentLesson) {
          loadLesson(state.currentSubjectKey, state.currentLesson.number);
        }
      });
    });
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

    const hasOld = !!lesson.hasOldNotes;
    const effectiveVer = (state.notesVersion === 'old' && hasOld) ? 'old' : 'new';
    const verSwitch = document.getElementById('notes-version-switch');
    if (verSwitch) {
      verSwitch.style.display = hasOld ? 'inline-flex' : 'none';
      verSwitch.querySelectorAll('.notes-ver-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.notesVer === effectiveVer);
      });
    }

    const titleEl = document.getElementById('reader-lesson-title');
    if (effectiveVer === 'old') {
      titleEl.innerHTML = `Lesson ${lesson.number}: ${escapeHtml(lesson.name)} <span class="notes-old-badge">OLD NOTES</span>`;
    } else {
      titleEl.textContent = `Lesson ${lesson.number}: ${lesson.name}`;
    }
    document.getElementById('reader-subject-select').value = subjectKey;
    const lessonSelect = document.getElementById('reader-lesson-select');
    if (lessonSelect.value !== String(lessonNumber)) lessonSelect.value = lessonNumber;

    const viewer = document.getElementById('notes-viewer');
    viewer.innerHTML = '<p class="muted">Loading notes…</p>';

    try {
      const contentType = effectiveVer === 'old' ? 'notes-old' : 'notes';
      const raw = await getLessonContent(contentType, subjectKey, lesson, { cacheFirst: true });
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
      loadQA(subjectKey, lesson, 'qa-wrap', effectiveVer === 'old' ? 'qa-old' : 'qa');
    } else {
      document.getElementById('qa-wrap').innerHTML = '<p class="muted small">No Q&amp;A available for this lesson.</p>';
    }
  }

  function renderNotes(rawMarkdown) {
    const viewer = document.getElementById('notes-viewer');
    const withMath = parseMathExpressions(rawMarkdown);
    const html = window.marked ? (window.DOMPurify ? window.DOMPurify.sanitize(window.marked.parse(withMath)) : window.marked.parse(withMath)) : withMath;
    viewer.innerHTML = html;
    // Tag Why? and Mnemonic:/Remember: callout boxes (from study-notes convention)
    viewer.querySelectorAll('p').forEach((p) => {
      const strong = p.querySelector('strong:first-child');
      if (!strong) return;
      const txt = (strong.textContent || '').trim().toLowerCase();
      if (txt.startsWith('why')) {
        p.classList.add('study-box', 'study-box-why');
      } else if (txt.startsWith('mnemonic') || txt.startsWith('remember')) {
        p.classList.add('study-box', 'study-box-mnemonic');
      }
    });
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
  let pendingSelectionInTextbook = false;
  let pendingSelectionRange = null;

  function bindSelectionTooltip() {
    const tooltip = document.getElementById('selection-tooltip');

    function handleSelection() {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';
      const notesViewer = document.getElementById('notes-viewer');
      const textbookViewer = document.getElementById('textbook-article');

      const inNotes = Boolean(notesViewer && sel && sel.anchorNode && notesViewer.contains(sel.anchorNode));
      const inTextbook = Boolean(textbookViewer && sel && sel.anchorNode && textbookViewer.contains(sel.anchorNode));

      if (!text || (!inNotes && !inTextbook)) {
        tooltip.style.display = 'none';
        return;
      }

      pendingSelectionText = text;
      pendingSelectionInTextbook = inTextbook;
      try {
        pendingSelectionRange = sel.getRangeAt(0).cloneRange();
      } catch (_) {
        pendingSelectionRange = null;
      }

      if (!pendingSelectionRange) {
        tooltip.style.display = 'none';
        return;
      }

      const rect = pendingSelectionRange.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        tooltip.style.display = 'none';
        return;
      }

      const containerRect = document.body.getBoundingClientRect();
      tooltip.style.display = 'flex';
      tooltip.style.top = `${Math.max(10, rect.top - containerRect.top - 42)}px`;
      tooltip.style.left = `${Math.max(10, Math.min(window.innerWidth - 180, rect.left - containerRect.left + rect.width / 2 - 70))}px`;
    }

    document.addEventListener('mouseup', handleSelection);
    document.addEventListener('touchend', () => setTimeout(handleSelection, 60));

    document.addEventListener('mousedown', (e) => {
      if (!tooltip.contains(e.target)) {
        tooltip.style.display = 'none';
      }
    });

    tooltip.querySelectorAll('.swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        const color = btn.dataset.color;
        if (color === 'clear') {
          if (pendingSelectionInTextbook) {
            removeTextbookHighlightForSelection();
          } else {
            removeHighlightForSelection();
          }
        } else if (pendingSelectionText) {
          if (pendingSelectionInTextbook) {
            addTextbookHighlight(pendingSelectionText, color, pendingSelectionRange);
          } else {
            addHighlight(pendingSelectionText, color, pendingSelectionRange);
          }
        }
        tooltip.style.display = 'none';
        pendingSelectionRange = null;
        try { window.getSelection().removeAllRanges(); } catch (_) {}
      });
    });

    // Micro-Tutor handlers
    const popover = document.getElementById('micro-tutor-popover');
    const popoverTerm = document.getElementById('micro-tutor-term');
    const popoverBody = document.getElementById('micro-tutor-body');
    const popoverHeading = document.getElementById('micro-tutor-heading');

    async function triggerMicroTutor(mode) {
      if (!pendingSelectionText) return;
      const textToExplain = pendingSelectionText;
      tooltip.style.display = 'none';

      popoverHeading.innerHTML = mode === 'analogy' 
        ? '<i class="fa-solid fa-wand-magic-sparkles" style="color:var(--accent);"></i> Real-World Analogy'
        : '<i class="fa-solid fa-lightbulb" style="color:var(--accent);"></i> Simplified Explanation';

      popoverTerm.textContent = `"${textToExplain}"`;
      popoverBody.innerHTML = '<p class="muted small"><i class="fa-solid fa-spinner fa-spin" style="color:var(--accent);"></i> Consulting AI tutor…</p>';
      
      const tooltipTop = parseFloat(tooltip.style.top) || 120;
      const tooltipLeft = parseFloat(tooltip.style.left) || 100;
      popover.style.display = 'flex';
      popover.style.top = `${Math.max(10, tooltipTop + 36)}px`;
      popover.style.left = `${Math.min(window.innerWidth - 330, Math.max(12, tooltipLeft - 100))}px`;

      try {
        let context = '';
        if (pendingSelectionInTextbook) {
          const subj = state.subjects.find(s => s.key === textbookActiveSubject) || state.subjects[0];
          const les = subj?.lessons.find(l => l.number === textbookActiveLesson) || subj?.lessons[0];
          context = `Textbook Chapter: ${subj?.name || 'Class 12'} - Lesson ${les?.number || 1}: ${les?.name || ''}`;
        } else {
          const activeSubj = state.subjects[state.selectedSubjectIndex];
          const activeLesson = activeSubj?.lessons[state.selectedLessonIndex];
          context = activeLesson ? `${activeSubj?.name} - ${activeLesson.name}` : '';
        }

        const res = await fetch(API_BASE + '/api/ai/simplify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: textToExplain, context, mode })
        });
        if (!res.ok) {
          const e = await res.json().catch(() => ({}));
          throw new Error(e.error || `HTTP ${res.status}`);
        }
        const data = await res.json();
        const withMath = parseMathExpressions(data.result || '');
        popoverBody.innerHTML = window.marked ? (window.DOMPurify ? window.DOMPurify.sanitize(window.marked.parse(withMath)) : window.marked.parse(withMath)) : escapeHtml(data.result);
      } catch (err) {
        popoverBody.innerHTML = `<p class="muted small" style="color:var(--danger, #ef4444);"><i class="fa-solid fa-triangle-exclamation"></i> AI Tutor unavailable (${escapeHtml(err.message)}). Please check internet connection.</p>`;
      }
    }

    document.getElementById('btn-ai-explain')?.addEventListener('click', () => triggerMicroTutor('explain'));
    document.getElementById('btn-ai-analogy')?.addEventListener('click', () => triggerMicroTutor('analogy'));
    document.getElementById('btn-close-micro-tutor')?.addEventListener('click', () => { popover.style.display = 'none'; });
    document.getElementById('btn-dismiss-micro-tutor')?.addEventListener('click', () => { popover.style.display = 'none'; });
    document.getElementById('btn-copy-micro-tutor')?.addEventListener('click', () => {
      if (popoverBody) {
        navigator.clipboard.writeText(popoverBody.innerText).then(() => {
          showToast('Explanation copied');
        }).catch(() => {});
      }
    });

    document.addEventListener('mousedown', (e) => {
      if (popover && !popover.contains(e.target) && !tooltip.contains(e.target)) {
        popover.style.display = 'none';
      }
    });
  }

  function highlightRangeDirectly(range, color) {
    if (!range || range.collapsed) return null;
    const mark = document.createElement('mark');
    mark.className = `user-highlight ${color}`;
    try {
      if (range.startContainer === range.endContainer && range.startContainer.nodeType === Node.TEXT_NODE) {
        range.surroundContents(mark);
        return mark;
      }
      const fragment = range.extractContents();
      mark.appendChild(fragment);
      range.insertNode(mark);
      return mark;
    } catch (e) {
      console.warn('highlightRangeDirectly fallback', e);
      return null;
    }
  }

  function getRangeOccurrence(range, container, text) {
    try {
      const preRange = document.createRange();
      preRange.selectNodeContents(container);
      preRange.setEnd(range.startContainer, range.startOffset);
      const preText = preRange.toString();
      
      let occ = 0;
      let pos = 0;
      while ((pos = preText.indexOf(text, pos)) !== -1) {
        occ++;
        pos += text.length;
      }
      
      const prefix = preText.slice(-30);
      const postRange = document.createRange();
      postRange.selectNodeContents(container);
      postRange.setStart(range.endContainer, range.endOffset);
      const suffix = postRange.toString().slice(0, 30);
      return { occurrence: occ, prefix, suffix };
    } catch (_) {
      return { occurrence: 0, prefix: '', suffix: '' };
    }
  }

  function addHighlight(text, color, range = null) {
    if (!state.currentSubjectKey || !state.currentLesson) return;
    const subjKey = state.currentSubjectKey;
    const lessonNum = String(state.currentLesson.number);

    if (!state.progress.annotations[subjKey]) state.progress.annotations[subjKey] = {};
    if (!state.progress.annotations[subjKey][lessonNum]) state.progress.annotations[subjKey][lessonNum] = [];

    const notesViewer = document.getElementById('notes-viewer');
    let occInfo = { occurrence: 0, prefix: '', suffix: '' };
    if (range && notesViewer) {
      occInfo = getRangeOccurrence(range, notesViewer, text);
      highlightRangeDirectly(range, color);
    } else {
      applyHighlightToDom({ text, color, ...occInfo }, notesViewer);
    }

    state.progress.annotations[subjKey][lessonNum].push({
      text,
      color,
      occurrence: occInfo.occurrence,
      prefix: occInfo.prefix,
      suffix: occInfo.suffix
    });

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
    const notesViewer = document.getElementById('notes-viewer');
    list.forEach((a) => applyHighlightToDom(a, notesViewer));
  }

  // ---------------- Textbook Highlighting Helpers ----------------
  function addTextbookHighlight(text, color, range = null) {
    if (!textbookActiveSubject || !textbookActiveLesson) return;
    const subjKey = textbookActiveSubject;
    const lessonNum = String(textbookActiveLesson);

    if (!state.progress.textbookAnnotations) state.progress.textbookAnnotations = {};
    if (!state.progress.textbookAnnotations[subjKey]) state.progress.textbookAnnotations[subjKey] = {};
    if (!state.progress.textbookAnnotations[subjKey][lessonNum]) state.progress.textbookAnnotations[subjKey][lessonNum] = [];

    const tbViewer = document.getElementById('textbook-article');
    let occInfo = { occurrence: 0, prefix: '', suffix: '' };
    if (range && tbViewer) {
      occInfo = getRangeOccurrence(range, tbViewer, text);
      highlightRangeDirectly(range, color);
    } else {
      applyHighlightToDom({ text, color, ...occInfo }, tbViewer);
    }

    state.progress.textbookAnnotations[subjKey][lessonNum].push({
      text,
      color,
      occurrence: occInfo.occurrence,
      prefix: occInfo.prefix,
      suffix: occInfo.suffix
    });

    saveProgress();
  }

  function removeTextbookHighlightForSelection() {
    if (!pendingSelectionText || !textbookActiveSubject || !textbookActiveLesson) return;
    const subjKey = textbookActiveSubject;
    const lessonNum = String(textbookActiveLesson);
    const list = (state.progress.textbookAnnotations?.[subjKey] || {})[lessonNum] || [];
    const idx = list.findIndex((a) => a.text === pendingSelectionText);
    if (idx !== -1) list.splice(idx, 1);

    if (currentTextbookRaw) {
      const articleEl = document.getElementById('textbook-article');
      if (articleEl) {
        const withMath = parseMathExpressions(currentTextbookRaw);
        articleEl.innerHTML = window.marked ? (window.DOMPurify ? window.DOMPurify.sanitize(window.marked.parse(withMath)) : window.marked.parse(withMath)) : withMath;
        applySavedTextbookHighlightsToDom();
      }
    }
    saveProgress();
  }

  function applySavedTextbookHighlightsToDom() {
    if (!textbookActiveSubject || !textbookActiveLesson) return;
    const subjKey = textbookActiveSubject;
    const lessonNum = String(textbookActiveLesson);
    const list = (state.progress.textbookAnnotations?.[subjKey] || {})[lessonNum] || [];
    const tbViewer = document.getElementById('textbook-article');
    if (!tbViewer) return;
    list.forEach((a) => applyHighlightToDom(a, tbViewer));
  }

  /**
   * DOM-safe recursive text highlighting with exact occurrence matching.
   * Walks text nodes under target container and wraps only the exact occurrence
   * of `text` in a <mark>, without touching KaTeX, scripts, or existing marks.
   */
  function applyHighlightToDom(annotation, targetContainer = null) {
    const viewer = targetContainer || document.getElementById('notes-viewer');
    if (!viewer || !annotation) return;

    const text = typeof annotation === 'string' ? annotation : annotation.text;
    const color = typeof annotation === 'object' ? annotation.color : 'yellow';
    const targetOcc = typeof annotation === 'object' && typeof annotation.occurrence === 'number' ? annotation.occurrence : null;

    if (!text) return;

    const walker = document.createTreeWalker(viewer, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parentTag = node.parentNode && node.parentNode.nodeName;
        if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'MARK') {
          return NodeFilter.FILTER_REJECT;
        }
        if (node.parentNode && node.parentNode.closest && (node.parentNode.closest('.katex') || node.parentNode.closest('mark.user-highlight'))) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const textNodes = [];
    let n;
    while ((n = walker.nextNode())) {
      textNodes.push(n);
    }

    let globalOcc = 0;
    for (const node of textNodes) {
      let searchPos = 0;
      while (true) {
        const idx = node.nodeValue.indexOf(text, searchPos);
        if (idx === -1) break;

        const isMatch = (targetOcc === null) ? true : (globalOcc === targetOcc);
        globalOcc++;

        if (isMatch) {
          const range = document.createRange();
          range.setStart(node, idx);
          range.setEnd(node, idx + text.length);
          const mark = document.createElement('mark');
          mark.className = `user-highlight ${color}`;
          try {
            range.surroundContents(mark);
          } catch (_) {
            try {
              const fragment = range.extractContents();
              mark.appendChild(fragment);
              range.insertNode(mark);
            } catch (__) {}
          }
          return; // highlight successfully applied to target occurrence
        }

        searchPos = idx + text.length;
      }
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

  function getBoxBadgeHtml(box) {
    if (box === 1) return '<span class="fc-box-pill box-1"><i class="fa-solid fa-rotate-left"></i> Box 1</span>';
    if (box === 2) return '<span class="fc-box-pill box-2"><i class="fa-solid fa-clock"></i> Box 2</span>';
    if (box === 3) return '<span class="fc-box-pill box-3"><i class="fa-solid fa-award"></i> Mastered</span>';
    return '<span class="fc-box-pill unseen">Unreviewed</span>';
  }

  function getLeitnerRatingRowHtml(subjectKey, term) {
    return `
      <div class="fc-leitner-row" onclick="event.stopPropagation();">
        <button class="fc-leitner-btn box-1" data-box="1" title="Review daily"><i class="fa-solid fa-rotate-left"></i> Hard (Box 1)</button>
        <button class="fc-leitner-btn box-2" data-box="2" title="Review in 3 days"><i class="fa-solid fa-clock"></i> Good (Box 2)</button>
        <button class="fc-leitner-btn box-3" data-box="3" title="Mastered"><i class="fa-solid fa-award"></i> Mastered</button>
      </div>
    `;
  }

  function renderCurrentFlashcard() {
    const wrap = document.getElementById('flashcard-wrap');
    if (!state.flashcards.length) {
      wrap.innerHTML = '<p class="muted small">No key terms detected for this lesson yet.</p>';
      return;
    }
    const card = state.flashcards[state.flashcardIndex];
    const subjKey = state.currentSubjectKey;
    const mastery = getTermMastery(subjKey, card.term);
    const boxBadge = getBoxBadgeHtml(mastery?.box);

    wrap.innerHTML = `
      <div class="flashcard-inner">
        <div class="flashcard" id="flashcard-face" style="min-height:160px; display:flex; flex-direction:column; justify-content:center; position:relative;">
          <span class="fc-face-label" id="flashcard-face-label" style="position:absolute; top:8px; left:12px; font-size:0.65rem; font-weight:700; text-transform:uppercase; color:var(--accent);">Term</span>
          ${boxBadge}
          <span id="flashcard-text" style="padding:14px 6px; font-size:1.05rem; line-height:1.4;">${escapeHtml(card.term)}</span>
          <span class="fc-hint">Tap to flip</span>
        </div>
        <div id="flashcard-leitner-controls" style="display:none;">
          ${getLeitnerRatingRowHtml(subjKey, card.term)}
        </div>
      </div>
    `;
    let flipped = false;
    document.getElementById('flashcard-face').addEventListener('click', function () {
      flipped = !flipped;
      document.getElementById('flashcard-text').textContent = flipped ? card.def : card.term;
      const label = document.getElementById('flashcard-face-label');
      if (label) label.textContent = flipped ? 'Definition' : 'Term';
      const controls = document.getElementById('flashcard-leitner-controls');
      if (controls) controls.style.display = flipped ? 'block' : 'none';
    });

    wrap.querySelectorAll('.fc-leitner-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const box = parseInt(btn.dataset.box, 10);
        setTermMastery(subjKey, card.term, box);
        renderCurrentFlashcard();
      });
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
  async function loadQA(subjectKey, lesson, containerId, qaType) {
    containerId = containerId || 'qa-wrap';
    qaType = qaType || 'qa';
    const wrap = document.getElementById(containerId);
    wrap.innerHTML = '<p class="muted small">Loading questions…</p>';

    const qaFilename = lesson.noteFile.replace(/Notes\.md$/i, 'QA.md').replace(/_Notes\.md$/i, '_QA.md');
    try {
      const raw = await getLessonContent(qaType, subjectKey, lesson, { cacheFirst: true });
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
        <div class="qa-btn-row">
          <button class="reveal-btn"><i class="fa-solid fa-eye"></i> Reveal &amp; Compare</button>
          <button class="ai-grade-btn"><i class="fa-solid fa-wand-magic-sparkles"></i> Grade with AI</button>
        </div>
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
        <div class="ai-grade-container" style="display:none;"></div>
      `;

      const textarea = item.querySelector('.recall-draft-input');
      const revealBtn = item.querySelector('.reveal-btn');
      const aiGradeBtn = item.querySelector('.ai-grade-btn');
      const compareBlock = item.querySelector('.qa-compare');
      const draftDisplay = item.querySelector('.qa-draft-display');
      const modelDisplay = item.querySelector('.qa-model-display');
      const gradeContainer = item.querySelector('.ai-grade-container');

      function revealComparison() {
        draftDisplay.textContent = textarea.value.trim() || '(left blank)';
        textarea.style.display = 'none';
        revealBtn.style.display = 'none';

        const withMath = parseMathExpressions(pair.answer);
        const html = window.marked ? (window.DOMPurify ? window.DOMPurify.sanitize(window.marked.parse(withMath)) : window.marked.parse(withMath)) : escapeHtml(pair.answer).replace(/\n/g, '<br>');
        modelDisplay.innerHTML = html;
        compareBlock.style.display = 'grid';
      }

      revealBtn.addEventListener('click', revealComparison);

      aiGradeBtn.addEventListener('click', async () => {
        const userText = textarea.value.trim();
        if (!userText) {
          alert('Please write your answer draft first so the AI examiner can evaluate your response.');
          textarea.focus();
          return;
        }

        revealComparison();
        gradeContainer.style.display = 'block';
        gradeContainer.innerHTML = `
          <div class="ai-grade-card" style="align-items:center; justify-content:center; padding:16px;">
            <span class="muted small" style="display:flex; align-items:center; gap:8px;">
              <i class="fa-solid fa-spinner fa-spin" style="color:var(--accent);"></i> Evaluating answer against board marking criteria…
            </span>
          </div>
        `;
        aiGradeBtn.disabled = true;

        try {
          const res = await fetch(API_BASE + '/api/ai/grade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              question: pair.question,
              modelAnswer: pair.answer,
              userAnswer: userText,
              maxMarks: 4
            })
          });
          if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            throw new Error(errJson.error || `HTTP ${res.status}`);
          }
          const evalData = await res.json();
          renderAiEvaluation(gradeContainer, evalData);
        } catch (err) {
          gradeContainer.innerHTML = `
            <div class="ai-grade-card" style="border-left:3px solid var(--danger, #ef4444);">
              <p class="muted small" style="margin:0;">
                <i class="fa-solid fa-triangle-exclamation" style="color:var(--danger, #ef4444);"></i> 
                <strong>AI Grader Unavailable:</strong> ${escapeHtml(err.message || 'Offline')}. 
                Compare your draft with the model answer above.
              </p>
            </div>
          `;
        } finally {
          aiGradeBtn.disabled = false;
        }
      });

      wrap.appendChild(item);
    });
  }

  function renderAiEvaluation(container, d) {
    let verdictClass = 'good-attempt';
    const v = (d.verdict || '').toLowerCase();
    if (v.includes('full')) verdictClass = 'full-marks';
    else if (v.includes('good')) verdictClass = 'good-attempt';
    else if (v.includes('partial')) verdictClass = 'partial';
    else if (v.includes('need') || v.includes('incorrect') || v.includes('incomplete')) verdictClass = 'needs-work';

    const coveredHtml = (d.key_points_covered || []).map(p => 
      `<span class="ai-tag-item covered"><i class="fa-solid fa-check"></i> ${escapeHtml(p)}</span>`
    ).join('');

    const missingHtml = (d.missing_points || []).map(p => 
      `<span class="ai-tag-item missing"><i class="fa-solid fa-xmark"></i> ${escapeHtml(p)}</span>`
    ).join('');

    container.innerHTML = `
      <div class="ai-grade-card">
        <div class="ai-grade-header">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="ai-score-pill"><i class="fa-solid fa-award"></i> ${d.score} / ${d.maxMarks || 4} Marks</span>
            <span class="ai-verdict-pill ${verdictClass}">${escapeHtml(d.verdict || 'Evaluated')}</span>
          </div>
          <small class="muted" style="font-size:0.75rem;">Senior Board Examiner Marking</small>
        </div>
        <p class="ai-grade-feedback">${escapeHtml(d.feedback || '')}</p>
        ${coveredHtml ? `
          <div class="ai-tags-section">
            <span class="ai-tags-title">Concepts Captured</span>
            <div class="ai-tag-list">${coveredHtml}</div>
          </div>
        ` : ''}
        ${missingHtml ? `
          <div class="ai-tags-section">
            <span class="ai-tags-title">Missing Keywords &amp; Concepts</span>
            <div class="ai-tag-list">${missingHtml}</div>
          </div>
        ` : ''}
        ${d.examiner_tip ? `
          <div class="ai-tip-box">
            <i class="fa-solid fa-lightbulb"></i>
            <div><strong>Examiner Tip for Full Marks:</strong> ${escapeHtml(d.examiner_tip)}</div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function parseQAMarkdown(raw) {
    if (!raw) return [];
    const pairs = [];
    // Split on markdown headings denoting questions: ## Q..., ### Q..., #### Q..., etc.
    const blocks = raw.split(/\n(?=#{2,5}\s*(?:Q\d+|Question\s*\d+|\d+\.))/i);
    blocks.forEach((block) => {
      const qMatch = block.match(/^#{2,5}\s*(?:Q\d+\.?|Question\s*\d+\.?|\d+\.)?\s*([^\n]+)([\s\S]*?)(?=\*\*Answer:?|$)/i);
      if (!qMatch) return;

      const title = qMatch[1].trim();
      const extra = (qMatch[2] || '').trim();
      let question = title;
      if (extra && !extra.startsWith('---')) {
        question += '\n' + extra;
      }

      const aMatch = block.match(/\*\*Answer:?\*\*\s*([\s\S]+?)(?=\n---\s*|\n#{2,5}|$)/i);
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

  function getFilteredPracticeCards() {
    const all = state.practiceFlashcards || [];
    const filter = state.practiceFcFilter || 'all';
    const subj = state.practiceSubjectKey;
    if (filter === 'all') return all;
    const targetBox = parseInt(filter, 10);
    return all.filter(c => {
      const m = getTermMastery(subj, c.term);
      return (m?.box === targetBox);
    });
  }

  function updatePracticeFcFilterCounts() {
    const all = state.practiceFlashcards || [];
    const subj = state.practiceSubjectKey;
    let b1 = 0, b2 = 0, b3 = 0;
    all.forEach(c => {
      const m = getTermMastery(subj, c.term);
      if (m?.box === 1) b1++;
      else if (m?.box === 2) b2++;
      else if (m?.box === 3) b3++;
    });
    const elAll = document.getElementById('fc-count-all');
    const el1 = document.getElementById('fc-count-box1');
    const el2 = document.getElementById('fc-count-box2');
    const el3 = document.getElementById('fc-count-box3');
    if (elAll) elAll.textContent = all.length;
    if (el1) el1.textContent = b1;
    if (el2) el2.textContent = b2;
    if (el3) el3.textContent = b3;
  }

  function bindPractice() {
    document.querySelectorAll('.practice-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.practice-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.practice-tab-panel').forEach((p) => p.classList.toggle('active', p.id === `practice-panel-${btn.dataset.practiceTab}`));
      });
    });

    document.querySelectorAll('.fc-filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.fc-filter-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.practiceFcFilter = btn.dataset.fcFilter || 'all';
        state.practiceFlashcardIndex = 0;
        renderPracticeFlashcard();
      });
    });

    document.querySelectorAll('.quiz-mode-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.quiz-mode-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.quiz.mode = btn.dataset.quizMode || 'standard';
      });
    });

    document.getElementById('practice-flashcard-prev').addEventListener('click', () => {
      const filtered = getFilteredPracticeCards();
      if (!filtered.length) return;
      state.practiceFlashcardIndex = (state.practiceFlashcardIndex - 1 + filtered.length) % filtered.length;
      renderPracticeFlashcard();
    });
    document.getElementById('practice-flashcard-next').addEventListener('click', () => {
      const filtered = getFilteredPracticeCards();
      if (!filtered.length) return;
      state.practiceFlashcardIndex = (state.practiceFlashcardIndex + 1) % filtered.length;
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
    updatePracticeFcFilterCounts();

    const filtered = getFilteredPracticeCards();

    if (!filtered.length) {
      if (!state.practiceFlashcards.length) {
        wrap.innerHTML = '<p class="muted">No key terms detected for this lesson. Bold terms (<code>**term**</code>) in the notes become flashcards here.</p>';
      } else {
        wrap.innerHTML = '<p class="muted" style="text-align:center; padding:30px 10px;">No cards in this box yet. Flip cards and rate them to organize your spaced repetition!</p>';
      }
      nav.style.display = 'none';
      return;
    }

    if (state.practiceFlashcardIndex >= filtered.length) {
      state.practiceFlashcardIndex = 0;
    }

    nav.style.display = 'flex';
    const card = filtered[state.practiceFlashcardIndex];
    const subjKey = state.practiceSubjectKey;
    const mastery = getTermMastery(subjKey, card.term);
    const boxBadge = getBoxBadgeHtml(mastery?.box);

    wrap.innerHTML = `
      <div style="width:100%;">
        <div class="practice-flashcard" id="practice-flashcard-face">
          <span class="fc-face-label" id="practice-flashcard-face-label">Term</span>
          ${boxBadge}
          <span id="practice-flashcard-text">${escapeHtml(card.term)}</span>
          <span class="fc-hint">Tap to flip</span>
        </div>
        <div id="practice-flashcard-leitner-controls" style="display:none;">
          ${getLeitnerRatingRowHtml(subjKey, card.term)}
        </div>
      </div>
    `;
    let flipped = false;
    document.getElementById('practice-flashcard-face').addEventListener('click', () => {
      flipped = !flipped;
      document.getElementById('practice-flashcard-text').textContent = flipped ? card.def : card.term;
      document.getElementById('practice-flashcard-face-label').textContent = flipped ? 'Definition' : 'Term';
      const controls = document.getElementById('practice-flashcard-leitner-controls');
      if (controls) controls.style.display = flipped ? 'block' : 'none';
    });

    wrap.querySelectorAll('.fc-leitner-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const box = parseInt(btn.dataset.box, 10);
        setTermMastery(subjKey, card.term, box);
        renderPracticeFlashcard();
      });
    });

    document.getElementById('practice-flashcard-counter').textContent = `${state.practiceFlashcardIndex + 1} / ${filtered.length}`;
  }

  // Shared term extraction, used by both the reader sidebar and the practice page.
  function extractFlashcards(rawMarkdown) {
    if (!rawMarkdown) return [];
    const cards = [];
    const seen = new Set();

    // Strategy 1: Dedicated Definitions / Glossary / Key Terms section
    const defSectionMatch = rawMarkdown.match(/##\s*(?:\d+\.?\s*)?(?:Definitions|Key Terms|Glossary)[\s\S]*?(?=\n##|$)/i);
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
    if (state.quiz.timerInterval) {
      clearInterval(state.quiz.timerInterval);
      state.quiz.timerInterval = null;
    }

    const subjectKey = state.practiceSubjectKey;
    const lesson = state.practiceLesson;
    if (!subjectKey || !lesson || !lesson.hasMCQ) return;

    state.quiz.isWeakReview = false;
    state.quiz.startTime = Date.now();

    document.getElementById('quiz-intro').style.display = 'none';
    document.getElementById('quiz-results').style.display = 'none';
    document.getElementById('quiz-active').style.display = 'block';
    document.getElementById('quiz-question-wrap').innerHTML = '<p class="muted small">Loading questions…</p>';

    // Timed mode check
    const mode = state.quiz.mode || 'standard';
    const timerBanner = document.getElementById('quiz-timer-banner');
    const countdownEl = document.getElementById('quiz-timer-countdown');
    const modeLabel = document.getElementById('quiz-timer-mode-label');

    if (mode.startsWith('timed-')) {
      state.quiz.timedMode = true;
      const mins = parseInt(mode.replace('timed-', ''), 10) || 15;
      state.quiz.timeLimitSeconds = mins * 60;
      state.quiz.timeRemainingSeconds = state.quiz.timeLimitSeconds;
      if (timerBanner) timerBanner.style.display = 'flex';
      if (modeLabel) modeLabel.textContent = `${mins}m Timed Exam`;
      if (countdownEl) countdownEl.textContent = formatTimerDigits(state.quiz.timeRemainingSeconds);

      state.quiz.timerInterval = setInterval(() => {
        if (state.quiz.timeRemainingSeconds > 0) {
          state.quiz.timeRemainingSeconds--;
          if (countdownEl) countdownEl.textContent = formatTimerDigits(state.quiz.timeRemainingSeconds);
        } else {
          clearInterval(state.quiz.timerInterval);
          state.quiz.timerInterval = null;
          showToast('⏰ Time is up! Submitting exam.');
          finishQuiz();
        }
      }, 1000);
    } else {
      state.quiz.timedMode = false;
      if (timerBanner) timerBanner.style.display = 'none';
    }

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
      options: question.options,
      picked: pickedLetter,
      correct: question.answerLetter,
      explanation: question.explanation,
      isRight,
      subjectKey: question.subjectKey || state.practiceSubjectKey,
      lessonNumber: question.lessonNumber || state.practiceLesson?.number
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
    if (state.quiz.timerInterval) {
      clearInterval(state.quiz.timerInterval);
      state.quiz.timerInterval = null;
    }

    const timerBanner = document.getElementById('quiz-timer-banner');
    if (timerBanner) timerBanner.style.display = 'none';

    document.getElementById('quiz-active').style.display = 'none';
    document.getElementById('quiz-results').style.display = 'block';

    const total = state.quiz.questions.length;
    const score = state.quiz.score;
    const pct = total ? Math.round((score / total) * 100) : 0;
    const marksLost = total - score;

    document.getElementById('quiz-score-headline').textContent = `You scored ${score} / ${total} (${pct}%)`;

    // Timed metrics display
    const metricsEl = document.getElementById('quiz-timed-metrics');
    if (metricsEl) {
      const elapsedSec = Math.max(1, Math.round((Date.now() - (state.quiz.startTime || Date.now())) / 1000));
      const mins = Math.floor(elapsedSec / 60);
      const secs = elapsedSec % 60;
      const timeStr = `${mins}m ${secs}s`;

      metricsEl.style.display = 'flex';
      metricsEl.innerHTML = `
        <div class="quiz-metric-item">
          <div class="quiz-metric-val" style="color:var(--accent);">${pct}%</div>
          <div class="quiz-metric-label">Accuracy</div>
        </div>
        <div class="quiz-metric-item">
          <div class="quiz-metric-val" style="color:#ef4444;">${marksLost}</div>
          <div class="quiz-metric-label">Marks Lost</div>
        </div>
        <div class="quiz-metric-item">
          <div class="quiz-metric-val">${timeStr}</div>
          <div class="quiz-metric-label">Time Elapsed</div>
        </div>
      `;
    }

    document.getElementById('quiz-review-list').innerHTML = state.quiz.review.map((r, i) => `
      <div class="quiz-review-item ${r.isRight ? 'right' : 'wrong'}">
        <div class="qri-status">${r.isRight ? 'Correct' : 'Incorrect'}</div>
        <div class="qri-q">Q${i + 1}. ${escapeHtml(r.question)}</div>
        <div class="muted small">Your answer: ${escapeHtml(r.picked || 'None')} ${r.isRight ? '' : `&middot; Correct answer: ${escapeHtml(r.correct)}`}</div>
      </div>
    `).join('');

    // Update Weak Question Queue
    state.quiz.review.forEach(r => {
      const subj = r.subjectKey || state.practiceSubjectKey;
      if (!r.isRight) {
        addWeakQuestion({
          subjectKey: subj,
          lessonNumber: r.lessonNumber || state.practiceLesson?.number,
          question: r.question,
          options: r.options || [],
          answerLetter: r.correct,
          explanation: r.explanation || '',
          picked: r.picked,
          date: todayStr()
        });
      } else if (state.quiz.isWeakReview) {
        removeWeakQuestion(subj, r.question);
      }
    });

    // Only record best lesson score if it was a normal chapter quiz (not a weak review drill)
    if (!state.quiz.isWeakReview && state.practiceSubjectKey && state.practiceLesson) {
      const subjectKey = state.practiceSubjectKey;
      const lessonNum = state.practiceLesson.number;
      if (!state.progress.quizScores[subjectKey]) state.progress.quizScores[subjectKey] = {};
      const existing = state.progress.quizScores[subjectKey][lessonNum];
      if (!existing || score > existing.correct) {
        state.progress.quizScores[subjectKey][lessonNum] = { correct: score, total, date: todayStr() };
        saveProgress();
      }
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
  let currentTextbookRaw = '';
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
      currentTextbookRaw = md;

      const withMath = parseMathExpressions(md);
      const html = window.marked ? (window.DOMPurify ? window.DOMPurify.sanitize(window.marked.parse(withMath)) : window.marked.parse(withMath)) : withMath;
      articleEl.innerHTML = html;

      buildTextbookOutline(articleEl, tocEl);
      applySavedTextbookHighlightsToDom();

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

  // ---------------------------------------------------------------
  // In-App PDF.js Viewer Engine
  // ---------------------------------------------------------------
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'libs/pdfjs/pdf.worker.min.js';
  }

  function createPdfViewer(config) {
    const {
      canvasId,
      loadingId,
      pageNumId,
      pageCountId,
      zoomValId,
      containerId,
      prevBtnId,
      nextBtnId,
      zoomInBtnId,
      zoomOutBtnId,
      fitBtnId
    } = config;

    let pdfDoc = null;
    let pageNum = 1;
    let zoomScale = 1.0;
    let renderTask = null;
    let currentUrl = null;

    const canvas = document.getElementById(canvasId);
    const loading = document.getElementById(loadingId);
    const pageNumEl = document.getElementById(pageNumId);
    const pageCountEl = document.getElementById(pageCountId);
    const zoomValEl = document.getElementById(zoomValId);
    const container = document.getElementById(containerId);

    async function renderPage(num) {
      if (!pdfDoc || !canvas) return;
      if (renderTask) {
        try { renderTask.cancel(); } catch (_) {}
        renderTask = null;
      }

      try {
        const page = await pdfDoc.getPage(num);
        let scale = zoomScale;
        if (container && container.clientWidth) {
          const unscaled = page.getViewport({ scale: 1.0 });
          const targetW = Math.max(300, Math.min(container.clientWidth - 40, 960));
          scale = (targetW / unscaled.width) * zoomScale;
        }

        const dpr = window.devicePixelRatio || 1;
        const viewport = page.getViewport({ scale: scale * dpr });

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = `${viewport.width / dpr}px`;
        canvas.style.height = `${viewport.height / dpr}px`;

        const ctx = canvas.getContext('2d');
        const renderContext = {
          canvasContext: ctx,
          viewport: viewport
        };

        renderTask = page.render(renderContext);
        await renderTask.promise;
        renderTask = null;

        if (pageNumEl) pageNumEl.textContent = num;
        if (zoomValEl) zoomValEl.textContent = `${Math.round(zoomScale * 100)}%`;
      } catch (err) {
        if (err && err.name !== 'RenderingCancelledException') {
          console.error('[PDF Viewer] Render error:', err);
        }
      }
    }

    async function load(url) {
      if (!window.pdfjsLib) {
        if (loading) loading.innerHTML = '<p class="error">PDF viewer library not available.</p>';
        return;
      }
      currentUrl = url;
      pageNum = 1;
      zoomScale = 1.0;

      if (loading) {
        loading.style.display = 'block';
        loading.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin fa-2x"></i><p style="margin-top:10px; font-size:0.9rem;">Loading document in app…</p>';
      }
      if (canvas) canvas.style.display = 'none';

      try {
        if (pdfDoc) {
          try { pdfDoc.destroy(); } catch (_) {}
          pdfDoc = null;
        }

        const loadingTask = window.pdfjsLib.getDocument(url);
        pdfDoc = await loadingTask.promise;

        if (pageCountEl) pageCountEl.textContent = pdfDoc.numPages;
        if (pageNumEl) pageNumEl.textContent = 1;
        if (zoomValEl) zoomValEl.textContent = '100%';

        if (loading) loading.style.display = 'none';
        if (canvas) canvas.style.display = 'block';

        await renderPage(1);
      } catch (err) {
        if (loading) {
          loading.style.display = 'block';
          loading.innerHTML = `
            <div style="padding:16px; background:rgba(0,0,0,0.6); border-radius:8px;">
              <p style="color:#ff6b6b; font-weight:600;"><i class="fa-solid fa-circle-exclamation"></i> Could not display document</p>
              <p class="muted small">${escapeHtml(err.message)}</p>
            </div>
          `;
        }
      }
    }

    function nextPage() {
      if (!pdfDoc || pageNum >= pdfDoc.numPages) return;
      pageNum++;
      renderPage(pageNum);
    }

    function prevPage() {
      if (!pdfDoc || pageNum <= 1) return;
      pageNum--;
      renderPage(pageNum);
    }

    function zoomIn() {
      if (zoomScale < 2.5) {
        zoomScale += 0.2;
        renderPage(pageNum);
      }
    }

    function zoomOut() {
      if (zoomScale > 0.5) {
        zoomScale -= 0.2;
        renderPage(pageNum);
      }
    }

    function fitWidth() {
      zoomScale = 1.0;
      renderPage(pageNum);
    }

    // Bind navigation buttons once
    const prevBtn = document.getElementById(prevBtnId);
    if (prevBtn && !prevBtn.dataset.bound) {
      prevBtn.dataset.bound = 'true';
      prevBtn.addEventListener('click', prevPage);
    }
    const nextBtn = document.getElementById(nextBtnId);
    if (nextBtn && !nextBtn.dataset.bound) {
      nextBtn.dataset.bound = 'true';
      nextBtn.addEventListener('click', nextPage);
    }
    const zoomInBtn = document.getElementById(zoomInBtnId);
    if (zoomInBtn && !zoomInBtn.dataset.bound) {
      zoomInBtn.dataset.bound = 'true';
      zoomInBtn.addEventListener('click', zoomIn);
    }
    const zoomOutBtn = document.getElementById(zoomOutBtnId);
    if (zoomOutBtn && !zoomOutBtn.dataset.bound) {
      zoomOutBtn.dataset.bound = 'true';
      zoomOutBtn.addEventListener('click', zoomOut);
    }
    const fitBtn = document.getElementById(fitBtnId);
    if (fitBtn && !fitBtn.dataset.bound) {
      fitBtn.dataset.bound = 'true';
      fitBtn.addEventListener('click', fitWidth);
    }

    return { load, renderPage, nextPage, prevPage, zoomIn, zoomOut, fitWidth };
  }

  let textbookPdfViewer = null;

  async function updateTextbookPdf(subjectKey, lessonNumber) {
    if (!textbookPdfViewer) {
      textbookPdfViewer = createPdfViewer({
        canvasId: 'textbook-pdf-canvas',
        loadingId: 'tb-pdf-loading',
        pageNumId: 'tb-pdf-page-num',
        pageCountId: 'tb-pdf-page-count',
        zoomValId: 'tb-pdf-zoom-val',
        containerId: 'textbook-canvas-container',
        prevBtnId: 'btn-tb-pdf-prev',
        nextBtnId: 'btn-tb-pdf-next',
        zoomInBtnId: 'btn-tb-pdf-zoom-in',
        zoomOutBtnId: 'btn-tb-pdf-zoom-out',
        fitBtnId: 'btn-tb-pdf-fit'
      });
    }

    let pdfFilename = 'Economics_Book_1_Official.pdf';
    let bookTitle = 'Official NIOS Textbook';
    if (subjectKey === 'Accountancy_Class12') {
      if (lessonNumber <= 13) {
        pdfFilename = 'Accountancy_Book_1_Official.pdf';
        bookTitle = 'Official NIOS Accountancy Book 1 (Module 1, Lessons 1 to 13)';
      } else if (lessonNumber <= 25) {
        pdfFilename = 'Accountancy_Book_2_Official.pdf';
        bookTitle = 'Official NIOS Accountancy Book 2 (Modules 2 – 3, Lessons 14 to 25)';
      } else {
        pdfFilename = 'Accountancy_Book_3_Official.pdf';
        bookTitle = 'Official NIOS Accountancy Book 3 (Modules 4 – 6, Lessons 26 to 38)';
      }
    } else if (subjectKey === 'Business_Studies_Class12') {
      pdfFilename = 'chapter_wise_notes.pdf';
      bookTitle = 'Official Business Studies Compiled Notes & Reference';
    } else {
      const isBook1 = lessonNumber <= 17;
      pdfFilename = isBook1 ? 'Economics_Book_1_Official.pdf' : 'Economics_Book_2_Official.pdf';
      bookTitle = isBook1
        ? 'Official NIOS Economics Book 1 (Modules I – IV, Lessons 1 to 17)'
        : 'Official NIOS Economics Book 2 (Modules V – IX, Lessons 18 to 29)';
    }
    const pdfUrl = `/api/materials/view/${encodeURIComponent(subjectKey)}/${encodeURIComponent(pdfFilename)}`;

    const pdfTitle = document.getElementById('textbook-pdf-title');
    if (pdfTitle) pdfTitle.textContent = bookTitle;

    const offlineBadge = document.getElementById('textbook-offline-badge');
    const offlineToggleBtn = document.getElementById('btn-textbook-pdf-offline-toggle');

    async function refreshOfflineState() {
      const isSaved = await isOfflineFileSaved(pdfUrl);
      if (offlineBadge) {
        if (isSaved) {
          offlineBadge.className = 'badge-offline saved';
          offlineBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Saved Offline';
        } else {
          offlineBadge.className = 'badge-offline';
          offlineBadge.innerHTML = '<i class="fa-solid fa-cloud"></i> Online';
        }
      }
      if (offlineToggleBtn) {
        if (isSaved) {
          offlineToggleBtn.className = 'btn ghost small-btn';
          offlineToggleBtn.innerHTML = '<i class="fa-solid fa-trash"></i> <span>Delete Offline</span>';
        } else {
          offlineToggleBtn.className = 'btn btn-primary small-btn';
          offlineToggleBtn.innerHTML = '<i class="fa-solid fa-download"></i> <span>Save Book Offline</span>';
        }
      }
    }

    await refreshOfflineState();

    if (offlineToggleBtn && !offlineToggleBtn.dataset.bound) {
      offlineToggleBtn.dataset.bound = 'true';
      offlineToggleBtn.addEventListener('click', async () => {
        const isSaved = await isOfflineFileSaved(pdfUrl);
        if (isSaved) {
          if (confirm(`Remove ${isBook1 ? 'Book 1' : 'Book 2'} from in-app offline storage?`)) {
            await deleteOfflineFile(pdfUrl, pdfUrl);
            await refreshOfflineState();
          }
        } else {
          offlineToggleBtn.disabled = true;
          offlineToggleBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Saving…';
          try {
            await saveOfflineFile({
              id: pdfUrl,
              title: bookTitle,
              category: 'official-book',
              url: pdfUrl,
              filename: pdfFilename
            });
          } catch (err) {
            alert('Failed to save offline: ' + err.message);
          } finally {
            offlineToggleBtn.disabled = false;
            await refreshOfflineState();
          }
        }
      });
    }

    // Load PDF in app
    textbookPdfViewer.load(pdfUrl);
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
      });
    }

    // Close on background click
    if (modal && !modal.dataset.bound) {
      modal.dataset.bound = 'true';
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.style.display = 'none';
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.style.display === 'flex') {
          modal.style.display = 'none';
        }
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
      await renderPyqGrid();
    } catch (err) {
      container.innerHTML = `<p class="error">Failed to load materials: ${escapeHtml(err.message)}</p>`;
    }
  }

  async function renderPyqGrid() {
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

    // Check offline status for all filtered items in parallel
    const offlineStatuses = await Promise.all(
      filtered.map(item => {
        const viewUrl = `/api/materials/view/${encodeURIComponent(subjectKey)}/${encodeURIComponent(item.filename)}`;
        return isOfflineFileSaved(viewUrl);
      })
    );

    container.innerHTML = filtered.map((item, idx) => {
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
      const isSaved = offlineStatuses[idx];

      return `
        <div class="pyq-card">
          <div class="pyq-card-top">
            <span class="pyq-badge ${tagClass}"><i class="fa-solid ${icon}"></i> ${tagLabel}</span>
            <div style="display:flex; align-items:center; gap:6px;">
              ${isSaved ? '<span class="badge-offline saved" style="font-size:0.7rem;"><i class="fa-solid fa-circle-check"></i> Offline</span>' : ''}
              <span class="pyq-size">${escapeHtml(item.sizeFormatted)}</span>
            </div>
          </div>
          <h4 class="pyq-card-title">${escapeHtml(item.title)}</h4>
          <p class="pyq-filename small muted">${escapeHtml(item.filename)}</p>
          <div class="pyq-card-actions">
            <button class="btn btn-sm btn-primary open-paper-btn" data-url="${viewUrl}" data-title="${escapeAttr(item.title)}" data-filename="${escapeAttr(item.filename)}"><i class="fa-solid fa-book-open"></i> Read In App</button>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.open-paper-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const url = btn.dataset.url;
        const title = btn.dataset.title;
        const filename = btn.dataset.filename;
        openPaperModal(url, title, filename);
      });
    });
  }

  let paperPdfViewer = null;

  async function openPaperModal(url, title, filename) {
    const modal = document.getElementById('paper-modal');
    if (!modal) return;
    document.getElementById('paper-modal-title').textContent = title;

    if (!paperPdfViewer) {
      paperPdfViewer = createPdfViewer({
        canvasId: 'paper-modal-canvas',
        loadingId: 'paper-pdf-loading',
        pageNumId: 'paper-page-num',
        pageCountId: 'paper-page-count',
        zoomValId: 'paper-zoom-val',
        containerId: 'paper-modal-body',
        prevBtnId: 'btn-paper-pdf-prev',
        nextBtnId: 'btn-paper-pdf-next',
        zoomInBtnId: 'btn-paper-pdf-zoom-in',
        zoomOutBtnId: 'btn-paper-pdf-zoom-out',
        fitBtnId: 'btn-paper-pdf-fit'
      });
    }

    const offlineBadge = document.getElementById('paper-modal-offline-badge');
    const offlineBtn = document.getElementById('paper-modal-offline-btn');

    async function refreshPaperOfflineState() {
      const isSaved = await isOfflineFileSaved(url);
      if (offlineBadge) {
        if (isSaved) {
          offlineBadge.className = 'badge-offline saved';
          offlineBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Saved Offline';
        } else {
          offlineBadge.className = 'badge-offline';
          offlineBadge.innerHTML = '<i class="fa-solid fa-cloud"></i> Online';
        }
      }
      if (offlineBtn) {
        if (isSaved) {
          offlineBtn.className = 'btn ghost small-btn';
          offlineBtn.innerHTML = '<i class="fa-solid fa-trash"></i> <span>Delete Offline</span>';
        } else {
          offlineBtn.className = 'btn btn-primary small-btn';
          offlineBtn.innerHTML = '<i class="fa-solid fa-download"></i> <span>Save Offline</span>';
        }
      }
    }

    await refreshPaperOfflineState();

    if (offlineBtn && !offlineBtn.dataset.bound) {
      offlineBtn.dataset.bound = 'true';
      offlineBtn.addEventListener('click', async () => {
        const isSaved = await isOfflineFileSaved(url);
        if (isSaved) {
          if (confirm(`Remove "${title}" from in-app offline storage?`)) {
            await deleteOfflineFile(url, url);
            await refreshPaperOfflineState();
            await renderPyqGrid();
          }
        } else {
          offlineBtn.disabled = true;
          offlineBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Saving…';
          try {
            await saveOfflineFile({
              id: url,
              title: title,
              category: 'pyq',
              url: url,
              filename: filename || title
            });
          } catch (err) {
            alert('Failed to save offline: ' + err.message);
          } finally {
            offlineBtn.disabled = false;
            await refreshPaperOfflineState();
            await renderPyqGrid();
          }
        }
      });
    }

    modal.style.display = 'flex';
    paperPdfViewer.load(url);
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
    // Manage subtabs: Editor vs Offline Storage vs AI Engine
    const btnEditorTab = document.getElementById('btn-manage-tab-editor');
    const btnOfflineTab = document.getElementById('btn-manage-tab-offline');
    const btnAiTab = document.getElementById('btn-manage-tab-ai');
    const editorView = document.getElementById('manage-editor-view');
    const offlineView = document.getElementById('manage-offline-view');
    const aiView = document.getElementById('manage-ai-view');

    function switchManageSubtab(tab) {
      if (btnEditorTab) btnEditorTab.classList.toggle('active', tab === 'editor');
      if (btnOfflineTab) btnOfflineTab.classList.toggle('active', tab === 'offline');
      if (btnAiTab) btnAiTab.classList.toggle('active', tab === 'ai');

      if (editorView) editorView.style.display = tab === 'editor' ? 'flex' : 'none';
      if (offlineView) offlineView.style.display = tab === 'offline' ? 'block' : 'none';
      if (aiView) aiView.style.display = tab === 'ai' ? 'block' : 'none';

      if (tab === 'offline') renderOfflineStorageManager();
      if (tab === 'ai') loadAiConfigPanel();
    }

    if (btnEditorTab && !btnEditorTab.dataset.bound) {
      btnEditorTab.dataset.bound = 'true';
      btnEditorTab.addEventListener('click', () => switchManageSubtab('editor'));
    }
    if (btnOfflineTab && !btnOfflineTab.dataset.bound) {
      btnOfflineTab.dataset.bound = 'true';
      btnOfflineTab.addEventListener('click', () => switchManageSubtab('offline'));
    }
    if (btnAiTab && !btnAiTab.dataset.bound) {
      btnAiTab.dataset.bound = 'true';
      btnAiTab.addEventListener('click', () => switchManageSubtab('ai'));
    }

    window.addEventListener('offline-storage-updated', () => {
      if (offlineView && offlineView.style.display !== 'none') {
        renderOfflineStorageManager();
      }
    });
  }

  async function loadManagePage() {
    initManageAdminKeyBtn();
    try {
      manage.subjects = await apiGet('/api/admin/subjects');
    } catch (_) { manage.subjects = state.subjects; }
    renderManageSubjectsList();
    setManageMobileDepth(0);
    renderOfflineStorageManager();
  }

  function initManageAdminKeyBtn() {
    const savePassBtn = document.getElementById('btn-save-admin-passkey');
    if (savePassBtn && !savePassBtn.dataset.bound) {
      savePassBtn.dataset.bound = 'true';
      savePassBtn.addEventListener('click', async () => {
        const inp = document.getElementById('new-admin-passkey-input');
        const st = document.getElementById('admin-passkey-status');
        const newKey = (inp ? inp.value : '').trim();
        if (newKey.length < 4) {
          if (st) { st.style.display = 'block'; st.style.color = '#dc2626'; st.textContent = 'Password must be at least 4 characters.'; }
          return;
        }
        savePassBtn.disabled = true;
        try {
          await apiPost('/api/admin/change-passkey', { newKey });
          if (inp) inp.value = '';
          if (st) { st.style.display = 'block'; st.style.color = '#16a34a'; st.textContent = 'Admin password updated successfully!'; }
          showToast('Admin password updated!');
        } catch (err) {
          if (st) { st.style.display = 'block'; st.style.color = '#dc2626'; st.textContent = err.message; }
        } finally {
          savePassBtn.disabled = false;
        }
      });
    }
    const btn = document.getElementById('btn-manage-admin-key');
    if (!btn || btn.dataset.bound) return;
    btn.dataset.bound = 'true';
    btn.addEventListener('click', async () => {
      const ok = await promptAdminUnlock();
      if (ok) {
        showToast('Admin access unlocked for 30 days.');
        loadManagePage();
      }
    });
  }

  async function renderOfflineStorageManager() {
    const totalSizeEl = document.getElementById('offline-total-size-val');
    const totalItemsEl = document.getElementById('offline-total-items-val');
    const quickStatEl = document.getElementById('manage-offline-quick-stat');
    const clearAllBtn = document.getElementById('btn-clear-all-offline');
    const booksContainer = document.getElementById('offline-official-books-list');
    const lessonsContainer = document.getElementById('offline-lessons-list');
    const pyqsContainer = document.getElementById('offline-pyqs-list');
    const lessonsBadge = document.getElementById('offline-lessons-count-badge');
    const pyqsBadge = document.getElementById('offline-pyqs-count-badge');

    const [files, cachedLessons] = await Promise.all([
      getAllOfflineFiles(),
      getAllCachedLessons()
    ]);

    let totalBytes = 0;
    files.forEach(f => { totalBytes += (f.sizeBytes || 0); });
    cachedLessons.forEach(l => { totalBytes += (l.sizeBytes || 0); });

    const totalMB = (totalBytes / (1024 * 1024)).toFixed(1);
    const totalCount = files.length + cachedLessons.length;

    if (totalSizeEl) totalSizeEl.textContent = `${totalMB} MB`;
    if (totalItemsEl) totalItemsEl.textContent = `${totalCount} item${totalCount === 1 ? '' : 's'} cached`;
    if (quickStatEl) quickStatEl.innerHTML = `<i class="fa-solid fa-hard-drive" style="color:var(--accent);"></i> ${totalMB} MB in app storage`;

    if (clearAllBtn && !clearAllBtn.dataset.bound) {
      clearAllBtn.dataset.bound = 'true';
      clearAllBtn.addEventListener('click', async () => {
        if (confirm('Clear all in-app offline storage? This removes all downloaded books, lessons, and papers from this device.')) {
          await clearAllOfflineStorage();
          await renderOfflineStorageManager();
        }
      });
    }

    // 1. Official Textbooks list
    const subjectKey = 'Economics_Class12';
    const officialBooks = [
      {
        id: `/api/materials/view/${encodeURIComponent(subjectKey)}/Economics_Book_1_Official.pdf`,
        url: `/api/materials/view/${encodeURIComponent(subjectKey)}/Economics_Book_1_Official.pdf`,
        filename: 'Economics_Book_1_Official.pdf',
        title: 'NIOS Economics Book 1 (Modules I – IV, Lessons 1 to 17)',
        lessonNumber: 1
      },
      {
        id: `/api/materials/view/${encodeURIComponent(subjectKey)}/Economics_Book_2_Official.pdf`,
        url: `/api/materials/view/${encodeURIComponent(subjectKey)}/Economics_Book_2_Official.pdf`,
        filename: 'Economics_Book_2_Official.pdf',
        title: 'NIOS Economics Book 2 (Modules V – IX, Lessons 18 to 29)',
        lessonNumber: 18
      }
    ];

    if (booksContainer) {
      booksContainer.innerHTML = '';
      for (const b of officialBooks) {
        const cachedMeta = files.find(f => f.url === b.url);
        const isSaved = !!cachedMeta;
        const sizeStr = cachedMeta ? `${(cachedMeta.sizeBytes / (1024 * 1024)).toFixed(1)} MB` : '~1.5 MB';

        const row = document.createElement('div');
        row.className = 'offline-item-card';
        row.innerHTML = `
          <div class="offline-item-info">
            <div class="offline-item-title">${escapeHtml(b.title)}</div>
            <div class="offline-item-meta">
              <span><i class="fa-solid fa-file-pdf"></i> PDF</span>
              <span>•</span>
              <span>${sizeStr}</span>
              <span>•</span>
              <span class="badge-offline ${isSaved ? 'saved' : ''}">${isSaved ? '<i class="fa-solid fa-circle-check"></i> Available Offline' : '<i class="fa-solid fa-cloud"></i> Not Downloaded'}</span>
            </div>
          </div>
          <div class="offline-item-actions">
            <button class="btn btn-sm btn-primary read-book-btn" title="Open in app reader"><i class="fa-solid fa-book-open"></i> Read In App</button>
            ${isSaved ? `<button class="btn btn-sm ghost del-book-btn" style="color:var(--error, #e53e3e);" title="Remove from offline"><i class="fa-solid fa-trash"></i></button>` : `<button class="btn btn-sm ghost save-book-btn" title="Download for offline"><i class="fa-solid fa-download"></i> Save</button>`}
          </div>
        `;

        row.querySelector('.read-book-btn').addEventListener('click', () => {
          navigateTo('textbook');
          const lesSel = document.getElementById('textbook-lesson-select');
          if (lesSel) {
            lesSel.value = b.lessonNumber;
          }
          const btnPdf = document.getElementById('btn-tb-mode-pdf');
          if (btnPdf) btnPdf.click();
        });

        const delBtn = row.querySelector('.del-book-btn');
        if (delBtn) {
          delBtn.addEventListener('click', async () => {
            if (confirm(`Remove "${b.title}" from offline storage?`)) {
              await deleteOfflineFile(b.url, b.url);
              await renderOfflineStorageManager();
            }
          });
        }

        const saveBtn = row.querySelector('.save-book-btn');
        if (saveBtn) {
          saveBtn.addEventListener('click', async () => {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i>';
            try {
              await saveOfflineFile({
                id: b.url,
                title: b.title,
                category: 'official-book',
                url: b.url,
                filename: b.filename
              });
            } catch (err) {
              alert('Download failed: ' + err.message);
            } finally {
              await renderOfflineStorageManager();
            }
          });
        }

        booksContainer.appendChild(row);
      }
    }

    // 2. Cached Lessons list
    if (lessonsContainer) {
      if (cachedLessons.length === 0) {
        lessonsContainer.innerHTML = '<p class="muted small">No lesson chapters cached offline yet. In the Notes reader, click "Download" to save any lesson offline.</p>';
        if (lessonsBadge) lessonsBadge.textContent = '0 cached';
      } else {
        if (lessonsBadge) lessonsBadge.textContent = `${cachedLessons.length} cached`;
        lessonsContainer.innerHTML = '';
        cachedLessons.forEach(l => {
          const row = document.createElement('div');
          row.className = 'offline-item-card';
          const sizeKb = (l.sizeBytes / 1024).toFixed(1);
          row.innerHTML = `
            <div class="offline-item-info">
              <div class="offline-item-title">Lesson ${l.lessonNumber} (${escapeHtml(l.subjectKey)})</div>
              <div class="offline-item-meta">
                <span>Includes: ${l.types.join(', ').toUpperCase()}</span>
                <span>•</span>
                <span>${sizeKb} KB</span>
                <span>•</span>
                <span class="badge-offline saved"><i class="fa-solid fa-circle-check"></i> Cached</span>
              </div>
            </div>
            <div class="offline-item-actions">
              <button class="btn btn-sm btn-primary open-les-btn" title="Open in reader"><i class="fa-solid fa-book-open"></i> Read</button>
              <button class="btn btn-sm ghost del-les-btn" style="color:var(--error, #e53e3e);" title="Delete cached lesson"><i class="fa-solid fa-trash"></i></button>
            </div>
          `;

          row.querySelector('.open-les-btn').addEventListener('click', () => {
            navigateTo('reader');
            selectLessonByNumber(l.lessonNumber);
          });

          row.querySelector('.del-les-btn').addEventListener('click', async () => {
            if (confirm(`Delete cached offline data for Lesson ${l.lessonNumber}?`)) {
              await deleteOfflineLesson(l.lessonId);
              await renderOfflineStorageManager();
            }
          });

          lessonsContainer.appendChild(row);
        });
      }
    }

    // 3. PYQs and Other Files list
    const pyqFiles = files.filter(f => f.category !== 'official-book');
    if (pyqsContainer) {
      if (pyqFiles.length === 0) {
        pyqsContainer.innerHTML = '<p class="muted small">No past year papers or DPPs saved offline yet. Browse the PYQ Vault and click "Save Offline" on any paper.</p>';
        if (pyqsBadge) pyqsBadge.textContent = '0 cached';
      } else {
        if (pyqsBadge) pyqsBadge.textContent = `${pyqFiles.length} cached`;
        pyqsContainer.innerHTML = '';
        pyqFiles.forEach(f => {
          const row = document.createElement('div');
          row.className = 'offline-item-card';
          const sizeMb = (f.sizeBytes / (1024 * 1024)).toFixed(1);
          row.innerHTML = `
            <div class="offline-item-info">
              <div class="offline-item-title">${escapeHtml(f.title)}</div>
              <div class="offline-item-meta">
                <span>${sizeMb} MB</span>
                <span>•</span>
                <span class="badge-offline saved"><i class="fa-solid fa-circle-check"></i> Available Offline</span>
              </div>
            </div>
            <div class="offline-item-actions">
              <button class="btn btn-sm btn-primary read-pyq-btn" title="Open document"><i class="fa-solid fa-book-open"></i> View In App</button>
              <button class="btn btn-sm ghost del-pyq-btn" style="color:var(--error, #e53e3e);" title="Delete offline file"><i class="fa-solid fa-trash"></i></button>
            </div>
          `;

          row.querySelector('.read-pyq-btn').addEventListener('click', () => {
            openPaperModal(f.url, f.title, f.filename);
          });

          row.querySelector('.del-pyq-btn').addEventListener('click', async () => {
            if (confirm(`Remove "${f.title}" from offline storage?`)) {
              await deleteOfflineFile(f.id, f.url);
              await renderOfflineStorageManager();
            }
          });

          pyqsContainer.appendChild(row);
        });
      }
    }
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

    const btnAutoBuild = document.getElementById('btn-ai-auto-build');
    if (btnAutoBuild) {
      btnAutoBuild.addEventListener('click', async () => {
        const rawText = extracted.value.trim();
        if (!rawText) {
          alert('Please upload a PDF or type text into the box first.');
          return;
        }

        const subj = manage.subjects.find(s => s.id === manage.selectedSubjectId);
        const lesson = findManageLesson(manage.selectedLessonId);

        const oldText = btnAutoBuild.innerHTML;
        btnAutoBuild.disabled = true;
        btnAutoBuild.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generating 3-Part Package…';

        const saveStatus = document.getElementById('editor-save-status');
        if (saveStatus) {
          saveStatus.style.color = 'var(--accent)';
          saveStatus.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> AI is authoring comprehensive Notes, bold flashcards, model Q&amp;As, and MCQ quizzes…';
        }

        try {
          const res = await fetch(API_BASE + '/api/ai/generate-chapter', {
            method: 'POST',
            headers: getAdminHeaders(),
            body: JSON.stringify({
              rawText,
              subjectName: subj ? subj.name : '',
              lessonName: lesson ? lesson.name : '',
              lessonNumber: lesson ? lesson.number : 1
            })
          });
          if (!res.ok) {
            const e = await res.json().catch(() => ({}));
            throw new Error(e.error || `HTTP ${res.status}`);
          }
          const pkg = await res.json();
          if (pkg.notes) document.getElementById('editor-notes').value = pkg.notes;
          if (pkg.qa) document.getElementById('editor-qa').value = pkg.qa;
          if (pkg.mcq) document.getElementById('editor-mcq').value = pkg.mcq;

          const chkQa = document.getElementById('editor-has-qa');
          const chkMcq = document.getElementById('editor-has-mcq');
          if (chkQa && pkg.qa) chkQa.checked = true;
          if (chkMcq && pkg.mcq) chkMcq.checked = true;
          saveMetaFlags();

          switchEditorTab('notes');
          if (saveStatus) {
            saveStatus.style.color = 'var(--accent)';
            saveStatus.innerHTML = '<i class="fa-solid fa-circle-check"></i> ✨ AI study package generated! Notes, Q&amp;A, and MCQs populated. Click "Save" on each tab.';
          }
          showToast('AI Study Package generated successfully!');
        } catch (err) {
          if (saveStatus) {
            saveStatus.style.color = 'var(--danger, #ef4444)';
            saveStatus.textContent = `AI Generation failed: ${err.message}`;
          }
          alert(`AI Generation failed: ${err.message}`);
        } finally {
          btnAutoBuild.disabled = false;
          btnAutoBuild.innerHTML = oldText;
        }
      });
    }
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
        const headers = { 'x-api-key': getAdminApiKey() };
        let res = await fetch(API_BASE + '/api/admin/upload-pdf', { method: 'POST', headers, body: formData });
        if (res.status === 401) {
          if (await promptAdminUnlock()) {
        delete headers['x-api-key'];
        res = await fetch(API_BASE + '/api/admin/upload-pdf', { method: 'POST', headers, body: formData });
      }
        }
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
    const headers = { 'Content-Type': 'application/json' };
    if (path.startsWith('/api/admin') || path.startsWith('/api/ai/config') || path.startsWith('/api/ai/test')) {
      headers['x-api-key'] = getAdminApiKey();
    }
    let res = await fetch(API_BASE + path, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body)
    });
    if (res.status === 401 && (path.startsWith('/api/admin') || path.startsWith('/api/ai/config') || path.startsWith('/api/ai/test'))) {
      if (await promptAdminUnlock()) {
        delete headers['x-api-key'];
        res = await fetch(API_BASE + path, {
          method: 'PUT',
          headers,
          body: JSON.stringify(body)
        });
      }
    }
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || res.status); }
    return res.json();
  }

  async function apiPatch(path, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (path.startsWith('/api/admin') || path.startsWith('/api/ai/config') || path.startsWith('/api/ai/test')) {
      headers['x-api-key'] = getAdminApiKey();
    }
    let res = await fetch(API_BASE + path, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(body)
    });
    if (res.status === 401 && (path.startsWith('/api/admin') || path.startsWith('/api/ai/config') || path.startsWith('/api/ai/test'))) {
      if (await promptAdminUnlock()) {
        delete headers['x-api-key'];
        res = await fetch(API_BASE + path, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(body)
        });
      }
    }
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || res.status); }
    return res.json();
  }

  async function apiDelete(path) {
    const headers = {};
    if (path.startsWith('/api/admin') || path.startsWith('/api/ai/config') || path.startsWith('/api/ai/test')) {
      headers['x-api-key'] = getAdminApiKey();
    }
    let res = await fetch(API_BASE + path, { method: 'DELETE', headers });
    if (res.status === 401 && (path.startsWith('/api/admin') || path.startsWith('/api/ai/config') || path.startsWith('/api/ai/test'))) {
      if (await promptAdminUnlock()) {
        delete headers['x-api-key'];
        res = await fetch(API_BASE + path, { method: 'DELETE', headers });
      }
    }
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
      container.innerHTML = window.marked ? (window.DOMPurify ? window.DOMPurify.sanitize(window.marked.parse(md)) : window.marked.parse(md)) : md.replace(/\n/g,'<br>');
      guideLoaded = true;
    } catch (err) {
      container.innerHTML = '<p class="muted">Could not load guide.</p>';
    }
  }

  // ---------------------------------------------------------------
  // 19. AI Engine & Configuration Panel
  // ---------------------------------------------------------------

  let aiConfigData = null;
  async function loadAiConfigPanel() {
    const providerSelect = document.getElementById('ai-provider-select');
    const modelPreset = document.getElementById('ai-model-preset');
    const modelCustom = document.getElementById('ai-model-custom');
    const modelToggleBtn = document.getElementById('ai-model-toggle-btn');
    const apiKeyInput = document.getElementById('ai-api-key');
    const keyToggleBtn = document.getElementById('ai-key-toggle-btn');
    const baseUrlInput = document.getElementById('ai-base-url');
    const statusText = document.getElementById('ai-status-text');
    const testBtn = document.getElementById('btn-ai-test-connection');
    const testResult = document.getElementById('ai-test-result');
    const saveBtn = document.getElementById('btn-ai-save-config');
    const providerDesc = document.getElementById('ai-provider-desc');

    if (!providerSelect) return;

    try {
      aiConfigData = await apiGet('/api/ai/config');
    } catch (err) {
      console.warn('Could not load AI config:', err);
      return;
    }

    const { provider, model, baseUrl, keyMasked, providers } = aiConfigData;

    providerSelect.value = provider || 'gemini';
    if (baseUrlInput) baseUrlInput.value = baseUrl || '';
    if (apiKeyInput) {
      apiKeyInput.value = '';
      apiKeyInput.placeholder = keyMasked ? `Saved (${keyMasked}) — enter new key to change` : 'Enter API Key';
    }

    function updateModelsDropdown() {
      const p = providerSelect.value;
      const meta = providers[p] || {};
      const models = meta.models || [];
      if (modelPreset) {
        modelPreset.innerHTML = models.map(m => `<option value="${escapeAttr(m.id)}">${escapeHtml(m.name)}</option>`).join('');
        const hasPreset = models.some(m => m.id === model);
        if (hasPreset) {
          modelPreset.value = model;
          modelPreset.style.display = 'block';
          if (modelCustom) modelCustom.style.display = 'none';
        } else {
          if (modelCustom) {
            modelCustom.value = model || '';
            modelCustom.style.display = 'block';
          }
          modelPreset.style.display = 'none';
        }
      }
      if (providerDesc) {
        if (p === 'nvidia') providerDesc.textContent = 'High-performance NVIDIA NIM inference (Llama 3.2 11B/90B) with low latency.';
        else if (p === 'gemini') providerDesc.textContent = 'Google Gemini via Google AI Studio API with massive context and speed.';
        else if (p === 'openai') providerDesc.textContent = 'OpenAI flagship GPT-4o and GPT-4o-mini models.';
        else if (p === 'deepseek') providerDesc.textContent = 'DeepSeek Chat (V3) and DeepSeek Reasoner (R1) via api.deepseek.com.';
        else if (p === 'groq') providerDesc.textContent = 'Ultra-low latency Llama 3.3 on Groq LPUs.';
        else if (p === 'custom') providerDesc.textContent = 'Local Ollama, vLLM, or custom private endpoint.';
      }
    }

    updateModelsDropdown();

    if (!providerSelect.dataset.bound) {
      providerSelect.dataset.bound = 'true';
      providerSelect.addEventListener('change', () => {
        const p = providerSelect.value;
        const meta = providers[p] || {};
        if (baseUrlInput && meta.defaultBaseUrl) baseUrlInput.value = meta.defaultBaseUrl;
        updateModelsDropdown();
      });
    }

    if (modelToggleBtn && !modelToggleBtn.dataset.bound) {
      modelToggleBtn.dataset.bound = 'true';
      modelToggleBtn.addEventListener('click', () => {
        const isCustom = modelCustom.style.display !== 'none';
        if (isCustom) {
          modelCustom.style.display = 'none';
          modelPreset.style.display = 'block';
        } else {
          modelCustom.style.display = 'block';
          modelCustom.value = modelPreset.value;
          modelPreset.style.display = 'none';
          modelCustom.focus();
        }
      });
    }

    if (keyToggleBtn && !keyToggleBtn.dataset.bound) {
      keyToggleBtn.dataset.bound = 'true';
      keyToggleBtn.addEventListener('click', () => {
        apiKeyInput.type = apiKeyInput.type === 'password' ? 'text' : 'password';
        keyToggleBtn.innerHTML = apiKeyInput.type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
      });
    }

    if (testBtn && !testBtn.dataset.bound) {
      testBtn.dataset.bound = 'true';
      testBtn.addEventListener('click', async () => {
        testBtn.disabled = true;
        testBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Testing…';
        if (testResult) testResult.innerHTML = '<span class="muted small">Pinging model…</span>';

        const activeModel = modelCustom.style.display !== 'none' ? modelCustom.value.trim() : modelPreset.value;
        const testPayload = {
          config: {
            provider: providerSelect.value,
            model: activeModel,
            baseUrl: baseUrlInput.value.trim(),
            apiKey: apiKeyInput.value.trim()
          }
        };

        try {
          const res = await fetch(API_BASE + '/api/ai/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testPayload)
          });
          const result = await res.json();
          if (result.success) {
            if (testResult) testResult.innerHTML = `<span style="color:#16a34a; font-weight:600;"><i class="fa-solid fa-circle-check"></i> Connected (${result.latencyMs}ms)</span>`;
            if (statusText) statusText.textContent = `Online (${result.latencyMs}ms)`;
          } else {
            if (testResult) testResult.innerHTML = `<span style="color:#dc2626;"><i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(result.error || 'Connection failed')}</span>`;
            if (statusText) statusText.textContent = 'Error';
          }
        } catch (err) {
          if (testResult) testResult.innerHTML = `<span style="color:#dc2626;"><i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(err.message)}</span>`;
        } finally {
          testBtn.disabled = false;
          testBtn.innerHTML = '<i class="fa-solid fa-bolt"></i> Test Connection';
        }
      });
    }

    if (saveBtn && !saveBtn.dataset.bound) {
      saveBtn.dataset.bound = 'true';
      saveBtn.addEventListener('click', async () => {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';

        const activeModel = modelCustom.style.display !== 'none' ? modelCustom.value.trim() : modelPreset.value;
        const payload = {
          provider: providerSelect.value,
          model: activeModel,
          baseUrl: baseUrlInput.value.trim(),
          apiKey: apiKeyInput.value.trim()
        };

        try {
          const res = await fetch(API_BASE + '/api/ai/config', {
            method: 'POST',
            headers: getAdminHeaders(),
            body: JSON.stringify(payload)
          });
          if (!res.ok) {
            const e = await res.json().catch(() => ({}));
            throw new Error(e.error || `HTTP ${res.status}`);
          }
          const saved = await res.json();
          aiConfigData = saved.config;
          showToast('AI configuration saved successfully!');
          if (testResult) testResult.innerHTML = '<span style="color:#16a34a;"><i class="fa-solid fa-check"></i> Configuration Saved</span>';
          if (apiKeyInput && saved.config.keyMasked) {
            apiKeyInput.value = '';
            apiKeyInput.placeholder = `Saved (${saved.config.keyMasked}) — enter new key to change`;
          }
        } catch (err) {
          alert(`Save failed: ${err.message}`);
        } finally {
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Configuration';
        }
      });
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
