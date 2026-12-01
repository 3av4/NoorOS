# Changelog

## Unreleased

- Fixed offline loading of precached assets when responses vary by origin.
- Added an independent recovery page and a visible startup failure message.
- Kept older preview assets available to clients updating from previous versions.

- Replaced the dashboard with a responsive desktop-style shell, dock and application search.
- Added dragging, resizing and maximizing for the single desktop app window.

- Added a limited per-app storage bridge with input validation, quotas and deletion on uninstall.
- Made visual-builder counters persist when installed.

- Added a small visual builder for headings, text and counters.
- Added local HTML app installation, launching from the workspace and confirmed removal.

- Added three editable Studio starter templates and keyboard focus handling for dialogs.
- Kept precached shell assets version-consistent when updating the service worker.
- Prevented saves after a storage read failure, to avoid overwriting data that could not be loaded.

- Added a basic calculator with a bounded arithmetic parser and support for Arabic digits.
- Added Studio document autosave and HTML import/export.

## 0.1.0

- Added a responsive browser workspace with notes, tasks, settings, and a sandboxed HTML preview.
- Added local storage selection, Arabic and English, a PWA cache, and a single-file build.
- Added basic state tests and GitHub Pages, CI, and release workflows.
