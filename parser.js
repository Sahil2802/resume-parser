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
 * Calculates an ATS score based on keyword matching between resume and JD.
 */
function calculateATSScore(resumeText, jobDescription) {
  if (!jobDescription || jobDescription.trim().length === 0) return 0;
  if (!resumeText || resumeText.trim().length === 0) return 0;

  const clean = (text) => {
    return text.toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2); // Filter out short words and stop words
  };

  const resumeWords = new Set(clean(resumeText));
  const jdWords = clean(jobDescription);

  // Create a set of unique JD keywords to check matches against
  const uniqueJdKeywords = new Set(jdWords);
  if (uniqueJdKeywords.size === 0) return 0;

  let matches = 0;
  uniqueJdKeywords.forEach(word => {
    if (resumeWords.has(word)) {
      matches++;
    }
  });

  const score = Math.round((matches / uniqueJdKeywords.size) * 100);
  return Math.min(100, score);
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

module.exports = { parsePDF, parseDOCX, calculateATSScore };
