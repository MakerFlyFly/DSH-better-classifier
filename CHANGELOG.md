# Changelog

## 0.2.6 — paged session rows

- Restores default pagination to the classifier tree: each folder, project and the ungrouped group shows the first 10 sessions with a "Show N more conversations" control. Only session rows are paged; folder skeletons, current/revealed sessions and near-top attention rows stay visible, and search is unaffected. This is a render-only bound — the full session set remains in the browser store, so expanding reveals rows immediately with no extra fetch.


## 0.2.4 — DSH 0.3.0-rc.2 support

- Adapts the client adapter to stock DSH `0.3.0-rc.2`: `SessionStatusSnapshot` now comes from `@deepseek-ai/dsh-client-ui-session-status/client`; `contextMenu.button` takes `size: 'row'` instead of a caller `className`; the completion label uses `status.unread`; the adapter injects the `contextMenuTarget` hook the copied Workspace browser reads.
- Imports and browser bundle externals move to the `/client` subpaths of `ui-primitives`, `ui-slots` and the other client-only packages, whose package roots are Host no-ops in DSH 0.3.
- Keeps the first tag visible at narrow widths: one tag always renders, and multiple tags reserve the first tag plus their overflow indicator instead of collapsing to a lone `+N`.
- Adds a secure-context-independent UUID v4 fallback for the folder and tag editors: `crypto.randomUUID` is unavailable on plain-HTTP LAN origins.
- Raises `engines.dsh` to `^0.3.0-rc.2`, matches peer and dev dependencies, and updates the compatibility record, README badges and CI target.
- Verified on Windows x64 with Node 24.23.0 and stock DSH 0.3.0-rc.2: 108 of 109 tests pass (the remaining real-CLI loader test does not complete in this environment), and the installed sidebar creates folders, tags and persists them.


## 0.2.2 — 2026-11-22

- Updates the npm README with the clearer bilingual layout and an English screenshot captured from the real plugin; the Chinese README keeps its Chinese screenshot.
- Uses an English npm summary and matches the English plugin detail page to the English image. README images and language links point to the fixed release tag for use on both GitHub and npm.
- Adds a prominent GitHub Release download link and documents the difference between permanent release assets and temporary Actions artifacts.
- Changes documentation, imagery and release metadata only. Runtime behavior, APIs, version-1 storage and stock DSH 0.2.2-rc.2 compatibility are unchanged.

## 0.2.1 — 2026-11-13

- Makes blank/pinned priority deterministic while preserving mixed folders and ordinary sessions. Dissolving folders retains manual child order without freezing unrelated conversations.
- Restores search-result scrolling and reveals previously collapsed Ungrouped conversations.
- Keeps editor drafts through write failures, coalesces retries, and ignores stale responses after subscription failure or disposal.
- Restores the native sidebar when mirrored contributions are incompatible, without interrupting another plugin's registration; supports recovery after the conflict is removed.
- Skips unchanged transactions inside serialized CAS, improves large-catalog lookups, and validates new Unicode names without rewriting historical metadata.
- Applies ignore rules and private-file guards to source packaging, adds Host/Client test typechecking and `pnpm verify`, and documents persistent body indexing and user configuration precedence.
- Isolates test fixtures from plugin Client discovery so Loader and browser lifecycle checks exercise the installed bundle.
- Keeps storage domain version 1 and stock DSH 0.2.2-rc.2 compatibility.

## 0.2.0 — 2026-11-13

- Runs on stock DSH 0.2.2-rc.2 through the public sidebar slot. Host source patches are no longer an installation requirement.
- Keeps the established classification tree and tag editor while sharing native navigation, menus, shortcuts, picker, and viewing state.
- Adds candidate-filtered `betterClassifier.searchContent`, using the stock index and access checks before the 20-result limit.
- Moves the installable package to the repository root. Build dependencies come from npm; generated Remote metadata uses an isolated build workspace.
- Preserves the version 1 classification store and existing expansion preferences.
- Adds bilingual documentation, plugin detail pages, an icon, synthetic-data imagery, and read-only upgrade verification.

- Verified real browser folder/project/conversation dragging and persisted manual ordering with a human-operated pointer, alongside automated guards for invalid moves.

Validated on Windows x64 with stock DSH 0.2.2-rc.2. Distribution status is recorded in `docs/distribution.md`.

## 0.1.5 — previous local delivery

- Removed the classification toolbar, standalone filtering, global tag management, tag visibility control, and bulk-selection UI.
- Added root-folder creation from empty list space through the native context menu.
- Required DSH browser-extension patch version 3 on the recorded source baseline.
