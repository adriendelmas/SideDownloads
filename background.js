// Creates the context menu of the sidebar rows. The sidebar shows it with
// menus.overrideContext and handles clicks; labels follow Firefox's downloads panel.
const ITEMS = [
  ["open", "&Open"],
  ["show", "Show in &Folder"],
  ["copyPath", "Copy File P&ath"],
  ["pause", "&Pause"],
  ["resume", "&Resume"],
  ["cancel", "&Cancel"],
  ["retry", "Re&try"],
  ["sep2", null],
  ["goPage", "&Go To Download Page"],
  ["copyLink", "Copy Download &Link"],
  ["sep3", null],
  ["deleteFile", "&Delete"],
  ["remove", "Re&move From History"],
  ["clear", "Clear Dow&nloads"],
];

async function createMenus() {
  await browser.menus.removeAll();
  for (const [id, title] of ITEMS) {
    browser.menus.create({
      id,
      title: title ?? undefined,
      type: title ? "normal" : "separator",
      contexts: ["all"],
      viewTypes: ["sidebar"],
    });
  }
}

browser.runtime.onInstalled.addListener(createMenus);
browser.runtime.onStartup.addListener(createMenus);

// Firefox does not apply context-fill to an extension's sidebar icon (it stays black),
// so the icon is redrawn in the theme's icon color.
const cssColor = (c) => (Array.isArray(c) ? `rgb(${c.join(",")})` : c);

async function iconColor() {
  const { colors = {} } = await browser.theme.getCurrent();
  const color = colors.icons ?? colors.sidebar_text ?? colors.toolbar_text;
  if (color) return cssColor(color);
  // Default themes: Firefox's toolbar icon colors.
  return matchMedia("(prefers-color-scheme: dark)").matches ? "rgb(251,251,254)" : "rgb(91,91,102)";
}

async function drawIcon(svg, size) {
  const image = new Image(size, size);
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await image.decode();
  const canvas = new OffscreenCanvas(size, size);
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0, size, size);
  return context.getImageData(0, 0, size, size);
}

async function updateIcon() {
  const source = await (await fetch("icons/downloads.svg")).text();
  const svg = source.replaceAll('"context-fill-opacity"', '"1"').replaceAll('"context-fill"', `"${await iconColor()}"`);
  // Several sizes so Firefox never scales the bitmap at 125 % or 150 % display scaling.
  const imageData = {};
  for (const size of [16, 20, 24, 32, 48]) imageData[size] = await drawIcon(svg, size);
  await browser.sidebarAction.setIcon({ imageData });
}

browser.runtime.onInstalled.addListener(updateIcon);
browser.runtime.onStartup.addListener(updateIcon);
browser.theme.onUpdated.addListener(updateIcon);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", updateIcon);
