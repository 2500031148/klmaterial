# Obsidian Bento & Crisp Academic Glass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign KL Material into a unified Obsidian Bento student workspace with global `⌘K`/`/` Command Search, local Bookmarks & Recents, inline File Quick-Preview, and 100% inline SVG iconography across all 15 pages.

**Architecture:** Build two focused, zero-dependency UMD/global client modules (`study-store.js` for `localStorage` bookmarks/recents and `command-palette.js` for global `<dialog>` search) plus a shared SVG helper (`icons.js`), refine the three-layer CSS system (`shared.css`, `kl-liquid-glass.css`, `glass-components.css`) into an obsidian hairline-glass aesthetic, upgrade all 12 main pages + migrate `privacy.html`/`404.html`/`offline.html` off legacy `style.css`, and delete obsolete scripts/CSS while keeping `sw.js` synced.

**Tech Stack:** HTML5 (`<dialog closedby="any">`), CSS3 (`color-scheme`, `content-visibility: auto`, `tabular-nums`), Vanilla JS (`defer`, `fetchpriority`), Node built-in `node --test` for logic tests.

**Spec:** [2026-12-16-obsidian-bento-redesign-design.md](../specs/2026-12-16-obsidian-bento-redesign-design.md)

## Global Constraints

- Zero build step, zero frameworks, zero backend user accounts; all personal state stays in `localStorage`.
- Preserve existing tool `localStorage` keys (`klm-attendance-v1`, `klm-att-threshold`, `klm-timetable-v1`, `klm-flashcards-v1`, `klm-fc-decks-v1`, `klm-theme-v1`).
- Maintain WCAG AA light-mode (`data-theme="light"`) and dark-mode (`data-theme="dark"`) contrast and keep all 5 Tools links reachable on mobile (`<= 768px`).
- Keep `0` parser-blocking external `<script>` tags on main pages; preserve `sw.js` `urlsToCache` integrity and bump `CACHE_NAME` (`klmaterial-v29`).
- Update `_headers` and meta CSP to allow `frame-src 'self' https://docs.google.com` and remove `https://cdnjs.cloudflare.com`.
- Remove `ParticleSystem`, `CustomCursor`, fixed bottom-left `?` pill, `style.css`, `animations.js`, and `fantasy-effects.js`.

## Review Focus

- Corrupted or full `localStorage` when reading/writing `klm-bookmarks-v1` or `klm-recent-v1` must return safe defaults and never throw.
- Deep-linking `subject.html?sub=FOLDER&preview=FILE` with URL-encoded spaces or a non-existent filename must escape HTML cleanly and never throw or auto-open a broken modal.
- Pressing `/` while focused inside an `<input>`, `<textarea>`, or `<select>` must type `/` normally rather than opening the Command Palette.
- Both `<dialog>` modals (`#kl-cmd-palette`, `#file-preview-dialog`) must include `closedby="any"` plus the bounding-rect click fallback for Safari and `overscroll-behavior: contain` without mutating `body` overflow.
- `offline.html`, `404.html`, and `privacy.html` must render with zero external Font Awesome requests and zero references to `style.css`.

---

### Task 1: Shared SVG Registry (`icons.js`) & Study Store (`study-store.js`)

**Files:**
- Create: `icons.js`
- Create: `study-store.js`
- Test: `tests/study-store.test.mjs`

**Interfaces:**
- Produces:
  - `window.KLIcons`: `{ subject(code: string): string, file(ext: string): string, ui(name: string): string }` returning `1.5px`-stroke inline `<svg aria-hidden="true">` strings.
  - `window.KLStore` (also `module.exports` for Node tests): `{ getBookmarks(): Array, toggleBookmark(folder: string, name: string): boolean, isBookmarked(folder: string, name: string): boolean, getRecents(): Array, recordRecent(entry: {type: string, folder: string, name?: string}): Array }`

- [ ] **Step 1: Write failing tests for `study-store.js` and `icons.js` in `tests/study-store.test.mjs`**

```javascript
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function makeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test('KLStore handles corrupted localStorage gracefully', () => {
  const store = require('../study-store.js');
  const storage = makeStorage({ 'klm-bookmarks-v1': '{bad json', 'klm-recent-v1': '123' });
  assert.deepEqual(store.getBookmarks(storage), []);
  assert.deepEqual(store.getRecents(storage), []);
});

test('KLStore toggles and caps bookmarks at 24 items', () => {
  const store = require('../study-store.js');
  const storage = makeStorage();
  for (let i = 0; i < 26; i++) {
    assert.equal(store.toggleBookmark('DS', `file_${i}.pdf`, storage), true);
  }
  const list = store.getBookmarks(storage);
  assert.equal(list.length, 24);
  assert.equal(list[0].name, 'file_25.pdf');
  assert.equal(store.isBookmarked('DS', 'file_25.pdf', storage), true);
  assert.equal(store.toggleBookmark('DS', 'file_25.pdf', storage), false);
  assert.equal(store.isBookmarked('DS', 'file_25.pdf', storage), false);
});

test('KLStore deduplicates and caps recents at 6 items', () => {
  const store = require('../study-store.js');
  const storage = makeStorage();
  for (let i = 0; i < 8; i++) {
    store.recordRecent({ type: 'subject', folder: `SUB${i}` }, storage);
  }
  store.recordRecent({ type: 'subject', folder: 'SUB3' }, storage);
  const recents = store.getRecents(storage);
  assert.equal(recents.length, 6);
  assert.equal(recents[0].folder, 'SUB3');
});

test('KLIcons returns inline SVGs for subjects, files, and UI icons', () => {
  const icons = require('../icons.js');
  assert.match(icons.subject('BEEC'), /<svg\b/);
  assert.match(icons.file('PDF'), /<svg\b/);
  assert.match(icons.ui('bookmark'), /<svg\b/);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/study-store.test.mjs`
Expected: FAIL with module not found (`../study-store.js`).

- [ ] **Step 3: Implement `icons.js` and `study-store.js`**
  - `icons.js`: export `{ subject, file, ui }` (both `window.KLIcons` in browser and `module.exports` when `typeof module !== 'undefined'`). Include crisp `1.5px`-stroke SVGs for all 9 subjects (`BEEC`, `DM`, `PSC`, `DSD`, `PP`, `LACE`, `DS`, `FIS`, `COA`), file types (`PDF`, `DOC`, `DOCX`, `PPT`, `PPTX`, `ZIP`, `RAR`, `TXT`, `JPG`, `JPEG`, `PNG`, default), and UI controls (`search`, `bookmark`, `bookmark-filled`, `preview`, `download`, `external`, `close`, `sparkles`, `star`, `star-half`, `star-empty`, `folder`, `wrench`, `arrow-right`, `clock`, `book`, `calculator`, `calendar`, `layers`, `check`, `compass`).
  - `study-store.js`: implement `getBookmarks(storage)`, `isBookmarked(folder, name, storage)`, `toggleBookmark(folder, name, storage)` (max 24, newest first), `getRecents(storage)`, `recordRecent(entry, storage)` (max 6, deduplicated by `type + folder + (name || '')`, newest first), defaulting `storage` to `window.localStorage` safely inside `try/catch`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/study-store.test.mjs`
Expected: PASS (4/4).

- [ ] **Step 5: Commit**

```bash
git add icons.js study-store.js tests/study-store.test.mjs
git commit -m "feat: add shared inline SVG registry and local study store"
```

---

### Task 2: Global Command Palette (`command-palette.js`) & Shortcuts Cleanup (`shortcuts.js`)

**Files:**
- Create: `command-palette.js`
- Modify: `shortcuts.js`
- Test: `tests/command-palette.test.mjs`

**Interfaces:**
- Consumes: `window.KLIcons`, `localStorage` (`klmaterial_files_cache`)
- Produces:
  - `window.KLCommandPalette`: `{ open(): void, close(): void, buildBaseItems(): Array, rankItems(query: string, items: Array): Array }` (also `module.exports` in Node for `rankItems` & `buildBaseItems`)
  - `window.KLShortcuts`: `{ open(): void, close(): void }`

- [ ] **Step 1: Write failing tests for Command Palette ranking and input-guard logic in `tests/command-palette.test.mjs`**

```javascript
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

test('rankItems prioritizes exact subject code and title matches', () => {
  const cp = require('../command-palette.js');
  const base = cp.buildBaseItems();
  const res = cp.rankItems('ds', base);
  assert.ok(res.length > 0);
  assert.equal(res[0].url, 'subject.html?sub=DS');
});

test('buildFileItems maps cached materials to subject deep-link preview URLs', () => {
  const cp = require('../command-palette.js');
  const items = cp.buildFileItems({
    'Data Structures (DS)': [{ name: 'Unit 1 Notes.pdf', folder: 'DS' }]
  });
  assert.equal(items[0].url, 'subject.html?sub=DS&preview=Unit%201%20Notes.pdf');
});

test('shouldHandleSlash ignores INPUT, TEXTAREA, SELECT, and contentEditable', () => {
  const cp = require('../command-palette.js');
  assert.equal(cp.shouldHandleSlash({ tagName: 'INPUT', isContentEditable: false }), false);
  assert.equal(cp.shouldHandleSlash({ tagName: 'TEXTAREA', isContentEditable: false }), false);
  assert.equal(cp.shouldHandleSlash({ tagName: 'SELECT', isContentEditable: false }), false);
  assert.equal(cp.shouldHandleSlash({ tagName: 'BODY', isContentEditable: false }), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/command-palette.test.mjs`
Expected: FAIL with module not found (`../command-palette.js`).

- [ ] **Step 3: Implement `command-palette.js` and update `shortcuts.js`**
  - `command-palette.js`:
    - Pure helpers `buildBaseItems()` (all 9 subjects + 13 site pages/tools), `buildFileItems(grouped)` (maps files to `subject.html?sub=${encodeURIComponent(folder)}&preview=${encodeURIComponent(name)}`), `rankItems(query, items)` (scores exact code/title match > prefix > substring, caps at 14 results), and `shouldHandleSlash(target)`.
    - Browser UI: creates `<dialog id="kl-cmd-palette" closedby="any" aria-label="Command search">` with Safari `closedBy` click-coordinate fallback, search input, keyboard `ArrowUp`/`ArrowDown`/`Enter`/`Escape` navigation, lazy fetch of GitHub Trees API if `klmaterial_files_cache` is missing/expired when opened, click-delegation on `[data-cmd-open]` buttons, `⌘K`/`Ctrl+K` global shortcut, and `/` shortcut guarded by `shouldHandleSlash(e.target)`.
  - `shortcuts.js`:
    - Remove the fixed bottom-left `hint` pill (`document.body.appendChild(hint)`).
    - Update `SHORTCUTS` list to show `⌘K / Ctrl+K` & `/` opening Command Palette and remove `/` duplicate conflict (let `command-palette.js` own `/` and `⌘K`/`Ctrl+K`).
    - Export `window.KLShortcuts = { open: show, close: hide }`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/command-palette.test.mjs`
Expected: PASS (3/3).

- [ ] **Step 5: Commit**

```bash
git add command-palette.js shortcuts.js tests/command-palette.test.mjs
git commit -m "feat: add global Command Palette dialog and remove floating shortcut pill"
```

---

### Task 3: Obsidian Bento Visual System & Effects Cleanup (`shared.css`, `kl-liquid-glass.css`, `glass-components.css`, `advanced-features.js`)

**Files:**
- Modify: `shared.css`
- Modify: `kl-liquid-glass.css`
- Modify: `glass-components.css`
- Modify: `advanced-features.js`

- [ ] **Step 1: Update `shared.css` with Obsidian Bento tokens, `<dialog>` scroll-lock CSS, and bento/resume/preview layout classes**
  - Refine `:root` obsidian tokens (`--bg-dark: #070913`, `--glass-bg: rgba(255, 255, 255, 0.045)`, `--glass-border: rgba(255, 255, 255, 0.10)`, `--glass-border-focus: rgba(56, 189, 248, 0.55)`, `--accent-sky: #38bdf8`, `--accent-indigo: #6366f1`) and `[data-theme="light"]` tokens (`--bg-dark: #f4f6fb`, `--glass-bg: rgba(255, 255, 255, 0.88)`, `--glass-border: rgba(15, 23, 42, 0.11)`).
  - Tone down `.blob` opacity (`0.28` dark, `0.22` light) for clean ambient depth instead of loud neon circles.
  - Add `.tabular-nums { font-variant-numeric: tabular-nums; }`, `.mono { font-family: 'JetBrains Mono', monospace; }`, `.cmd-trigger-bar`, `.bento-grid`, `.bento-card`, `.bento-stats-bar`, `.resume-strip`, `.resume-chip`, `.pin-btn`, `.card-actions`.
  - Add `dialog:modal { overscroll-behavior: contain; }` and `dialog::backdrop { overflow: hidden; overscroll-behavior: contain; background: rgba(4, 6, 15, 0.72); backdrop-filter: blur(8px); }` plus styling for `#kl-cmd-palette` and `#file-preview-dialog` in both dark and light themes.

- [ ] **Step 2: Refine `kl-liquid-glass.css` and `glass-components.css`**
  - In `kl-liquid-glass.css`: dial back excessive heavy white specular shadows and large radii to crisp `1px` obsidian hairline glass (`border-radius: 18px` on cards, subtle top sheen, refined `--apple-bg` and hover glow) while keeping Light Mode overrides sharp.
  - In `glass-components.css`: remove `.custom-cursor`, `.custom-cursor-dot`, and `body.custom-cursor-active` rules.

- [ ] **Step 3: Strip `ParticleSystem` and `CustomCursor` from `advanced-features.js`**
  - Remove `ParticleSystem` and `CustomCursor` classes and their instantiations in `DOMContentLoaded`, keeping `ThemeManager`, `ScrollReveal`, `ScrollProgress`, `TypeWriter`, `PWAInstallPrompt`, and smooth anchor scrolling.

- [ ] **Step 4: Syntax-check modified JS and verify no `ParticleSystem`/`CustomCursor` calls remain**

Run: `node --check advanced-features.js && python3 -c "t=open('advanced-features.js').read(); assert 'ParticleSystem' not in t and 'CustomCursor' not in t; print('OK')"`
Expected: `OK`.

- [ ] **Step 5: Commit**

```bash
git add shared.css kl-liquid-glass.css glass-components.css advanced-features.js
git commit -m "style: apply Obsidian Bento visual system and remove cursor/particle overhead"
```

---

### Task 4: Redesign Homepage (`index.html`) & Materials Browser (`materials.html`)

**Files:**
- Modify: `index.html`
- Modify: `materials.html`

**Interfaces:**
- Consumes: `window.KLIcons`, `window.KLStore`, `window.KLCommandPalette`

- [ ] **Step 1: Redesign `index.html` with the Obsidian Bento workspace**
  - Load `Outfit` + `JetBrains Mono` fonts, zero-FOUC theme snippet, and `defer` scripts (`icons.js`, `study-store.js`, `command-palette.js`, `ui.js`, `advanced-features.js`, `chatbot.js`, `shortcuts.js`, `nav-dropdown.js`, `theme-toggle.js`).
  - Hero: compact live batch + `"Latest Update"` status pill, crisp headline (`Your complete CSE study workspace`), primary actions (`Browse Materials`, `4-Year Roadmap`), and interactive Command Search button (`data-cmd-open`, showing `Search subjects, notes, formulas…` + `⌘K` kbd hint).
  - Compact 4-cell Bento Stats Bar (`9 Subjects`, `100+ Materials`, `4-Year Roadmap`, `100% Free`) with `tabular-nums`.
  - Dynamic **Continue Studying & Pinned Materials** section (`#resumeSection`, hidden when `KLStore.getRecents()` and `KLStore.getBookmarks()` are both empty; renders clickable chips linking to `subject.html?sub=FOLDER` or `subject.html?sub=FOLDER&preview=FILE`).
  - **9-Subject Bento Grid**: grouped cleanly into **Semester 1 · Odd** (`BEEC`, `DM`, `PSC`, `DSD`) and **Semester 2 · Even** (`PP`, `LACE`, `DS`, `FIS`, `COA`), each card showing its `KLIcons.subject(code)` SVG, course code badge, title, and subtitle.
  - **Academic Toolkit Bento**: crisp SVG-badged bento cards for `Materials Hub`, `CGPA Calculator`, `Attendance Tracker`, `Marks Predictor`, `Formula Sheet`, `Flashcards`, `Timetable Builder`, and `Career Roadmap`.
  - Footer includes subtle `Keyboard Shortcuts (?)` trigger button calling `window.KLShortcuts?.open()`.

- [ ] **Step 2: Upgrade `materials.html` with Pinned Materials Strip & Obsidian Bento Cards**
  - Add `icons.js`, `study-store.js`, and `command-palette.js` (`defer`) plus `JetBrains Mono` font.
  - Add `#pinnedStrip` above the filter bar populated from `KLStore.getBookmarks()` (hidden when empty) with one-click deep-link to `subject.html?sub=FOLDER&preview=FILE` and unpin button.
  - Add crisp inline SVG icons (`KLIcons.subject(...)`) to each of the 9 `.sub-card` cards and refine filter bar spacing.

- [ ] **Step 3: Verify `index.html` and `materials.html` references and inline scripts**

Run: `python3 -c 'import re, subprocess, tempfile, os; [subprocess.run(["node","--check",p],check=True) for h in ["index.html","materials.html"] for m in re.finditer(r"<script(?![^>]*src=)[^>]*>(.*?)</script>",open(h).read(),re.S) if m.group(1).strip() for p in [tempfile.NamedTemporaryFile("w",suffix=".js",delete=False).name] if not open(p,"w").write(m.group(1)) and not os.unlink(p)]'` (or standard temp-file `node --check` loop).
Expected: exit code `0`.

- [ ] **Step 4: Commit**

```bash
git add index.html materials.html
git commit -m "feat: redesign index and materials pages with Obsidian Bento and quick-resume"
```

---

### Task 5: Subject Viewer (`subject.html`), `github-materials.js` Preview/Bookmarks & `_headers` CSP

**Files:**
- Modify: `subject.html`
- Modify: `github-materials.js`
- Modify: `_headers`

**Interfaces:**
- Consumes: `window.KLIcons`, `window.KLStore`, `window.supabaseDB`

- [ ] **Step 1: Add pure deep-link & file-preview helpers in `github-materials.js` and test them**
  - Add `tests/subject-preview.test.mjs` testing `getPreviewKind(fileName)` (`'image' | 'pdf' | 'none'`), `buildPreviewUrl(file, downloadUrl)` (direct raw URL for images; `https://docs.google.com/gview?embedded=true&url=...` for PDFs), and `findPreviewTarget(grouped, subCode, previewName)` (case-safe/exact match returning `null` if missing).
  - Run `node --test tests/subject-preview.test.mjs` to confirm failure first, then implement in `github-materials.js` and pass!

- [ ] **Step 2: Upgrade `subject.html` & `github-materials.js` UI**
  - In `subject.html`: remove `cdnjs.cloudflare.com` Font Awesome `<link>`, add `JetBrains Mono` font, add `icons.js`, `study-store.js`, and `command-palette.js` (`defer`), and add `<dialog id="file-preview-dialog" closedby="any" aria-labelledby="previewDialogTitle">` with header (file title, `"Open in New Tab"`, `"Download"`, close button) and preview body (`<iframe>` / `<img>` + status hint).
  - In `github-materials.js`:
    - Replace all `<i class="fa-...">` strings with `window.KLIcons` SVG helpers (`subject`, `file`, `ui('star')`, `ui('star-half')`, `ui('star-empty')`, `ui('download')`, `ui('bookmark')`, `ui('preview')`).
    - On `subject.html`, record subject visit via `KLStore.recordRecent({ type: 'subject', folder: _urlSub })`.
    - Add **Bookmark** toggle button (`.pin-btn`) and **Preview** button (`.preview-btn` for PDF/image files) to each `.material-card`.
    - Implement `openFilePreview(file)` with `closedBy` Safari fallback, `supabaseDB.trackView`, `KLStore.recordRecent({ type: 'file', folder: file.folder, name: file.name })`, and auto-open when `?preview=<file>` matches a loaded file.
  - In `_headers`: remove `https://cdnjs.cloudflare.com` from `style-src`/`font-src`, and add `frame-src 'self' https://docs.google.com;` to CSP.

- [ ] **Step 3: Run tests & syntax check**

Run: `node --test tests/subject-preview.test.mjs && node --check github-materials.js`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add subject.html github-materials.js _headers tests/subject-preview.test.mjs
git commit -m "feat: add bookmarks, recents, PDF preview dialog, and inline SVGs on subject viewer"
```

---

### Task 6: Migrate Legacy Pages (`privacy.html`, `404.html`, `offline.html`) & Polish Remaining Pages

**Files:**
- Modify: `privacy.html`, `404.html`, `offline.html`
- Modify: `cgpa.html`, `attendance.html`, `timetable.html`, `flashcards.html`, `marks.html`, `formulas.html`, `roadmap.html`, `about.html`, `contact.html`

- [ ] **Step 1: Rebuild `privacy.html`, `404.html`, and `offline.html` on the unified v3 Obsidian Bento shell**
  - Replace legacy `style.css` / Font Awesome / bottom-nav markup with the v3 `.navbar`, `.bg-layer`, `.main-wrapper`, `.glass-card`, `.footer`, inline SVGs (`KLIcons` / inline `<svg>`), zero-FOUC theme snippet, and `defer` v3 scripts (`icons.js`, `study-store.js`, `command-palette.js`, `ui.js`, `shortcuts.js`, `nav-dropdown.js`, `theme-toggle.js`—skip `command-palette.js` / external API calls on `offline.html` if offline-only, keeping `offline.html` 100% self-contained with zero external Font Awesome requests and updated meta CSP without `cdnjs.cloudflare.com`).
  - Update `privacy.html` local storage disclosure to include `klm-bookmarks-v1` and `klm-recent-v1`.

- [ ] **Step 2: Update all remaining 9 pages (`cgpa.html`, `attendance.html`, `timetable.html`, `flashcards.html`, `marks.html`, `formulas.html`, `roadmap.html`, `about.html`, `contact.html`)**
  - Load `icons.js`, `study-store.js`, and `command-palette.js` (`defer`) + `JetBrains Mono` font where needed so `⌘K` / `/` Command Palette works uniformly on every single page.
  - Replace prominent page-header/panel decorative emojis with crisp inline SVGs or clean typography, add `tabular-nums` on result readouts (`gpa-number`, `summary-value`, `marks-big`), and add a subtle `Shortcuts (?)` button in footers.

- [ ] **Step 3: Verify no HTML file references `style.css`, `cdnjs.cloudflare.com`, `animations.js`, or `fantasy-effects.js`**

Run: `git grep -n -E "style\.css|cdnjs\.cloudflare|animations\.js|fantasy-effects\.js" -- "*.html" || true`
Expected: empty output (`0` matches).

- [ ] **Step 4: Commit**

```bash
git add privacy.html 404.html offline.html cgpa.html attendance.html timetable.html flashcards.html marks.html formulas.html roadmap.html about.html contact.html
git commit -m "style: unify all remaining pages on Obsidian Bento shell and Command Palette"
```

---

### Task 7: Delete Obsolete Assets, Update `sw.js`, Full Verification & Push

**Files:**
- Delete: `style.css`, `animations.js`, `fantasy-effects.js`
- Modify: `sw.js`

- [ ] **Step 1: Delete obsolete `style.css`, `animations.js`, `fantasy-effects.js`**

Run: `git rm style.css animations.js fantasy-effects.js`

- [ ] **Step 2: Update `sw.js`**
  - Bump `CACHE_NAME` to `'klmaterial-v29'`.
  - Add `'/icons.js'`, `'/study-store.js'`, and `'/command-palette.js'` to `urlsToCache`.
  - Remove `'cdnjs.cloudflare.com'` from `BYPASS_HOSTS`.

- [ ] **Step 3: Run full test & verification suite**

Run: `node --test tests/*.test.mjs` and the full Python JS/HTML/CSP/SW/sitemap verification script (verifying `0` blocking `<script>` tags, `0` duplicate IDs, `0` missing local refs, `0` missing `sw.js` precache paths, `0` Font Awesome / `style.css` remnants).
Expected: all tests pass, `0` errors.

- [ ] **Step 4: Commit and push to GitHub**

```bash
git add -A
git commit -m "chore: remove legacy style/animation files and update sw.js v29"
git push origin main
```
