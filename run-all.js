const { execSync } = require('child_process');
const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

const modules = ['overview', 'donations', 'events', 'membership', 'users', 'settings'];
const reportDir = path.join(__dirname, 'cypress', 'reports');
const allResults = [];

if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });

console.log('=== JSSD Admin Portal - Full Test Suite ===\n');

modules.forEach((mod) => {
  const spec = `cypress/e2e/${mod}.cy.js`;
  console.log(`Running: ${mod}...`);

  try {
    execSync(
      `npx cypress run --spec ${spec} --reporter mochawesome --reporter-options reportDir=cypress/reports,overwrite=true,html=false,json=true`,
      { stdio: 'pipe', encoding: 'utf8', timeout: 900000 }
    );
  } catch (err) {
    // Cypress exits with code 1 on test failures — still generates the JSON report
  }

  const jsonPath = path.join(reportDir, 'mochawesome.json');
  if (fs.existsSync(jsonPath)) {
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

    // Extract tests
    const tests = [];
    function extract(suites, parent) {
      for (const suite of suites) {
        const title = parent ? `${parent} > ${suite.title}` : suite.title;
        for (const test of suite.tests) {
          tests.push({
            module: mod.charAt(0).toUpperCase() + mod.slice(1),
            suite: title,
            title: test.title,
            state: test.pass ? 'PASSED' : test.pending ? 'PENDING' : 'FAILED',
            duration: test.duration ? (test.duration / 1000).toFixed(2) : '0.00',
            error: test.err && test.err.message ? test.err.message : ''
          });
        }
        if (suite.suites) extract(suite.suites, title);
      }
    }
    data.results.forEach((r) => extract(r.suites, ''));
    allResults.push(...tests);

    const passed = tests.filter((t) => t.state === 'PASSED').length;
    const failed = tests.filter((t) => t.state === 'FAILED').length;
    console.log(`  ${mod}: ${passed} passed, ${failed} failed (${tests.length} total)\n`);

    // Save individual module report
    generateExcel(tests, path.join(reportDir, `${mod}-report.xlsx`), data.stats);
  }
});

// Generate combined report
generateCombinedExcel(allResults, path.join(reportDir, 'full-report.xlsx'));

console.log('\n=== All modules complete ===');
console.log(`Reports saved to: ${reportDir}`);
process.exit(0);

async function generateExcel(tests, outputPath, stats) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Test Results');

  sheet.mergeCells('A1:F1');
  sheet.getCell('A1').value = 'JSSD Admin Portal - Test Report';
  sheet.getCell('A1').font = { bold: true, size: 14 };
  sheet.getCell('A1').alignment = { horizontal: 'center' };

  sheet.getCell('A3').value = 'Run Date:';
  sheet.getCell('B3').value = new Date().toLocaleString();
  sheet.getCell('A4').value = 'Total Tests:';
  sheet.getCell('B4').value = tests.length;
  sheet.getCell('A5').value = 'Passed:';
  sheet.getCell('B5').value = tests.filter((t) => t.state === 'PASSED').length;
  sheet.getCell('B5').font = { color: { argb: 'FF008000' }, bold: true };
  sheet.getCell('A6').value = 'Failed:';
  sheet.getCell('B6').value = tests.filter((t) => t.state === 'FAILED').length;
  sheet.getCell('B6').font = { color: { argb: 'FFFF0000' }, bold: true };
  ['A3','A4','A5','A6'].forEach((c) => { sheet.getCell(c).font = { ...sheet.getCell(c).font, bold: true }; });

  const hRow = 8;
  ['#', 'Suite', 'Test Case', 'Status', 'Duration (s)', 'Error'].forEach((h, i) => {
    const cell = sheet.getCell(hRow, i + 1);
    cell.value = h;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
  });

  tests.forEach((t, i) => {
    const row = hRow + 1 + i;
    sheet.getCell(row, 1).value = i + 1;
    sheet.getCell(row, 2).value = t.suite;
    sheet.getCell(row, 3).value = t.title;
    sheet.getCell(row, 4).value = t.state;
    sheet.getCell(row, 5).value = parseFloat(t.duration);
    sheet.getCell(row, 6).value = t.error;
    sheet.getCell(row, 4).font = { color: { argb: t.state === 'PASSED' ? 'FF008000' : 'FFFF0000' }, bold: true };
    for (let c = 1; c <= 6; c++) {
      sheet.getCell(row, c).border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
    }
  });

  sheet.columns = [{ width: 5 }, { width: 40 }, { width: 55 }, { width: 10 }, { width: 14 }, { width: 50 }];
  await workbook.xlsx.writeFile(outputPath);
}

async function generateCombinedExcel(tests, outputPath) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Full Report');

  sheet.mergeCells('A1:G1');
  sheet.getCell('A1').value = 'JSSD Admin Portal - Full Test Suite Report';
  sheet.getCell('A1').font = { bold: true, size: 14 };
  sheet.getCell('A1').alignment = { horizontal: 'center' };

  const passed = tests.filter((t) => t.state === 'PASSED').length;
  const failed = tests.filter((t) => t.state === 'FAILED').length;

  sheet.getCell('A3').value = 'Run Date:';
  sheet.getCell('B3').value = new Date().toLocaleString();
  sheet.getCell('A4').value = 'Total Tests:';
  sheet.getCell('B4').value = tests.length;
  sheet.getCell('A5').value = 'Passed:';
  sheet.getCell('B5').value = passed;
  sheet.getCell('B5').font = { color: { argb: 'FF008000' }, bold: true };
  sheet.getCell('A6').value = 'Failed:';
  sheet.getCell('B6').value = failed;
  sheet.getCell('B6').font = { color: { argb: 'FFFF0000' }, bold: true };
  sheet.getCell('A7').value = 'Pass Rate:';
  sheet.getCell('B7').value = `${((passed / tests.length) * 100).toFixed(1)}%`;
  ['A3','A4','A5','A6','A7'].forEach((c) => { sheet.getCell(c).font = { ...sheet.getCell(c).font, bold: true }; });

  // Module summary
  const summaryRow = 9;
  sheet.getCell(summaryRow, 1).value = 'Module';
  sheet.getCell(summaryRow, 2).value = 'Total';
  sheet.getCell(summaryRow, 3).value = 'Passed';
  sheet.getCell(summaryRow, 4).value = 'Failed';
  for (let c = 1; c <= 4; c++) {
    sheet.getCell(summaryRow, c).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getCell(summaryRow, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2F5496' } };
    sheet.getCell(summaryRow, c).border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
  }

  const moduleNames = [...new Set(tests.map((t) => t.module))];
  moduleNames.forEach((mod, i) => {
    const row = summaryRow + 1 + i;
    const modTests = tests.filter((t) => t.module === mod);
    sheet.getCell(row, 1).value = mod;
    sheet.getCell(row, 2).value = modTests.length;
    sheet.getCell(row, 3).value = modTests.filter((t) => t.state === 'PASSED').length;
    sheet.getCell(row, 4).value = modTests.filter((t) => t.state === 'FAILED').length;
    for (let c = 1; c <= 4; c++) {
      sheet.getCell(row, c).border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
    }
  });

  // Full test details
  const detailStart = summaryRow + moduleNames.length + 3;
  ['#', 'Module', 'Suite', 'Test Case', 'Status', 'Duration (s)', 'Error'].forEach((h, i) => {
    const cell = sheet.getCell(detailStart, i + 1);
    cell.value = h;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
  });

  tests.forEach((t, i) => {
    const row = detailStart + 1 + i;
    sheet.getCell(row, 1).value = i + 1;
    sheet.getCell(row, 2).value = t.module;
    sheet.getCell(row, 3).value = t.suite;
    sheet.getCell(row, 4).value = t.title;
    sheet.getCell(row, 5).value = t.state;
    sheet.getCell(row, 6).value = parseFloat(t.duration);
    sheet.getCell(row, 7).value = t.error;
    sheet.getCell(row, 5).font = { color: { argb: t.state === 'PASSED' ? 'FF008000' : 'FFFF0000' }, bold: true };
    for (let c = 1; c <= 7; c++) {
      sheet.getCell(row, c).border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
    }
  });

  sheet.columns = [{ width: 5 }, { width: 14 }, { width: 40 }, { width: 55 }, { width: 10 }, { width: 14 }, { width: 50 }];
  await workbook.xlsx.writeFile(outputPath);
  console.log(`\nFull report: ${outputPath}`);
}
