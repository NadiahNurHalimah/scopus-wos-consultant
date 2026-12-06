require('dotenv').config({ quiet: true });

const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const pool = require('./src/config/db');
const authRoutes         = require('./src/routes/auth');
const serviceRoutes      = require('./src/routes/services');
const adminRoutes        = require('./src/routes/admin');
const consultationRoutes = require('./src/routes/consultations');
const manuscriptRoutes   = require('./src/routes/manuscripts');
const settingRoutes      = require('./src/routes/settings');
const paymentRoutes      = require('./src/routes/payments');
const messageRoutes      = require('./src/routes/messages');
const publicRoutes       = require('./src/routes/public');
const consultantRoutes   = require('./src/routes/consultant');
const clientRoutes       = require('./src/routes/client');

const app = express();

app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      if (
        process.env.NODE_ENV !== 'production' &&
        /^http:\/\/(localhost|127\.0\.0\.1):517\d$/.test(origin)
      ) {
        return cb(null, true);
      }
      return cb(null, false);
    },
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', db: 'disconnected' });
  }
});

app.use('/api/auth',          authRoutes);
app.use('/api/services',      serviceRoutes);
app.use('/api/admin',         adminRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/manuscripts',   manuscriptRoutes);
app.use('/api/settings',      settingRoutes);
app.use('/api/payments',      paymentRoutes);
app.use('/api/messages',      messageRoutes);
app.use('/api/public',        publicRoutes);
app.use('/api/consultant',    consultantRoutes);
app.use('/api/client',        clientRoutes);

// 404 khusus endpoint /api/* agar tidak tertelan SPA fallback
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan' });
});

// Production / cPanel: sajikan berkas statis frontend/dist dengan SPA fallback ke index.html
const frontendDistDir = process.env.FRONTEND_DIST_DIR
  ? path.resolve(process.env.FRONTEND_DIST_DIR)
  : path.resolve(__dirname, '..', 'frontend', 'dist');
const frontendIndexHtml = path.join(frontendDistDir, 'index.html');

if (process.env.NODE_ENV === 'production' && fs.existsSync(frontendIndexHtml)) {
  app.use(
    express.static(frontendDistDir, {
      maxAge: '7d',
      index: false,
    })
  );

  // Semua rute non-/api (mis. /cek-paper, /referensi-paper/:uuid, /program/:slug) diarahkan ke index.html
  app.get(/^\/(?!api(?:\/|$)).*/, (req, res) => {
    res.sendFile(frontendIndexHtml);
  });
}

app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan' });
});

app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]:', err);
  const isDev = process.env.NODE_ENV !== 'production';
  let message = 'Terjadi kesalahan pada server';
  if (err.code === 'ECONNREFUSED') {
    message = 'Gagal terhubung ke database MySQL. Pastikan service MySQL / XAMPP sudah aktif.';
  } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
    message = 'Akses database ditolak. Periksa DB_USER dan DB_PASSWORD pada file .env.';
  } else if (err.code === 'ER_BAD_DB_ERROR') {
    message = 'Database belum dibuat. Jalankan "npm run db:setup" di folder backend.';
  } else if (err.code === 'ER_NO_SUCH_TABLE') {
    message = 'Tabel database belum lengkap atau migrasi belum dijalankan. Jalankan "npm run db:setup" di folder backend.';
  } else if (err.code === 'ER_BAD_FIELD_ERROR') {
    message = 'Kolom database belum lengkap atau migrasi terbaru belum dijalankan. Jalankan "npm run db:setup" di folder backend.';
  }
  res.status(500).json({
    message,
    ...(isDev && { error_detail: err.message, code: err.code }),
  });
});

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, (err) => {
  if (err) return;
  console.log(`API berjalan di port ${PORT}`);
});
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[PORT BENTROK] Port ${PORT} sudah digunakan proses lain. Matikan proses Node lama terlebih dahulu sebelum menjalankan server.`);
    process.exit(1);
  }
  console.error('[SERVER LISTEN ERROR]:', err);
});

module.exports = app;
