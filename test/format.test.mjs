// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { basename, fileUrl, host, formatTransfer, formatTimeLeft, formatWhen, droppedUrl } from "../sidebar/format.js";

test("basename handles Windows and POSIX paths", () => {
  assert.equal(basename("C:\\Users\\me\\Downloads\\a b.zip"), "a b.zip");
  assert.equal(basename("/home/me/file.txt"), "file.txt");
});

test("fileUrl encodes each segment and keeps the drive letter", () => {
  assert.equal(fileUrl("C:\\Users\\me\\a b#1.zip"), "file:///C:/Users/me/a%20b%231.zip");
  assert.equal(fileUrl("/home/me/é.txt"), "file:///home/me/%C3%A9.txt");
});

test("host drops www and returns nothing for data URLs", () => {
  assert.equal(host("https://www.example.com/x"), "example.com");
  assert.equal(host("data:text/plain,hi"), "");
  assert.equal(host("not a url"), "");
});

test("formatTransfer shares the unit when it can", () => {
  const GB = 1024 ** 3;
  const n = (x) => x.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 }); // follows the locale
  assert.equal(formatTransfer(1.2 * GB, 1.9 * GB), `${n(1.2)} of ${n(1.9)} GB`);
  assert.equal(formatTransfer(300 * 1024, 1.9 * GB), `300 KB of ${n(1.9)} GB`);
  assert.equal(formatTransfer(500, -1), "500 bytes");
});

test("formatTimeLeft", () => {
  assert.equal(formatTimeLeft(0.2), "1 sec left");
  assert.equal(formatTimeLeft(90), "2 min left");
  assert.equal(formatTimeLeft(3600 + 600), "1 h 10 min left");
  assert.equal(formatTimeLeft(NaN), "");
});

test("formatWhen says Yesterday for the day before", () => {
  const now = new Date(2026, 11, 5, 10, 0);
  assert.equal(formatWhen(new Date(2026, 11, 4, 23, 0), now), "Yesterday");
});

test("droppedUrl takes the first http(s) line of a uri-list", () => {
  assert.equal(droppedUrl("# comment\nhttps://a.com/f.zip\nhttps://b.com"), "https://a.com/f.zip");
  assert.equal(droppedUrl("file:///C:/x\njavascript:alert(1)"), null);
  assert.equal(droppedUrl(""), null);
});
