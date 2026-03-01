const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * Calculates a "percentage parsed" score.
 * Based on the ratio of non-whitespace characters to total characters,
 * giving a rough sense of content density extracted.
 */
function calcPercentageParsed(text) {
  if (!text || text.length === 0) return 0;
  const nonWhitespace = text.replace(/\s/g, '').length;
  const ratio = nonWhitespace / text.length;
  // Scale: a normal document typically has ~50-70% non-whitespace.
  // We present it relative to the raw text extracted.
  const percentage = Math.min(100, Math.round(ratio * 150));
  return percentage;
}

/**
 * Parse a PDF buffer and return extracted text + percentage.
 */
async function parsePDF(buffer) {
  const data = await pdfParse(buffer);
  const text = data.text.trim();
  return {
    text,
    pages: data.numpages,
    percentage: calcPercentageParsed(text),
    format: 'PDF',
  };
}

/**
 * Parse a DOCX buffer and return extracted text + percentage.
 */
async function parseDOCX(buffer) {
  const result = await mammoth.extractRawText({ buffer });
  const text = result.value.trim();
  return {
    text,
    pages: null,
    percentage: calcPercentageParsed(text),
    format: 'DOCX',
  };
}

module.exports = { parsePDF, parseDOCX };
