import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadBrowserScript(relPath, extraGlobals = {}) {
  const code = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
  const win = { ...extraGlobals };
  const sandbox = { window: win, ...extraGlobals, Date, Math, JSON, Array, Object, String, Number, Map, Set, RegExp, encodeURIComponent, decodeURIComponent };
  vm.runInNewContext(code, sandbox);
  return win;
}

function makeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test('KLStore handles corrupted localStorage gracefully', () => {
  const { KLStore: store } = loadBrowserScript('study-store.js');
  const storage = makeStorage({ 'klm-bookmarks-v1': '{bad json', 'klm-recent-v1': '123' });
  assert.deepEqual([...store.getBookmarks(storage)], []);
  assert.deepEqual([...store.getRecents(storage)], []);
});

test('KLStore toggles and caps bookmarks at 24 items', () => {
  const { KLStore: store } = loadBrowserScript('study-store.js');
  const storage = makeStorage();
  for (let i = 0; i < 26; i++) {
    assert.equal(store.toggleBookmark('DS', `file_${i}.pdf`, storage), true);
  }
  const list = store.getBookmarks(storage);
  assert.equal(list.length, 24);
  assert.equal(list[0].name, 'file_25.pdf');
  assert.equal(store.isBookmarked('DS', 'file_25.pdf', storage), true);
  assert.equal(store.toggleBookmark('DS', 'file_25.pdf', storage), false);
  assert.equal(store.isBookmarked('DS', 'file_25.pdf', storage), false);
});

test('KLStore deduplicates and caps recents at 6 items', () => {
  const { KLStore: store } = loadBrowserScript('study-store.js');
  const storage = makeStorage();
  for (let i = 0; i < 8; i++) {
    store.recordRecent({ type: 'subject', folder: `SUB${i}` }, storage);
  }
  store.recordRecent({ type: 'subject', folder: 'SUB3' }, storage);
  const recents = store.getRecents(storage);
  assert.equal(recents.length, 6);
  assert.equal(recents[0].folder, 'SUB3');
});

test('KLIcons returns inline SVGs for subjects, files, and UI icons', () => {
  const { KLIcons: icons } = loadBrowserScript('icons.js');
  assert.match(icons.subject('BEEC'), /<svg\b/);
  assert.match(icons.file('PDF'), /<svg\b/);
  assert.match(icons.ui('bookmark'), /<svg\b/);
});
