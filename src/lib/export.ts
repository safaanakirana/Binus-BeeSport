/** eksporLaporan + booking proof downloads. Loaded on demand so the first page stays light. */
import type { Booking, User } from './types';
import { fmtDate, hh } from './date';
import type { Lang } from './i18n';

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM so Excel on Windows opens UTF-8 correctly
  const csv = '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  saveBlob(blob, filename);
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const BLUE: [number, number, number] = [10, 93, 168];
const ORANGE: [number, number, number] = [242, 140, 27];
const INK: [number, number, number] = [21, 32, 44];
const MUTED: [number, number, number] = [107, 120, 136];

async function header(title: string, subtitle: string) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  doc.setFillColor(...BLUE);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Bee', 16, 14);
  doc.setTextColor(...ORANGE);
  doc.text('Sport', 16 + doc.getTextWidth('Bee'), 14);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('BINUS University · Sport Facility Booking', 16, 21);
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(title, 16, 46);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  doc.text(subtitle, 16, 53);
  return doc;
}

export async function downloadProofPdf(b: Booking, user: User, facility: string, qrDataUrl: string, lang: Lang, labels: Record<string, string>) {
  const doc = await header(labels.title, `${labels.bookingId}: ${b.id}`);
  const rows: [string, string][] = [
    [labels.facility, facility],
    [labels.activity, labels.activityValue],
    [labels.date, fmtDate(b.date, lang, 'long')],
    [labels.time, `${hh(b.start)} – ${hh(b.end)} (${b.end - b.start} h)`],
    [labels.participants, String(b.participants)],
    [labels.bookedBy, `${user.name} · ${user.idNumber}`],
    [labels.status, labels.statusValue],
  ];
  let y = 68;
  doc.setFontSize(11);
  rows.forEach(([k, v]) => {
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'normal');
    doc.text(k, 16, y);
    doc.setTextColor(...INK);
    doc.setFont('helvetica', 'bold');
    doc.text(v, 70, y);
    y += 9;
  });
  doc.addImage(qrDataUrl, 'PNG', 145, 62, 48, 48);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MUTED);
  doc.text(labels.qrHint, 169, 116, { align: 'center', maxWidth: 52 });
  doc.setDrawColor(226, 232, 240);
  doc.line(16, y + 2, 194, y + 2);
  doc.text(labels.footer, 16, y + 10, { maxWidth: 178 });
  doc.save(`BeeSport-${b.id}.pdf`);
}

export async function downloadTablePdf(title: string, subtitle: string, head: string[], body: (string | number)[][], filename: string, summary?: [string, string][]) {
  const doc = await header(title, subtitle);
  const { default: autoTable } = await import('jspdf-autotable');
  let startY = 62;
  if (summary?.length) {
    const w = 178 / summary.length;
    summary.forEach(([k, v], i) => {
      const x = 16 + i * w;
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, 60, w - 4, 20, 2, 2);
      doc.setFontSize(8);
      doc.setTextColor(...MUTED);
      doc.setFont('helvetica', 'normal');
      doc.text(k, x + 4, 67);
      doc.setFontSize(13);
      doc.setTextColor(...INK);
      doc.setFont('helvetica', 'bold');
      doc.text(v, x + 4, 75);
    });
    startY = 88;
  }
  autoTable(doc, {
    startY,
    head: [head],
    body: body.map((r) => r.map(String)),
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.5, textColor: INK },
    headStyles: { fillColor: [238, 244, 251], textColor: [74, 88, 104], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 251, 253] },
    margin: { left: 16, right: 16 },
  });
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`BeeSport · ${new Date().toLocaleString('en-GB')} · ${i}/${pages}`, 16, 290);
  }
  doc.save(filename);
}

/** eksporLaporan: export a report table as PDF or as CSV that opens in Excel. */
export async function eksporLaporan(kind: 'pdf' | 'csv', title: string, subtitle: string, head: string[], body: (string | number)[][], filename: string, summary?: [string, string][]) {
  if (kind === 'csv') downloadCsv(filename.replace(/\.pdf$/, '.csv'), [head, ...body]);
  else await downloadTablePdf(title, subtitle, head, body, filename, summary);
}
