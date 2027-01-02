const COLUMNS = [['Type', 'type'], ['Number', 'number'], ['Date', 'date'], ['Order', 'orderId'], ['Against invoice', 'against'], ['Reason', 'reason'], ['Place of supply', 'state']];
const AMOUNTS = [['Taxable value', 'taxable'], ['CGST', 'cgst'], ['SGST', 'sgst'], ['IGST', 'igst'], ['Total', 'total']];

// A cell that starts like a formula would run in a spreadsheet, so text is kept as text.
const cell = value => {
  const text = String(value ?? '');
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

export function gstCsv({ rows, totals }) {
  const head = [...COLUMNS, ...AMOUNTS].map(([label]) => cell(label)).join(',');
  const body = rows.map(row => [...COLUMNS.map(([, key]) => cell(row[key])), ...AMOUNTS.map(([, key]) => (row[key] / 100).toFixed(2))].join(','));
  const foot = [cell('Net total'), ...COLUMNS.slice(1).map(() => '""'), ...AMOUNTS.map(([, key]) => (totals[key] / 100).toFixed(2))].join(',');
  return [head, ...body, foot].join('\r\n');
}
