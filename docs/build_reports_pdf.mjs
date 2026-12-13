// Builds the three subject reports as A4 PDFs with headless Chrome.
//
//   docs/DBMS_Report.md  -> docs/DBMS_Report.pdf
//   docs/Java_Report.md  -> docs/Java_Report.pdf
//   docs/FEE_Report.md   -> docs/FEE_Report.pdf
//
// Times New Roman 12 pt, 1.5 line spacing, headings 16 / 14 / 13 pt - the
// format the circulars ask for. Images are embedded, so each PDF works alone.
//
// Usage: node docs/build_reports_pdf.mjs

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const root = process.cwd()
const REPORTS = ['DBMS_Report', 'Java_Report', 'FEE_Report']

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
]

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function inline(text) {
  let t = esc(text)
  t = t.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (m, alt, src) => imageTag(src, alt))
  t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>')
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  t = t.replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<em>$2</em>')
  return t
}

function imageTag(src, alt) {
  const file = path.join(root, 'docs', src)
  if (!fs.existsSync(file)) return `<span class="missing">[missing image: ${esc(src)}]</span>`
  const ext = path.extname(file).toLowerCase()
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png'
  const b64 = fs.readFileSync(file).toString('base64')
  return `<img src="data:${mime};base64,${b64}" alt="${esc(alt)}">`
}

function renderTable(rows) {
  const cells = (line) =>
    line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
  const head = cells(rows[0])
  const body = rows.slice(2).map(cells)
  let html = '<table><thead><tr>' + head.map((c) => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>'
  for (const row of body) {
    html += '<tr>' + row.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>'
  }
  return html + '</tbody></table>'
}

function renderMarkdown(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  let out = ''
  let i = 0
  let inCode = false
  let listType = null

  const closeList = () => {
    if (listType) {
      out += `</${listType}>`
      listType = null
    }
  }

  while (i < lines.length) {
    const line = lines[i]

    if (/^```/.test(line)) {
      closeList()
      if (!inCode) {
        out += '<pre><code>'
        inCode = true
      } else {
        out += '</code></pre>'
        inCode = false
      }
      i++
      continue
    }
    if (inCode) {
      out += esc(line) + '\n'
      i++
      continue
    }
    if (/^\s*$/.test(line)) {
      closeList()
      i++
      continue
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      closeList()
      const level = Math.min(heading[1].length, 4)
      out += `<h${level}>${inline(heading[2])}</h${level}>`
      i++
      continue
    }
    if (/^---+\s*$/.test(line)) {
      closeList()
      out += '<hr>'
      i++
      continue
    }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      closeList()
      const rows = []
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
        rows.push(lines[i])
        i++
      }
      out += renderTable(rows)
      continue
    }
    const imgOnly = line.match(/^\s*!\[([^\]]*)\]\(([^)]+)\)\s*$/)
    if (imgOnly) {
      closeList()
      out += imageTag(imgOnly[2], imgOnly[1])
      i++
      continue
    }

    const ul = line.match(/^\s*[-*]\s+(.*)$/)
    const ol = line.match(/^\s*\d+\.\s+(.*)$/)
    if (ul || ol) {
      const type = ul ? 'ul' : 'ol'
      if (listType !== type) {
        closeList()
        out += `<${type}>`
        listType = type
      }
      out += `<li>${inline((ul || ol)[1])}</li>`
      i++
      continue
    }

    closeList()
    out += `<p>${inline(line)}</p>`
    i++
  }
  closeList()
  if (inCode) out += '</code></pre>'
  return out
}

const CSS = `
  @page { size: A4; margin: 18mm 16mm; }
  body { font-family: "Times New Roman", Times, serif; font-size: 12pt; line-height: 1.5;
         color: #000; text-align: justify; margin: 0; }
  h1 { font-size: 16pt; text-align: left; margin: 18pt 0 10pt; }
  h2 { font-size: 14pt; text-align: left; margin: 16pt 0 8pt; page-break-after: avoid; }
  h3 { font-size: 13pt; text-align: left; margin: 12pt 0 6pt; page-break-after: avoid; }
  h4 { font-size: 12pt; text-align: left; margin: 10pt 0 4pt; page-break-after: avoid; }
  p { margin: 0 0 8pt; }
  ul, ol { margin: 0 0 8pt 18pt; }
  code { font-family: Consolas, "Courier New", monospace; font-size: 10pt; }
  pre { font-family: Consolas, "Courier New", monospace; font-size: 9pt; line-height: 1.35;
        background: #f5f5f5; border: 1px solid #ddd; padding: 6pt 8pt; white-space: pre-wrap;
        page-break-inside: avoid; margin: 0 0 10pt; }
  table { width: 100%; border-collapse: collapse; font-size: 10pt; margin: 0 0 10pt;
          page-break-inside: avoid; }
  th, td { border: 1px solid #888; padding: 3pt 5pt; text-align: left; vertical-align: top; }
  th { background: #eee; font-weight: bold; }
  img { display: block; max-width: 100%; margin: 6pt auto 12pt; page-break-inside: avoid; }
  hr { border: 0; border-top: 1px solid #bbb; margin: 10pt 0; }
  a { color: #000; text-decoration: none; }
  .missing { color: #b00; font-style: italic; }
`

const chrome = CHROME_CANDIDATES.find((p) => fs.existsSync(p))
const profile = path.join(process.env.TEMP || process.env.TMPDIR || '.', 'noirbox-pdf-profile')

for (const name of REPORTS) {
  const mdPath = path.join(root, 'docs', `${name}.md`)
  if (!fs.existsSync(mdPath)) {
    console.log(`skip ${name}: markdown not found`)
    continue
  }
  const md = fs.readFileSync(mdPath, 'utf8')
  const body = renderMarkdown(md)
  const html = `<!doctype html><html><head><meta charset="utf-8">
<title>NOIRBOX - ${name}</title><style>${CSS}</style></head><body>${body}</body></html>`
  const htmlPath = path.join(root, 'docs', `${name}.html`)
  const pdfPath = path.join(root, 'docs', `${name}.pdf`)
  fs.writeFileSync(htmlPath, html)

  if (!chrome) {
    console.log(`${name}: no Chrome or Edge found, wrote ${name}.html only`)
    continue
  }
  execFileSync(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${profile}`,
      '--no-pdf-header-footer',
      `--print-to-pdf=${pdfPath}`,
      `file:///${htmlPath.replace(/\\/g, '/')}`,
    ],
    { stdio: 'ignore' },
  )
  const size = fs.statSync(pdfPath).size
  const figures = (html.match(/data:image\//g) || []).length
  console.log(`${name}.pdf  ${(size / 1024 / 1024).toFixed(2)} MB  figures=${figures}`)
}
