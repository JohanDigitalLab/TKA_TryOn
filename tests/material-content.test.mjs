import test from 'node:test';
import assert from 'node:assert/strict';
import { hasMaterialContent, materialContentHtml } from '../src/lib/material-content.mjs';

test('semantic material presence ignores empty editor scaffolding, preserves images and formulas', () => {
  for (const value of ['', ' \n\t', '<p><br></p>', '<p>&nbsp;</p>\n<div> </div>', '<p>\u200b</p>', '<script>attack()</script>', '<img src="javascript:evil()">']) assert.equal(hasMaterialContent(value), false, value);
  for (const value of ['teks', '<p>Materi</p>', '<img src="/materi/image.png">', '<span data-math="x^{2}" data-display="inline"></span>', '\\(x^2\\)']) assert.equal(hasMaterialContent(value), true, value);
});

test('display HTML preserves intentional paragraphs and literal plain-text newlines but strips attacks', () => {
  const html = '<p>Pertama</p>\n  <p><br></p>\n<p>Ketiga</p>';
  assert.equal(materialContentHtml(html), html);
  assert.equal(materialContentHtml('a\nb\n\nc < 2'), 'a<br>b<br><br>c \u0026lt; 2');
  assert.equal(materialContentHtml('<p style="position:fixed" class="attack" onclick="evil()">A</p><style>body{display:none}</style>'), '<p>A</p>');
});
