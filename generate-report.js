const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

const moduleName = process.argv[2] || 'test-report';

async function generateReport() {
  const reportDir = path.join(__dirname, 'cypress', 'reports');
  const jsonPath = path.join(reportDir, 'mochawesome.json');

  if (!fs.existsSync(jsonPath)) {
    console.error('No mochawesome.json found. Run tests first with --reporter mochawesome');
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Test Results');

  // Summary header
  sheet.mergeCells('A1:F1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = 'JSSD Admin Portal - Cypress Test Report';
  titleCell.font = { bold: true, size: 14 };
  titleCell.alignment = { horizontal: 'center' };

  // Run info
  sheet.getCell('A3').value = 'Run Date:';
  sheet.getCell('B3').value = new Date(data.stats.start).toLocaleString();
  sheet.getCell('A4').value = 'Duration:';
  sheet.getCell('B4').value = `${(data.stats.duration / 1000).toFixed(1)}s`;
  sheet.getCell('A5').value = 'Total Tests:';
  sheet.getCell('B5').value = data.stats.tests;
  sheet.getCell('A6').value = 'Passed:';
  sheet.getCell('B6').value = data.stats.passes;
  sheet.getCell('B6').font = { color: { argb: 'FF008000' }, bold: true };
  sheet.getCell('A7').value = 'Failed:';
  sheet.getCell('B7').value = data.stats.failures;
  sheet.getCell('B7').font = { color: { argb: 'FFFF0000' }, bold: true };
  sheet.getCell('A8').value = 'Pass Rate:';
  sheet.getCell('B8').value = `${data.stats.passPercent}%`;

  ['A3','A4','A5','A6','A7','A8'].forEach(cell => {
    sheet.getCell(cell).font = { ...sheet.getCell(cell).font, bold: true };
  });

  // Table headers
  const headerRow = 10;
  const headers = ['#', 'Suite', 'Test Case', 'Status', 'Duration (s)', 'Error'];
  headers.forEach((h, i) => {
    const cell = sheet.getCell(headerRow, i + 1);
    cell.value = h;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    cell.alignment = { horizontal: 'center' };
    cell.border = {
      top: { style: 'thin' },
      bottom: { style: 'thin' },
      left: { style: 'thin' },
      right: { style: 'thin' }
    };
  });

  // Extract all tests recursively
  const tests = [];
  function extractTests(suites, parentTitle) {
    for (const suite of suites) {
      const suiteTitle = parentTitle ? `${parentTitle} > ${suite.title}` : suite.title;
      for (const test of suite.tests) {
        tests.push({
          suite: suiteTitle,
          title: test.title,
          state: test.pass ? 'PASSED' : test.pending ? 'PENDING' : 'FAILED',
          duration: test.duration ? (test.duration / 1000).toFixed(2) : '0.00',
          error: test.err && test.err.message ? test.err.message : ''
        });
      }
      if (suite.suites && suite.suites.length > 0) {
        extractTests(suite.suites, suiteTitle);
      }
    }
  }

  for (const result of data.results) {
    extractTests(result.suites, '');
  }

  // Write test rows
  tests.forEach((test, index) => {
    const row = headerRow + 1 + index;
    sheet.getCell(row, 1).value = index + 1;
    sheet.getCell(row, 2).value = test.suite;
    sheet.getCell(row, 3).value = test.title;
    sheet.getCell(row, 4).value = test.state;
    sheet.getCell(row, 5).value = parseFloat(test.duration);
    sheet.getCell(row, 6).value = test.error;

    // Color the status cell
    const statusCell = sheet.getCell(row, 4);
    if (test.state === 'PASSED') {
      statusCell.font = { color: { argb: 'FF008000' }, bold: true };
    } else if (test.state === 'FAILED') {
      statusCell.font = { color: { argb: 'FFFF0000' }, bold: true };
    }

    // Add borders
    for (let col = 1; col <= 6; col++) {
      sheet.getCell(row, col).border = {
        top: { style: 'thin' },
        bottom: { style: 'thin' },
        left: { style: 'thin' },
        right: { style: 'thin' }
      };
    }
  });

  // Auto-width columns
  sheet.columns = [
    { width: 5 },
    { width: 40 },
    { width: 55 },
    { width: 10 },
    { width: 14 },
    { width: 50 }
  ];

  const outputPath = path.join(reportDir, `${moduleName}-report.xlsx`);
  await workbook.xlsx.writeFile(outputPath);
  console.log(`Excel report generated: ${outputPath}`);
}

generateReport().catch(err => {
  console.error('Report generation failed:', err);
  process.exit(1);
});
