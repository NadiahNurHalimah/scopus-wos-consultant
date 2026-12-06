const pool = require('../config/db');

/**
 * Menghasilkan unique_code 1..999 yang tidak sedang dipakai tagihan pending lain.
 */
async function generateUniquePaymentCode(conn) {
  const [rows] = await conn.query(
    "SELECT unique_code FROM payments WHERE status = 'pending' AND unique_code > 0 FOR UPDATE"
  );
  const usedCodes = new Set(rows.map((r) => r.unique_code));

  for (let i = 0; i < 2000; i++) {
    const candidate = Math.floor(Math.random() * 999) + 1;
    if (!usedCodes.has(candidate)) {
      return candidate;
    }
  }

  for (let c = 1; c <= 999; c++) {
    if (!usedCodes.has(c)) {
      return c;
    }
  }

  return Math.floor(Math.random() * 999) + 1;
}

/**
 * Membuat baris tagihan transfer baru pada tabel payments di dalam transaksi aktif.
 */
async function createPendingPaymentForConsultation(conn, consultationId, baseAmount) {
  const cleanBase = Number(baseAmount) || 0;
  const uniqueCode = await generateUniquePaymentCode(conn);
  const totalAmount = cleanBase + uniqueCode;

  const [res] = await conn.query(
    `INSERT INTO payments (consultation_id, base_amount, unique_code, amount, method, status)
     VALUES (?, ?, ?, ?, 'transfer', 'pending')`,
    [consultationId, cleanBase, uniqueCode, totalAmount]
  );

  return res.insertId;
}

const PAYMENT_SELECT =
  'SELECT id, consultation_id, amount, base_amount, unique_code, method, status, proof_path, reject_note, created_at, updated_at FROM payments';

/**
 * Memastikan konsultasi yang aktif memiliki minimal satu baris tagihan di `payments`.
 * Berguna untuk memulihkan data konsultasi lama / seed manual yang belum memiliki baris `payments`.
 */
async function ensurePaymentForConsultation(consultationId, baseAmountHint = null) {
  const [existing] = await pool.query(
    `${PAYMENT_SELECT} WHERE consultation_id = ? ORDER BY id DESC LIMIT 1`,
    [consultationId]
  );
  if (existing.length > 0) {
    return existing[0];
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [cRows] = await conn.query(
      `SELECT c.id, c.status, s.price AS service_price
         FROM consultations c
         LEFT JOIN services s ON s.id = c.service_id
        WHERE c.id = ?
        FOR UPDATE`,
      [consultationId]
    );
    if (cRows.length === 0 || cRows[0].status === 'cancelled') {
      await conn.rollback();
      return null;
    }

    // Re-check setelah mengunci konsultasi agar bebas race condition
    const [recheck] = await conn.query(
      `${PAYMENT_SELECT} WHERE consultation_id = ? ORDER BY id DESC LIMIT 1`,
      [consultationId]
    );
    if (recheck.length > 0) {
      await conn.commit();
      return recheck[0];
    }

    const baseAmount =
      baseAmountHint !== null && baseAmountHint !== undefined
        ? Number(baseAmountHint)
        : Number(cRows[0].service_price) || 0;

    const paymentId = await createPendingPaymentForConsultation(conn, consultationId, baseAmount);
    await conn.commit();

    const [created] = await pool.query(`${PAYMENT_SELECT} WHERE id = ?`, [paymentId]);
    return created[0] || null;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  generateUniquePaymentCode,
  createPendingPaymentForConsultation,
  ensurePaymentForConsultation,
};

