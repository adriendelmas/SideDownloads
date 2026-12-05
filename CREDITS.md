# Credits

## Firefox design tokens

- **Files:** `vendor/tokens-shared.css`, `vendor/tokens-platform.css`
- **Used for:** colors, spacing, radii, focus rings and button states, so the sidebar matches Firefox's own UI in light, dark and high-contrast modes.
- **Source:** Mozilla Firefox, `toolkit/themes/shared/design-system/dist/` at commit `5c27a7716135cbbfd15979027043ea3634b2e605` (https://github.com/mozilla-firefox/firefox).
- **License:** Mozilla Public License 2.0 (https://mozilla.org/MPL/2.0/). The files keep their MPL header.
- **Changes,** so the files work in an extension page (`-moz-native-theme` and `-moz-pref()` only exist in Firefox's own UI):
  - `tokens-platform.css`: the `@import` of `chrome://global/skin/design-system/tokens-shared.css` is removed (the page loads `tokens-shared.css` itself), and `@media not ((forced-colors) or (-moz-native-theme))` becomes `@media not (forced-colors)`.
  - Both files: `@media -moz-pref("browser.nova.enabled")` becomes `@media all`, so the Nova design is always used.
- **Credit line:** Design tokens from Mozilla Firefox, © Mozilla, MPL 2.0.

## Firefox icons

- **Files:** `icons/close.svg`, `icons/delete.svg`, `icons/folder.svg`, `icons/reload.svg`, `icons/search-textbox.svg`, `icons/downloads.svg`
- **Used for:** the row action buttons (cancel, show in folder, retry), the clear button, the search field (`search-textbox.svg`), and the sidebar icon (`downloads.svg`).
- **Source:** Mozilla Firefox at commit `5c27a7716135cbbfd15979027043ea3634b2e605`: `toolkit/themes/shared/icons/`, `toolkit/themes/windows/global/icons/search-textbox.svg` and `browser/themes/shared/downloads/downloads.svg`.
- **License:** Mozilla Public License 2.0 (https://mozilla.org/MPL/2.0/). The files keep their MPL header.
- **Changes:**
  - Every icon that has a Nova drawing (all but `search-textbox.svg`): `.nova { display: none; }` becomes `.proton { display: none; }`, so the Nova drawing is always used (the `-moz-pref()` switch only works in Firefox's own UI).
  - Every icon except `downloads.svg` and `search-textbox.svg` (which has a plain fill): `fill="context-fill"` becomes `fill="black"` and `fill-opacity="context-fill-opacity"` is removed, because the extension draws them as CSS masks. `background.js` colors `downloads.svg` with the theme's icon color at run time.
- **Credit line:** Icons from Mozilla Firefox, © Mozilla, MPL 2.0.

## SideDownloads icon

- **Files:** `icons/icon.svg`, `icons/icon-48.png`, `icons/icon-96.png`, `store/icon-64.png`, `store/icon-128.png`
- **Used for:** the extension icon (add-ons manager and addons.mozilla.org listing).
- **Source:** the arrow and tray are the Nova drawing of Firefox's `browser/themes/shared/downloads/downloads.svg` (commit above), placed on a violet rounded square. The PNG files are renders of `icon.svg`.
- **License:** Mozilla Public License 2.0 (https://mozilla.org/MPL/2.0/).
- **Credit line:** Downloads arrow from Mozilla Firefox, © Mozilla, MPL 2.0.
