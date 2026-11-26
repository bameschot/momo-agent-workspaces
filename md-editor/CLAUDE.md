# MD Editor — Coding Agent Instructions

A **single-file, self-contained** Markdown editor/viewer: `md-editor.html` holds all HTML, CSS and JS. The only other files are `manifest.json` and `sw.js`, which exist for installability (same reasons as in `../ereader/CLAUDE.md`): a manifest must be a real file for Android WebAPK minting, and a service worker cannot be inlined.

## Rules
- No dependencies, CDNs or build step. Vanilla ES2020+ only.
- The Markdown parser (`MD` module) and the syntax highlighter are hand-written. Extend them; do not pull in a library.
- Raw HTML in Markdown is **escaped, never rendered**, and `safeUrl()` blocks `javascript:`/`vbscript:`/`file:` and non-image `data:` URLs. Keep it that way.
- Top-level preview blocks carry `data-line` (source line). Split-view scroll sync and task-checkbox toggling depend on it.
- Editor highlighting is an overlay: the textarea keeps input, caret, selection and undo but draws transparent text; `.hl` underneath renders one `.hl-ln` div per source line with identical font metrics (copied by `hlGeometry()`), so wrapping matches exactly. Only colour, weight, italics and backgrounds may differ between tokens: never change font size, padding or letter spacing in `.hl`, or the caret drifts. `renderEditorHL()` must run after every programmatic `editor.value =` assignment. It is disabled above `HL_MAX` characters.
- Find & replace (`find` state, `findSync()`) works on the current document only. Matches are global `[s, e)` offsets; `renderEditorHL()` turns them into per-line `<mark>` ranges (the current one gets `.cur`) and folds them into the line cache key. Replacements go through `edit()` so they stay in native undo; "All" is a single `edit()` call, i.e. one undo step. Zero-length regex matches are skipped.
- Every programmatic text change in the editor (toolbar, shortcuts, list renumbering, table formatting, line moves) goes through `edit()` as **one** range replacement, so each action is one native undo step.
- Focus mode (`focusOn`, session only) forces the edit view through `effView()`, hides the chrome via `.app.focus`, and dims overlay lines with `opacity` (allowed: it does not affect metrics); `updatePara()` marks the caret's paragraph with `.para`.

## Storage
- `localStorage['md-editor:docs']`: an array of `{id, content, created, updated, pinned, pinnedAt, deleted, deletedAt}`. `deleted` docs are in the trash (filtered out by `liveDocs()`/`sortedDocs()`; never open them) and are purged `TRASH_DAYS` (30) after `deletedAt`, which, like `pinnedAt`, is its own merge timestamp. `pinnedAt` is the time of the last pin/unpin (0 = never); pinning does not touch `updated`, so pin state merges on its own timestamp (falling back to `updated` for older data). The title is always derived from the first line (`titleOf`), never stored, except in exports for readability.
- `localStorage['md-editor:settings']`: theme, view modes, split width (`split`, the editor's share of the panes, 0.2–0.8), active doc, sidebar state, find options (`findCase`, `findWord`, `findRegex`).
- IndexedDB `md-editor` (wrapper `IDB`, fails soft) holds what doesn't fit in localStorage. Store `history`: snapshots `{docId, ts, content, kind}` keyed `[docId, ts]`. Kinds: `open` (baseline on open), `auto` (after `HIST_IDLE` of no typing; consecutive autos within 5 min collapse), `big` (text before a change of ≥ `HIST_BIG` chars or halving), `restore` (text before restoring). `histPrune()` keeps all from 24 h, then the newest per day for 30 days, max 50 per doc. Purging a doc from the trash deletes its history. History is local only and not part of JSON exports.
- The JSON backup is `{app:'md-editor', version:1, exportedAt, documents:[…]}`. Import **merges by id** and replaces a doc's content only if the incoming `updated` is newer, its pin state only if the incoming pin timestamp is newer, and its trash state only if the incoming `deletedAt` is newer. Exports include trashed docs. Cross-tab `storage` events merge the same way, per document. `.md`/`.txt` files import as new docs.

## Testing
Serve the folder (`python3 -m http.server`) and drive it with Playwright. There is no test suite.
