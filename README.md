# SideDownloads

A Firefox extension that shows your downloads in the sidebar, styled with Firefox's own design tokens and icons so it follows the light, dark, high-contrast and custom themes.

## Features

- One row per download, like Firefox's downloads panel: file icon, name, status line ("48.3 MB — example.com — 14:05"), and one action button (cancel, show in folder, or retry).
- Live progress with speed and time left.
- Firefox's native context menu: Open, Show in Folder, Copy File Path, Pause, Resume, Cancel, Retry, Go To Download Page, Copy Download Link, Delete, Remove From History, Clear Downloads.
- Search field, keyboard navigation (arrows, Home, End, Enter to open, Delete to remove from history).
- Drop a link on the sidebar to download it.
- Drag a finished download out of the sidebar to drop its path in a text field, a terminal or a path field.
- Shortcut to show or hide the sidebar: Alt+Shift+Y (change it in `about:addons` > Manage Extension Shortcuts).

## Limits

These come from the WebExtension API, not from the extension:

- **No real file drag.** An extension cannot drag a file to the desktop, the file explorer or another app the way Firefox's own panel does ([bug 570164](https://bugzilla.mozilla.org/show_bug.cgi?id=570164)). Rows drag the file path as text instead (no link, so Windows does not create a shortcut file); fields that accept a typed path can use it.
- The sidebar cannot open itself when a download starts (`sidebarAction.open()` needs a user action).
- No "Allow download" for blocked files (`downloads.acceptDanger` is not in Firefox).
- Firefox's "Always open similar files" options have no API.

## Try it

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and pick `manifest.json`.
3. Open the sidebar from the sidebar menu, or press Alt+Shift+Y.

A temporary add-on is removed when Firefox closes. Requires Firefox 142 or later.

## Development

- `sidebar/` holds the sidebar page; `background.js` only creates the context menu.
- `sidebar/format.js` holds the pure formatting helpers; test them with `node --test`.
- Check the extension with `npx web-ext lint`.

## Credits

The design tokens and icons come from Mozilla Firefox (MPL 2.0). See [CREDITS.md](CREDITS.md).

## License

[Mozilla Public License 2.0](LICENSE).
