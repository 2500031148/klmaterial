// ============================================================
// Global Command Palette (⌘K / Ctrl+K / /) — KL Material
// ============================================================
(function (root) {
  'use strict';

  var CACHE_KEY = 'klmaterial_files_cache';
  var CACHE_DURATION = 30 * 60 * 1000;
  var GITHUB_TREE_URL = 'https://api.github.com/repos/2500031148/klmaterial/git/trees/main?recursive=1';
  var MAX_RESULTS = 14;

  var SUBJECTS = [
    { code: 'BEEC', name: 'Basic Electrical & Electronic Circuits (BEEC)', sem: 'Sem 1 · Odd', keywords: 'circuits electrical electronics beec sem 1 odd' },
    { code: 'DM', name: 'Discrete Mathematics (DM)', sem: 'Sem 1 · Odd', keywords: 'discrete math logic graphs dm sem 1 odd' },
    { code: 'PSC', name: 'Problem Solving Through C (PSC)', sem: 'Sem 1 · Odd', keywords: 'c programming pointers arrays psc sem 1 odd' },
    { code: 'DSD', name: 'Digital System Design (DSD)', sem: 'Sem 1 · Odd', keywords: 'digital logic gates flip flops dsd sem 1 odd' },
    { code: 'PP', name: 'Python Programming (PP)', sem: 'Sem 2 · Even', keywords: 'python programming pp sem 2 even' },
    { code: 'LACE', name: 'Linear Algebra & Calculus for Engineers (LACE)', sem: 'Sem 2 · Even', keywords: 'linear algebra calculus matrices eigenvalues lace sem 2 even' },
    { code: 'DS', name: 'Data Structures (DS)', sem: 'Sem 2 · Even', keywords: 'data structures trees graphs stacks queues ds sem 2 even' },
    { code: 'FIS', name: 'Fundamentals of IoT & Sensors (FIS)', sem: 'Sem 2 · Even', keywords: 'iot sensors microcontroller arduino fis sem 2 even' },
    { code: 'COA', name: 'Computer Organization & Architecture (COA)', sem: 'Sem 2 · Even', keywords: 'computer architecture cpu pipelining memory coa sem 2 even' }
  ];

  var PAGES = [
    { title: 'Home', subtitle: 'Workspace dashboard', url: 'index.html', kind: 'page', icon: 'compass', keywords: 'home dashboard start bento' },
    { title: 'Materials Hub', subtitle: 'Browse all study resources & filters', url: 'materials.html', kind: 'page', icon: 'folder', keywords: 'materials notes pdfs papers hub library' },
    { title: 'Subject Explorer', subtitle: 'Open single-subject study workspace', url: 'subject.html?sub=BEEC', kind: 'page', icon: 'book', keywords: 'subject workspace preview viewer' },
    { title: 'CGPA Calculator', subtitle: 'Calculate semester SGPA & cumulative CGPA', url: 'cgpa.html', kind: 'page', icon: 'calculator', keywords: 'cgpa sgpa gpa grade credits calculator' },
    { title: 'Attendance Tracker', subtitle: 'Track LTPS attendance & safe bunks', url: 'attendance.html', kind: 'page', icon: 'check', keywords: 'attendance ltps percentage threshold bunk calculator' },
    { title: 'Timetable Builder', subtitle: 'Weekly slot planner & schedule', url: 'timetable.html', kind: 'page', icon: 'calendar', keywords: 'timetable schedule classes slots planner' },
    { title: 'Flashcards', subtitle: 'Spaced repetition active recall decks', url: 'flashcards.html', kind: 'page', icon: 'layers', keywords: 'flashcards memory quiz active recall decks' },
    { title: 'Internal Marks Calculator', subtitle: 'Compute internals & final pass targets', url: 'marks.html', kind: 'page', icon: 'calculator', keywords: 'internal marks sem exam score target' },
    { title: 'Formula Sheets', subtitle: 'Quick-reference equations by subject', url: 'formulas.html', kind: 'page', icon: 'book', keywords: 'formulas cheat sheet equations math circuits' },
    { title: 'Study Roadmap', subtitle: 'Structured syllabus & preparation milestones', url: 'roadmap.html', kind: 'page', icon: 'compass', keywords: 'roadmap syllabus plan study guide' },
    { title: 'About KL Material', subtitle: 'Project overview & contributor mission', url: 'about.html', kind: 'page', icon: 'sparkles', keywords: 'about team mission credits' },
    { title: 'Contact & Material Requests', subtitle: 'Submit notes or report an issue', url: 'contact.html', kind: 'page', icon: 'external', keywords: 'contact request upload feedback support' },
    { title: 'Privacy Policy', subtitle: 'Local storage & data transparency', url: 'privacy.html', kind: 'page', icon: 'bookmark', keywords: 'privacy policy localstorage security' }
  ];

  function getIconHtml(item) {
    var icons = root.KLIcons;
    if (!icons) return '';
    if (item.kind === 'subject' && item.code) return icons.subject(item.code, 18);
    if (item.kind === 'file') {
      var dot = (item.rawName || item.title || '').lastIndexOf('.');
      var ext = dot > -1 ? (item.rawName || item.title).slice(dot + 1).toUpperCase() : 'FILE';
      return icons.file(ext, 18);
    }
    return icons.ui(item.icon || 'compass', 18);
  }

  function buildBaseItems() {
    var list = [];
    for (var i = 0; i < SUBJECTS.length; i++) {
      var s = SUBJECTS[i];
      list.push({
        id: 'sub:' + s.code,
        kind: 'subject',
        code: s.code,
        title: s.name,
        subtitle: s.sem,
        keywords: s.keywords,
        url: 'subject.html?sub=' + encodeURIComponent(s.code),
        icon: s.code
      });
    }
    for (var j = 0; j < PAGES.length; j++) {
      var p = PAGES[j];
      list.push({
        id: 'page:' + p.url,
        kind: 'page',
        title: p.title,
        subtitle: p.subtitle,
        keywords: p.keywords,
        url: p.url,
        icon: p.icon
      });
    }
    list.push({
      id: 'action:shortcuts',
      kind: 'action',
      action: 'shortcuts',
      title: 'Keyboard Shortcuts',
      subtitle: 'Open shortcuts reference (?)',
      keywords: 'shortcuts keyboard help hotkeys ?',
      url: '#shortcuts',
      icon: 'sparkles'
    });
    return list;
  }

  function buildFileItems(grouped) {
    if (!grouped || typeof grouped !== 'object') return [];
    var items = [];
    var keys = Object.keys(grouped);
    for (var i = 0; i < keys.length; i++) {
      var subjectLabel = keys[i];
      var files = grouped[subjectLabel];
      if (!Array.isArray(files)) continue;
      for (var j = 0; j < files.length; j++) {
        var f = files[j];
        if (!f || !f.name || !f.folder) continue;
        var cleanTitle = String(f.name).replace(/_/g, ' ');
        items.push({
          id: 'file:' + f.folder + '/' + f.name,
          kind: 'file',
          rawName: f.name,
          folder: f.folder,
          title: cleanTitle,
          subtitle: subjectLabel,
          keywords: f.folder + ' ' + subjectLabel + ' ' + cleanTitle,
          url: 'subject.html?sub=' + encodeURIComponent(f.folder) + '&preview=' + encodeURIComponent(f.name)
        });
      }
    }
    return items;
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function scoreItem(q, tokens, item) {
    var code = (item.code || '').toLowerCase();
    var title = (item.title || '').toLowerCase();
    var subtitle = (item.subtitle || '').toLowerCase();
    var keywords = (item.keywords || '').toLowerCase();
    var kindBoost = item.kind === 'subject' ? 6 : (item.kind === 'page' ? 3 : 0);

    if (code && code === q) return 100 + kindBoost;
    if (title === q) return 95 + kindBoost;
    if (code && code.indexOf(q) === 0) return 85 + kindBoost;
    if (title.indexOf(q) === 0) return 80 + kindBoost;

    var wordRe = new RegExp('(?:^|\\s|\\()' + escapeRegExp(q));
    if (wordRe.test(title)) return 75 + kindBoost;
    if (title.indexOf(q) !== -1) return 60 + kindBoost;
    if (subtitle.indexOf(q) !== -1 || keywords.indexOf(q) !== -1) return 45 + kindBoost;

    if (tokens.length > 1) {
      var haystack = code + ' ' + title + ' ' + subtitle + ' ' + keywords;
      var allMatch = true;
      for (var i = 0; i < tokens.length; i++) {
        if (haystack.indexOf(tokens[i]) === -1) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) return 40 + kindBoost;
    }
    return -1;
  }

  function rankItems(query, items) {
    var list = Array.isArray(items) ? items : [];
    var q = String(query || '').trim().toLowerCase();
    if (!q) {
      return list.slice(0, MAX_RESULTS);
    }
    var tokens = q.split(/\s+/).filter(Boolean);
    var scored = [];
    for (var i = 0; i < list.length; i++) {
      var s = scoreItem(q, tokens, list[i]);
      if (s >= 0) {
        scored.push({ item: list[i], score: s, idx: i });
      }
    }
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.idx - b.idx;
    });
    var result = [];
    for (var k = 0; k < scored.length && k < MAX_RESULTS; k++) {
      result.push(scored[k].item);
    }
    return result;
  }

  function shouldHandleSlash(target) {
    if (!target) return true;
    var tag = (target.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return false;
    if (target.isContentEditable) return false;
    return true;
  }

  function readCachedFiles() {
    try {
      if (typeof localStorage === 'undefined') return null;
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.data || typeof parsed.timestamp !== 'number') return null;
      if (Date.now() - parsed.timestamp >= CACHE_DURATION) return null;
      if (Object.keys(parsed.data).length === 0) return null;
      return parsed.data;
    } catch (_) {
      return null;
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      switch (c) {
        case '&': return '&amp;';
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '"': return '&quot;';
        case "'": return '&#39;';
        default: return c;
      }
    });
  }

  var dialogEl = null;
  var inputEl = null;
  var resultsEl = null;
  var activeIndex = 0;
  var currentResults = [];
  var fileItemsCache = null;
  var fetchingFiles = false;

  function ensureStyles() {
    if (typeof document === 'undefined' || document.getElementById('kl-cmd-palette-style')) return;
    var style = document.createElement('style');
    style.id = 'kl-cmd-palette-style';
    style.textContent = [
      '#kl-cmd-palette { margin: 10vh auto auto; padding: 0; border: 1px solid rgba(255,255,255,0.14); border-radius: 20px; width: min(640px, calc(100vw - 24px)); max-height: min(76vh, 560px); background: rgba(14, 18, 34, 0.94); color: #f8fafc; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65); overflow: hidden; backdrop-filter: blur(22px) saturate(1.4); -webkit-backdrop-filter: blur(22px) saturate(1.4); overscroll-behavior: contain; }',
      '#kl-cmd-palette::backdrop { background: rgba(4, 6, 14, 0.68); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); overflow: hidden; overscroll-behavior: contain; }',
      '[data-theme="light"] #kl-cmd-palette { background: rgba(255, 255, 255, 0.96); color: #0f172a; border-color: rgba(15, 23, 42, 0.12); box-shadow: 0 24px 64px rgba(15, 23, 42, 0.18); }',
      '.kl-cmd-surface { display: flex; flex-direction: column; max-height: min(76vh, 560px); }',
      '.kl-cmd-head { display: flex; align-items: center; gap: 10px; padding: 14px 16px; border-bottom: 1px solid rgba(255,255,255,0.08); }',
      '[data-theme="light"] .kl-cmd-head { border-bottom-color: rgba(15,23,42,0.08); }',
      '.kl-cmd-search-icon { display: inline-flex; color: #38bdf8; flex-shrink: 0; }',
      '#kl-cmd-input { flex: 1; background: transparent; border: none; outline: none; color: inherit; font: 500 0.98rem/1.4 "Outfit", system-ui, sans-serif; min-width: 0; }',
      '#kl-cmd-input::placeholder { color: rgba(148, 163, 184, 0.8); }',
      '.kl-cmd-esc { font: 600 0.7rem/1 "Outfit", system-ui, sans-serif; padding: 4px 8px; border-radius: 6px; border: 1px solid rgba(148,163,184,0.3); color: rgba(148,163,184,0.95); background: transparent; cursor: pointer; }',
      '#kl-cmd-results { overflow-y: auto; overscroll-behavior: contain; padding: 8px; display: flex; flex-direction: column; gap: 2px; max-height: 410px; }',
      '.kl-cmd-item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; text-decoration: none; color: inherit; cursor: pointer; border: 1px solid transparent; transition: background 0.12s ease, border-color 0.12s ease; }',
      '.kl-cmd-item:hover, .kl-cmd-item.is-active { background: rgba(56, 189, 248, 0.12); border-color: rgba(56, 189, 248, 0.28); }',
      '.kl-cmd-item-icon { width: 32px; height: 32px; border-radius: 9px; display: inline-flex; align-items: center; justify-content: center; background: rgba(255,255,255,0.06); color: #38bdf8; flex-shrink: 0; }',
      '[data-theme="light"] .kl-cmd-item-icon { background: rgba(15,23,42,0.06); color: #0284c7; }',
      '.kl-cmd-item-body { flex: 1; min-width: 0; }',
      '.kl-cmd-item-title { font: 600 0.9rem/1.3 "Outfit", system-ui, sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.kl-cmd-item-sub { font: 400 0.76rem/1.3 "Outfit", system-ui, sans-serif; color: rgba(148,163,184,0.9); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.kl-cmd-badge { font: 600 0.68rem/1 "Outfit", system-ui, sans-serif; text-transform: uppercase; letter-spacing: 0.04em; padding: 4px 8px; border-radius: 99px; background: rgba(255,255,255,0.06); color: rgba(148,163,184,0.95); flex-shrink: 0; }',
      '[data-theme="light"] .kl-cmd-badge { background: rgba(15,23,42,0.06); color: #475569; }',
      '.kl-cmd-empty { padding: 28px 16px; text-align: center; font: 500 0.9rem/1.5 "Outfit", system-ui, sans-serif; color: rgba(148,163,184,0.9); }',
      '.kl-cmd-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 16px; border-top: 1px solid rgba(255,255,255,0.08); font: 500 0.74rem/1 "Outfit", system-ui, sans-serif; color: rgba(148,163,184,0.85); }',
      '[data-theme="light"] .kl-cmd-foot { border-top-color: rgba(15,23,42,0.08); }',
      '.kl-cmd-foot kbd { font: 600 0.68rem/1 "Outfit", system-ui, sans-serif; padding: 2px 6px; border-radius: 5px; border: 1px solid rgba(148,163,184,0.28); }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function ensureDialog() {
    if (typeof document === 'undefined') return null;
    if (dialogEl && document.body && document.body.contains(dialogEl)) return dialogEl;
    var existing = document.getElementById('kl-cmd-palette');
    if (existing) {
      dialogEl = existing;
      inputEl = existing.querySelector('#kl-cmd-input');
      resultsEl = existing.querySelector('#kl-cmd-results');
      return dialogEl;
    }
    ensureStyles();

    var dlg = document.createElement('dialog');
    dlg.id = 'kl-cmd-palette';
    dlg.setAttribute('closedby', 'any');
    dlg.setAttribute('aria-label', 'Command search');

    var searchIcon = root.KLIcons ? root.KLIcons.ui('search', 18) : '';
    dlg.innerHTML =
      '<div class="kl-cmd-surface">' +
        '<div class="kl-cmd-head">' +
          '<span class="kl-cmd-search-icon" aria-hidden="true">' + searchIcon + '</span>' +
          '<input id="kl-cmd-input" type="search" placeholder="Search subjects, notes, PDFs, or tools…" autocomplete="off" spellcheck="false" />' +
          '<button type="button" class="kl-cmd-esc" data-cmd-close>ESC</button>' +
        '</div>' +
        '<div id="kl-cmd-results" role="listbox" aria-label="Command palette results"></div>' +
        '<div class="kl-cmd-foot">' +
          '<span><kbd>↑</kbd> <kbd>↓</kbd> Navigate · <kbd>↵</kbd> Open</span>' +
          '<span><kbd>⌘K</kbd> or <kbd>/</kbd></span>' +
        '</div>' +
      '</div>';

    document.body.appendChild(dlg);
    dialogEl = dlg;
    inputEl = dlg.querySelector('#kl-cmd-input');
    resultsEl = dlg.querySelector('#kl-cmd-results');

    dlg.querySelector('[data-cmd-close]').addEventListener('click', close);

    // Safari / non-closedby fallback: dismiss when backdrop outside dialog rect is clicked
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      dlg.addEventListener('click', function (e) {
        if (e.target !== dlg) return;
        var rect = dlg.getBoundingClientRect();
        var inside = e.clientY >= rect.top && e.clientY <= rect.bottom &&
                     e.clientX >= rect.left && e.clientX <= rect.right;
        if (!inside) close();
      });
    }

    inputEl.addEventListener('input', function () {
      activeIndex = 0;
      render();
    });

    inputEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (currentResults.length > 0) {
          activeIndex = (activeIndex + 1) % currentResults.length;
          updateActiveRow();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (currentResults.length > 0) {
          activeIndex = (activeIndex - 1 + currentResults.length) % currentResults.length;
          updateActiveRow();
        }
      } else if (e.key === 'Enter') {
        var target = currentResults[activeIndex];
        if (target) {
          e.preventDefault();
          activateItem(target);
        }
      }
    });

    resultsEl.addEventListener('click', function (e) {
      var link = e.target.closest('a.kl-cmd-item');
      if (!link) return;
      var action = link.getAttribute('data-action');
      if (action) {
        e.preventDefault();
        activateItem({ action: action, url: link.getAttribute('href') });
      } else {
        close();
      }
    });

    return dlg;
  }

  function activateItem(item) {
    close();
    if (item && item.action === 'shortcuts') {
      if (root.KLShortcuts && typeof root.KLShortcuts.open === 'function') {
        root.KLShortcuts.open();
      }
      return;
    }
    if (item && item.url) {
      window.location.href = item.url;
    }
  }

  function updateActiveRow() {
    if (!resultsEl) return;
    var rows = resultsEl.querySelectorAll('.kl-cmd-item');
    for (var i = 0; i < rows.length; i++) {
      var isSel = i === activeIndex;
      rows[i].classList.toggle('is-active', isSel);
      rows[i].setAttribute('aria-selected', isSel ? 'true' : 'false');
      if (isSel && typeof rows[i].scrollIntoView === 'function') {
        rows[i].scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function getAllItems() {
    var base = buildBaseItems();
    if (!fileItemsCache) {
      var cached = readCachedFiles();
      if (cached) fileItemsCache = buildFileItems(cached);
    }
    return fileItemsCache ? base.concat(fileItemsCache) : base;
  }

  function render() {
    if (!resultsEl || !inputEl) return;
    var q = inputEl.value || '';
    currentResults = rankItems(q, getAllItems());
    if (activeIndex >= currentResults.length) activeIndex = 0;

    if (currentResults.length === 0) {
      resultsEl.innerHTML = '<div class="kl-cmd-empty">No matching subjects, materials, or tools found.</div>';
      return;
    }

    var kindLabels = { subject: 'Subject', page: 'Page', file: 'Material', action: 'Action' };
    var html = '';
    for (var i = 0; i < currentResults.length; i++) {
      var item = currentResults[i];
      var cls = 'kl-cmd-item' + (i === activeIndex ? ' is-active' : '');
      var actionAttr = item.action ? ' data-action="' + escapeHtml(item.action) + '"' : '';
      html +=
        '<a class="' + cls + '" role="option" aria-selected="' + (i === activeIndex ? 'true' : 'false') + '" href="' + escapeHtml(item.url) + '"' + actionAttr + '>' +
          '<span class="kl-cmd-item-icon" aria-hidden="true">' + getIconHtml(item) + '</span>' +
          '<span class="kl-cmd-item-body">' +
            '<div class="kl-cmd-item-title">' + escapeHtml(item.title) + '</div>' +
            '<div class="kl-cmd-item-sub">' + escapeHtml(item.subtitle || '') + '</div>' +
          '</span>' +
          '<span class="kl-cmd-badge">' + escapeHtml(kindLabels[item.kind] || item.kind) + '</span>' +
        '</a>';
    }
    resultsEl.innerHTML = html;
  }

  function lazyLoadFilesCache() {
    if (fetchingFiles || fileItemsCache || readCachedFiles() || typeof fetch !== 'function') return;
    fetchingFiles = true;
    var subjectByCode = {};
    for (var i = 0; i < SUBJECTS.length; i++) {
      subjectByCode[SUBJECTS[i].code] = SUBJECTS[i].name;
    }
    fetch(GITHUB_TREE_URL)
      .then(function (res) {
        if (!res.ok) throw new Error('Tree fetch failed');
        return res.json();
      })
      .then(function (treeData) {
        if (!treeData || !Array.isArray(treeData.tree)) return;
        var grouped = {};
        var prefix = 'materials/';
        treeData.tree.forEach(function (entry) {
          if (entry.type !== 'blob' || !entry.path || entry.path.indexOf(prefix) !== 0) return;
          var rel = entry.path.slice(prefix.length);
          var slash = rel.indexOf('/');
          if (slash === -1) return;
          var folder = rel.slice(0, slash);
          var fileName = rel.slice(slash + 1);
          if (!fileName || fileName.toLowerCase() === 'readme.md') return;
          var subLabel = subjectByCode[folder];
          if (!subLabel) return;
          if (!grouped[subLabel]) grouped[subLabel] = [];
          grouped[subLabel].push({ name: fileName, folder: folder, size: entry.size || 0 });
        });
        try {
          if (typeof localStorage !== 'undefined' && Object.keys(grouped).length > 0) {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ data: grouped, timestamp: Date.now() }));
          }
        } catch (_) { /* ignore storage quota errors */ }
        fileItemsCache = buildFileItems(grouped);
        if (dialogEl && dialogEl.open) render();
      })
      .catch(function () { /* non-blocking enrichment */ })
      .finally(function () { fetchingFiles = false; });
  }

  function open(initialQuery) {
    var dlg = ensureDialog();
    if (!dlg) return;
    activeIndex = 0;
    if (typeof initialQuery === 'string' && inputEl) {
      inputEl.value = initialQuery;
    } else if (inputEl) {
      inputEl.value = '';
    }
    render();
    lazyLoadFilesCache();
    if (!dlg.open) {
      if (typeof dlg.showModal === 'function') {
        dlg.showModal();
      } else {
        dlg.setAttribute('open', '');
      }
    }
    if (inputEl) {
      inputEl.focus();
      inputEl.select();
    }
  }

  function close() {
    if (!dialogEl) return;
    if (dialogEl.open && typeof dialogEl.close === 'function') {
      dialogEl.close();
    } else {
      dialogEl.removeAttribute('open');
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', function (e) {
      var key = (e.key || '').toLowerCase();
      if ((e.metaKey || e.ctrlKey) && key === 'k') {
        e.preventDefault();
        if (dialogEl && dialogEl.open) close();
        else open();
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!shouldHandleSlash(e.target)) return;
        if (dialogEl && dialogEl.open) return;
        e.preventDefault();
        open();
      }
    });

    document.addEventListener('click', function (e) {
      if (!e.target || typeof e.target.closest !== 'function') return;
      if (e.target.closest('[data-cmd-open]')) {
        e.preventDefault();
        open();
      }
    });

    document.addEventListener('DOMContentLoaded', function () {
      var navContainer = document.querySelector('.navbar .nav-container');
      if (!navContainer || navContainer.querySelector('.nav-cmd-btn')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-cmd-btn';
      btn.setAttribute('data-cmd-open', '');
      btn.setAttribute('aria-label', 'Open quick search');
      btn.title = 'Search (⌘K / /)';
      var searchSvg = root.KLIcons
        ? root.KLIcons.ui('search', 16)
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
      btn.innerHTML = searchSvg + '<span class="nav-cmd-label">Search</span><kbd class="nav-cmd-kbd">⌘K</kbd>';
      var mobileBtn = navContainer.querySelector('.mobile-btn, .mobile-toggle, #mobBtn, #mobileToggle');
      if (mobileBtn) {
        navContainer.insertBefore(btn, mobileBtn);
      } else {
        navContainer.appendChild(btn);
      }
    });
  }

  var api = {
    open: open,
    close: close,
    buildBaseItems: buildBaseItems,
    buildFileItems: buildFileItems,
    rankItems: rankItems,
    shouldHandleSlash: shouldHandleSlash
  };

  root.KLCommandPalette = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
