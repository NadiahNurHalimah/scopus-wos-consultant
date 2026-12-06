/**
 * backend/src/services/invoiceService.js
 * Generator Invoice / Kuitansi Pembayaran PDF on-the-fly (FR-PAY-04).
 *
 * Menggunakan `pdfkit` apabila tersedia di node_modules; dilengkapi fallback
 * generator PDF 1.4 standar (tanpa dependensi tambahan) agar tetap menghasilkan
 * dokumen PDF valid di lingkungan offline.
 */

let PDFDocument = null;
try {
  PDFDocument = require('pdfkit');
} catch {
  PDFDocument = null;
}

const STATUS_LABELS = {
  pending: 'Menunggu Pembayaran / Verifikasi',
  paid: 'LUNAS (Terverifikasi)',
  rejected: 'Ditolak',
};

function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Number(amount) || 0)}`;
}

function formatDateID(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function asciiSafe(str) {
  return String(str || '-')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, (ch) => {
      if (ch === '–' || ch === '—') return '-';
      if (ch === '“' || ch === '”') return '"';
      if (ch === '‘' || ch === '’') return "'";
      return ' ';
    })
    .trim();
}

function escapePdfText(str) {
  return asciiSafe(str).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapLines(text, maxChars = 72) {
  const words = asciiSafe(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['-'];
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current);
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Fallback generator PDF 1.4 standar (A4: 595 x 842 pt) menggunakan font Type1
 * bawaan PDF (Helvetica & Helvetica-Bold) dengan header Scientia Advantage.
 */
function buildFallbackInvoicePdf(inv) {
  const cmds = [];
  const addText = (x, y, size, text, bold = false, rgb = [0.059, 0.165, 0.29]) => {
    cmds.push(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg`);
    cmds.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET`);
  };
  const addRect = (x, y, w, h, rgb) => {
    cmds.push(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg`);
    cmds.push(`${x} ${y} ${w} ${h} re f`);
  };
  const addLine = (x1, y1, x2, y2, rgb = [0.85, 0.88, 0.91]) => {
    cmds.push(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG 0.8 w`);
    cmds.push(`${x1} ${y1} m ${x2} ${y2} l S`);
  };

  // Header Navy Band
  addRect(0, 742, 595, 100, [0.059, 0.165, 0.29]);
  addRect(0, 738, 595, 4, [0.071, 0.655, 0.616]); // Teal accent strip
  addText(50, 796, 20, 'SCIENTIA ADVANTAGE', true, [1, 1, 1]);
  addText(50, 775, 10, 'Scientific Publication Consultancy - Scopus & Web of Science', false, [0.89, 0.96, 0.95]);
  addText(50, 758, 9, 'scopus-wos-consultant.com | info@scopus-wos-consultant.com', false, [0.8, 0.87, 0.93]);

  const docTitle = inv.status === 'paid' ? 'KUITANSI PEMBAYARAN' : 'INVOICE PEMBAYARAN';
  addText(365, 796, 14, docTitle, true, [0.878, 0.663, 0.184]);
  addText(365, 776, 10, `No: ${inv.invoice_no}`, true, [1, 1, 1]);
  addText(365, 760, 9, `Tanggal: ${inv.issued_date}`, false, [0.89, 0.96, 0.95]);

  // Info Transaksi & Klien
  let y = 702;
  addText(50, y, 11, 'INFORMASI TRANSAKSI & KLIEN', true, [0.043, 0.431, 0.408]);
  y -= 10;
  addLine(50, y, 545, y);
  y -= 20;

  const metaRows = [
    ['Kode Transaksi', inv.invoice_no],
    ['Kode Konsultasi', inv.consultation_code],
    ['ID Paper Publik', inv.tracking_code || '-'],
    ['Nama Klien', inv.client_name],
    ['Email Klien', inv.client_email],
    ['Institusi', inv.client_institution || '-'],
    ['Status Pembayaran', inv.status_label],
    ['Tanggal Verifikasi', inv.verified_date],
  ];

  for (const [label, val] of metaRows) {
    addText(50, y, 10, label, false, [0.35, 0.42, 0.5]);
    addText(195, y, 10, `: ${val}`, label === 'Status Pembayaran', [0.059, 0.165, 0.29]);
    y -= 18;
  }

  // Rincian Layanan & Nominal
  y -= 14;
  addText(50, y, 11, 'RINCIAN LAYANAN & PEMBAYARAN', true, [0.043, 0.431, 0.408]);
  y -= 10;
  addRect(50, y - 22, 495, 22, [0.059, 0.165, 0.29]);
  addText(60, y - 15, 10, 'Deskripsi', true, [1, 1, 1]);
  addText(415, y - 15, 10, 'Nominal (IDR)', true, [1, 1, 1]);
  y -= 38;

  // Baris Layanan
  addText(60, y, 10, inv.service_name, true);
  addText(415, y, 10, formatRupiah(inv.base_amount), false);
  y -= 15;
  for (const line of wrapLines(`Judul Naskah: ${inv.manuscript_title}`, 58).slice(0, 2)) {
    addText(60, y, 9, line, false, [0.35, 0.42, 0.5]);
    y -= 13;
  }

  y -= 6;
  addLine(50, y, 545, y);
  y -= 18;

  // Kode Unik
  addText(60, y, 10, 'Kode Unik Identifikasi Transfer', false, [0.35, 0.42, 0.5]);
  addText(415, y, 10, formatRupiah(inv.unique_code), false);
  y -= 14;
  addLine(50, y, 545, y);
  y -= 26;

  // Total Box
  addRect(50, y - 8, 495, 30, [0.89, 0.96, 0.95]);
  addText(60, y + 3, 12, 'TOTAL TRANSFER', true, [0.059, 0.165, 0.29]);
  addText(415, y + 3, 12, formatRupiah(inv.total_amount), true, [0.043, 0.431, 0.408]);
  y -= 38;

  if (inv.bank_info && inv.bank_info.account_number) {
    addText(50, y, 10, 'REKENING TRANSFER RESMI:', true, [0.059, 0.165, 0.29]);
    y -= 16;
    addText(
      50,
      y,
      10,
      `${inv.bank_info.bank} - ${inv.bank_info.account_number} a.n. ${inv.bank_info.account_name}`,
      false,
      [0.2, 0.27, 0.35]
    );
    y -= 22;
  }

  if (inv.verified_by_name) {
    addText(50, y, 9, `Diverifikasi oleh: ${inv.verified_by_name}`, false, [0.35, 0.42, 0.5]);
    y -= 16;
  }

  // Footer
  addLine(50, 78, 545, 78);
  addText(
    50,
    62,
    8.5,
    'Dokumen ini diterbitkan secara elektronik oleh sistem Scientia Advantage dan sah tanpa tanda tangan basah.',
    false,
    [0.4, 0.47, 0.55]
  );

  const streamContent = cmds.join('\n') + '\n';
  const streamLen = Buffer.byteLength(streamContent, 'utf8');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamContent}endstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

/**
 * Menghasilkan & mengalirkan Invoice/Kuitansi PDF langsung ke Express response.
 */
function streamInvoicePdf(res, paymentRecord, bankInfo = null) {
  const baseAmount = Number(paymentRecord.base_amount) || 0;
  const uniqueCode = Number(paymentRecord.unique_code) || 0;
  const totalAmount = Number(paymentRecord.amount) || baseAmount + uniqueCode;
  const invoiceNo = `INV-${paymentRecord.consultation_code || paymentRecord.id || 'SA'}-${String(
    paymentRecord.id || 0
  ).padStart(3, '0')}`;

  const inv = {
    invoice_no: invoiceNo,
    consultation_code: paymentRecord.consultation_code || `CONS-${paymentRecord.consultation_id}`,
    tracking_code: paymentRecord.tracking_code || '-',
    client_name: paymentRecord.client_name || '-',
    client_email: paymentRecord.client_email || '-',
    client_institution: paymentRecord.client_institution || '-',
    service_name: paymentRecord.service_name_id || paymentRecord.service_name_en || 'Layanan Konsultasi',
    manuscript_title: paymentRecord.manuscript_title || '-',
    base_amount: baseAmount,
    unique_code: uniqueCode,
    total_amount: totalAmount,
    status: paymentRecord.status || 'pending',
    status_label: STATUS_LABELS[paymentRecord.status] || paymentRecord.status,
    issued_date: formatDateID(paymentRecord.created_at),
    verified_date: paymentRecord.status === 'paid' ? formatDateID(paymentRecord.updated_at) : '-',
    verified_by_name: paymentRecord.verified_by_name || null,
    bank_info: bankInfo,
  };

  const safeFilename = `invoice_${String(inv.consultation_code).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);

  // Gunakan PDFKit apabila terpasang di node_modules
  if (PDFDocument) {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    doc.pipe(res);

    // Header Navy + Teal accent
    doc.rect(0, 0, doc.page.width, 104).fill('#0F2A4A');
    doc.rect(0, 104, doc.page.width, 4).fill('#12A79D');

    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(20).text('SCIENTIA ADVANTAGE', 50, 28);
    doc
      .fillColor('#E3F5F3')
      .font('Helvetica')
      .fontSize(10)
      .text('Scientific Publication Consultancy — Scopus & Web of Science', 50, 54);
    doc
      .fillColor('#CBD5E1')
      .fontSize(9)
      .text('scopus-wos-consultant.com | info@scopus-wos-consultant.com', 50, 70);

    const docTitle = inv.status === 'paid' ? 'KUITANSI PEMBAYARAN' : 'INVOICE PEMBAYARAN';
    doc.fillColor('#E0A92F').font('Helvetica-Bold').fontSize(13).text(docTitle, 350, 30, { align: 'right', width: 195 });
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10).text(`No: ${inv.invoice_no}`, 350, 52, { align: 'right', width: 195 });
    doc.fillColor('#E3F5F3').font('Helvetica').fontSize(9).text(`Tanggal: ${inv.issued_date}`, 350, 68, { align: 'right', width: 195 });

    // Info Transaksi & Klien
    let y = 132;
    doc.fillColor('#0B6E68').font('Helvetica-Bold').fontSize(11).text('INFORMASI TRANSAKSI & KLIEN', 50, y);
    y += 18;
    doc.moveTo(50, y).lineTo(545, y).strokeColor('#CBD5E1').lineWidth(0.8).stroke();
    y += 12;

    const rows = [
      ['Kode Transaksi', inv.invoice_no],
      ['Kode Konsultasi', inv.consultation_code],
      ['ID Paper Publik', inv.tracking_code],
      ['Nama Klien', inv.client_name],
      ['Email Klien', inv.client_email],
      ['Institusi', inv.client_institution],
      ['Status Pembayaran', inv.status_label],
      ['Tanggal Verifikasi', inv.verified_date],
    ];

    rows.forEach(([label, val]) => {
      doc.fillColor('#475569').font('Helvetica').fontSize(10).text(label, 50, y, { width: 140 });
      doc
        .fillColor(label === 'Status Pembayaran' && inv.status === 'paid' ? '#0B6E68' : '#0F2A4A')
        .font(label === 'Status Pembayaran' ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(10)
        .text(`: ${val}`, 195, y, { width: 350 });
      y += 18;
    });

    // Rincian Pembayaran
    y += 14;
    doc.fillColor('#0B6E68').font('Helvetica-Bold').fontSize(11).text('RINCIAN LAYANAN & PEMBAYARAN', 50, y);
    y += 18;

    doc.rect(50, y, 495, 24).fill('#0F2A4A');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10).text('Deskripsi', 60, y + 7);
    doc.text('Nominal (IDR)', 395, y + 7, { align: 'right', width: 140 });
    y += 34;

    doc.fillColor('#0F2A4A').font('Helvetica-Bold').fontSize(10).text(inv.service_name, 60, y, { width: 320 });
    doc.font('Helvetica').text(formatRupiah(inv.base_amount), 395, y, { align: 'right', width: 140 });
    y += 16;
    doc
      .fillColor('#475569')
      .fontSize(9)
      .text(`Judul Naskah: ${inv.manuscript_title}`, 60, y, { width: 330 });
    y = doc.y + 12;

    doc.moveTo(50, y).lineTo(545, y).strokeColor('#E2E8F0').lineWidth(0.8).stroke();
    y += 12;

    doc.fillColor('#475569').font('Helvetica').fontSize(10).text('Kode Unik Identifikasi Transfer', 60, y);
    doc.fillColor('#0F2A4A').text(formatRupiah(inv.unique_code), 395, y, { align: 'right', width: 140 });
    y += 22;

    doc.rect(50, y, 495, 32).fill('#E3F5F3');
    doc.fillColor('#0F2A4A').font('Helvetica-Bold').fontSize(12).text('TOTAL TRANSFER', 60, y + 9);
    doc
      .fillColor('#0B6E68')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(formatRupiah(inv.total_amount), 380, y + 9, { align: 'right', width: 155 });
    y += 48;

    if (inv.bank_info && inv.bank_info.account_number) {
      doc.fillColor('#0F2A4A').font('Helvetica-Bold').fontSize(10).text('REKENING TRANSFER RESMI:', 50, y);
      y += 15;
      doc
        .fillColor('#334155')
        .font('Helvetica')
        .fontSize(10)
        .text(`${inv.bank_info.bank} — ${inv.bank_info.account_number} a.n. ${inv.bank_info.account_name}`, 50, y);
      y += 22;
    }

    if (inv.verified_by_name) {
      doc.fillColor('#475569').font('Helvetica').fontSize(9).text(`Diverifikasi oleh: ${inv.verified_by_name}`, 50, y);
    }

    doc.moveTo(50, 760).lineTo(545, 760).strokeColor('#CBD5E1').lineWidth(0.8).stroke();
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        'Dokumen ini diterbitkan secara elektronik oleh sistem Scientia Advantage dan sah tanpa tanda tangan basah.',
        50,
        770,
        { align: 'center', width: 495 }
      );

    doc.end();
    return;
  }

  // Fallback PDF 1.4 valid bila pdfkit belum terpasang
  const buf = buildFallbackInvoicePdf(inv);
  res.setHeader('Content-Length', buf.length);
  res.send(buf);
}

module.exports = {
  streamInvoicePdf,
  buildFallbackInvoicePdf,
};

