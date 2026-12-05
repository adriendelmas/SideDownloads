import { basename, fileUrl, host, formatBytes, formatTransfer, formatTimeLeft, formatWhen, droppedUrl } from "./format.js";

const list = document.getElementById("list");
const search = document.getElementById("search");
const empty = document.getElementById("empty");
const template = document.getElementById("row-template");

const items = new Map(); // download id -> DownloadItem
const rows = new Map(); // download id -> <li>
const rates = new Map(); // download id -> { bytes, time, rate }
let selectedId = null;
let menuId = null; // download the context menu was opened on
let pollTimer = null;
let draggingOut = false;

const LABELS = { cancel: "Cancel", show: "Show in Folder", retry: "Retry" };
// Must match the ids created in background.js.
const MENU_IDS = ["open", "show", "copyPath", "pause", "resume", "cancel", "retry", "sep2", "goPage", "copyLink", "sep3", "deleteFile", "remove", "clear"];

const isActive = (d) => d.state === "in_progress";
const isDone = (d) => d.state === "complete" && d.exists;
const join = (...parts) => parts.filter(Boolean).join(" — ");

function displayName(d) {
  if (d.filename) return basename(d.filename);
  try {
    return decodeURIComponent(basename(new URL(d.url).pathname)) || d.url;
  } catch {
    return d.url;
  }
}

// Status line and action button, worded like Firefox's downloads panel.
function describe(d) {
  const site = host(d.url);
  if (isActive(d)) {
    const transfer = formatTransfer(d.bytesReceived, d.totalBytes);
    if (d.paused) return { details: join("Paused", transfer), action: "cancel" };
    const rate = rates.get(d.id)?.rate;
    let left = "";
    if (d.estimatedEndTime) left = formatTimeLeft((new Date(d.estimatedEndTime) - Date.now()) / 1000);
    else if (rate && d.totalBytes > 0) left = formatTimeLeft((d.totalBytes - d.bytesReceived) / rate);
    return { details: join(transfer + (rate ? ` (${formatBytes(rate)}/s)` : ""), left), action: "cancel" };
  }
  if (d.state === "interrupted") {
    const canceled = d.error === "USER_CANCELED";
    return { details: join(canceled ? "Canceled" : "Failed", site), action: "retry", error: !canceled };
  }
  if (!d.exists) return { details: join("File moved or missing", site), action: "retry" };
  const size = d.fileSize > 0 ? d.fileSize : d.totalBytes;
  return { details: join(size > 0 && formatBytes(size), site, d.endTime && formatWhen(new Date(d.endTime))), action: "show" };
}

function updateRow(li, d) {
  const { details, action, error } = describe(d);
  li.querySelector(".name").textContent = displayName(d);
  li.querySelector(".details").textContent = details;
  li.title = d.filename || d.url;
  const bar = li.querySelector("progress");
  bar.hidden = !isActive(d);
  if (d.totalBytes > 0) bar.value = (100 * d.bytesReceived) / d.totalBytes;
  else bar.removeAttribute("value"); // indeterminate
  li.classList.toggle("paused", !!d.paused);
  li.classList.toggle("error", !!error);
  li.classList.toggle("missing", !isActive(d) && !isDone(d));
  li.draggable = isDone(d);
  const button = li.querySelector(".action");
  button.dataset.action = action;
  button.title = LABELS[action];
  button.setAttribute("aria-label", LABELS[action]);
  button.firstElementChild.className = `icon icon-${action}`;
}

async function loadIcon(li, d) {
  try {
    li.querySelector(".type-icon").src = await browser.downloads.getFileIcon(d.id, { size: 32 });
  } catch {
    // No icon for this item (for example a missing file): keep the empty slot.
  }
}

function rowFor(d) {
  let li = rows.get(d.id);
  if (!li) {
    li = template.content.firstElementChild.cloneNode(true);
    li.id = `download-${d.id}`;
    li.dataset.id = d.id;
    rows.set(d.id, li);
    loadIcon(li, d);
  }
  return li;
}

function render() {
  const query = search.value.trim().toLowerCase();
  const visible = [...items.values()]
    .filter((d) => !query || displayName(d).toLowerCase().includes(query) || d.url.toLowerCase().includes(query))
    .sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
  for (const d of visible) updateRow(rowFor(d), d);
  list.replaceChildren(...visible.map((d) => rows.get(d.id)));
  if (!visible.some((d) => d.id === selectedId)) select(null);
  empty.hidden = visible.length > 0;
  empty.textContent = items.size ? "No matching downloads" : "No downloads";
}

function select(id) {
  rows.get(selectedId)?.setAttribute("aria-selected", "false");
  selectedId = id;
  const li = rows.get(id);
  if (li) {
    li.setAttribute("aria-selected", "true");
    list.setAttribute("aria-activedescendant", li.id);
    li.scrollIntoView({ block: "nearest" });
  } else {
    list.removeAttribute("aria-activedescendant");
  }
}

async function clearAll() {
  await browser.downloads.erase({ state: "complete" });
  await browser.downloads.erase({ state: "interrupted" });
}

async function run(action, d) {
  try {
    if (action === "clear") return await clearAll();
    if (!d) return;
    switch (action) {
      case "open":
        if (isDone(d)) await browser.downloads.open(d.id);
        break;
      case "show":
        await browser.downloads.show(d.id);
        break;
      case "copyPath":
        await navigator.clipboard.writeText(d.filename);
        break;
      case "pause":
        await browser.downloads.pause(d.id);
        break;
      case "resume":
        await browser.downloads.resume(d.id);
        break;
      case "cancel":
        await browser.downloads.cancel(d.id);
        break;
      case "retry":
        if (d.state === "interrupted" && d.canResume) {
          await browser.downloads.resume(d.id);
        } else {
          // Like Firefox's retry: download again and drop the old entry.
          await browser.downloads.download({ url: d.url });
          await browser.downloads.erase({ id: d.id });
        }
        break;
      case "goPage":
        await browser.tabs.create({ url: d.referrer || d.url });
        break;
      case "copyLink":
        await navigator.clipboard.writeText(d.url);
        break;
      case "deleteFile":
        await browser.downloads.removeFile(d.id);
        break;
      case "remove":
        await browser.downloads.erase({ id: d.id });
        break;
    }
  } catch (error) {
    console.error(`SideDownloads: ${action} failed`, error);
  }
}

// Which context menu items apply to a download (none given: the empty area).
function menuState(d) {
  if (!d) return { clear: true };
  const active = isActive(d);
  return {
    open: isDone(d),
    show: isDone(d),
    copyPath: isDone(d),
    pause: active && !d.paused,
    resume: active && d.paused && d.canResume,
    cancel: active,
    retry: !active && !isDone(d),
    sep2: true,
    goPage: !!(d.referrer || d.url),
    copyLink: true,
    sep3: true,
    deleteFile: isDone(d),
    remove: !active,
    clear: true,
  };
}

// --- Progress: downloads.onChanged does not report bytesReceived, so poll while something downloads.

function poll() {
  if (pollTimer || ![...items.values()].some((d) => isActive(d) && !d.paused)) return;
  pollTimer = setTimeout(async () => {
    const now = Date.now();
    for (const d of await browser.downloads.search({ state: "in_progress" })) {
      const prev = rates.get(d.id);
      let rate = 0;
      if (prev && now > prev.time) {
        const instant = ((d.bytesReceived - prev.bytes) * 1000) / (now - prev.time);
        rate = prev.rate ? prev.rate * 0.7 + instant * 0.3 : instant;
      }
      rates.set(d.id, { bytes: d.bytesReceived, time: now, rate });
      items.set(d.id, d);
      const li = rows.get(d.id);
      if (li) updateRow(li, d);
    }
    pollTimer = null;
    poll();
  }, 500);
}

browser.downloads.onCreated.addListener((d) => {
  items.set(d.id, d);
  render();
  poll();
});

browser.downloads.onErased.addListener((id) => {
  items.delete(id);
  rows.delete(id);
  rates.delete(id);
  render();
});

browser.downloads.onChanged.addListener(async (delta) => {
  const [d] = await browser.downloads.search({ id: delta.id });
  if (!d) return;
  items.set(d.id, d);
  const li = rows.get(d.id);
  if (delta.state || delta.filename) {
    if (li) loadIcon(li, d); // the icon can change once the download is complete
    render();
  } else if (li) {
    updateRow(li, d);
  }
  poll();
});

// --- Mouse and keyboard

list.addEventListener("click", (e) => {
  const li = e.target.closest(".row");
  if (!li) return;
  const id = Number(li.dataset.id);
  select(id);
  const button = e.target.closest(".action");
  if (button) run(button.dataset.action, items.get(id));
});

list.addEventListener("dblclick", (e) => {
  const li = e.target.closest(".row");
  if (li && !e.target.closest(".action")) run("open", items.get(Number(li.dataset.id)));
});

list.addEventListener("keydown", (e) => {
  const ids = [...list.children].map((li) => Number(li.dataset.id));
  if (!ids.length) return;
  const index = ids.indexOf(selectedId);
  const moves = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: ids.length - 1 };
  if (e.key in moves) {
    e.preventDefault();
    select(ids[Math.min(ids.length - 1, Math.max(0, index < 0 ? 0 : moves[e.key]))]);
  } else if (e.key === "Enter" && selectedId !== null) {
    run("open", items.get(selectedId));
  } else if (e.key === "Delete" && selectedId !== null && !isActive(items.get(selectedId))) {
    run("remove", items.get(selectedId));
  }
});

search.addEventListener("input", render);
search.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && search.value) {
    search.value = "";
    render();
  }
});

document.getElementById("clear").addEventListener("click", clearAll);

// --- Native context menu (items are created in background.js)

document.addEventListener("contextmenu", (e) => {
  if (e.target.closest("#search")) return; // keep the native edit menu in the search field
  const li = e.target.closest(".row");
  if (li) select(Number(li.dataset.id));
  browser.menus.overrideContext({ showDefaults: false });
});

browser.menus.onShown.addListener(async (info) => {
  // getTargetElement only finds the element in the sidebar the menu was opened in (one per window).
  const target = browser.menus.getTargetElement(info.targetElementId);
  if (!target) return;
  const li = target.closest(".row");
  menuId = li ? Number(li.dataset.id) : null;
  const state = target.closest("#search") ? {} : menuState(items.get(menuId));
  await Promise.all(MENU_IDS.map((id) => browser.menus.update(id, { visible: !!state[id] })));
  browser.menus.refresh();
});

browser.menus.onClicked.addListener((info) => {
  if (browser.menus.getTargetElement(info.targetElementId)) run(info.menuItemId, items.get(menuId));
});

// --- Drag out: the API cannot drag a real file, so a row drags as a file:/// link and its path.

list.addEventListener("dragstart", (e) => {
  const li = e.target.closest(".row");
  const d = li && items.get(Number(li.dataset.id));
  if (!d || !isDone(d)) {
    e.preventDefault();
    return;
  }
  draggingOut = true;
  const url = fileUrl(d.filename);
  e.dataTransfer.effectAllowed = "copyLink";
  e.dataTransfer.setData("text/uri-list", url);
  e.dataTransfer.setData("text/x-moz-url", `${url}\n${basename(d.filename)}`);
  e.dataTransfer.setData("text/plain", d.filename);
  e.dataTransfer.setDragImage(li.querySelector(".type-icon"), 16, 16);
});

list.addEventListener("dragend", () => {
  draggingOut = false;
});

// --- Drop in: a link dropped on the sidebar is downloaded.

const acceptsDrop = (e) => !draggingOut && ["text/uri-list", "text/x-moz-url"].some((t) => e.dataTransfer.types.includes(t));

document.addEventListener("dragover", (e) => {
  e.preventDefault(); // never let a drop navigate the sidebar page
  const ok = acceptsDrop(e);
  e.dataTransfer.dropEffect = ok ? "copy" : "none";
  document.body.classList.toggle("drop-target", ok);
});

document.addEventListener("dragleave", (e) => {
  if (!e.relatedTarget) document.body.classList.remove("drop-target");
});

document.addEventListener("drop", async (e) => {
  e.preventDefault();
  document.body.classList.remove("drop-target");
  if (!acceptsDrop(e)) return;
  const url = droppedUrl(e.dataTransfer.getData("text/uri-list")) || droppedUrl(e.dataTransfer.getData("text/plain"));
  if (!url) return;
  try {
    await browser.downloads.download({ url });
  } catch (error) {
    console.error("SideDownloads: download failed", error);
  }
});

// --- Custom themes (theme API); the default themes are followed through prefers-color-scheme.

let windowId;
const cssColor = (c) => (Array.isArray(c) ? `rgb(${c.join(",")})` : c);

async function applyTheme() {
  const theme = await browser.theme.getCurrent(windowId);
  const colors = theme.colors ?? {};
  const style = document.documentElement.style;
  for (const [prop, key] of [
    ["--sd-background", "sidebar"],
    ["--sd-text", "sidebar_text"],
    ["--sd-selected", "sidebar_highlight"],
    ["--sd-selected-text", "sidebar_highlight_text"],
  ]) {
    if (colors[key]) style.setProperty(prop, cssColor(colors[key]));
    else style.removeProperty(prop);
  }
  const scheme = theme.properties?.color_scheme;
  style.colorScheme = scheme === "light" || scheme === "dark" ? scheme : "";
}

browser.theme.onUpdated.addListener((info) => {
  if (!info.windowId || info.windowId === windowId) applyTheme();
});

// --- Start

windowId = (await browser.windows.getCurrent()).id;
applyTheme();
for (const d of await browser.downloads.search({})) items.set(d.id, d);
render();
poll();
