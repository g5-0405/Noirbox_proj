// Builds the three viva preparation booklets as A4 PDFs.
//
//   viva-prep/DBMS_Viva_Prep.md -> viva-prep/DBMS_Viva_Prep.pdf
//   viva-prep/Java_Viva_Prep.md -> viva-prep/Java_Viva_Prep.pdf
//   viva-prep/FEE_Viva_Prep.md  -> viva-prep/FEE_Viva_Prep.pdf
//
// Usage: npm run viva

import fs from 'node:fs'
import path from 'node:path'
import { buildPdf } from '../docs/md_to_pdf.mjs'

const dir = path.join(process.cwd(), 'viva-prep')
const BOOKS = ['DBMS_Viva_Prep', 'Java_Viva_Prep', 'FEE_Viva_Prep']

for (const name of BOOKS) {
  const mdPath = path.join(dir, `${name}.md`)
  if (!fs.existsSync(mdPath)) {
    console.log(`skip ${name}: markdown not found`)
    continue
  }
  const result = buildPdf(mdPath, path.join(dir, `${name}.pdf`), `NOIRBOX - ${name.replace(/_/g, ' ')}`)
  if (!result) {
    console.log(`${name}: no Chrome or Edge found, wrote HTML only`)
    continue
  }
  console.log(`${name}.pdf  ${(result.size / 1024).toFixed(0)} KB`)
}
