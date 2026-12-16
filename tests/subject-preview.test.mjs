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
    URLSearchParams,
    encodeURIComponent,
    decodeURIComponent,
    console
  };
  vm.runInNewContext(code, sandbox);
  return win;
}

test('getPreviewKind classifies pdf, image, text, and unsupported files', () => {
  const { KLSubjectPreview: sp } = loadBrowserScript('github-materials.js');
  assert.equal(sp.getPreviewKind('Unit 1 Notes.pdf'), 'pdf');
  assert.equal(sp.getPreviewKind('diagram.PNG'), 'image');
  assert.equal(sp.getPreviewKind('photo.jpeg'), 'image');
  assert.equal(sp.getPreviewKind('photo.webp'), 'image');
  assert.equal(sp.getPreviewKind('notes.txt'), 'text');
  assert.equal(sp.getPreviewKind('prog.c'), 'text');
  assert.equal(sp.getPreviewKind('archive.zip'), 'none');
  assert.equal(sp.getPreviewKind('slides.pptx'), 'none');
});

test('buildPreviewUrl builds raw URL for images and Google Docs Viewer URL for PDFs', () => {
  const { KLSubjectPreview: sp } = loadBrowserScript('github-materials.js');
  const rawImg = 'https://raw.githubusercontent.com/2500031148/klmaterial/main/materials/DS/tree.png';
  assert.equal(sp.buildPreviewUrl({ name: 'tree.png', folder: 'DS' }, rawImg), rawImg);

  const rawPdf = 'https://media.githubusercontent.com/media/2500031148/klmaterial/main/materials/DS/Unit%201.pdf';
  const expected = 'https://docs.google.com/gview?embedded=true&url=' + encodeURIComponent(rawPdf);
  assert.equal(sp.buildPreviewUrl({ name: 'Unit 1.pdf', folder: 'DS' }, rawPdf), expected);

  const rawTxt = 'https://raw.githubusercontent.com/2500031148/klmaterial/main/materials/DS/stack.txt';
  assert.equal(sp.buildPreviewUrl({ name: 'stack.txt', folder: 'DS' }, rawTxt), rawTxt);

  assert.equal(sp.buildPreviewUrl({ name: 'lab.zip', folder: 'DS' }, 'https://example.com/lab.zip'), null);
});

test('findPreviewTarget locates matching file safely by subCode and previewName', () => {
  const { KLSubjectPreview: sp } = loadBrowserScript('github-materials.js');
  const grouped = {
    'Data Structures (DS)': [
      { name: 'Unit 1 Notes.pdf', folder: 'DS' },
      { name: 'Trees Diagram.png', folder: 'DS' }
    ]
  };
  const found = sp.findPreviewTarget(grouped, 'ds', 'Unit 1 Notes.pdf');
  assert.equal(found.name, 'Unit 1 Notes.pdf');
  assert.equal(found.folder, 'DS');

  const exactCaseInsensitive = sp.findPreviewTarget(grouped, 'DS', 'trees diagram.png');
  assert.equal(exactCaseInsensitive.name, 'Trees Diagram.png');

  assert.equal(sp.findPreviewTarget(grouped, 'DS', 'missing.pdf'), null);
  assert.equal(sp.findPreviewTarget(grouped, 'UNKNOWN', 'Unit 1 Notes.pdf'), null);
});
