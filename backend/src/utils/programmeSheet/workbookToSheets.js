const ExcelJS = require('exceljs');

// ExcelJS adapter: an .xlsx buffer → plain sheets the pure parser consumes.
// Each row is a 0-based array of { text, hyperlink } (null for empty cells);
// merged ranges keep only their master cell so values aren't repeated.

function cellText(value) {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'object') return String(value);
  if (value instanceof Date) return value.toISOString();
  if (value.richText) return value.richText.map((t) => t.text).join('');
  if (value.text !== undefined) return cellText(value.text);
  if (value.result !== undefined) return cellText(value.result);
  return '';
}

function readCell(cell) {
  if (cell.isMerged && cell.master.address !== cell.address) return null;
  const textValue = cellText(cell.value).trim();
  const hyperlink = cell.hyperlink || cell.value?.hyperlink || null;
  if (!textValue && !hyperlink) return null;
  return { text: textValue, hyperlink };
}

async function workbookToSheets(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const sheets = [];
  workbook.eachSheet((worksheet) => {
    const rows = [];
    worksheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
      const cells = [];
      row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
        cells[colNumber - 1] = readCell(cell);
      });
      rows[rowNumber - 1] = Array.from(cells, (c) => c || null);
    });
    sheets.push({ name: worksheet.name, rows: Array.from(rows, (r) => r || []) });
  });
  return sheets;
}

module.exports = { workbookToSheets };
