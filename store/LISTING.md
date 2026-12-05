# addons.mozilla.org listing

Text and settings to paste into the Developer Hub when submitting SideDownloads.

## Upload

- **Where to distribute:** On this site (listed).
- **Platforms:** Firefox only. Untick Firefox for Android: it has no sidebar.
- **Source code:** No. The package has no minified, bundled or generated code.

## Describe add-on

- **Name:** SideDownloads
- **Add-on URL:** `sidedownloads`
- **Summary** (250 characters max):

  > Shows your downloads in the Firefox sidebar, with Firefox's own look: light, dark and custom themes, live progress, the native right-click menu, search, and drag and drop.

- **Categories:** Download Management
- **Support email:** leave empty
- **Support website:** https://github.com/adriendelmas/SideDownloads/issues
- **License:** Mozilla Public License 2.0
- **Privacy policy:** none (no data leaves the browser; the manifest declares no data collection)
- **Tags:** downloads, sidebar, download manager

## Description

```
SideDownloads puts your downloads in the Firefox sidebar, so they stay in view while you browse.

It is built with Firefox's own design tokens and icons, so it looks like a part of Firefox: it follows the light, dark, high-contrast and custom themes.

Features
- One row per download, like Firefox's downloads panel: file icon, name, size, site and time.
- Live progress with speed and time left.
- Firefox's native right-click menu: Open, Show in Folder, Copy File Path, Pause, Resume, Cancel, Retry, Go To Download Page, Copy Download Link, Delete, Remove From History, Clear Downloads.
- Search, and keyboard navigation (arrows, Enter to open, Delete to remove from history).
- Drop a link on the sidebar to download it.
- Drag a finished download out of the sidebar to drop its path in a text field, a terminal or a path field.
- Shortcut to show or hide the sidebar: Alt+Shift+Y.

Limits
- Extensions cannot drag a real file to the desktop or another app the way Firefox's own panel does. SideDownloads drags the file path as text instead.
- The sidebar cannot open by itself when a download starts.

Permissions
- Download files and read and modify the download history: to list your downloads and pause, resume, cancel, retry or remove them.
- Open files downloaded to your computer: for Open and Show in Folder.
- Input data to the clipboard: for Copy File Path and Copy Download Link.

SideDownloads collects no data and sends nothing anywhere.

Source code and issues: https://github.com/adriendelmas/SideDownloads
```

## Images

- **Icon:** `store/icon-64.png` (or `store/icon-128.png`).
- **Screenshots:** 1280×800 PNG or JPEG. Suggested: the sidebar during a download in the dark theme, the same in the light theme, and the right-click menu open.

## Notes to reviewer

```
No build step: the package is the source as written.
vendor/tokens-shared.css, vendor/tokens-platform.css and the SVG icons in icons/ are copied from Mozilla Firefox (MPL 2.0) with small documented edits so they work in an extension page; CREDITS.md lists the source commit and every change.
background.js only creates the context menu and recolors the sidebar icon to match the theme.
To test: download any file, then open the sidebar (Alt+Shift+Y).
```
