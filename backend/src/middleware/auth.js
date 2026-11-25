const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'scientia_advantage_secure_jwt_token_key_2026_x89a0f';

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Silakan login terlebih dahulu' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    res.status(401).json({ message: 'Sesi tidak valid atau sudah berakhir' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
