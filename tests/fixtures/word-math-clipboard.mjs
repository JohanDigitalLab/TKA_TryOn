// Word-style CF_HTML, not a DOCX file. m:rPr self-closing XML is intentional.
export const run = text => `<m:r><m:rPr/><m:t>${text}</m:t></m:r>`;
export const power = `<m:sSup><m:e>${run('x')}</m:e><m:sup>${run('2')}</m:sup></m:sSup>`;
export const nested = `<m:f><m:fPr/><m:num>${power}</m:num><m:den><m:f><m:num>${run('1')}</m:num><m:den>${run('y')}</m:den></m:f></m:den></m:f>`;
export const wordClipboard = `Version:1.0\r\nStartHTML:0000000105\r\nEndHTML:0000001234\r\nStartFragment:0000000200\r\nEndFragment:0000001200\r\nSourceURL:file:///C:/Users/Teacher/Document.docx\r\n<html xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><head><meta charset="utf-8"></head><body><!--StartFragment--><h2>Latihan pecahan</h2><p>Sebelum <!--[if gte msEquation 12]>
<m:oMath>
${nested}
</m:oMath>
<![endif]--> sesudah x<sup>3</sup> H<sub>2</sub>O <img src="/fixture.png" alt="diagram"></p><p><m:oMathPara><m:oMath><m:sSup><m:e><m:f><m:num>${run('a')}</m:num><m:den>${run('b')}</m:den></m:f></m:e><m:sup>${run('3')}</m:sup></m:sSup></m:oMath></m:oMathPara></p><!--EndFragment--></body></html>`;
export const expectedSources = ['\\frac{{x}^{2}}{\\frac{1}{y}}', '{\\frac{a}{b}}^{3}'];

// Synthetic desktop Word HTML variants, not a capture of the reported clipboard.
export const wordFractionSource = '\\frac{a}{b}=\\frac{a\\times k}{b\\times k}';
export const wordFraction = `<m:oMath><m:f><m:fPr/><m:num>${run('a')}</m:num><m:den>${run('b')}</m:den></m:f>${run('=')}<m:f><m:num>${run('a×k')}</m:num><m:den>${run('b×k')}</m:den></m:f></m:oMath>`;
export function conditionalWordFraction({
  namespace = 'http://schemas.microsoft.com/office/2004/12/omml',
  prefix = 'm', inherited = 'html', wrapper = 'span', condition = 'gte msEquation 12',
} = {}) {
  const declaration = `xmlns${prefix ? `:${prefix}` : ''}="${namespace}"`;
  const math = wordFraction.replaceAll('m:', prefix ? `${prefix}:` : '')
    .replace(/<(?:[\w.-]+:)?oMath>/, tag => inherited === 'math' ? `${tag.slice(0, -1)} ${declaration}>` : tag);
  const payload = `<xml><${wrapper}${inherited === 'wrapper' ? ` ${declaration}` : ''}>${math}</${wrapper}></xml>`;
  return `<html${inherited === 'html' ? ` ${declaration}` : ''}><body${inherited === 'body' ? ` ${declaration}` : ''}><!--StartFragment--><p>Sebelum <!--[if ${condition}]>${payload}<![endif]--> sesudah.</p><!--EndFragment--></body></html>`;
}

// Reconstruction of desktop Word's mixed HTML/OMML, NOT the user's capture.
// Unlike the older fixture, num/den contain styled HTML spans and Word runs.
export const styledWordRun = text => `<span style='font-size:11.0pt;font-family:"Cambria Math";mso-fareast-font-family:Calibri'><w:r w:rsidR="00112233"><w:rPr><w:rFonts w:ascii="Cambria Math"/><w:i/></w:rPr><w:t xml:space="preserve">${text}</w:t></w:r></span>`;
export const styledWordFraction = `<m:oMath><m:f><m:fPr/><m:num>${styledWordRun('a')}</m:num><m:den>${styledWordRun('b')}</m:den></m:f></m:oMath>`;
export const styledWordEquation = styledWordFraction.replace('</m:oMath>', `${run('=')}<m:f><m:fPr/><m:num>${styledWordRun('a×k')}</m:num><m:den>${styledWordRun('b×k')}</m:den></m:f></m:oMath>`);
export function mixedWordClipboard(math = styledWordEquation) {
  return `<html xmlns:m="http://schemas.microsoft.com/office/2004/12/omml" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><head><meta charset="utf-8"><style>.MsoNormal{font-family:Calibri}</style></head><body><!--StartFragment--><p class="MsoNormal">Sebelum <!--[if gte msEquation 12]><xml>${math}</xml><![endif]--> sesudah.</p><!--EndFragment--></body></html>`;
}

// Reconstructed from the user's EXACT v1 element diagnostic, not a raw capture.
// Text is deliberately literal: no m:t/w:t anywhere, including the span variant.
export const reportedWordDiagnostic = 'OMML-DIAG-v1 m:omath[omml](m:f[omml](m:fpr[omml](span[other;style](m:ctrlpr[omml]())) m:num[omml](span[other](m:r[omml](m:rpr[omml](m:nor[omml]())))) m:den[omml](span[other](m:r[omml](m:rpr[omml](m:nor[omml]()))))))';
export function reportedWordClipboard({ htmlNamespace = 'http://www.w3.org/TR/REC-html40', textLocation = 'run', numerator = 'a', denominator = 'b', conditional = true } = {}) {
  const argument = text => `<span><m:r><m:rPr><m:nor/></m:rPr>${textLocation === 'run' ? text : ''}</m:r>${textLocation === 'span' ? text : ''}</span>`;
  const math = `<m:oMath><m:f><m:fPr><span style='font-family:"Cambria Math"'><m:ctrlPr/></span></m:fPr><m:num>${argument(numerator)}</m:num><m:den>${argument(denominator)}</m:den></m:f></m:oMath>`;
  return `<html xmlns="${htmlNamespace}" xmlns:m="http://schemas.microsoft.com/office/2004/12/omml"><body><p>Sebelum ${conditional ? `<!--[if gte msEquation 12]><xml>${math}</xml><![endif]-->` : math} sesudah.</p></body></html>`;
}

// Second user diagnostic, reconstructed exactly; character values remain unknown.
export const reportedItalicDiagnostic = 'OMML-DIAG-v1 m:omath[omml](m:f[omml](m:fpr[omml](span[other;style](m:ctrlpr[omml]())) m:num[omml](span[other](m:r[omml](m:rpr[omml](m:nor[omml]())))) m:den[omml](i[other;style](span[other;style](m:r[omml]())))))';
export function reportedItalicClipboard({ denominator = 'b', numerator = 'a', conditional = true } = {}) {
  return reportedWordClipboard({ numerator, conditional }).replace(
    '<m:den><span><m:r><m:rPr><m:nor/></m:rPr>b</m:r></span></m:den>',
    `<m:den><i style="font-style:italic"><span style="font-family:Cambria Math"><m:r>${denominator}</m:r></span></i></m:den>`);
}
export const literalWordNumerator = '{𝑥}_^50%';
export const literalWordSource = '\\frac{\\{x\\}\\_\\text{\\textasciicircum}50\\%}{b}';

// Reconstructed from the truncated fraction/sSub diagnostic; original text and
// clipboard are unavailable. Raw runs/properties/html40 wrappers are intentional.
export const rawMacronRun = text => `<span><m:r><m:rPr><m:nor/></m:rPr>${text}</m:r></span>`;
export function macronWordClipboard({ split = false, conditional = true } = {}) {
  const props = `<span style='font-family:"Cambria Math"'><m:ctrlPr/></span>`;
  const sub = (base, index) => `<m:sSub><m:sSubPr>${props}</m:sSubPr><m:e>${base}</m:e><m:sub>${rawMacronRun(index)}</m:sub></m:sSub>`;
  const base = split ? rawMacronRun('𝑥') + rawMacronRun('\u0304') : rawMacronRun('𝑥\u0304');
  const math = `<m:oMath><m:f><m:fPr>${props}</m:fPr><m:num>${sub(base, '1')}${rawMacronRun('−')}${sub(rawMacronRun('ā'), '2')}${rawMacronRun('+1')}</m:num><m:den>${sub(rawMacronRun('x'), '1')}${rawMacronRun('−')}${sub(rawMacronRun('a'), '2')}</m:den></m:f></m:oMath>`;
  return `<html xmlns="http://www.w3.org/TR/REC-html40" xmlns:m="http://schemas.microsoft.com/office/2004/12/omml"><body><p>Sebelum ${conditional ? `<!--[if gte msEquation 12]><xml>${math}</xml><![endif]-->` : math} sesudah.</p></body></html>`;
}
export const macronWordSource = '\\frac{{\\bar{x}}_{1}-{\\bar{a}}_{2}+1}{{x}_{1}-{a}_{2}}';
