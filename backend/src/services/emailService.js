const nodemailer = require('nodemailer');

function createTransporter() {
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      // Verifikasi sertifikat TLS aktif secara bawaan. Set SMTP_TLS_REJECT_UNAUTHORIZED=false
      // hanya jika server SMTP memakai sertifikat self-signed / tidak cocok dengan nama host.
      tls: {
        rejectUnauthorized: process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== 'false',
      },
    });
  }
  return null;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendResetCodeEmail(email, code) {
  const transporter = createTransporter();
  const subject = `${code} adalah Kode Verifikasi Reset Password Scientia Advantage`;
  const text = `Halo,\n\nKami menerima permintaan untuk mereset kata sandi akun Scientia Advantage Anda.\n\nKode verifikasi Anda adalah: ${code}\n\nKode ini berlaku selama 15 menit. Jika Anda tidak merasa melakukan permintaan ini, abaikan email ini.\n\nSalam,\nTim Scientia Advantage`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0F2A4A; text-align: center;">Scientia Advantage</h2>
      <p>Halo,</p>
      <p>Kami menerima permintaan untuk mereset kata sandi akun Scientia Advantage Anda.</p>
      <div style="text-align: center; margin: 30px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0F2A4A; background: #FBF3DC; padding: 12px 24px; border-radius: 8px; border: 1px dashed #E0A92F;">${escapeHtml(code)}</span>
      </div>
      <p style="color: #475569; font-size: 14px;">Kode verifikasi ini berlaku selama <strong>15 menit</strong>. Jangan bagikan kode ini kepada siapa pun.</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="color: #64748b; font-size: 12px;">Jika Anda tidak merasa melakukan permintaan ini, abaikan email ini.</p>
    </div>
  `;

  if (!transporter) {
    // Mode pengembangan / belum konfigurasi SMTP: cetak ke terminal
    console.log('\n======================================================');
    console.log(`[EMAIL SIMULASI] Kepada: ${email}`);
    console.log(`[KODE RESET PASSWORD]: ${code}`);
    console.log('======================================================\n');
    return { simulated: true, code };
  }

  return await transporter.sendMail({
    from: process.env.EMAIL_FROM || `"Scientia Advantage" <${process.env.SMTP_USER}>`,
    to: email,
    subject,
    text,
    html,
  });
}

async function sendNewLeadEmail(lead) {
  const transporter = createTransporter();
  const adminEmail = process.env.ADMIN_EMAIL || process.env.SMTP_USER || 'info@scopus-wos-consultant.com';
  const typeLabels = {
    individual_diagnosis: 'Diagnosa Naskah Individu',
    institution_mou: 'Kerjasama Institusi / MoU',
    contact_message: 'Pesan Kontak',
  };
  const typeLabel = typeLabels[lead.lead_type] || lead.lead_type;

  const subject = `[Prospek Baru ${lead.lead_code}] ${typeLabel} – ${lead.full_name}`;
  const text = [
    `Prospek Baru Scientia Advantage (${lead.lead_code})`,
    `Jenis: ${typeLabel}`,
    `Nama: ${lead.full_name}`,
    `Email: ${lead.email}`,
    `WhatsApp: ${lead.whatsapp}`,
    lead.affiliation ? `Institusi: ${lead.affiliation}` : null,
    lead.subject_area ? `Bidang Ilmu: ${lead.subject_area}` : null,
    lead.target_index ? `Target Indeks: ${lead.target_index}` : null,
    lead.draft_condition ? `Kondisi Draf: ${lead.draft_condition}` : null,
    lead.participant_estimate ? `Estimasi Peserta: ${lead.participant_estimate}` : null,
    lead.notes ? `Catatan: ${lead.notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
      <h2 style="color: #0F2A4A; margin-top: 0;">Prospek Baru – ${escapeHtml(lead.lead_code)}</h2>
      <p style="color: #0B6E68; font-weight: bold;">${escapeHtml(typeLabel)}</p>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #0F2A4A;">
        <tr><td style="padding: 6px 0; color: #475569; width: 150px;">Nama</td><td style="padding: 6px 0; font-weight: bold;">${escapeHtml(lead.full_name)}</td></tr>
        <tr><td style="padding: 6px 0; color: #475569;">Email</td><td style="padding: 6px 0;">${escapeHtml(lead.email)}</td></tr>
        <tr><td style="padding: 6px 0; color: #475569;">WhatsApp</td><td style="padding: 6px 0;">${escapeHtml(lead.whatsapp)}</td></tr>
        ${lead.affiliation ? `<tr><td style="padding: 6px 0; color: #475569;">Institusi</td><td style="padding: 6px 0;">${escapeHtml(lead.affiliation)}</td></tr>` : ''}
        ${lead.subject_area ? `<tr><td style="padding: 6px 0; color: #475569;">Bidang Ilmu</td><td style="padding: 6px 0;">${escapeHtml(lead.subject_area)}</td></tr>` : ''}
        ${lead.target_index ? `<tr><td style="padding: 6px 0; color: #475569;">Target Indeks</td><td style="padding: 6px 0;">${escapeHtml(lead.target_index)}</td></tr>` : ''}
        ${lead.draft_condition ? `<tr><td style="padding: 6px 0; color: #475569;">Kondisi Draf</td><td style="padding: 6px 0;">${escapeHtml(lead.draft_condition)}</td></tr>` : ''}
        ${lead.participant_estimate ? `<tr><td style="padding: 6px 0; color: #475569;">Estimasi Peserta</td><td style="padding: 6px 0;">${escapeHtml(lead.participant_estimate)}</td></tr>` : ''}
      </table>
      ${lead.notes ? `<div style="margin-top: 14px; padding: 12px; background: #FAF8F1; border-radius: 8px; font-size: 13px; color: #0F2A4A;"><strong>Catatan:</strong><br/>${escapeHtml(lead.notes)}</div>` : ''}
    </div>
  `;

  if (!transporter) {
    console.log('\n======================================================');
    console.log(`[EMAIL SIMULASI LEAD] Kepada Admin: ${adminEmail}`);
    console.log(text);
    console.log('======================================================\n');
    return { simulated: true };
  }

  return await transporter.sendMail({
    from: process.env.EMAIL_FROM || `"Scientia Advantage" <${process.env.SMTP_USER}>`,
    to: adminEmail,
    subject,
    text,
    html,
  });
}

// ─── Notifikasi Otomatis (FR-NTF-01) — NON-BLOCKING ──────────────────────────
// Semua fungsi notify* TIDAK pernah melempar error dan TIDAK perlu di-await: kegagalan SMTP
// hanya dicatat di log sehingga respons API tidak pernah gagal karena email.
// Bila SMTP belum dikonfigurasi, isi email dicetak ke terminal sebagai simulasi.

const STATUS_LABELS_ID = {
  submitted: 'Diajukan',
  awaiting_payment: 'Menunggu Pembayaran',
  in_review: 'Ditinjau',
  in_progress: 'Berjalan',
  revision: 'Revisi',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

function appUrl() {
  const raw =
    process.env.APP_URL ||
    process.env.FRONTEND_URL ||
    String(process.env.CORS_ORIGIN || 'http://localhost:5173').split(',')[0];
  return String(raw).trim().replace(/\/+$/, '');
}

function adminRecipient() {
  return process.env.ADMIN_EMAIL || process.env.SMTP_USER || 'info@scopus-wos-consultant.com';
}

function oneLine(str) {
  return String(str || '').replace(/[\r\n]+/g, ' ').trim();
}

function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Number(amount) || 0)}`;
}

/** Kirim satu email (atau simulasi). Boleh melempar error — dibungkus oleh notify(). */
async function deliver({ to, subject, text, html, label }) {
  if (!to) return { skipped: true };
  const transporter = createTransporter();

  if (!transporter) {
    console.log('\n======================================================');
    console.log(`[EMAIL SIMULASI ${label || ''}] Kepada: ${to}`);
    console.log(`Subjek: ${subject}`);
    console.log(text);
    console.log('======================================================\n');
    return { simulated: true };
  }

  return transporter.sendMail({
    from: process.env.EMAIL_FROM || `"Scientia Advantage" <${process.env.SMTP_USER}>`,
    to,
    subject: oneLine(subject),
    text,
    html,
  });
}

/** Jalankan pengiriman di latar belakang; semua error hanya dicatat. */
function notify(label, factory) {
  Promise.resolve()
    .then(factory)
    .catch((err) => {
      console.error(`[EMAIL GAGAL] ${label}:`, err && err.message ? err.message : err);
    });
}

function emailLayout({ heading, intro, rows = [], note, ctaLabel, ctaUrl }) {
  const rowsHtml = rows
    .filter((r) => r && r.value !== undefined && r.value !== null && r.value !== '')
    .map(
      (r) =>
        `<tr><td style="padding:6px 0;color:#475569;width:160px;vertical-align:top;">${escapeHtml(r.label)}</td><td style="padding:6px 0;font-weight:bold;color:#0F2A4A;">${escapeHtml(r.value)}</td></tr>`
    )
    .join('');

  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
      <div style="background:#0F2A4A;color:#ffffff;padding:16px 20px;">
        <strong style="font-size:16px;">Scientia Advantage</strong>
      </div>
      <div style="padding:20px;color:#0F2A4A;font-size:14px;line-height:1.55;">
        <h2 style="margin:0 0 10px 0;font-size:18px;color:#0F2A4A;">${escapeHtml(heading)}</h2>
        <p style="margin:0 0 14px 0;color:#334155;">${escapeHtml(intro)}</p>
        ${rowsHtml ? `<table style="width:100%;border-collapse:collapse;font-size:14px;">${rowsHtml}</table>` : ''}
        ${note ? `<div style="margin-top:14px;padding:12px;background:#FAF8F1;border-radius:8px;font-size:13px;color:#0F2A4A;">${escapeHtml(note)}</div>` : ''}
        ${
          ctaLabel && ctaUrl
            ? `<p style="margin:20px 0 0 0;"><a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#0F2A4A;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold;font-size:13px;">${escapeHtml(ctaLabel)}</a></p>`
            : ''
        }
      </div>
      <div style="padding:12px 20px;background:#f8fafc;color:#64748b;font-size:12px;">
        Email otomatis dari sistem Scientia Advantage. Mohon tidak membalas email ini.
      </div>
    </div>
  `;
}

function emailText({ heading, intro, rows = [], note, ctaLabel, ctaUrl }) {
  return [
    heading,
    '',
    intro,
    '',
    ...rows
      .filter((r) => r && r.value !== undefined && r.value !== null && r.value !== '')
      .map((r) => `${r.label}: ${r.value}`),
    note ? `\n${note}` : null,
    ctaLabel && ctaUrl ? `\n${ctaLabel}: ${ctaUrl}` : null,
    '\nSalam,\nTim Scientia Advantage',
  ]
    .filter((l) => l !== null)
    .join('\n');
}

/**
 * Event 1: Pengajuan konsultasi baru -> klien & admin (memuat tracking_code).
 */
function notifyConsultationSubmitted({ consultation, client, serviceName }) {
  notify('konsultasi baru', async () => {
    const trackUrl = `${appUrl()}/cek-paper?code=${encodeURIComponent(consultation.tracking_code || '')}`;
    const rows = [
      { label: 'Kode Konsultasi', value: consultation.code },
      { label: 'ID Paper (Pelacakan)', value: consultation.tracking_code },
      { label: 'Layanan', value: serviceName },
      { label: 'Judul Naskah', value: consultation.manuscript_title },
    ];

    const toClient = {
      heading: 'Pengajuan Konsultasi Diterima',
      intro: `Halo ${oneLine(client.name)}, pengajuan konsultasi Anda telah kami terima. Simpan ID Paper berikut untuk memantau progres tanpa perlu login.`,
      rows,
      note: 'Langkah berikutnya: lakukan pembayaran melalui transfer manual dan unggah bukti transfer pada halaman detail konsultasi.',
      ctaLabel: 'Cek Progres Naskah',
      ctaUrl: trackUrl,
    };
    await deliver({
      to: client.email,
      subject: `Konsultasi ${consultation.code} berhasil diajukan (ID Paper ${consultation.tracking_code})`,
      text: emailText(toClient),
      html: emailLayout(toClient),
      label: 'KLIEN',
    });

    const toAdmin = {
      heading: 'Pengajuan Konsultasi Baru',
      intro: 'Ada pengajuan konsultasi baru yang perlu ditinjau dan ditugaskan kepada pembimbing.',
      rows: [
        ...rows,
        { label: 'Klien', value: client.name },
        { label: 'Email Klien', value: client.email },
        { label: 'WhatsApp Klien', value: client.whatsapp },
      ],
      ctaLabel: 'Buka Dashboard',
      ctaUrl: `${appUrl()}/dashboard`,
    };
    await deliver({
      to: adminRecipient(),
      subject: `[Konsultasi Baru ${consultation.code}] ${oneLine(client.name)}`,
      text: emailText(toAdmin),
      html: emailLayout(toAdmin),
      label: 'ADMIN',
    });
  });
}

/**
 * Event 2a: Bukti bayar diunggah -> admin.
 */
function notifyPaymentProofUploaded({ consultation, client, payment }) {
  notify('bukti bayar diunggah', async () => {
    const content = {
      heading: 'Bukti Pembayaran Menunggu Verifikasi',
      intro: 'Klien telah mengunggah bukti transfer. Mohon verifikasi pembayaran pada dashboard admin.',
      rows: [
        { label: 'Kode Konsultasi', value: consultation.code },
        { label: 'Klien', value: client.name },
        { label: 'Total Transfer', value: formatRupiah(payment.amount) },
        { label: 'Kode Unik', value: payment.unique_code },
      ],
      ctaLabel: 'Verifikasi Pembayaran',
      ctaUrl: `${appUrl()}/dashboard`,
    };
    await deliver({
      to: adminRecipient(),
      subject: `[Verifikasi Pembayaran] ${consultation.code} - ${formatRupiah(payment.amount)}`,
      text: emailText(content),
      html: emailLayout(content),
      label: 'ADMIN',
    });
  });
}

/**
 * Event 2b: Pembayaran diverifikasi paid / rejected -> klien.
 */
function notifyPaymentVerified({ consultation, client, payment, status, rejectNote }) {
  notify('verifikasi pembayaran', async () => {
    const isPaid = status === 'paid';
    const content = {
      heading: isPaid ? 'Pembayaran Anda Terverifikasi' : 'Pembayaran Anda Ditolak',
      intro: isPaid
        ? `Halo ${oneLine(client.name)}, pembayaran untuk konsultasi ${consultation.code} telah kami verifikasi. Konsultasi Anda kini diproses oleh tim pembimbing.`
        : `Halo ${oneLine(client.name)}, mohon maaf, pembayaran untuk konsultasi ${consultation.code} belum dapat kami terima. Silakan periksa alasan berikut dan unggah ulang bukti transfer.`,
      rows: [
        { label: 'Kode Konsultasi', value: consultation.code },
        { label: 'Total Transfer', value: formatRupiah(payment.amount) },
        { label: 'Status', value: isPaid ? 'Lunas' : 'Ditolak' },
      ],
      note: !isPaid && rejectNote ? `Alasan penolakan: ${rejectNote}` : undefined,
      ctaLabel: 'Buka Detail Konsultasi',
      ctaUrl: `${appUrl()}/dashboard/konsultasi/${consultation.id}`,
    };
    await deliver({
      to: client.email,
      subject: isPaid
        ? `Pembayaran ${consultation.code} terverifikasi`
        : `Pembayaran ${consultation.code} ditolak`,
      text: emailText(content),
      html: emailLayout(content),
      label: 'KLIEN',
    });
  });
}

/**
 * Event 3: Status konsultasi berubah -> klien (memuat public_note & tautan /cek-paper).
 */
function notifyConsultationStatusChanged({ consultation, client, newStatus, publicNote }) {
  notify('perubahan status', async () => {
    const label = STATUS_LABELS_ID[newStatus] || newStatus;
    const content = {
      heading: 'Status Konsultasi Diperbarui',
      intro: `Halo ${oneLine(client.name)}, status konsultasi Anda kini: ${label}.`,
      rows: [
        { label: 'Kode Konsultasi', value: consultation.code },
        { label: 'ID Paper (Pelacakan)', value: consultation.tracking_code },
        { label: 'Status Baru', value: label },
      ],
      note: publicNote ? `Catatan progres: ${publicNote}` : undefined,
      ctaLabel: 'Cek Progres Naskah',
      ctaUrl: `${appUrl()}/cek-paper?code=${encodeURIComponent(consultation.tracking_code || '')}`,
    };
    await deliver({
      to: client.email,
      subject: `Status konsultasi ${consultation.code}: ${label}`,
      text: emailText(content),
      html: emailLayout(content),
      label: 'KLIEN',
    });
  });
}

/**
 * Event 4: Prospek diagnosa / kerja sama kampus baru -> admin (non-blocking).
 */
function notifyNewLead(lead) {
  notify('prospek baru', () => sendNewLeadEmail(lead));
}

/**
 * Event 5: Jadwal sesi konsultasi (Zoom / Offline) dikonfirmasi atau diperbarui -> klien (non-blocking).
 */
function notifyConsultationSessionUpdated({ consultation, client }) {
  notify('jadwal sesi konsultasi', async () => {
    const modeLabel =
      consultation.consultation_mode === 'zoom'
        ? 'Online (Zoom / Meeting)'
        : consultation.consultation_mode === 'offline'
          ? 'Tatap Muka (Offline)'
          : 'Diskusi Chat & Dokumen';
    const statusLabels = {
      requested: 'Menunggu Konfirmasi',
      confirmed: 'Terkonfirmasi',
      rescheduled: 'Dijadwal Ulang',
      completed: 'Selesai',
      not_needed: 'Fleksibel',
    };
    const formattedTime = consultation.scheduled_at
      ? new Date(consultation.scheduled_at).toLocaleString('id-ID', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }) + ' WIB'
      : '-';

    const content = {
      heading: 'Jadwal Sesi Konsultasi Diperbarui',
      intro: `Halo ${oneLine(client.name)}, jadwal sesi bimbingan untuk konsultasi ${consultation.code} telah diperbarui oleh tim pembimbing/admin.`,
      rows: [
        { label: 'Kode Konsultasi', value: consultation.code },
        { label: 'Metode', value: modeLabel },
        { label: 'Status Sesi', value: statusLabels[consultation.session_status] || consultation.session_status },
        { label: 'Waktu Sesi', value: formattedTime },
        consultation.meeting_link ? { label: 'Link Meeting', value: consultation.meeting_link } : null,
        consultation.meeting_location ? { label: 'Lokasi Pertemuan', value: consultation.meeting_location } : null,
      ],
      note: consultation.meeting_notes ? `Catatan sesi: ${consultation.meeting_notes}` : undefined,
      ctaLabel: 'Buka Detail Konsultasi',
      ctaUrl: `${appUrl()}/dashboard/konsultasi/${consultation.id}`,
    };

    await deliver({
      to: client.email,
      subject: `Jadwal Sesi ${consultation.code}: ${statusLabels[consultation.session_status] || consultation.session_status}`,
      text: emailText(content),
      html: emailLayout(content),
      label: 'KLIEN_SESI',
    });
  });
}

/** Ambil kontak pengguna untuk penerima notifikasi; tidak pernah melempar error. */
async function getUserContact(userId) {
  try {
    const pool = require('../config/db');
    const [rows] = await pool.query('SELECT id, name, email, whatsapp FROM users WHERE id = ?', [userId]);
    return rows[0] || null;
  } catch (err) {
    console.error('[EMAIL] Gagal memuat kontak pengguna:', err.message);
    return null;
  }
}

module.exports = {
  sendResetCodeEmail,
  sendNewLeadEmail,
  notifyConsultationSubmitted,
  notifyPaymentProofUploaded,
  notifyPaymentVerified,
  notifyConsultationStatusChanged,
  notifyConsultationSessionUpdated,
  notifyNewLead,
  getUserContact,
};
