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
