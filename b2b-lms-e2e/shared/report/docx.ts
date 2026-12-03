import fs from 'fs';
import path from 'path';
import { Finding, ScreenResult, suggestion } from './probe';

export interface ReportData {
  module: string;
  site: string;
  createdAt: string; // ISO
  institution?: string;
  screens: ScreenResult[];
}

const ROOT = path.join(process.cwd(), 'reports');

/** Folder for a new report: reports/<YYYY-MM-DD>/<module>_<HH-mm>/ */
export function newReportDir(module: string, now = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  const dir = path.join(ROOT, day, `${module}_${p(now.getHours())}-${p(now.getMinutes())}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** The most recent earlier report data of the module (for "before / now" comparison). */
export function previousReport(module: string, exceptDir: string): ReportData | undefined {
  if (!fs.existsSync(ROOT)) return undefined;
  const candidates: string[] = [];
  for (const day of fs.readdirSync(ROOT)) {
    const dayDir = path.join(ROOT, day);
    if (!fs.statSync(dayDir).isDirectory()) continue;
    for (const r of fs.readdirSync(dayDir)) {
      const full = path.join(dayDir, r);
      if (r.startsWith(`${module}_`) && full !== exceptDir && fs.existsSync(path.join(full, 'data.json'))) candidates.push(full);
    }
  }
  candidates.sort((a, b) => fs.statSync(path.join(b, 'data.json')).mtimeMs - fs.statSync(path.join(a, 'data.json')).mtimeMs);
  return candidates[0] ? JSON.parse(fs.readFileSync(path.join(candidates[0], 'data.json'), 'utf8')) : undefined;
}

const key = (f: Finding) => `${f.screen}|${f.field}|${f.probe}`;
const describe = (f: Finding) =>
  f.outcome === 'message' ? `Message: "${f.message}"` : f.outcome === 'restricted' ? `Input restricted (kept "${f.kept}")` : f.outcome === 'not typeable' ? 'Field cannot be typed into' : 'Accepted, no message';

/** PNG size from its header, scaled to fit `maxW` pixels. */
function imageSize(file: string, maxW: number) {
  const b = fs.readFileSync(file);
  const w = b.readUInt32BE(16);
  const h = b.readUInt32BE(20);
  const s = Math.min(1, maxW / w);
  return { width: Math.round(w * s), height: Math.round(h * s), data: b };
}

/** Writes data.json and the Word file. Returns the .docx path. */
export async function writeReport(dir: string, data: ReportData, withSuggestions: boolean): Promise<string> {
  // docx is an ES module: load it with a dynamic import (works from this CommonJS project).
  const { BorderStyle, Document, HeadingLevel, ImageRun, Packer, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType } = await import('docx');
  function image(dir: string, rel: string | undefined, maxW: number) {
    if (!rel || !fs.existsSync(path.join(dir, rel))) return undefined;
    const { width, height, data } = imageSize(path.join(dir, rel), maxW);
    return new Paragraph({ children: [new ImageRun({ type: 'png', data, transformation: { width, height } })] });
  }
  
  const cell = (text: string, opts: { bold?: boolean; fill?: string; color?: string } = {}) =>
    new TableCell({
      shading: opts.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.fill } : undefined,
      children: [new Paragraph({ children: [new TextRun({ text, bold: opts.bold, size: 18, color: opts.color })] })],
    });
  
  
  fs.writeFileSync(path.join(dir, 'data.json'), JSON.stringify(data, null, 2));
  const prev = previousReport(data.module, dir);
  const before = new Map((prev?.screens ?? []).flatMap((s) => s.findings).map((f) => [key(f), f]));

  const all = data.screens.flatMap((s) => s.findings);
  const issues = all.filter((f) => !f.ok);
  const changed = all.filter((f) => before.has(key(f)) && describe(before.get(key(f))!) !== describe(f));
  const fields = new Set(all.map((f) => `${f.screen}|${f.field}`)).size;
  const date = new Date(data.createdAt);

  const body: Array<InstanceType<typeof Paragraph> | InstanceType<typeof Table>> = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(`${data.module} module – Field Validation Report`)] }),
    new Paragraph({ children: [new TextRun({ text: `Website: ${data.site}    Date: ${date.toLocaleString('en-GB')}`, size: 20 })] }),
    data.institution ? new Paragraph({ children: [new TextRun({ text: `Record used: ${data.institution}`, size: 20 })] }) : new Paragraph(''),
    new Paragraph({ children: [new TextRun({ text: prev ? `Compared with the previous report of ${new Date(prev.createdAt).toLocaleString('en-GB')}.` : 'First report for this module (nothing to compare with).', size: 20, italics: true })] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Summary')] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ children: [cell('Screens', { bold: true, fill: 'E7ECF7' }), cell(String(data.screens.length))] }),
        new TableRow({ children: [cell('Fields checked', { bold: true, fill: 'E7ECF7' }), cell(String(fields))] }),
        new TableRow({ children: [cell('Checks run', { bold: true, fill: 'E7ECF7' }), cell(String(all.length))] }),
        new TableRow({ children: [cell('Missing validations', { bold: true, fill: 'E7ECF7' }), cell(String(issues.length), { color: issues.length ? 'C00000' : '2E7D32', bold: true })] }),
        new TableRow({ children: [cell('Changed since last report', { bold: true, fill: 'E7ECF7' }), cell(prev ? String(changed.length) : '-')] }),
      ],
    }),
    new Paragraph({ children: [new TextRun({ text: 'How to read: each field was left empty or given wrong values (letters in numbers, digits in names, special characters, very long text, wrong email/phone formats). "OK" means the website showed a message or blocked the input; "MISSING" means it accepted the value silently. Nothing was saved.', size: 18, italics: true })] }),
  ];

  if (changed.length) {
    body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Changes since the last report')] }));
    body.push(new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ tableHeader: true, children: ['Screen', 'Field', 'Check', 'Before', 'Now'].map((h) => cell(h, { bold: true, fill: 'D9E2F3' })) }),
        ...changed.map((f) => new TableRow({ children: [cell(f.screen), cell(f.field), cell(f.probe), cell(describe(before.get(key(f))!)), cell(describe(f), { color: f.ok ? '2E7D32' : 'C00000' })] })),
      ],
    }));
  }

  for (const s of data.screens) {
    body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun(`Screen: ${s.screen}`)] }));
    if (s.note) body.push(new Paragraph({ children: [new TextRun({ text: s.note, italics: true, size: 18 })] }));
    const full = image(dir, s.shot, 600);
    if (full) body.push(new Paragraph({ children: [new TextRun({ text: 'Screen with all fields empty (required messages):', size: 18, bold: true })] }), full);

    const byField = new Map<string, Finding[]>();
    for (const f of s.findings) byField.set(f.field, [...(byField.get(f.field) ?? []), f]);
    for (const [field, list] of byField) {
      const first = list[0];
      body.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(`${field}${first.required ? ' *' : ''}`), new TextRun({ text: `   (${first.kind}${first.required ? ', required' : ''})`, size: 18, color: '666666' })] }));
      const headers = ['Check', 'Value entered', 'Website result', 'Status', ...(prev ? ['Previously'] : []), ...(withSuggestions ? ['Suggestion'] : [])];
      body.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: { top: { style: BorderStyle.SINGLE, size: 1, color: 'BBBBBB' }, bottom: { style: BorderStyle.SINGLE, size: 1, color: 'BBBBBB' }, left: { style: BorderStyle.SINGLE, size: 1, color: 'BBBBBB' }, right: { style: BorderStyle.SINGLE, size: 1, color: 'BBBBBB' }, insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' }, insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' } },
        rows: [
          new TableRow({ tableHeader: true, children: headers.map((h) => cell(h, { bold: true, fill: 'D9E2F3' })) }),
          ...list.map((f) => {
            const old = before.get(key(f));
            const prevText = !prev ? [] : [old ? (describe(old) === describe(f) ? 'Same' : describe(old)) : 'New check'];
            return new TableRow({
              children: [
                cell(f.probe),
                cell(f.input === '' ? '(empty)' : f.input),
                cell(describe(f)),
                cell(f.ok ? 'OK' : 'MISSING', { bold: true, color: f.ok ? '2E7D32' : 'C00000' }),
                ...prevText.map((t) => cell(t, { color: t !== 'Same' && t !== 'New check' ? 'B45F06' : undefined })),
                ...(withSuggestions ? [cell(suggestion(f))] : []),
              ],
            });
          }),
        ],
      }));
      const pic = image(dir, list.find((f) => f.shot)?.shot, 420);
      if (pic) body.push(pic);
    }
  }

  const doc = new Document({
    creator: 'B2B LMS E2E',
    title: `${data.module} validation report`,
    styles: { default: { document: { run: { font: 'Calibri', size: 20 } } } },
    sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } }, children: body }],
  });
  const p = (n: number) => String(n).padStart(2, '0');
  const file = path.join(dir, `${data.module}_Validation_Report_${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}_${p(date.getHours())}-${p(date.getMinutes())}.docx`);
  fs.writeFileSync(file, await Packer.toBuffer(doc));
  return file;
}

