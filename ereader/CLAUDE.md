# eReader — Coding Agent Instructions

## Project Overview

This is a **single-file, self-contained HTML application** — an offline EPUB and plain-text eReader that runs entirely in the browser with no external dependencies, build step, or network requests.

- **Single Artefact**: `ereader.html` (contains all HTML, CSS, and JavaScript inline). It is accompanied by a static `manifest.json` (Web App Manifest), `sw.js` and three icon PNGs — see "Installability" below for why those files aren't inlined.
- **No Dependencies**: No npm, pip, cargo, or other package managers. EPUB files are ZIP archives, so this project includes a hand-written minimal ZIP reader and raw-DEFLATE inflater instead of a library like JSZip.
- **No Build Step**: The file is used directly and can be opened with `file://` or served with any simple HTTP server
- **No Tests**: This is a UI-only application; manual/browser-driven testing (e.g. Playwright against a generated test EPUB) is the validation method

## How to Work on This Project

### Viewing/Testing the Application

Open `ereader.html` directly in a modern browser:

```bash
# Option 1: Open directly in your default browser
open ereader.html

# Option 2: Serve locally with Python
python3 -m http.server 8000
# then visit http://localhost:8000/ereader.html
```

Books uploaded during testing persist in the browser's IndexedDB (`ereader-db`). Clear site data to reset the library.

### Editing the Application

Edit `ereader.html` directly:
- **HTML markup**: Between `<html>` and `</html>` tags
- **CSS**: Inside the `<style>` block (within `<head>`)
- **JavaScript**: Inside the `<script>` block (before `</body>`), organized into clearly labelled sections: Utils, IndexedDB, Inflate, Zip, Epub parser, Txt parser, Pagination, Bookmarks/Highlights/Search, Backup export/import, State + UI rendering, Theme/Font/Install, Bootstrap.

No build step or transpilation is needed. Save the file and refresh the browser to see changes.

### Code Standards

- **HTML**: Semantic HTML5 with accessibility attributes (`role`, `aria-*`, `alt`)
- **CSS**: Modern CSS (custom properties, flexbox, CSS multi-column layout for pagination, media queries), no preprocessor
- **JavaScript**: ES2020+ vanilla JS (no frameworks or libraries)
- **No external requests**: Everything — including the ZIP/inflate decoder — must be inline or browser-native. The exceptions are `manifest.json`, `sw.js` and the app icons (see "Installability"), which are same-directory static files, not network fetches to a remote host.

### Key Constraints

1. **Self-contained**: All HTML/CSS/JS must be in `ereader.html` — `manifest.json`, `sw.js` and the icons `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` are the deliberate exceptions (see "Installability"). Do not add any other asset file.
2. **No dependencies**: No npm packages, CDN links, or external libraries — including no EPUB/ZIP/inflate library. If you need to touch ZIP/EPUB parsing, edit the hand-written `parseZip`/`inflateRaw` functions rather than pulling in a dependency.
3. **Browser-native APIs only**: `IndexedDB`, `FileReader`, `DOMParser`, CSS multi-column layout, `Web Speech API`, etc.
4. **Position tracking is anchor-based, not page-number-based**: every block-level chapter element gets a sequential `data-anchor` attribute at parse time. Saved reading position is `{chapterIndex, anchorId}`, not a raw page index, because total pages per chapter changes with font size and screen rotation. If you touch pagination, preserve this invariant (see `findAnchorPage`/`getTopAnchorOfCurrentPage` in `ereader.html`).
5. **Whole-book page counts are computed in the background**: opening a book (or changing font/layout) only paginates the chapter on screen. `ensureBookPageCounts` estimates the other chapters from their HTML length, `runPageCountSlice` fills in exact counts a few chapters per slice, and the finished counts are cached in `localStorage` (`ereader-pagecounts-<bookId>`, keyed by `pagesCacheKey()`). Never reintroduce a synchronous all-chapters pagination on the open path — it made large books take seconds to open. The bottom bar shows `~` while counts are estimates.
6. **Text imports are split into sections of at most ~60,000 characters** (`splitLargeTxtChapters`, at paragraph boundaries) so the chapter on screen is never huge. Anchors are renumbered per section and TOC/position/bookmarks/highlights remapped; older `.txt` books are migrated the first time they're opened.

## Installability

The app declares a Web App Manifest via `<link rel="manifest" href="manifest.json">` in `ereader.html`'s `<head>`, plus `apple-mobile-web-app-*` meta tags, so it can be added to a mobile home screen in `display: standalone`. `manifest.json` is a **real, static, same-directory file** — not inlined as a `data:` URI — because Android's WebAPK minting is a server-side step that independently re-fetches the manifest by URL later to check for updates, and a `data:` URI manifest has nothing for that fetch to reach. This is the one deliberate exception to the single-file constraint; keep it a plain static file rather than generating it at runtime. The app icons are real PNG files for the same reason: the WebAPK minting server fetches manifest icons by URL and cannot use `data:` URIs, so "Install" would end up without the app icon. `icon-192.png` and `icon-512.png` are the rounded-square icons (`purpose: any`, also the favicon); `icon-maskable-512.png` is full-bleed with the glyph inside the 80% safe zone (`purpose: maskable`, also the apple-touch-icon, since iOS rounds it itself). The icon is a white open book with an amber bookmark on violet `#8b5cf6`.

`sw.js` is a **real, static, same-directory service worker file** — registered via `navigator.serviceWorker.register('sw.js')` inside `ereader.html`. This was originally left out (browsers refuse to register a service worker from an inline or `blob:` script, so it can't be inlined the way the rest of the app is), on the assumption that skipping it wouldn't matter since the app makes zero runtime network requests. That assumption turned out to be wrong in practice: Chrome's installability criteria require an *active* service worker with a `fetch` handler in addition to a valid manifest — without one, "Install" can silently fall back to a plain home-screen shortcut (opens with browser chrome visible) instead of a real standalone WebAPK, even though the manifest and `beforeinstallprompt` flow are otherwise correct. `sw.js` is deliberately minimal: network-first for the app shell (`ereader.html`, `manifest.json`, the icons) with a cache fallback for offline use, and it never intercepts anything cross-origin (moot here anyway, since the app has no cross-origin requests to begin with). Bump `CACHE_NAME` in `sw.js` only if you need to force-invalidate a previously-cached shell; normal edits to `ereader.html` are picked up automatically since the fetch handler always tries the network first.

## Browser Compatibility

Target modern evergreen browsers (Chrome/Edge, Firefox, Safari — current and one prior major version), including their mobile variants. No IE support required.

## Theme System

- Three themes: `light`, `dark` and `sepia`, as CSS custom properties under `:root`, `[data-theme="dark"]` and `[data-theme="sepia"]`
- Default is **Auto** (follows `window.matchMedia('(prefers-color-scheme: dark)')`); the theme swatches in the Display settings override it, and picking Auto again clears the override
- The manual override is persisted in `localStorage` (`ereader-theme`) since it's a device-level preference, not tied to any one book

## UI Structure

- **Icons** are an inline SVG `<symbol>` sprite at the top of `<body>` (`#i-*`), used via `<svg class="ic"><use href="#i-…"/></svg>` — no emoji or text glyphs as icons.
- **Library**: "Continue reading" hero card, a title/author filter, sort chips (Recent / Title / Author — saved as `ereader-library-sort`), a cover grid, and a floating "Add book" button. Each tile is a `div.book-tile` holding two sibling buttons (open, remove) — never nest a button inside a button. The download-EPUB and ⋯ (more) buttons show on hover on desktop; on touch screens they're hidden and a long-press opens the same actions sheet (`bookActionsDialog`: Download EPUB / Add AO3 stories… / Reorder or remove stories… / Remove). The hero only shows the most recent *unfinished* book. Import/backup/export live in the "Manage library" (⋯) panel.
- **AO3 import**: "Convert AO3 downloads to EPUB" in the Manage library panel (and any `.html` picked via Add book / Import several / drag-and-drop) runs Archive of Our Own HTML exports through `parseAo3Html` → `ao3OptionsDialog` (title, author, reading order, "also download .epub") → `buildAo3BookData`. With several files the dialog offers **One combined EPUB** (default) or **Separate EPUBs** (`convertAo3WorksSeparately`: one library book per work, each optionally downloaded as its own `.epub`; the choice is remembered as `ereader-ao3-mode`). Combined, several files become **one** book: a title page per work (tags, summary, notes) followed by its chapters, with chapters nested under the work in the TOC (`toc[].level`). It's stored as a normal `format:'epub'` book with `source:'ao3'`. **Add AO3 stories…** (actions sheet) reads an existing AO3 book back into its works (`extractAo3WorksFromBook` — each work starts at the chapter containing `h1.ao3-title`), merges new downloads (skipping works already in it), lets the user reorder everything — and mark stories for removal (struck through, restorable until saved; at least one must stay) — in the same dialog, and rebuilds the book in place (`updateAo3Book`), remapping bookmarks/highlights/position by chapter (those in removed stories are dropped). **Reorder or remove stories…** opens that dialog without adding files (`editAo3BookStories`). the download uses the same `buildEpubBlobForBook` exporter, which writes both a nested `nav.xhtml` and a `toc.ncx`.
- **Download EPUB**: `downloadStoredBookAsEpub` (reader top bar, tile button, long-press sheet) rebuilds an `.epub` from the stored record via `buildEpubBlobForBook` — `.txt` imports are converted (detected chapters become EPUB chapters/contents), and books without a cover get a generated typographic one. The "Download EPUBs (.zip)" export includes every book for the same reason.
- **Reader**: the top bar (back, title + chapter, bookmark, download EPUB, full screen, display settings) and bottom bar (progress scrubber, Contents / Search / Bookmarks / Highlights) float *over* the page (`position:absolute`), so showing/hiding them never resizes `#readerViewport` or triggers repagination. They hide on every page turn; a quiet running header/footer (chapter, pages left, %) stays visible.
- **Display settings** is a bottom sheet on phones (≤640px) and a side panel on wider screens; changes re-layout behind a small non-blocking spinner (`showLoading(on, text, true)`).
- **Screen timeout while reading** (Display settings: Off / 2 / 5 / 10 / 15 / 30 min / Never, default 5 min, app-wide, saved as `ereader-screen-timeout`): a page can't change the device's timeout, so the reader holds a Screen Wake Lock (`navigator.wakeLock`) while a book is open and visible; any tap/key/scroll restarts the idle countdown (`noteReaderActivity`), and when it expires the lock is simply released so the device's own timeout takes over. Needs no permission, and degrades to a no-op where unsupported. The app never uses the microphone, camera or any other permission-gated API — keep it that way.
- **Brightness** (Display settings slider, 20–100% in 5% steps, default 100%, app-wide, saved as `ereader-brightness`): a page can't change the backlight, so `applyBrightness` sets the opacity of `#readerDimmer`, a black `pointer-events:none` layer inside `#readerScreen` at z-index 25 — above the page and reader bars, below panels (z ≥ 30), so only the reading screen dims and the settings sheet/library stay at full brightness.
- **Full screen** (top-bar button, Fullscreen API on `<html>`): the button toggles full screen and the app-wide preference `ereader-fullscreen` (on by default — unset counts as on; `'0'` once the button turns it off). While it's on, `openBook` calls `enterFullscreen()` *before its first await* so the opening tap still counts as a user gesture; `closeReader` leaves full screen but keeps the preference. Leaving via Esc/back gesture also keeps it — only the button turns it off. The button is hidden where pages can't go full screen (iPhone Safari: `fullscreenEnabled`/`webkitFullscreenEnabled` false).

## Accessibility

- WCAG AA colour contrast target in all three themes — `--accent` is deliberately a shade deeper than the brand violet `#8b5cf6` (which stays as `--progress`) so text on/in the accent passes 4.5:1; use `--on-accent` / `--on-danger` for text on those fills
- Panels and the confirm dialog: opening moves focus inside, Tab is trapped, Escape closes the topmost layer, and focus returns to the opener (see `openPanel`/`closePanel` and the capture-phase keydown at the top of `wireEvents`)
- The progress bar is a `role="slider"`: Home/End and PageUp/PageDown jump through the book
- Buttons have accessible labels (`aria-label`) and visible `:focus-visible` states
- Page turning is available via swipe, tap-on-edge, and `ArrowLeft`/`ArrowRight` keys — not touch-only

## Agent Exclusion List

No vendored code or build outputs exist in this project. If a Python HTTP server is used for local testing, its artefacts (`__pycache__/`, etc.) are not checked in and do not require exclusion.

## File Structure

```
ereader.html              ← The entire application (all HTML, CSS, JS inline)
manifest.json             ← Web App Manifest (static file; see Installability)
icon-192.png, icon-512.png, icon-maskable-512.png ← app icons (see Installability)
sw.js                     ← Service worker (static file; see Installability)
CLAUDE.md                ← This file
.gitignore               ← Git ignore rules
design/
  ereader.new.md         ← Design document
```

---

**Done!** The application is ready for development. Edit `ereader.html` directly, save, and refresh your browser to test changes.
