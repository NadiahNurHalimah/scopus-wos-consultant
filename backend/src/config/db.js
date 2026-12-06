require('dotenv').config({ quiet: true });
const mysql = require('mysql2/promise');

// Hindari jeda/gagal resolusi IPv6 (::1) untuk 'localhost' di Node.js 18+ Linux saat MySQL mendengar di IPv4
const rawHost = process.env.DB_HOST || '127.0.0.1';
const dbHost = rawHost.toLowerCase() === 'localhost' ? '127.0.0.1' : rawHost;

const pool = mysql.createPool({
  host: dbHost,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
  database: process.env.DB_NAME || 'scientia',
  waitForConnections: true,
  connectionLimit: 10,
  connectTimeout: 8000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  charset: 'utf8mb4',
});

module.exports = pool;
