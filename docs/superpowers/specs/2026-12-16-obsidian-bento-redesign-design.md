# KL Material — Obsidian Bento & Crisp Academic Glass Redesign

**Date:** 2026-12-16
**Status:** Ready for user approval (builder check complete)
**Repository:** `/Users/praveenreddy/.gemini/antigravity/scratch/klmaterial`

---

## 1. Intent & Why

Students currently have a functional study hub, but the UI feels like a collection of disconnected glass cards with emoji-heavy headings, loud background blobs, and a legacy stylesheet (`style.css`) still powering `privacy.html`, `404.html`, and `offline.html`.

The goal of this redesign is to elevate **KL Material** into a flagship, professional academic workspace that KL University CSE students want to open daily—combining a disciplined **Obsidian Bento** visual system with fast, sticky study workflows (global `⌘K` / `/` Command Search, pinned bookmarks, "Continue Studying" recents, and inline file preview) while preserving the lightweight, zero-build static architecture on Netlify.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Unified Obsidian Bento Visual System:** Refine `shared.css`, `kl-liquid-glass.css`, and `glass-components.css` around a cohesive dark obsidian-slate palette (`#070913` canvas, crisp `1px` hairline glass borders, muted indigo/cyan ambient lighting instead of loud multi-color neon blobs), balanced typography (`Outfit` + `JetBrains Mono`), and clean inline SVG iconography in primary navigation, bento tiles, and action controls. Maintain full Light Mode contrast parity (`data-theme="light"`).
2. **High-Craft Homepage (`index.html`) Bento Workspace:**
   - Focused hero with subtle live batch badge + compact "Latest Update" pill, crisp value proposition, primary CTAs, and an interactive **Command Search** bar (`/` or `⌘K`) trigger.
   - **Compact Bento Stats Strip:** Clean 4-cell tabular metric bar (`9` Subjects, `100+` Materials, `4-Year` Roadmap, `Free` Always) integrated directly into the bento rhythm (replacing the scrolling marquee ticker and bottom CTA banner).
   - **Continue Studying / Quick-Resume Strip** (rendered dynamically from `localStorage` when the student has recent subjects or pinned materials; hidden cleanly on first visit).
   - **Subjects Bento Grid:** All 9 subjects grouped clearly by Semester 1 (Odd: BEEC, DM, PSC, DSD) and Semester 2 (Even: PP, LACE, DS, FIS, COA) with course tags and instant links to `subject.html?sub=...`.
   - **Academic Toolkit Bento:** Clean bento cards for Materials Hub, CGPA Calculator, Attendance Tracker, Marks Predictor, Formula Sheet, Flashcards, Timetable Builder, and 4-Year Career Roadmap.
3. **Global Command Palette (`command-palette.js`):**
   - Native `<dialog>` modal triggered by `⌘K` / `Ctrl+K`, `/`, or clicking the navbar/hero search trigger.
   - Instant client-side search across:
     - All 9 subjects
     - All student tools & pages
     - Cached study files (`klmaterial_files_cache` in `localStorage` from `github-materials.js`, fetching once on demand if cache is empty)
   - Keyboard navigable (`↑` / `↓` / `Enter` / `Esc`) + mobile-friendly tap support.
4. **Bookmarks, Recents & File Quick-Preview (`subject.html`, `materials.html`, `github-materials.js`):**
   - **Bookmarks (`klm-bookmarks-v1`):** Bookmark toggle button on every material card in `subject.html`; bookmarked files surface in a "Pinned Materials" strip on `index.html` and `materials.html` with one-click unpin/open.
   - **Recently Viewed (`klm-recent-v1`):** Automatically records the last 4 visited subjects/viewed files so students can resume right where they left off.
   - **Quick-Preview Modal (`<dialog>` on `subject.html`):** Clicking "Preview" on a PDF opens a clean modal viewer (embedded viewer with explicit "Open in New Tab" and "Download" fallback buttons, since GitHub LFS `media.githubusercontent.com` responses may force download or restrict framing in some browsers).
5. **100% Unified Design & Zero Icon-CDN Bloat Across All 15 Pages:**
   - Migrate `privacy.html`, `404.html`, and `offline.html` onto the shared v3 shell (`shared.css`, `kl-liquid-glass.css`, `glass-components.css`, `ui.js`, `nav-dropdown.js`, `theme-toggle.js`, `command-palette.js`) and remove the obsolete `193 KB` `style.css` + unused `animations.js` / `fantasy-effects.js` once migrated.
   - Replace Font Awesome (`cdnjs.cloudflare.com`) on `subject.html`, `github-materials.js`, `privacy.html`, `404.html`, and `offline.html` with unified `1.5px`-stroke inline SVGs so all 15 pages share one icon system and work offline with zero external icon CDN requests.
   - Strip `ParticleSystem` (60fps `<canvas>`), `CustomCursor` (`cursor: none` follower), and `shortcuts.js`'s fixed bottom-left `?` corner pill (keeping `?` shortcut modal access via keyboard, footer link, and Command Palette, while keeping `ScrollProgress` and `PWAInstallPrompt` in `advanced-features.js`).
   - Polish `materials.html`, `subject.html`, `cgpa.html`, `attendance.html`, `timetable.html`, `flashcards.html`, `marks.html`, `formulas.html`, `roadmap.html`, `about.html`, and `contact.html` for consistent spacing, card borders, tabular numbers (`font-variant-numeric: tabular-nums`), and accessible focus/hover states.

### Non-Goals
- No backend authentication, user accounts, or server-side database for personal bookmarks/recents (keep all personal state in `localStorage`).
- No framework/bundler migration (stay vanilla HTML/CSS/JS for direct Netlify static deployment).
- No changes to Supabase schema or RLS policies (keep existing `supabase-db.js` RPC integration).

### Anti-Goals (Failure Conditions)
- Re-introducing floating corner widget clutter or heavy 60fps canvas/sparkle scripts that degrade mobile battery or INP.
- Breaking Light Mode contrast or mobile drawer accessibility (all 5 Tools links must remain accessible on `<= 768px`).
- Leaving `privacy.html`, `404.html`, or `offline.html` on mismatched legacy styles (`style.css`).

---

## 3. Constraints

- **Deployment:** Static files served on Netlify (`klmaterials.netlify.app`) with CSP in `_headers`.
  - **Important CSP update for PDF Preview & SVG-only Icons:** `_headers` currently has `default-src 'self'` and no `frame-src` directive, which blocks external `<iframe>` previews. `_headers` (and any `<meta http-equiv="Content-Security-Policy">` on `404.html`/`privacy.html`/`offline.html`) will explicitly set `frame-src 'self' https://docs.google.com;` and remove `https://cdnjs.cloudflare.com` once Font Awesome is replaced by inline SVGs.
- **Service Worker (`sw.js`):** Must keep `urlsToCache` in sync with any removed/added CSS/JS files and bump `CACHE_NAME` so returning users receive updated assets cleanly.
- **No regressions to existing tools:** All calculators (`cgpa.html`, `marks.html`, `attendance.html`), `timetable.html`, `flashcards.html`, `formulas.html`, and `chatbot.js` must preserve existing `localStorage` keys (`klm-attendance-v1`, `klm-timetable-v1`, `klm-flashcards-v1`, etc.) so students don't lose saved data.

---

## 4. Approaches Considered

1. **Approach 1 — Obsidian Bento & Crisp Academic Glass (Selected):** Refines the existing dark liquid-glass CSS architecture into an obsidian-slate bento workspace with `⌘K` Command Search, local Bookmarks/Recents, inline PDF Preview, and unified styling across all 15 pages. Chosen because it delivers maximum visual craft and student engagement while keeping the fast zero-build static stack.
2. **Approach 2 — Clean Editorial Daylight:** Flips default theme to Notion-like off-white paper. Rejected because it discards the site's signature dark glass identity and requires rewriting the theme system from scratch.
3. **Approach 3 — Persistent Left Sidebar App Shell:** Replaces the top navbar with a fixed sidebar across all pages. Rejected because it reduces width for wide schedule/formula tables and complicates responsive navigation across 15 static HTML files.

---

## 5. Architecture & Key Design Decisions

### 5.1 Design Tokens & Visual Refinement (`shared.css`, `kl-liquid-glass.css`, `glass-components.css`)
- **Obsidian Palette (Dark default):** Deep obsidian canvas (`#070913`), subtle layered surfaces (`rgba(255, 255, 255, 0.04)` to `0.07`), hairline `1px` borders (`rgba(255, 255, 255, 0.10)`), crisp accent pair (`#38bdf8` sky / `#6366f1` indigo), and restrained ambient top-radial glow (softening `.blob` opacity to subtle atmospheric depth instead of bright neon circles).
- **Light Mode Parity (`[data-theme="light"]`):** Clean `#f4f6fb` canvas, `rgba(255, 255, 255, 0.88)` cards with `rgba(15, 23, 42, 0.10)` hairline borders, high-contrast `#0f172a` / `#475569` text, and `#0284c7` / `#4f46e5` accents.
- **Iconography:** Replace scattered decorative emojis in primary UI cards, bento headers, and navbar triggers with consistent crisp `1.5px`-stroke inline SVGs (keeping emojis only inside conversational chatbot text or toast feedback where appropriate).
- **Typography:** Load `Outfit` (headings/UI) + `JetBrains Mono` (code/course codes/stats) cleanly, using `font-variant-numeric: tabular-nums` on stats, timers, GPA numbers, and counters.

### 5.2 Global Command Palette (`command-palette.js`)
- Loaded with `defer` on all pages (alongside updated `shortcuts.js` so `/` and `⌘K`/`Ctrl+K` both open the Command Palette cleanly).
- Uses native `<dialog id="kl-cmd-palette" closedby="any">` (with click-backdrop fallback for browsers without `closedby`) for top-layer modal rendering, Escape dismissal, and focus restoration.
- Indexes:
  1. **9 Subjects** (code, full name, semester, direct `subject.html?sub=CODE` URL)
  2. **All Tools & Pages** (`materials.html`, `cgpa.html`, `attendance.html`, `timetable.html`, `flashcards.html`, `marks.html`, `formulas.html`, `roadmap.html`, `about.html`, `contact.html`, `privacy.html`)
  3. **Materials Files** (reads `klmaterial_files_cache` from `localStorage`; if empty/expired when palette opens, lazily fetches GitHub Trees API once and caches it)

### 5.3 Bookmarks, Recents & File Quick Preview (`github-materials.js`, `subject.html`, `index.html`, `materials.html`)
- **Storage schema (client-side `localStorage`):**
  - `klm-bookmarks-v1`: array of `{ folder, name, addedAt }` (capped at e.g. 24 items)
  - `klm-recent-v1`: array of `{ type: 'subject' | 'file', folder, name?, visitedAt }` (capped at 6 items)
- **Deep-Link & Auto-Preview Flow (`?sub=FOLDER&preview=FILE`, Builder-Check Call):**
  - Selecting a material file from `command-palette.js` or clicking a Pinned/Recent file on `index.html` / `materials.html` navigates to `subject.html?sub=FOLDER&preview=FILE`.
  - `github-materials.js` parses `?preview=` and automatically opens `#file-preview-dialog` for that file once loaded, logging `supabaseDB.trackView` and recording it in `klm-recent-v1`.
- **Quick Preview (`<dialog id="file-preview-dialog">` on `subject.html`):**
  - Each material card displays **Preview** (for PDF/image/text files) alongside **Download** and a **Bookmark** pin button.
  - Clicking **Preview** tracks a view (`supabaseDB.trackView`), adds to `klm-recent-v1`, and opens the `<dialog>` previewer:
    - Images (`png`/`jpg`/`jpeg`): rendered directly via `<img>` from `raw.githubusercontent.com`.
    - PDFs (`pdf`): rendered via Google Docs Viewer `<iframe>` (`https://docs.google.com/gview?embedded=true&url=<encoded-download-url>`) with a clear loading state and prominent **"Open PDF in New Tab"** + **"Download PDF"** buttons in the modal header in case a browser/ad-blocker blocks third-party framing.
    - `_headers` CSP updated to allow `frame-src 'self' https://docs.google.com;`.

### 5.4 Legacy Page Migration (`privacy.html`, `404.html`, `offline.html`) & Cleanup
- Rebuild `privacy.html`, `404.html`, and `offline.html` to use the exact same v3 navbar, glass design tokens, footer, inline SVGs, and scripts (`shared.css`, `kl-liquid-glass.css`, `glass-components.css`, `ui.js`, `nav-dropdown.js`, `theme-toggle.js`, `command-palette.js`).
- Remove `ParticleSystem` and `CustomCursor` from `advanced-features.js` (plus cursor/particle CSS in `glass-components.css`) and remove the fixed bottom-left `?` pill injection from `shortcuts.js` (preserving keyboard `?` shortcut help and triggering it from the footer/Command Palette).
- Remove obsolete `style.css` (`193 KB`), `animations.js`, and `fantasy-effects.js`, remove `cdnjs.cloudflare.com` from `sw.js` `BYPASS_HOSTS` and `_headers` CSP, and update `sw.js` `urlsToCache` + bump `CACHE_NAME`.

---

## 6. Calls Settled During Builder Review

1. **File open/preview routing:** Deep-link files from Command Palette and Pinned/Recent strips via `subject.html?sub=FOLDER&preview=FILE` so `supabaseDB.trackView` and subject context stay unified.
2. **Visual restraint & performance:** Remove `ParticleSystem`, `CustomCursor`, and the fixed bottom-left `?` pill; keep `ScrollProgress`, `PWAInstallPrompt`, and keyboard `?` shortcut dialog.
3. **Homepage sections:** Replace the scrolling marquee ticker and bottom CTA banner with a compact `"Latest Update"` chip + 4-cell bento stat strip integrated above the Subjects Bento.
4. **Single icon system:** Replace Font Awesome (`cdnjs`) on `subject.html`, `github-materials.js`, `privacy.html`, `404.html`, and `offline.html` with `1.5px` inline SVGs so all 15 pages work offline with zero external icon CDN requests.

---

## 7. Left to the Builder

- Exact CSS spacing scale, border-radius tokens, shadow values, and subtle hover transitions within the Obsidian Bento direction.
- Inline SVG icon paths for subject/tool cards and buttons.
- Exact micro-copy and empty-state wording on "Continue Studying" / "Pinned Materials" / Command Palette.
- Exact implementation breakdown and verification plan (to be detailed in `writing-plans`).
