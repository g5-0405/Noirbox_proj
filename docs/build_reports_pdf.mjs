// Builds the three subject reports as A4 PDFs with headless Chrome.
//
//   docs/DBMS_Report.md  -> docs/DBMS_Report.pdf
//   docs/Java_Report.md  -> docs/Java_Report.pdf
//   docs/FEE_Report.md   -> docs/FEE_Report.pdf
//
// Format: cover page, abstract, table of contents with page numbers, numbered
// sections, figures and tables with captions, page numbers in the footer.
//
// Usage: npm run reports

import fs from 'node:fs'
import path from 'node:path'
import { buildReport } from './report.mjs'

const root = process.cwd()
const REPORTS = ['DBMS_Report', 'Java_Report', 'FEE_Report']

for (const name of REPORTS) {
  const mdPath = path.join(root, 'docs', `${name}.md`)
  if (!fs.existsSync(mdPath)) {
    console.log(`skip ${name}: markdown not found`)
    continue
  }
  const result = buildReport(mdPath, path.join(root, 'docs', `${name}.pdf`))
  if (!result) {
    console.log(`${name}: no PDF was written`)
    continue
  }
  console.log(`${name}.pdf  ${(result.size / 1024).toFixed(0)} KB`)
}
