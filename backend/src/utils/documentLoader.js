import fs from 'fs';
import xlsx from 'xlsx';
import pkg from 'pdfjs-dist/legacy/build/pdf.js';
const { getDocument } = pkg;

/**
 * Load and extract text from a PDF file using pdfjs-dist legacy build.
 * @param {string} filePath
 * @returns {Promise<string>} Extracted text
 */
export async function loadPDF(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`PDF file does not exist: ${filePath}`);
  }
  const dataBuffer = new Uint8Array(fs.readFileSync(filePath));
  const loadingTask = getDocument({ data: dataBuffer });
  const pdfDocument = await loadingTask.promise;
  let text = '';
  for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
    const page = await pdfDocument.getPage(pageNum);
    const content = await page.getTextContent();
    text += content.items.map(item => item.str).join(' ') + '\n';
  }
  return text;
}

/**
 * Load and extract text from an Excel file (all sheets, all cells).
 * @param {string} filePath
 * @returns {string} Extracted text
 */
export function loadExcel(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Excel file does not exist: ${filePath}`);
  }
  const workbook = xlsx.readFile(filePath);
  let text = '';
  workbook.SheetNames.forEach(sheetName => {
    const sheet = workbook.Sheets[sheetName];
    const sheetText = xlsx.utils.sheet_to_csv(sheet);
    text += `\nSheet: ${sheetName}\n${sheetText}`;
  });
  return text;
}

/**
 * Load and extract text from a plain text file.
 * @param {string} filePath
 * @returns {string} Extracted text
 */
export function loadText(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Text file does not exist: ${filePath}`);
  }
  return fs.readFileSync(filePath, 'utf-8');
}
