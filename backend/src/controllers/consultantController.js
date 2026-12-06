const pool = require('../config/db');

/**
 * GET /api/consultant/inbox
 * Khusus role `consultant`.
 * Daftar konsultasi yang ditugaskan kepada konsultan beserta pesan terakhir dan unread_count,
 * diurutkan dari aktivitas terbaru (pesan terbaru atau pembaruan konsultasi).
 */
async function getConsultantInbox(req, res) {
  const consultantId = req.user.id;

  const [rows] = await pool.query(
    `SELECT c.id, c.code, c.tracking_code, c.manuscript_title, c.status,
            c.created_at, c.updated_at,
            s.name_id AS service_name_id, s.name_en AS service_name_en,
            u_client.name AS client_name, u_client.institution AS client_institution,
            (
              SELECT COUNT(*)
                FROM messages m
               WHERE m.consultation_id = c.id
                 AND m.sender_id != ?
                 AND m.is_read = 0
            ) AS unread_count,
            lm.id AS last_message_id,
            lm.body AS last_message_body,
            lm.sender_id AS last_message_sender_id,
            lm.attachment_path AS last_message_attachment,
            lm.created_at AS last_message_at,
            u_sender.name AS last_message_sender_name,
            COALESCE(lm.created_at, c.updated_at, c.created_at) AS last_activity_at
       FROM consultations c
       JOIN services s ON s.id = c.service_id
       JOIN users u_client ON u_client.id = c.client_id
       LEFT JOIN messages lm ON lm.id = (
         SELECT m2.id
           FROM messages m2
          WHERE m2.consultation_id = c.id
          ORDER BY m2.created_at DESC, m2.id DESC
          LIMIT 1
       )
       LEFT JOIN users u_sender ON u_sender.id = lm.sender_id
      WHERE c.consultant_id = ?
      ORDER BY last_activity_at DESC, c.id DESC`,
    [consultantId, consultantId]
  );

  const totalUnread = rows.reduce((sum, r) => sum + Number(r.unread_count || 0), 0);

  res.json({
    data: rows.map((r) => ({
      ...r,
      unread_count: Number(r.unread_count || 0),
      last_message_has_attachment: Boolean(r.last_message_attachment),
    })),
    summary: {
      total_threads: rows.length,
      total_unread: totalUnread,
    },
  });
}

/**
 * GET /api/consultant/schedule
 * Khusus role `consultant`.
 * Daftar konsultasi aktif milik konsultan diurutkan dari tenggat terdekat + status is_available.
 */
async function getConsultantSchedule(req, res) {
  const consultantId = req.user.id;

  const [uRows] = await pool.query(
    'SELECT id, name, is_available FROM users WHERE id = ? LIMIT 1',
    [consultantId]
  );
  const isAvailable =
    uRows.length > 0 && uRows[0].is_available !== undefined && uRows[0].is_available !== null
      ? Boolean(Number(uRows[0].is_available))
      : true;

  const [rows] = await pool.query(
    `SELECT c.id, c.code, c.tracking_code, c.manuscript_title, c.field,
            c.target_index, c.target_quartile, c.status,
            c.consultation_mode, c.requested_session_at, c.scheduled_at,
            c.session_status, c.meeting_link, c.meeting_location,
            c.deadline, c.created_at, c.updated_at,
            COALESCE(c.deadline, DATE_ADD(c.created_at, INTERVAL 7 DAY)) AS effective_deadline,
            s.name_id AS service_name_id, s.name_en AS service_name_en,
            u_client.name AS client_name, u_client.institution AS client_institution,
            (
              SELECT COUNT(*)
                FROM messages m
               WHERE m.consultation_id = c.id
                 AND m.sender_id != ?
                 AND m.is_read = 0
            ) AS unread_count
       FROM consultations c
       JOIN services s ON s.id = c.service_id
       JOIN users u_client ON u_client.id = c.client_id
      WHERE c.consultant_id = ?
        AND c.status NOT IN ('completed', 'cancelled')
      ORDER BY effective_deadline ASC, c.id ASC`,
    [consultantId, consultantId]
  );

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let dueSoon = 0;
  let overdue = 0;
  let upcomingSessions = 0;

  const items = rows.map((r) => {
    const due = new Date(r.effective_deadline);
    const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const diffDays = Math.ceil((dueStart - todayStart) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) overdue += 1;
    else if (diffDays <= 3) dueSoon += 1;
    if (
      r.consultation_mode &&
      r.consultation_mode !== 'async' &&
      ['requested', 'confirmed', 'rescheduled'].includes(r.session_status)
    ) {
      upcomingSessions += 1;
    }

    return {
      ...r,
      unread_count: Number(r.unread_count || 0),
      is_estimated_deadline: !r.deadline,
      days_remaining: diffDays,
    };
  });

  res.json({
    data: {
      is_available: isAvailable,
      summary: {
        active_count: items.length,
        due_soon_count: dueSoon,
        overdue_count: overdue,
        upcoming_sessions_count: upcomingSessions,
      },
      items,
    },
  });
}

/**
 * GET /api/consultant/earnings
 * Khusus role `consultant`.
 * Ringkasan jumlah bimbingan completed, rata-rata rating dari consultation_ratings,
 * rincian per bulan, dan total nilai layanan terkait.
 */
async function getConsultantEarnings(req, res) {
  const consultantId = req.user.id;

  const [completedRows] = await pool.query(
    `SELECT c.id, c.code, c.manuscript_title, c.updated_at, c.created_at,
            s.name_id AS service_name_id, s.name_en AS service_name_en,
            s.price AS service_price,
            u_client.name AS client_name,
            DATE_FORMAT(COALESCE(c.updated_at, c.created_at), '%Y-%m') AS month_key
       FROM consultations c
       JOIN services s ON s.id = c.service_id
       JOIN users u_client ON u_client.id = c.client_id
      WHERE c.consultant_id = ?
        AND c.status = 'completed'
      ORDER BY COALESCE(c.updated_at, c.created_at) DESC, c.id DESC`,
    [consultantId]
  );

  const [activeRows] = await pool.query(
    `SELECT COUNT(*) AS count
       FROM consultations
      WHERE consultant_id = ?
        AND status NOT IN ('completed', 'cancelled')`,
    [consultantId]
  );
  const activeCount = Number(activeRows[0]?.count || 0);

  // Ambil rating per konsultasi secara defensif bila tabel consultation_ratings ada
  const ratingMap = new Map();
  let totalRatings = 0;
  let sumRatings = 0;
  try {
    const [rRows] = await pool.query(
      `SELECT r.consultation_id, r.rating, r.comment, r.created_at
         FROM consultation_ratings r
         JOIN consultations c ON c.id = r.consultation_id
        WHERE c.consultant_id = ?`,
      [consultantId]
    );
    rRows.forEach((r) => {
      const val = Number(r.rating) || 0;
      ratingMap.set(r.consultation_id, {
        rating: val,
        comment: r.comment || null,
        created_at: r.created_at,
      });
      if (val > 0) {
        totalRatings += 1;
        sumRatings += val;
      }
    });
  } catch {
    // Jika tabel consultation_ratings belum dimigrasi, lanjut tanpa error
  }

  let totalServiceValue = 0;
  const monthlyMap = new Map();

  const recentCompleted = completedRows.map((c) => {
    const price = Number(c.service_price) || 0;
    totalServiceValue += price;
    const rat = ratingMap.get(c.id) || null;

    const mk = c.month_key || 'Unknown';
    if (!monthlyMap.has(mk)) {
      monthlyMap.set(mk, {
        month: mk,
        completed_count: 0,
        service_value: 0,
        rating_sum: 0,
        rating_count: 0,
      });
    }
    const bucket = monthlyMap.get(mk);
    bucket.completed_count += 1;
    bucket.service_value += price;
    if (rat && rat.rating > 0) {
      bucket.rating_sum += rat.rating;
      bucket.rating_count += 1;
    }

    return {
      id: c.id,
      code: c.code,
      manuscript_title: c.manuscript_title,
      client_name: c.client_name,
      service_name_id: c.service_name_id,
      service_name_en: c.service_name_en,
      service_price: price,
      completed_at: c.updated_at || c.created_at,
      rating: rat ? rat.rating : null,
      rating_comment: rat ? rat.comment : null,
    };
  });

  const monthlyBreakdown = Array.from(monthlyMap.values())
    .sort((a, b) => (a.month < b.month ? 1 : -1))
    .map((b) => ({
      month: b.month,
      completed_count: b.completed_count,
      service_value: b.service_value,
      avg_rating: b.rating_count > 0 ? Number((b.rating_sum / b.rating_count).toFixed(2)) : null,
      rating_count: b.rating_count,
    }));

  const avgRating = totalRatings > 0 ? Number((sumRatings / totalRatings).toFixed(2)) : null;

  res.json({
    data: {
      summary: {
        completed_count: completedRows.length,
        active_count: activeCount,
        total_service_value: totalServiceValue,
        avg_rating: avgRating,
        total_ratings: totalRatings,
      },
      monthly: monthlyBreakdown,
      recent_completed: recentCompleted.slice(0, 20),
    },
  });
}

/**
 * GET /api/admin/consultants
 * Khusus role `admin` & `owner` (read-only).
 * Mengembalikan daftar konsultan aktif beserta status ketersediaan dan beban bimbingan aktif.
 */
async function adminListConsultants(req, res) {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.research_field, u.is_available,
            (
              SELECT COUNT(*)
                FROM consultations c
               WHERE c.consultant_id = u.id
                 AND c.status NOT IN ('completed', 'cancelled')
            ) AS active_consultations_count
       FROM users u
      WHERE u.role = 'consultant'
        AND u.is_active = 1
      ORDER BY u.is_available DESC, active_consultations_count ASC, u.name ASC`
  );

  res.json({
    data: rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      research_field: r.research_field || null,
      is_available:
        r.is_available !== undefined && r.is_available !== null
          ? Boolean(Number(r.is_available))
          : true,
      active_consultations_count: Number(r.active_consultations_count || 0),
    })),
  });
}

module.exports = {
  getConsultantInbox,
  getConsultantSchedule,
  getConsultantEarnings,
  adminListConsultants,
};

