function cell(value: string): string {
  // A spreadsheet runs text that starts like a formula, so such text is quoted off with '.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",;\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** UTF-8 with a byte-order mark, so Arabic names open correctly. */
export const toCsv = (rows: string[][]) => `﻿${rows.map((r) => `${r.map(cell).join(',')}\r\n`).join('')}`;
