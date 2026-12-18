/** RFC 4180, with CRLF line ends. */
export function csvOf(table: readonly (readonly string[])[]) {
  return `${table.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

// A spreadsheet runs a cell that starts with one of these as a formula, so a typed value could
// run one on the reader's machine.
const FORMULA_START = /^[=+\-@\t\r]/;

function csvCell(text: string) {
  const inert = FORMULA_START.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(inert) ? `"${inert.replaceAll('"', '""')}"` : inert;
}
