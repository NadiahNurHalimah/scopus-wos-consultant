// Tes keamanan otomatis untuk API Scientia Advantage (tahap 2).
//
// Cara pakai (dari folder backend, server sudah berjalan):
//   node scripts/securityTest.js
//
// Syarat:
//   - .env berisi ADMIN_EMAIL dan ADMIN_PASSWORD, dan sudah menjalankan: npm run seed:admin
//   - Server berjalan di http://localhost:PORT (atau isi TEST_BASE_URL)
//
// Skrip membuat akun uji (sectest_*@test.local), menjalankan pemeriksaan,
// lalu menghapus akun dan data ujinya sendiri.

require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

const BASE = process.env.TEST_BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
const TAG = Date.now().toString(36);
const PASSWORD = 'TesKeamanan123!';
const EMAIL = {
    A: `sectest_a_${TAG}@test.local`,
    B: `sectest_b_${TAG}@test.local`,
    C: `sectest_c_${TAG}@test.local`,
    E: `sectest_e_${TAG}@test.local`,
    O: `sectest_o_${TAG}@test.local`,
};

let pass = 0;
let fail = 0;
const failures = [];

const rejected = (s) => s >= 400 && s < 500;
const success = (s) => s >= 200 && s < 300;

function check(name, ok, detail = '') {
    if (ok) {
        pass += 1;
        console.log(`  LOLOS  ${name}`);
    } else {
        fail += 1;
        failures.push(`${name} ${detail}`);
        console.log(`  GAGAL  ${name} ${detail}`);
    }
}

function section(title) {
    console.log(`\n== ${title}`);
}

async function api(method, url, { token, json, form, allowRateLimit = false } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    let body;
    if (json !== undefined) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(json);
    }
    if (form) body = form;
    const res = await fetch(BASE + url, { method, headers, body });
    const buf = Buffer.from(await res.arrayBuffer());
    if (res.status === 429 && !allowRateLimit) throw new Error('RATE_LIMIT');
    let data = null;
    try {
        data = JSON.parse(buf.toString('utf8'));
    } catch (e) {
        data = null;
    }
    return { status: res.status, data, buf, headers: res.headers };
}

function toArray(d) {
    if (Array.isArray(d)) return d;
    if (!d) return [];
    const inner = d.data || d.services || d.consultations || d.items;
    return Array.isArray(inner) ? inner : [];
}

function uploadForm(buf, filename, mime) {
    const form = new FormData();
    form.append('file', new Blob([buf], { type: mime }), filename);
    return form;
}

const REAL_PDF = Buffer.from(
    '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n'
);

async function registerUser(label) {
    const r = await api('POST', '/api/auth/register', {
        json: { name: `Tes ${label}`, email: EMAIL[label], password: PASSWORD },
    });
    if (!success(r.status)) {
        throw new Error(`Gagal mendaftarkan akun uji ${label}: ${r.status} ${JSON.stringify(r.data)}`);
    }
    return r.data.token;
}

async function userId(email) {
    const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    return rows[0].id;
}

async function cleanup() {
    try {
        const [users] = await pool.query("SELECT id FROM users WHERE email LIKE 'sectest%@test.local'");
        if (users.length === 0) return;
        const ids = users.map((u) => u.id);

        const [files] = await pool.query(
            'SELECT stored_path FROM manuscripts WHERE consultation_id IN (SELECT id FROM consultations WHERE client_id IN (?))',
            [ids]
        );
        for (const f of files) {
            const p = f.stored_path;
            const candidates = [
                p,
                path.resolve(__dirname, '..', p),
                path.resolve(__dirname, '..', 'uploads', 'manuscripts', path.basename(p)),
            ];
            for (const c of candidates) {
                if (fs.existsSync(c)) {
                    fs.unlinkSync(c);
                    break;
                }
            }
        }

        // Hapus file bukti pembayaran uji
        const [paymentFiles] = await pool.query(
            'SELECT proof_path FROM payments WHERE consultation_id IN (SELECT id FROM consultations WHERE client_id IN (?))',
            [ids]
        );
        for (const pf of paymentFiles) {
            if (pf.proof_path) {
                const candidates = [
                    pf.proof_path,
                    path.resolve(__dirname, '..', pf.proof_path),
                    path.resolve(__dirname, '..', 'uploads', 'payments', path.basename(pf.proof_path)),
                ];
                for (const c of candidates) {
                    if (fs.existsSync(c)) {
                        fs.unlinkSync(c);
                        break;
                    }
                }
            }
        }

        // Hapus file lampiran pesan uji
        const [msgFiles] = await pool.query(
            'SELECT attachment_path FROM messages WHERE consultation_id IN (SELECT id FROM consultations WHERE client_id IN (?))',
            [ids]
        );
        for (const mf of msgFiles) {
            if (mf.attachment_path) {
                const candidates = [
                    mf.attachment_path,
                    path.resolve(__dirname, '..', mf.attachment_path),
                    path.resolve(__dirname, '..', 'uploads', 'messages', path.basename(mf.attachment_path)),
                ];
                for (const c of candidates) {
                    if (fs.existsSync(c)) {
                        fs.unlinkSync(c);
                        break;
                    }
                }
            }
        }

        await pool.query('DELETE FROM payments WHERE consultation_id IN (SELECT id FROM consultations WHERE client_id IN (?))', [ids]);
        await pool.query('DELETE FROM messages WHERE consultation_id IN (SELECT id FROM consultations WHERE client_id IN (?))', [ids]);
        await pool.query('DELETE FROM consultations WHERE client_id IN (?)', [ids]);
        await pool.query('DELETE FROM users WHERE id IN (?)', [ids]);
        console.log('\nData uji sudah dibersihkan.');
    } catch (err) {
        console.log(`\nPembersihan otomatis gagal (${err.message}).`);
        console.log("Bersihkan manual: DELETE FROM consultations WHERE client_id IN (SELECT id FROM users WHERE email LIKE 'sectest%@test.local'); lalu hapus user-nya.");
    }
}

async function run() {
    console.log(`Menguji ${BASE}`);

    const health = await api('GET', '/api/health');
    if (health.status !== 200 || !health.data || health.data.db !== 'connected') {
        throw new Error('Server atau database tidak siap. Cek /api/health dulu.');
    }

    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase();
    const adminLogin = await api('POST', '/api/auth/login', {
        json: { email: adminEmail, password: process.env.ADMIN_PASSWORD },
    });
    if (adminLogin.status !== 200) {
        throw new Error('Login admin gagal. Isi ADMIN_EMAIL dan ADMIN_PASSWORD di .env, lalu jalankan: npm run seed:admin');
    }
    const admin = adminLogin.data.token;

    const tokenA = await registerUser('A');
    const tokenB = await registerUser('B');
    await registerUser('C');
    await pool.query("UPDATE users SET role = 'consultant' WHERE email = ?", [EMAIL.C]);
    const loginC = await api('POST', '/api/auth/login', { json: { email: EMAIL.C, password: PASSWORD } });
    const tokenC = loginC.data.token;
    const consultantId = await userId(EMAIL.C);
    const idA = await userId(EMAIL.A);

    await registerUser('O');
    await pool.query("UPDATE users SET role = 'owner' WHERE email = ?", [EMAIL.O]);
    const loginO = await api('POST', '/api/auth/login', { json: { email: EMAIL.O, password: PASSWORD } });
    const tokenO = loginO.data.token;

    const services = toArray((await api('GET', '/api/services')).data);

    section('1. Layanan dan akses publik');
    const svc = await api('GET', '/api/services');
    check('Daftar layanan bisa dibuka tanpa login', svc.status === 200 && services.length >= 1, `(status ${svc.status})`);
    check('Daftar layanan berisi id', services.length > 0 && services[0].id !== undefined);
    const serviceId = services[0] && services[0].id;

    section('2. Akses tanpa login dan token palsu');
    const noAuthCreate = await api('POST', '/api/consultations', { json: { service_id: serviceId } });
    check('Ajukan konsultasi tanpa login ditolak', noAuthCreate.status === 401, `(status ${noAuthCreate.status})`);
    const fakeToken = await api('GET', '/api/consultations', { token: 'abc.def.ghi' });
    check('Token palsu ditolak', fakeToken.status === 401, `(status ${fakeToken.status})`);
    const noAuthAdmin = await api('GET', '/api/admin/services');
    check('Endpoint admin tanpa login ditolak', noAuthAdmin.status === 401, `(status ${noAuthAdmin.status})`);
    const clientAdmin = await api('GET', '/api/admin/services', { token: tokenA });
    check('Endpoint admin oleh klien ditolak', clientAdmin.status === 403, `(status ${clientAdmin.status})`);

    section('3. Pendaftaran dan login');
    const escalate = await api('POST', '/api/auth/register', {
        json: { name: 'Tes E', email: EMAIL.E, password: PASSWORD, role: 'admin' },
    });
    const escRole = escalate.data && escalate.data.user && escalate.data.user.role;
    check('Mendaftar dengan role=admin tetap menjadi klien', success(escalate.status) && escRole === 'client', `(role: ${escRole})`);
    const inject = await api('POST', '/api/auth/login', {
        json: { email: "' OR '1'='1' -- ", password: 'x' },
    });
    check('Login dengan teks injeksi SQL ditolak', rejected(inject.status), `(status ${inject.status})`);

    section('4. Konsultasi');
    const created = await api('POST', '/api/consultations', {
        token: tokenA,
        json: {
            service_id: serviceId,
            manuscript_title: 'Tes keamanan otomatis',
            field: 'Uji',
            target_index: 'Scopus',
            target_quartile: 'Q2',
            notes: 'dibuat oleh skrip tes',
        },
    });
    check('Klien A bisa mengajukan konsultasi', success(created.status), `(status ${created.status} ${JSON.stringify(created.data)})`);
    const [cRows] = await pool.query(
        'SELECT id, status FROM consultations WHERE client_id = ? ORDER BY id DESC LIMIT 1',
        [idA]
    );
    if (cRows.length === 0) throw new Error('Konsultasi uji tidak terbentuk, tes tidak bisa dilanjutkan.');
    const consId = cRows[0].id;
    const initialStatus = cRows[0].status;

    const ownA = await api('GET', `/api/consultations/${consId}`, { token: tokenA });
    check('Klien A bisa membuka konsultasinya sendiri', ownA.status === 200, `(status ${ownA.status})`);
    const otherB = await api('GET', `/api/consultations/${consId}`, { token: tokenB });
    check('Klien B TIDAK bisa membuka konsultasi klien A', otherB.status === 403 || otherB.status === 404, `(status ${otherB.status})`);
    const listB = await api('GET', '/api/consultations', { token: tokenB });
    const leaked = toArray(listB.data).some((c) => c.id === consId);
    check('Daftar konsultasi klien B tidak memuat milik klien A', listB.status === 200 && !leaked);

    section('5. Perubahan status');
    const clientComplete = await api('PATCH', `/api/consultations/${consId}/status`, {
        token: tokenA,
        json: { status: 'completed' },
    });
    check('Klien tidak bisa menandai konsultasi selesai', rejected(clientComplete.status), `(status ${clientComplete.status})`);
    const clientB_status = await api('PATCH', `/api/consultations/${consId}/status`, {
        token: tokenB,
        json: { status: 'cancelled' },
    });
    check('Klien B tidak bisa membatalkan konsultasi klien A', rejected(clientB_status.status), `(status ${clientB_status.status})`);
    const unassignedStatus = await api('PATCH', `/api/consultations/${consId}/status`, {
        token: tokenC,
        json: { status: 'awaiting_payment' },
    });
    check('Konsultan yang belum ditugaskan tidak bisa loncat status ke awaiting_payment', rejected(unassignedStatus.status), `(status ${unassignedStatus.status})`);
    if (initialStatus === 'submitted') {
        const jump = await api('PATCH', `/api/consultations/${consId}/status`, {
            token: admin,
            json: { status: 'completed' },
        });
        check('Admin tidak bisa loncat status (submitted ke completed)', rejected(jump.status), `(status ${jump.status})`);
    }

    const upBeforePaid = await api('POST', `/api/consultations/${consId}/manuscripts`, {
        token: tokenA,
        form: uploadForm(REAL_PDF, 'sebelum_berjalan.pdf', 'application/pdf'),
    });
    check('Klien ditolak mengunggah naskah sebelum status Berjalan (422)', upBeforePaid.status === 422, `(status ${upBeforePaid.status})`);

    section('6. Fitur Baru Tugas 3A: Pengaturan Situs (Settings)');
    const setNoAuth = await api('GET', '/api/settings/payment');
    check('Ambil rekening pembayaran tanpa login ditolak', setNoAuth.status === 401, `(status ${setNoAuth.status})`);

    const setClient = await api('GET', '/api/settings/payment', { token: tokenA });
    check('Klien login bisa mengambil rekening pembayaran', setClient.status === 200 && Boolean(setClient.data?.data?.bank), `(status ${setClient.status})`);

    const adminSetByClient = await api('GET', '/api/admin/settings', { token: tokenA });
    check('Klien tidak bisa membuka endpoint admin settings', adminSetByClient.status === 403, `(status ${adminSetByClient.status})`);

    const adminGetSet = await api('GET', '/api/admin/settings', { token: admin });
    check('Admin bisa membuka semua settings', adminGetSet.status === 200 && Boolean(adminGetSet.data?.settings), `(status ${adminGetSet.status})`);

    const updateSet = await api('PUT', '/api/admin/settings', {
        token: admin,
        json: { payment_bank: 'BANK_UJI_COBA' },
    });
    check('Admin bisa memperbarui settings', updateSet.status === 200, `(status ${updateSet.status})`);

    section('7. Fitur Baru Tugas 3A: Tagihan Otomatis & Pembayaran');
    const consDetailA = await api('GET', `/api/consultations/${consId}`, { token: tokenA });
    const paymentSummary = consDetailA.data?.data?.payment_summary;
    check('Konsultasi baru memuat tagihan pembayaran pending dengan unique_code',
        paymentSummary && paymentSummary.status === 'pending' && Number(paymentSummary.unique_code) > 0,
        `(summary: ${JSON.stringify(paymentSummary)})`
    );

    const [payRows] = await pool.query('SELECT * FROM payments WHERE consultation_id = ?', [consId]);
    const paymentId = payRows[0]?.id;

    const proofOther = await api('POST', `/api/consultations/${consId}/payments/proof`, {
        token: tokenB,
        form: uploadForm(REAL_PDF, 'bukti_b.pdf', 'application/pdf'),
    });
    check('Klien B tidak bisa mengunggah bukti pembayaran untuk konsultasi A', rejected(proofOther.status), `(status ${proofOther.status})`);

    const proofOk = await api('POST', `/api/consultations/${consId}/payments/proof`, {
        token: tokenA,
        form: uploadForm(REAL_PDF, 'bukti_asli.pdf', 'application/pdf'),
    });
    check('Klien A berhasil mengunggah bukti pembayaran', success(proofOk.status), `(status ${proofOk.status})`);

    const consAfterProof = await api('GET', `/api/consultations/${consId}`, { token: tokenA });
    check('Status konsultasi berubah jadi awaiting_payment setelah bukti diunggah',
        consAfterProof.data?.data?.status === 'awaiting_payment',
        `(status: ${consAfterProof.data?.data?.status})`
    );

    const unassigned = await api('GET', `/api/consultations/${consId}`, { token: tokenC });
    check('Konsultan yang belum ditugaskan TIDAK bisa membuka konsultasi awaiting_payment (403)',
        unassigned.status === 403 || unassigned.status === 404,
        `(status ${unassigned.status})`
    );

    const proofDLNoAuth = await api('GET', `/api/payments/${paymentId}/proof`);
    check('Unduh bukti pembayaran tanpa login ditolak', proofDLNoAuth.status === 401, `(status ${proofDLNoAuth.status})`);

    const proofDLClientB = await api('GET', `/api/payments/${paymentId}/proof`, { token: tokenB });
    check('Klien B tidak bisa mengunduh bukti pembayaran milik Klien A', proofDLClientB.status === 403, `(status ${proofDLClientB.status})`);

    const proofDLClientA = await api('GET', `/api/payments/${paymentId}/proof`, { token: tokenA });
    check('Klien A pemilik bisa mengunduh bukti pembayarannya', proofDLClientA.status === 200, `(status ${proofDLClientA.status})`);

    const payUpdateByClient = await api('PATCH', `/api/payments/${paymentId}`, {
        token: tokenA,
        json: { status: 'paid' },
    });
    check('Klien tidak bisa mengubah status verifikasi pembayaran', rejected(payUpdateByClient.status), `(status ${payUpdateByClient.status})`);

    const payRejectNoNote = await api('PATCH', `/api/payments/${paymentId}`, {
        token: admin,
        json: { status: 'rejected' },
    });
    check('Admin menolak pembayaran tanpa reject_note ditolak (400)', rejected(payRejectNoNote.status), `(status ${payRejectNoNote.status})`);

    const payConfirm = await api('PATCH', `/api/payments/${paymentId}`, {
        token: admin,
        json: { status: 'paid' },
    });
    check('Admin menyetujui pembayaran (paid)', success(payConfirm.status), `(status ${payConfirm.status})`);

    const consAfterPaid = await api('GET', `/api/consultations/${consId}`, { token: tokenA });
    check('Status konsultasi otomatis menjadi in_review setelah pembayaran paid',
        consAfterPaid.data?.data?.status === 'in_review',
        `(status: ${consAfterPaid.data?.data?.status})`
    );

    const payReupdate = await api('PATCH', `/api/payments/${paymentId}`, {
        token: admin,
        json: { status: 'rejected', reject_note: 'Batal' },
    });
    check('Pembayaran yang sudah paid tidak boleh diubah lagi', rejected(payReupdate.status), `(status ${payReupdate.status})`);

    section('8. Penugasan konsultan & transisi ke Berjalan');
    const assignByClient = await api('PATCH', `/api/consultations/${consId}/assign`, {
        token: tokenA,
        json: { consultant_id: consultantId },
    });
    check('Klien tidak bisa menugaskan konsultan', rejected(assignByClient.status), `(status ${assignByClient.status})`);
    const assign = await api('PATCH', `/api/consultations/${consId}/assign`, {
        token: admin,
        json: { consultant_id: consultantId },
    });
    check('Admin bisa menugaskan konsultan', success(assign.status), `(status ${assign.status} ${JSON.stringify(assign.data)})`);
    const openC = await api('GET', `/api/consultations/${consId}`, { token: tokenC });
    check('Konsultan yang ditugaskan bisa membuka konsultasi', openC.status === 200, `(status ${openC.status})`);

    const moveInProgress = await api('PATCH', `/api/consultations/${consId}/status`, {
        token: tokenC,
        json: { status: 'in_progress', notes: 'Mulai pendampingan naskah' },
    });
    check('Konsultan ditugaskan bisa memindahkan status ke in_progress', success(moveInProgress.status), `(status ${moveInProgress.status})`);

    section('9. Unggah naskah');
    const upOk = await api('POST', `/api/consultations/${consId}/manuscripts`, {
        token: tokenA,
        form: uploadForm(REAL_PDF, 'naskah_asli.pdf', 'application/pdf'),
    });
    check('Klien A bisa mengunggah PDF asli saat status Berjalan', success(upOk.status), `(status ${upOk.status} ${JSON.stringify(upOk.data)})`);

    const fakePdf = await api('POST', `/api/consultations/${consId}/manuscripts`, {
        token: tokenA,
        form: uploadForm(Buffer.from('ini cuma teks biasa, bukan PDF'), 'palsu.pdf', 'application/pdf'),
    });
    check('File teks berpura-pura PDF ditolak', rejected(fakePdf.status), `(status ${fakePdf.status})`);

    const exeBuf = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(200, 1)]);
    const fakeExe = await api('POST', `/api/consultations/${consId}/manuscripts`, {
        token: tokenA,
        form: uploadForm(exeBuf, 'virus.pdf', 'application/pdf'),
    });
    check('Program (.exe) yang diganti nama jadi .pdf ditolak', rejected(fakeExe.status), `(status ${fakeExe.status})`);

    const bigBuf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(11 * 1024 * 1024, 65)]);
    const big = await api('POST', `/api/consultations/${consId}/manuscripts`, {
        token: tokenA,
        form: uploadForm(bigBuf, 'besar.pdf', 'application/pdf'),
    });
    check('File lebih dari 10 MB ditolak dengan kode 4xx (bukan error 500)', rejected(big.status), `(status ${big.status})`);

    const upOther = await api('POST', `/api/consultations/${consId}/manuscripts`, {
        token: tokenB,
        form: uploadForm(REAL_PDF, 'dari_b.pdf', 'application/pdf'),
    });
    check('Klien B tidak bisa mengunggah ke konsultasi klien A', rejected(upOther.status), `(status ${upOther.status})`);

    const upNoAuth = await api('POST', `/api/consultations/${consId}/manuscripts`, {
        form: uploadForm(REAL_PDF, 'tanpa_login.pdf', 'application/pdf'),
    });
    check('Unggah tanpa login ditolak', upNoAuth.status === 401, `(status ${upNoAuth.status})`);

    section('10. Unduh naskah');
    const [mRows] = await pool.query(
        'SELECT id FROM manuscripts WHERE consultation_id = ? ORDER BY id ASC LIMIT 1',
        [consId]
    );
    if (mRows.length === 0) {
        console.log('  LEWAT  Tes unduh (tidak ada naskah yang berhasil diunggah)');
    } else {
        const mId = mRows[0].id;
        const dlNoAuth = await api('GET', `/api/manuscripts/${mId}/download`);
        check('Unduh tanpa login ditolak', dlNoAuth.status === 401, `(status ${dlNoAuth.status})`);
        const dlB = await api('GET', `/api/manuscripts/${mId}/download`, { token: tokenB });
        check('Klien B tidak bisa mengunduh naskah klien A', dlB.status === 403 || dlB.status === 404, `(status ${dlB.status})`);
        const dlA = await api('GET', `/api/manuscripts/${mId}/download`, { token: tokenA });
        check('Pemilik bisa mengunduh dan isinya utuh', dlA.status === 200 && dlA.buf.slice(0, 5).toString() === '%PDF-', `(status ${dlA.status})`);
        const dlC2 = await api('GET', `/api/manuscripts/${mId}/download`, { token: tokenC });
        check('Konsultan yang ditugaskan bisa mengunduh naskah', dlC2.status === 200, `(status ${dlC2.status})`);
    }

    section('11. Fitur Baru Tugas 3A: Pesan & Lampiran');
    const msgB = await api('POST', `/api/consultations/${consId}/messages`, {
        token: tokenB,
        json: { body: 'Halo dari klien B yang tidak berhak' },
    });
    check('Klien B tidak bisa mengirim pesan ke konsultasi klien A', rejected(msgB.status), `(status ${msgB.status})`);

    const msgA = await api('POST', `/api/consultations/${consId}/messages`, {
        token: tokenA,
        json: { body: 'Halo konsultan, naskah saya sudah siap' },
    });
    check('Klien A bisa mengirim pesan teks', success(msgA.status), `(status ${msgA.status})`);

    const longText = 'x'.repeat(2001);
    const msgLong = await api('POST', `/api/consultations/${consId}/messages`, {
        token: tokenA,
        json: { body: longText },
    });
    check('Pesan lebih dari 2000 karakter ditolak (400)', rejected(msgLong.status), `(status ${msgLong.status})`);

    const formWithAttach = new FormData();
    formWithAttach.append('body', 'Berikut dokumen pendukung');
    formWithAttach.append('attachment', new Blob([REAL_PDF], { type: 'application/pdf' }), 'lampiran.pdf');

    const msgWithAttach = await api('POST', `/api/consultations/${consId}/messages`, {
        token: tokenA,
        form: formWithAttach,
    });
    check('Klien A bisa mengirim pesan dengan lampiran PDF', success(msgWithAttach.status), `(status ${msgWithAttach.status})`);
    const attachMsgId = msgWithAttach.data?.data?.id;

    const attachB = await api('GET', `/api/messages/${attachMsgId}/attachment`, { token: tokenB });
    check('Klien B tidak bisa mengunduh lampiran pesan konsultasi A', rejected(attachB.status), `(status ${attachB.status})`);

    const attachC = await api('GET', `/api/messages/${attachMsgId}/attachment`, { token: tokenC });
    check('Konsultan yang ditugaskan bisa mengunduh lampiran pesan', attachC.status === 200, `(status ${attachC.status})`);

    const consUnread = await api('GET', `/api/consultations/${consId}`, { token: tokenC });
    check('Konsultan melihat pesan belum dibaca (unread_count > 0)',
        Number(consUnread.data?.data?.unread_count) >= 2,
        `(unread_count: ${consUnread.data?.data?.unread_count})`
    );

    const markReadC = await api('PATCH', `/api/consultations/${consId}/messages/read`, { token: tokenC });
    check('Konsultan bisa menandai pesan sebagai sudah dibaca', success(markReadC.status), `(status ${markReadC.status})`);

    const consAfterRead = await api('GET', `/api/consultations/${consId}`, { token: tokenC });
    check('Setelah ditandai dibaca, unread_count menjadi 0',
        Number(consAfterRead.data?.data?.unread_count) === 0,
        `(unread_count: ${consAfterRead.data?.data?.unread_count})`
    );

    // 11b. Edit & Hapus Pesan Diskusi (Kepemilikan + Penolakan Lintas Peran)
    const tempMsgRes = await api('POST', `/api/consultations/${consId}/messages`, {
        token: tokenA,
        json: { body: 'Pesan sementara untuk uji edit dan hapus' },
    });
    const tempMsgId = tempMsgRes.data?.data?.id;
    check('Klien A membuat pesan uji edit/hapus berhasil', success(tempMsgRes.status) && Boolean(tempMsgId), `(status ${tempMsgRes.status})`);

    if (tempMsgId) {
        const editByB = await api('PATCH', `/api/messages/${tempMsgId}`, { token: tokenB, json: { body: 'Hack edit B' } });
        check('Klien B ditolak mengedit pesan Klien A (403)', editByB.status === 403, `(status ${editByB.status})`);

        const editByCons = await api('PATCH', `/api/messages/${tempMsgId}`, { token: tokenC, json: { body: 'Edit oleh konsultan' } });
        check('Konsultan ditolak mengedit pesan milik Klien A (403)', editByCons.status === 403, `(status ${editByCons.status})`);

        const editByAdmin = await api('PATCH', `/api/messages/${tempMsgId}`, { token: admin, json: { body: 'Edit oleh admin' } });
        check('Admin ditolak mengubah teks pesan milik Klien A (403)', editByAdmin.status === 403, `(status ${editByAdmin.status})`);

        const editByOwner = await api('PATCH', `/api/messages/${tempMsgId}`, { token: tokenO, json: { body: 'Edit oleh owner' } });
        check('Owner ditolak mengedit pesan diskusi (403)', editByOwner.status === 403, `(status ${editByOwner.status})`);

        const delByB = await api('DELETE', `/api/messages/${tempMsgId}`, { token: tokenB });
        check('Klien B ditolak menghapus pesan Klien A (403)', delByB.status === 403, `(status ${delByB.status})`);

        const delByCons = await api('DELETE', `/api/messages/${tempMsgId}`, { token: tokenC });
        check('Konsultan ditolak menghapus pesan milik Klien A (403)', delByCons.status === 403, `(status ${delByCons.status})`);

        const delByOwner = await api('DELETE', `/api/messages/${tempMsgId}`, { token: tokenO });
        check('Owner ditolak menghapus pesan diskusi (403)', delByOwner.status === 403, `(status ${delByOwner.status})`);

        const editByA = await api('PATCH', `/api/messages/${tempMsgId}`, {
            token: tokenA,
            json: { body: 'Pesan sudah diperbarui oleh pengirim' },
        });
        check('Klien A bisa mengedit pesannya sendiri',
            editByA.status === 200 && editByA.data?.data?.body === 'Pesan sudah diperbarui oleh pengirim',
            `(status ${editByA.status})`
        );

        const delByA = await api('DELETE', `/api/messages/${tempMsgId}`, { token: tokenA });
        check('Klien A bisa menghapus pesannya sendiri', delByA.status === 200, `(status ${delByA.status})`);
    }

    section('12. Fitur Baru Tugas 3A: Filter & Summary Konsultasi');
    const summaryA = await api('GET', '/api/consultations/summary', { token: tokenA });
    check('Klien A bisa mengakses /api/consultations/summary',
        summaryA.status === 200 && summaryA.data?.data?.total >= 1,
        `(summary: ${JSON.stringify(summaryA.data)})`
    );

    const listFilter = await api('GET', `/api/consultations?status=in_review`, { token: tokenA });
    check('Filter ?status= mengembalikan hasil yang sesuai',
        listFilter.status === 200 && Array.isArray(listFilter.data?.data),
        `(count: ${listFilter.data?.data?.length})`
    );

    section('13. Hak Akses Role Owner (Monitoring Only)');
    const ownerServices = await api('GET', '/api/admin/services', { token: tokenO });
    check('Owner bisa melihat daftar layanan admin (monitoring)', ownerServices.status === 200, `(status ${ownerServices.status})`);

    const ownerSettings = await api('GET', '/api/admin/settings', { token: tokenO });
    check('Owner bisa melihat pengaturan sistem admin', ownerSettings.status === 200, `(status ${ownerSettings.status})`);

    const ownerConsultations = await api('GET', '/api/consultations', { token: tokenO });
    check('Owner bisa memantau semua konsultasi', ownerConsultations.status === 200, `(status ${ownerConsultations.status})`);

    const ownerPayments = await api('GET', '/api/payments', { token: tokenO });
    check('Owner bisa memantau semua pembayaran', ownerPayments.status === 200, `(status ${ownerPayments.status})`);

    const ownerCreateService = await api('POST', '/api/admin/services', {
        token: tokenO,
        json: { name_id: 'Test', name_en: 'Test', price: 1000 }
    });
    check('Owner TIDAK BISA membuat layanan baru (403)', ownerCreateService.status === 403, `(status ${ownerCreateService.status})`);

    const ownerUpdateSettings = await api('PUT', '/api/admin/settings', {
        token: tokenO,
        json: { payment_bank: 'HACK' }
    });
    check('Owner TIDAK BISA mengubah pengaturan (403)', ownerUpdateSettings.status === 403, `(status ${ownerUpdateSettings.status})`);

    const ownerAssign = await api('PATCH', `/api/consultations/${consId}/assign`, {
        token: tokenO,
        json: { consultant_id: consultantId }
    });
    check('Owner TIDAK BISA menugaskan konsultan (403)', ownerAssign.status === 403, `(status ${ownerAssign.status})`);

    const ownerChangeStatus = await api('PATCH', `/api/consultations/${consId}/status`, {
        token: tokenO,
        json: { status: 'completed' }
    });
    check('Owner TIDAK BISA mengubah status konsultasi (403)', ownerChangeStatus.status === 403, `(status ${ownerChangeStatus.status})`);

    const ownerSendMessage = await api('POST', `/api/consultations/${consId}/messages`, {
        token: tokenO,
        json: { body: 'Pesan dari owner' }
    });
    check('Owner TIDAK BISA mengirim pesan chat (403)', ownerSendMessage.status === 403, `(status ${ownerSendMessage.status})`);

    section('14. Fase 2-4: Strict Owner 403, Invoice PDF, CSV, Pembimbing, Privasi Tracking & Rate Limit');

    // 14a. Penolakan mutasi Owner (403) pada endpoint baru Fase 2-4
    const ownerCreateBatch = await api('POST', '/api/admin/batches', {
        token: tokenO,
        json: { batch_name: 'Hack Batch', start_date: '2026-12-20', end_date: '2026-12-21', price: 1000, quota_max: 10 },
    });
    check('Owner TIDAK BISA membuat batch baru (403)', ownerCreateBatch.status === 403, `(status ${ownerCreateBatch.status})`);

    const ownerPatchLead = await api('PATCH', '/api/admin/leads/1', {
        token: tokenO,
        json: { status: 'contacted' },
    });
    check('Owner TIDAK BISA memperbarui lead (403)', ownerPatchLead.status === 403, `(status ${ownerPatchLead.status})`);

    const ownerPatchEnrollment = await api('PATCH', '/api/admin/enrollments/1', {
        token: tokenO,
        json: { payment_status: 'paid' },
    });
    check('Owner TIDAK BISA memverifikasi pendaftaran batch (403)', ownerPatchEnrollment.status === 403, `(status ${ownerPatchEnrollment.status})`);

    const ownerCreateRef = await api('POST', '/api/admin/references', {
        token: tokenO,
        json: { title: 'Test', journal_name: 'Test Journal', quartile_edition: 'Q1', subject_area: 'Informatika' },
    });
    check('Owner TIDAK BISA membuat referensi paper (403)', ownerCreateRef.status === 403, `(status ${ownerCreateRef.status})`);

    const ownerCreateArt = await api('POST', '/api/admin/articles', {
        token: tokenO,
        json: { title_id: 'Test Artikel', content_id: 'Konten percobaan artikel' },
    });
    check('Owner TIDAK BISA membuat artikel blog (403)', ownerCreateArt.status === 403, `(status ${ownerCreateArt.status})`);

    const ownerCreateFaq = await api('POST', '/api/admin/faqs', {
        token: tokenO,
        json: { question_id: 'Q?', answer_id: 'A' },
    });
    check('Owner TIDAK BISA membuat FAQ (403)', ownerCreateFaq.status === 403, `(status ${ownerCreateFaq.status})`);

    const ownerCreateTesti = await api('POST', '/api/admin/testimonials', {
        token: tokenO,
        json: { name: 'Tester', body_id: 'Bagus' },
    });
    check('Owner TIDAK BISA membuat testimoni (403)', ownerCreateTesti.status === 403, `(status ${ownerCreateTesti.status})`);

    // 14b. Invoice PDF & Ekspor CSV (akses & format)
    if (paymentId) {
        const invNoAuth = await api('GET', `/api/payments/${paymentId}/invoice`);
        check('Unduh Invoice PDF tanpa login ditolak (401)', invNoAuth.status === 401, `(status ${invNoAuth.status})`);

        const invClientB = await api('GET', `/api/payments/${paymentId}/invoice`, { token: tokenB });
        check('Klien B TIDAK BISA mengunduh Invoice PDF milik Klien A (403)', invClientB.status === 403, `(status ${invClientB.status})`);

        const invConsultant = await api('GET', `/api/payments/${paymentId}/invoice`, { token: tokenC });
        check('Konsultan TIDAK BISA mengunduh Invoice PDF (403)', invConsultant.status === 403, `(status ${invConsultant.status})`);

        const invClientA = await api('GET', `/api/payments/${paymentId}/invoice`, { token: tokenA });
        check('Klien A pemilik bisa mengunduh Invoice PDF valid (%PDF-)', invClientA.status === 200 && invClientA.buf.slice(0, 5).toString() === '%PDF-', `(status ${invClientA.status})`);

        const invOwner = await api('GET', `/api/payments/${paymentId}/invoice`, { token: tokenO });
        check('Owner bisa mengunduh Invoice PDF (monitoring)', invOwner.status === 200 && invOwner.buf.slice(0, 5).toString() === '%PDF-', `(status ${invOwner.status})`);
    }

    const csvClient = await api('GET', '/api/admin/reports/export?type=consultations', { token: tokenA });
    check('Klien TIDAK BISA mengekspor CSV admin (403)', csvClient.status === 403, `(status ${csvClient.status})`);

    const csvOwner = await api('GET', '/api/admin/reports/export?type=consultations', { token: tokenO });
    check('Owner bisa mengekspor CSV dengan UTF-8 BOM', csvOwner.status === 200 && csvOwner.buf.slice(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])), `(status ${csvOwner.status})`);

    // 14c. Endpoint khusus pembimbing (/api/consultant/*)
    const consInboxClient = await api('GET', '/api/consultant/inbox', { token: tokenA });
    check('Klien ditolak mengakses /api/consultant/inbox (403)', consInboxClient.status === 403, `(status ${consInboxClient.status})`);

    const consInboxOk = await api('GET', '/api/consultant/inbox', { token: tokenC });
    check('Konsultan bisa mengakses /api/consultant/inbox', consInboxOk.status === 200 && Array.isArray(consInboxOk.data?.data), `(status ${consInboxOk.status})`);

    const consScheduleOk = await api('GET', '/api/consultant/schedule', { token: tokenC });
    check('Konsultan bisa mengakses /api/consultant/schedule', consScheduleOk.status === 200 && consScheduleOk.data?.data?.is_available !== undefined, `(status ${consScheduleOk.status})`);

    const consEarningsOk = await api('GET', '/api/consultant/earnings', { token: tokenC });
    check('Konsultan bisa mengakses /api/consultant/earnings', consEarningsOk.status === 200 && consEarningsOk.data?.data?.summary !== undefined, `(status ${consEarningsOk.status})`);

    // 14d. Isolasi PII pada GET /api/public/tracking/:code
    const [trackRows] = await pool.query('SELECT tracking_code FROM consultations WHERE id = ?', [consId]);
    const trackingCode = trackRows[0]?.tracking_code;
    if (trackingCode) {
        const pubTrack = await api('GET', `/api/public/tracking/${encodeURIComponent(trackingCode)}`);
        const bodyStr = JSON.stringify(pubTrack.data || {});
        const d = pubTrack.data?.data || {};
        const noPii =
            !bodyStr.includes(EMAIL.A) &&
            !bodyStr.includes('Tes A') &&
            d.client_name === undefined &&
            d.client_email === undefined &&
            d.whatsapp === undefined &&
            d.amount === undefined &&
            d.service_price === undefined &&
            d.messages === undefined &&
            d.manuscripts === undefined;
        check('Public tracking menyamarkan judul & bebas kebocoran PII/harga/file', pubTrack.status === 200 && d.is_title_masked === true && noPii, `(status ${pubTrack.status})`);
    } else {
        console.log('  LEWAT  Uji privasi tracking (kolom tracking_code kosong — jalankan migrasi 006)');
    }

    // 14e. Rate limit endpoint publik (/api/public/tracking/:code dibatasi 20 req / 15 menit)
    let hitRateLimit = false;
    for (let i = 0; i < 22; i++) {
        const rl = await api('GET', '/api/public/tracking/SA-26-RATE1', { allowRateLimit: true });
        if (rl.status === 429) {
            hitRateLimit = true;
            break;
        }
    }
    check('Rate limit endpoint publik tracking aktif (mengembalikan 429 setelah batas terlampaui)', hitRateLimit);

    // 14f. Penutupan celah RBAC lanjutan (Owner markRead, Consultant payments, Admin consultants)
    const ownerMarkRead = await api('PATCH', `/api/consultations/${consId}/messages/read`, { token: tokenO });
    check('Owner TIDAK BISA menandai pesan dibaca via PATCH (403)', ownerMarkRead.status === 403, `(status ${ownerMarkRead.status})`);

    const consPayments = await api('GET', '/api/payments', { token: tokenC });
    check('Konsultan TIDAK BISA melihat daftar transaksi pembayaran /api/payments (403)', consPayments.status === 403, `(status ${consPayments.status})`);

    const listConsAdmin = await api('GET', '/api/admin/consultants', { token: admin });
    check('Admin bisa melihat daftar pembimbing /api/admin/consultants', listConsAdmin.status === 200 && Array.isArray(listConsAdmin.data?.data), `(status ${listConsAdmin.status})`);

    const listConsOwner = await api('GET', '/api/admin/consultants', { token: tokenO });
    check('Owner bisa memantau daftar pembimbing /api/admin/consultants', listConsOwner.status === 200 && Array.isArray(listConsOwner.data?.data), `(status ${listConsOwner.status})`);

    const listConsClient = await api('GET', '/api/admin/consultants', { token: tokenA });
    check('Klien ditolak mengakses /api/admin/consultants (403)', listConsClient.status === 403, `(status ${listConsClient.status})`);

    const listConsConsultant = await api('GET', '/api/admin/consultants', { token: tokenC });
    check('Konsultan ditolak mengakses /api/admin/consultants (403)', listConsConsultant.status === 403, `(status ${listConsConsultant.status})`);

    // 14g. Portal Klien: /api/client/enrollments hanya untuk role client (401/403 untuk peran lain)
    const clientEnrollAnon = await api('GET', '/api/client/enrollments');
    check('Endpoint /api/client/enrollments tanpa token ditolak (401)', clientEnrollAnon.status === 401, `(status ${clientEnrollAnon.status})`);

    const clientEnrollAdmin = await api('GET', '/api/client/enrollments', { token: admin });
    check('Admin ditolak mengakses /api/client/enrollments (403)', clientEnrollAdmin.status === 403, `(status ${clientEnrollAdmin.status})`);

    const clientEnrollCons = await api('GET', '/api/client/enrollments', { token: tokenC });
    check('Konsultan ditolak mengakses /api/client/enrollments (403)', clientEnrollCons.status === 403, `(status ${clientEnrollCons.status})`);

    const clientEnrollOwner = await api('GET', '/api/client/enrollments', { token: tokenO });
    check('Owner ditolak mengakses /api/client/enrollments (403)', clientEnrollOwner.status === 403, `(status ${clientEnrollOwner.status})`);

    const clientEnrollA = await api('GET', '/api/client/enrollments', { token: tokenA });
    check('Klien bisa mengakses riwayat kelas /api/client/enrollments (200)', clientEnrollA.status === 200 && Array.isArray(clientEnrollA.data?.data), `(status ${clientEnrollA.status})`);

    // 14h. Penjadwalan Sesi Konsultasi (Zoom/Offline) & Pengaturan Dinamis Admin
    const optAnon = await api('GET', '/api/settings/consultation-options');
    check('Endpoint /api/settings/consultation-options tanpa token ditolak (401)', optAnon.status === 401, `(status ${optAnon.status})`);

    const optClient = await api('GET', '/api/settings/consultation-options', { token: tokenA });
    const leakedEmail = Array.isArray(optClient.data?.data?.consultants) && optClient.data.data.consultants.some((c) => c.email !== undefined);
    check('Klien bisa membaca opsi sesi & pembimbing tersedia tanpa kebocoran email PII',
        optClient.status === 200 && Array.isArray(optClient.data?.data?.consultants) && !leakedEmail,
        `(status ${optClient.status})`
    );

    const badZoom = await api('POST', '/api/consultations', {
        token: tokenA,
        json: {
            service_id: serviceId,
            manuscript_title: 'Paper Zoom Tanpa Jadwal Uji Keamanan',
            consultation_mode: 'zoom',
        },
    });
    check('Pengajuan konsultasi Zoom tanpa tanggal/jam usulan ditolak (400)', badZoom.status === 400, `(status ${badZoom.status})`);

    const okZoom = await api('POST', '/api/consultations', {
        token: tokenA,
        json: {
            service_id: serviceId,
            manuscript_title: 'Paper Zoom Dengan Usulan Jadwal Uji Keamanan',
            consultation_mode: 'zoom',
            requested_session_at: '2026-12-20 14:00:00',
        },
    });
    const zoomConsId = okZoom.data?.data?.id;
    check('Pengajuan konsultasi Zoom valid berhasil dibuat', success(okZoom.status) && Boolean(zoomConsId), `(status ${okZoom.status})`);

    if (zoomConsId) {
        const sesClient = await api('PATCH', `/api/consultations/${zoomConsId}/session`, {
            token: tokenA,
            json: { session_status: 'confirmed', scheduled_at: '2026-12-20 14:00:00', meeting_link: 'https://zoom.us/j/123456' },
        });
        check('Klien ditolak mengubah jadwal sesi resmi (403)', sesClient.status === 403, `(status ${sesClient.status})`);

        const sesOwner = await api('PATCH', `/api/consultations/${zoomConsId}/session`, {
            token: tokenO,
            json: { session_status: 'confirmed', scheduled_at: '2026-12-20 14:00:00', meeting_link: 'https://zoom.us/j/123456' },
        });
        check('Owner ditolak mengubah jadwal sesi resmi (403)', sesOwner.status === 403, `(status ${sesOwner.status})`);

        const sesUnassignedCons = await api('PATCH', `/api/consultations/${zoomConsId}/session`, {
            token: tokenC,
            json: { session_status: 'confirmed', scheduled_at: '2026-12-20 14:00:00', meeting_link: 'https://zoom.us/j/123456' },
        });
        check('Konsultan yang belum ditugaskan ditolak mengubah jadwal sesi (403)', sesUnassignedCons.status === 403, `(status ${sesUnassignedCons.status})`);

        const sesXssLink = await api('PATCH', `/api/consultations/${zoomConsId}/session`, {
            token: admin,
            json: { consultation_mode: 'zoom', session_status: 'confirmed', scheduled_at: '2026-12-20 14:00:00', meeting_link: 'javascript:alert(1)' },
        });
        check('Admin ditolak menyimpan link meeting berbahaya (javascript:) (400)', sesXssLink.status === 400, `(status ${sesXssLink.status})`);

        const sesAdminOk = await api('PATCH', `/api/consultations/${zoomConsId}/session`, {
            token: admin,
            json: { consultation_mode: 'zoom', session_status: 'confirmed', scheduled_at: '2026-12-20 14:00:00', meeting_link: 'https://zoom.us/j/987654321' },
        });
        check('Admin berhasil mengonfirmasi jadwal sesi Zoom dan link valid (200)', sesAdminOk.status === 200, `(status ${sesAdminOk.status})`);
    }
}

async function main() {
    try {
        await run();
    } catch (err) {
        if (err.message === 'RATE_LIMIT') {
            console.log('\nTerhenti: pembatas percobaan login (429) aktif. Restart server atau tunggu 15 menit, lalu ulangi.');
        } else {
            console.log(`\nTerhenti: ${err.message}`);
        }
        process.exitCode = 1;
    }

    await cleanup();

    console.log('\n----------------------------------------');
    console.log(`LOLOS: ${pass}   GAGAL: ${fail}`);
    if (failures.length > 0) {
        console.log('\nYang gagal:');
        failures.forEach((f) => console.log(`  - ${f}`));
        process.exitCode = 1;
    }
    await pool.end();
}

main();