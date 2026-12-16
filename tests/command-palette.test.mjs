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
  const sandbox = {
    window: win,
    ...extraGlobals,
    Date,
    Math,
    JSON,
    Array,
    Object,
    String,
    Number,
    Map,
    Set,
    RegExp,
    encodeURIComponent,
    decodeURIComponent
  };
  vm.runInNewContext(code, sandbox);
  return win;
}

test('rankItems prioritizes exact subject code and title matches', () => {
  const { KLCommandPalette: cp } = loadBrowserScript('command-palette.js');
  const base = cp.buildBaseItems();
  const res = cp.rankItems('ds', base);
  assert.ok(res.length > 0);
  assert.equal(res[0].url, 'subject.html?sub=DS');
  assert.ok(base.filter((item) => item.kind === 'subject').length === 9);
  assert.ok(base.filter((item) => item.kind === 'page').length === 13);

  const shortcutMatch = cp.rankItems('shortcuts', base);
  assert.ok(shortcutMatch.some((item) => item.action === 'shortcuts'));
});

test('buildFileItems maps cached materials to subject deep-link preview URLs', () => {
  const { KLCommandPalette: cp } = loadBrowserScript('command-palette.js');
  const items = cp.buildFileItems({
    'Data Structures (DS)': [{ name: 'Unit 1 Notes.pdf', folder: 'DS' }]
  });
  assert.equal(items.length, 1);
  assert.equal(items[0].url, 'subject.html?sub=DS&preview=Unit%201%20Notes.pdf');
});

test('shouldHandleSlash ignores INPUT, TEXTAREA, SELECT, and contentEditable', () => {
  const { KLCommandPalette: cp } = loadBrowserScript('command-palette.js');
  assert.equal(cp.shouldHandleSlash({ tagName: 'INPUT', isContentEditable: false }), false);
  assert.equal(cp.shouldHandleSlash({ tagName: 'TEXTAREA', isContentEditable: false }), false);
  assert.equal(cp.shouldHandleSlash({ tagName: 'SELECT', isContentEditable: false }), false);
  assert.equal(cp.shouldHandleSlash({ tagName: 'DIV', isContentEditable: true }), false);
  assert.equal(cp.shouldHandleSlash({ tagName: 'BODY', isContentEditable: false }), true);
});
