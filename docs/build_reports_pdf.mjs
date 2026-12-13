// Builds the three subject reports as A4 PDFs with headless Chrome.
//
//   docs/DBMS_Report.md  -> docs/DBMS_Report.pdf
//   docs/Java_Report.md  -> docs/Java_Report.pdf
//   docs/FEE_Report.md   -> docs/FEE_Report.pdf
//
// Usage: npm run reports

import fs from 'node:fs'
import path from 'node:path'
import { buildPdf } from './md_to_pdf.mjs'

const root = process.cwd()
const REPORTS = ['DBMS_Report', 'Java_Report', 'FEE_Report']

for (const name of REPORTS) {
  const mdPath = path.join(root, 'docs', `${name}.md`)
  if (!fs.existsSync(mdPath)) {
    console.log(`skip ${name}: markdown not found`)
    continue
  }
  const pdfPath = path.join(root, 'docs', `${name}.pdf`)
  const result = buildPdf(mdPath, pdfPath, `NOIRBOX - ${name}`)
  if (!result) {
    console.log(`${name}: no Chrome or Edge found, wrote ${name}.html only`)
    continue
  }
  console.log(
    `${name}.pdf  ${(result.size / 1024 / 1024).toFixed(2)} MB  figures=${result.figures}`,
  )
}
