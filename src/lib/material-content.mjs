import { plainTextToMaterialHtml, sanitizeLearningMaterial } from './admin/learning-material.mjs';

/** The same sanitized representation is used for semantic presence and rendering. */
export function materialContentHtml(value) {
  const text = String(value ?? '');
  return /<\/?[a-z][^>]*>/i.test(text) ? sanitizeLearningMaterial(text) : plainTextToMaterialHtml(text);
}

export function hasMaterialContent(value) {
  const html = materialContentHtml(value);
  // Only sanitized images and canonical formula markers count without visible text.
  if (/<img\s+src="|<span\s+data-math="[^\"]+"\s+data-display="(?:inline|display)"/i.test(html)) return true;
  return !!html.replace(/<[^>]*>/g, '').replace(/&nbsp;|[\s\u00a0\u200b-\u200d\u2060\ufeff]/g, '');
}
