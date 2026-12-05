#!/usr/bin/env node
/**
 * Renders doc/report.md to doc/report.pdf with the machine's Chrome, so the
 * submission has a PDF beside the Markdown source without adding a markdown
 * dependency.
 *
 * The converter intentionally supports only the constructs this report uses:
 * headings, paragraphs, bullet/numbered lists, fenced code blocks, tables,
 * blockquotes and inline code/bold. Anything else is left as literal text.
 */
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const MARKDOWN = 'doc/report.md';
const PDF = 'doc/report.pdf';

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const inline = (text) =>
  escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

function render(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let index = 0;

  const flushParagraph = (buffer) => {
    if (buffer.length === 0) return;
    out.push(`<p>${inline(buffer.join(' '))}</p>`);
    buffer.length = 0;
  };

  const paragraph = [];
  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (trimmed === '') {
      flushParagraph(paragraph);
      index += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      flushParagraph(paragraph);
      const language = trimmed.slice(3).trim();
      const body = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        body.push(lines[index]);
        index += 1;
      }
      index += 1;
      out.push(
        `<pre class="code"${language ? ` data-language="${escapeHtml(language)}"` : ''}><code>${escapeHtml(body.join('\n'))}</code></pre>`,
      );
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushParagraph(paragraph);
      out.push('<hr />');
      index += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      flushParagraph(paragraph);
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (trimmed.startsWith('|')) {
      flushParagraph(paragraph);
      const rows = [];
      while (index < lines.length && lines[index].trim().startsWith('|')) {
        rows.push(lines[index].trim());
        index += 1;
      }
      const cells = (row) => row.replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
      const header = cells(rows[0]);
      const bodyRows = rows.slice(2).map(cells);
      out.push(
        [
          '<table>',
          `<thead><tr>${header.map((cell) => `<th>${inline(cell)}</th>`).join('')}</tr></thead>`,
          '<tbody>',
          ...bodyRows.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join('')}</tr>`),
          '</tbody>',
          '</table>',
        ].join('\n'),
      );
      continue;
    }

    if (trimmed.startsWith('>')) {
      flushParagraph(paragraph);
      const quoted = [];
      while (index < lines.length && lines[index].trim().startsWith('>')) {
        quoted.push(lines[index].trim().replace(/^>\s?/, ''));
        index += 1;
      }
      out.push(`<blockquote>${inline(quoted.join(' '))}</blockquote>`);
      continue;
    }

    const bullet = /^[-*]\s+(.*)$/.exec(trimmed);
    if (bullet) {
      flushParagraph(paragraph);
      const items = [];
      while (index < lines.length) {
        const match = /^[-*]\s+(.*)$/.exec(lines[index].trim());
        if (!match) break;
        items.push(match[1]);
        index += 1;
        // Continuation lines belong to the same item.
        while (index < lines.length && /^\s{2,}\S/.test(lines[index])) {
          items[items.length - 1] += ` ${lines[index].trim()}`;
          index += 1;
        }
      }
      out.push(`<ul>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`);
      continue;
    }

    const numbered = /^\d+\.\s+(.*)$/.exec(trimmed);
    if (numbered) {
      flushParagraph(paragraph);
      const items = [];
      while (index < lines.length) {
        const match = /^\d+\.\s+(.*)$/.exec(lines[index].trim());
        if (!match) break;
        items.push(match[1]);
        index += 1;
        while (index < lines.length && /^\s{2,}\S/.test(lines[index])) {
          items[items.length - 1] += ` ${lines[index].trim()}`;
          index += 1;
        }
      }
      out.push(`<ol>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</ol>`);
      continue;
    }

    paragraph.push(trimmed);
    index += 1;
  }
  flushParagraph(paragraph);
  return out.join('\n');
}

const css = `
  @page { size: A4; margin: 18mm 16mm; }
  body { font: 11pt/1.5 "Segoe UI", system-ui, sans-serif; color: #111827; }
  h1 { font-size: 20pt; margin: 0 0 12pt; }
  h2 { font-size: 14pt; margin: 18pt 0 6pt; border-bottom: 1px solid #d1d5db; padding-bottom: 2pt; }
  h3 { font-size: 12pt; margin: 12pt 0 4pt; }
  hr { border: 0; border-top: 1px solid #d1d5db; margin: 12pt 0; }
  p { margin: 0 0 8pt; }
  code { font-family: "Cascadia Mono", Consolas, monospace; font-size: 9.5pt; background: #f3f4f6; padding: 0 2pt; border-radius: 2pt; }
  pre.code { background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 3pt; padding: 6pt 8pt; overflow-wrap: anywhere; }
  pre.code code { background: none; font-size: 9pt; }
  table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; font-size: 9pt; }
  th, td { border: 1px solid #d1d5db; padding: 3pt 5pt; text-align: left; vertical-align: top; }
  th { background: #f3f4f6; }
  blockquote { margin: 0 0 10pt; padding: 6pt 10pt; background: #f9fafb; border-left: 3px solid #9ca3af; }
  ul, ol { margin: 0 0 10pt 16pt; padding: 0; }
  li { margin-bottom: 3pt; }
  h2, h3, pre, table { break-inside: avoid; }
`;

const markdown = readFileSync(MARKDOWN, 'utf8');
const title = (/^#\s+(.*)$/m.exec(markdown)?.[1] ?? 'PixelCraft Compiler Studio').trim();
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${css}</style></head><body>${render(markdown)}</body></html>`;
const keepHtml = process.argv.includes('--keep-html');
writeFileSync(keepHtml ? 'doc/report.preview.html' : 'doc/report.html.tmp', html);

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
await page.setContent(html, { waitUntil: 'load' });
await page.pdf({ path: PDF, format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="font-size:8pt;color:#6b7280;width:100%;text-align:center">PixelCraft Compiler Studio — page <span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
await browser.close();

const { unlinkSync } = await import('node:fs');
if (!keepHtml) unlinkSync('doc/report.html.tmp');
const size = statSync(PDF).size;
if (size < 20_000) {
  console.error(`error: ${PDF} is only ${size} bytes; the render probably failed.`);
  process.exit(1);
}
console.log(`wrote ${PDF} (${(size / 1024).toFixed(0)} kB)`);
