// Renders docs/NOIRBOX_Viva_Guide.md into an A4 PDF using headless Edge/Chrome.
//
//  * Portrait A4 everywhere.
//  * Diagrams wider than 100 characters are placed on their own landscape A4 page
//    (CSS named page) and scaled up, so no line is ever cut off or unreadable.
//  * Narrower code blocks are auto-sized to fill the portrait text width.
//
// Usage: node docs/build_pdf.mjs

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const mdPath = path.join(root, 'docs', 'NOIRBOX_Viva_Guide.md');
const htmlPath = path.join(root, 'docs', 'NOIRBOX_Viva_Guide.html');
const pdfPath = path.join(root, 'docs', 'NOIRBOX_Viva_Guide.pdf');

// Usable text width in points: A4 210 mm minus 12 mm margins each side.
const PORTRAIT_PT = 527;
const LANDSCAPE_PT = 758;   // 297 mm minus margins minus padding
const WIDE_LIMIT = 100;     // characters that no longer fit comfortably in portrait
const MAX_PORTRAIT_PT = 8.4;
const MAX_LANDSCAPE_PT = 10;
const MIN_PT = 5.5;

const md = fs.readFileSync(mdPath, 'utf8').replace(/\r\n/g, '\n');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function inline(text) {
  let t = esc(text);
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return t;
}

const isTableRow = (line) => /^\s*\|.*\|\s*$/.test(line);
const isTableRule = (line) => /^\s*\|[\s:|-]+\|\s*$/.test(line);
const isBlockStart = (line) =>
  /^(#{1,4}\s|```|>\s|\d+\.\s|-\s|---+\s*$)/.test(line) || isTableRow(line);

const lines = md.split('\n');
const headings = [];
const blocks = [];
let html = '';
let i = 0;

while (i < lines.length) {
  const line = lines[i];

  if (line.trim() === '') { i++; continue; }

  // ---- fenced code ------------------------------------------------------
  if (line.trim().startsWith('```')) {
    const lang = line.trim().slice(3).trim();
    const body = [];
    i++;
    while (i < lines.length && !lines[i].trim().startsWith('```')) { body.push(lines[i]); i++; }
    i++;

    const maxLen = body.reduce((m, l) => Math.max(m, [...l].length), 0) || 1;
    const wide = maxLen > WIDE_LIMIT;
    const width = wide ? LANDSCAPE_PT : PORTRAIT_PT;
    const cap = wide ? MAX_LANDSCAPE_PT : MAX_PORTRAIT_PT;
    const raw = (width - 16) / (maxLen * 0.6);
    const size = Math.max(MIN_PT, Math.min(cap, raw));
    blocks.push({ maxLen, size: Math.round(size * 100) / 100, wide, lang });

    const classes = [wide ? 'wide' : '', lang === 'bash' || lang === 'sql' ? 'cmd' : '']
      .filter(Boolean).join(' ');
    const cls = classes ? ` class="${classes}"` : '';
    html += `<pre${cls} style="font-size:${size.toFixed(2)}pt">${esc(body.join('\n'))}</pre>\n`;
    continue;
  }

  // ---- horizontal rule --------------------------------------------------
  if (/^---+\s*$/.test(line.trim())) { html += '<hr>\n'; i++; continue; }

  // ---- headings ---------------------------------------------------------
  const h = /^(#{1,4})\s+(.*)$/.exec(line);
  if (h) {
    const level = h[1].length;
    if (level === 2) headings.push(h[2]);
    html += `<h${level}>${inline(h[2])}</h${level}>\n`;
    i++;
    continue;
  }

  // ---- blockquote -------------------------------------------------------
  if (/^>\s?/.test(line)) {
    const parts = [];
    while (i < lines.length && /^>\s?/.test(lines[i])) {
      parts.push(inline(lines[i].replace(/^>\s?/, '')));
      i++;
    }
    html += `<blockquote>${parts.join('<br>')}</blockquote>\n`;
    continue;
  }

  // ---- table ------------------------------------------------------------
  if (isTableRow(line) && i + 1 < lines.length && isTableRule(lines[i + 1])) {
    const head = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));
    i += 2;
    const rows = [];
    while (i < lines.length && isTableRow(lines[i])) {
      rows.push(lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim())));
      i++;
    }
    html += '<table>\n<thead><tr>' + head.map((c) => `<th>${c}</th>`).join('') + '</tr></thead>\n<tbody>\n';
    for (const r of rows) html += '<tr>' + r.map((c) => `<td>${c}</td>`).join('') + '</tr>\n';
    html += '</tbody></table>\n';
    continue;
  }

  // ---- ordered list -----------------------------------------------------
  if (/^\d+\.\s+/.test(line)) {
    const items = [];
    while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
      items.push(inline(lines[i].replace(/^\d+\.\s+/, '')));
      i++;
      while (i < lines.length && /^\s{2,}\S/.test(lines[i])) {
        items[items.length - 1] += ' ' + inline(lines[i].trim());
        i++;
      }
    }
    html += '<ol>' + items.map((t) => `<li>${t}</li>`).join('') + '</ol>\n';
    continue;
  }

  // ---- bullet list ------------------------------------------------------
  if (/^-\s+/.test(line)) {
    const items = [];
    while (i < lines.length && /^-\s+/.test(lines[i])) {
      items.push(inline(lines[i].replace(/^-\s+/, '')));
      i++;
      while (i < lines.length && /^\s{2,}\S/.test(lines[i])) {
        items[items.length - 1] += ' ' + inline(lines[i].trim());
        i++;
      }
    }
    html += '<ul>' + items.map((t) => `<li>${t}</li>`).join('') + '</ul>\n';
    continue;
  }

  // ---- paragraph --------------------------------------------------------
  const para = [];
  while (i < lines.length && lines[i].trim() !== '' && !isBlockStart(lines[i])) {
    para.push(lines[i].trim());
    i++;
  }
  if (para.length === 0) { i++; continue; }
  html += `<p>${inline(para.join(' '))}</p>\n`;
}

const toc = headings
  .filter((t) => /^\d+\./.test(t))
  .map((t) => `<li>${inline(t)}</li>`)
  .join('');

const cover = `
<section class="cover">
  <div class="brand">NOIRBOX</div>
  <h1 class="cover-title">Movie Ticket Booking System</h1>
  <p class="cover-sub">Architecture, Flowcharts &amp; Viva Guide</p>
  <p class="cover-course">Programming in Java (25CSE0202)<br>Continuous Evaluation 3 &mdash; Project Milestone</p>
  <table class="meta">
    <tr><td>Project</td><td>NOIRBOX &mdash; cinema ticket booking (Java + JDBC + MySQL)</td></tr>
    <tr><td>Stack</td><td>Java 17, JDBC, MySQL 8, React 18</td></tr>
    <tr><td>Java code</td><td>25 classes in 8 packages</td></tr>
    <tr><td>Database</td><td>12 tables, 3 views, 3 triggers, 4 functions, 4 procedures</td></tr>
    <tr><td>Entry points</td><td><code>noirbox.Main</code> (console) and <code>noirbox.api.ApiMain</code> (HTTP API)</td></tr>
    <tr><td>Repository</td><td>github.com/g5-1468/Noirbox_proj</td></tr>
  </table>
  <table class="sign">
    <tr><td>Name</td><td class="line"></td><td>Roll No.</td><td class="line"></td></tr>
    <tr><td>Batch / Group</td><td class="line"></td><td>Date</td><td class="line"></td></tr>
  </table>
</section>
<section class="toc">
  <h2 class="toc-h">Contents</h2>
  <ol>${toc}</ol>
</section>`;

const css = `
@page { size: A4; margin: 12mm 12mm 14mm 12mm; }
@page land { size: A4 landscape; margin: 12mm; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: "Segoe UI", Calibri, Arial, sans-serif; font-size: 10pt; line-height: 1.45;
       color: #16181d; margin: 0; }
h1 { font-size: 19pt; margin: 0 0 4pt; }
h2 { font-size: 14pt; margin: 0 0 8pt; padding-bottom: 4pt; border-bottom: 1.6pt solid #b8860b;
     color: #0f1115; break-before: page; break-after: avoid; }
h2.toc-h { break-before: auto; }
h3 { font-size: 11.5pt; margin: 12pt 0 5pt; color: #2a2f38; break-after: avoid; }
p { margin: 0 0 7pt; text-align: justify; }
strong { color: #0b0d11; }
code { font-family: Consolas, "Courier New", monospace; font-size: .92em;
       background: #f1f2f5; border: .5pt solid #dcdde2; border-radius: 2pt; padding: 0 2pt; }
pre { font-family: Consolas, "Courier New", monospace; background: #fafafb;
      border: .7pt solid #d9dbe0; border-left: 2.5pt solid #b8860b; border-radius: 3pt;
      padding: 7pt 8pt; margin: 0 0 9pt; white-space: pre; overflow: hidden;
      line-height: 1.32; break-inside: avoid; }
pre.wide { page: land; break-before: page; break-after: page; }
pre.cmd { background: #f7f8fa; }
hr { border: 0; border-top: .5pt solid #e3e4e8; margin: 10pt 0; }
blockquote { margin: 0 0 9pt; padding: 7pt 10pt; background: #fbf7ec;
             border-left: 3pt solid #b8860b; font-size: 9.4pt; }
ul, ol { margin: 0 0 8pt; padding-left: 16pt; }
li { margin-bottom: 3pt; }
table { width: 100%; border-collapse: collapse; margin: 0 0 10pt; font-size: 8.6pt; }
th, td { border: .5pt solid #cfd2d8; padding: 3.5pt 4.5pt; text-align: left; vertical-align: top; }
th { background: #f0ece0; font-weight: 600; }
tr { break-inside: avoid; }
td code { font-size: .88em; }
section.cover { break-after: page; padding-top: 22mm; }
.brand { font-size: 26pt; letter-spacing: 6pt; font-weight: 300; border-bottom: 1.2pt solid #b8860b;
         padding-bottom: 6pt; margin-bottom: 16pt; }
.cover-title { font-size: 24pt; margin: 0 0 4pt; }
.cover-sub { font-size: 14pt; color: #4a4f59; margin: 0 0 20pt; }
.cover-course { font-size: 11pt; margin: 0 0 18pt; color: #2a2f38; }
table.meta { font-size: 9.4pt; margin-bottom: 22pt; }
table.meta td:first-child { width: 26mm; font-weight: 600; background: #f7f8fa; }
table.sign { font-size: 9.4pt; }
table.sign td { border: 0; padding: 10pt 4pt 2pt; }
table.sign td.line { border-bottom: .6pt solid #444; width: 52mm; }
section.toc { break-after: page; }
section.toc ol { font-size: 10pt; columns: 2; column-gap: 12mm; padding-left: 15pt; }
section.toc li { margin-bottom: 5pt; }
`;

const doc = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>NOIRBOX — Architecture &amp; Viva Guide</title>
<style>${css}</style></head><body>
${cover}
${html}
</body></html>`;

fs.writeFileSync(htmlPath, doc, 'utf8');

const wideBlocks = blocks.filter((b) => b.wide);
console.log(`code blocks: ${blocks.length} (landscape pages: ${wideBlocks.length})`);
console.log(`portrait block font: ${Math.min(...blocks.filter((b) => !b.wide).map((b) => b.size))}–${Math.max(...blocks.filter((b) => !b.wide).map((b) => b.size))}pt`);
for (const b of wideBlocks) console.log(`  wide block: ${b.maxLen} chars -> ${b.size}pt on landscape page`);
const tiny = blocks.filter((b) => b.size < 6);
console.log(`blocks under 6pt: ${tiny.length}`);

const candidates = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];
const browser = candidates.find((p) => fs.existsSync(p));
if (!browser) throw new Error('No Edge/Chrome found');

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'noirbox-pdf-'));
const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/');

try {
  execFileSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    '--no-first-run',
    `--user-data-dir=${profile}`,
    '--virtual-time-budget=5000',
    `--print-to-pdf=${pdfPath}`,
    fileUrl,
  ], { stdio: ['ignore', 'inherit', 'ignore'] });
} finally {
  fs.rmSync(profile, { recursive: true, force: true });
}

if (!fs.existsSync(pdfPath)) throw new Error('PDF was not produced');

const pdf = fs.readFileSync(pdfPath);
const text = pdf.toString('latin1');
const pages = (text.match(/\/Type\s*\/Page[^s]/g) || []).length;
const boxes = [...text.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)]
  .map((m) => `${Math.round(+m[1])}x${Math.round(+m[2])}`);
const landscape = boxes.filter((b) => b.startsWith('842')).length;

console.log(`PDF: ${pdfPath}`);
console.log(`pages: ${pages} (landscape: ${landscape}, portrait: ${pages - landscape})`);
console.log(`size: ${(pdf.length / 1024).toFixed(1)} KB`);
