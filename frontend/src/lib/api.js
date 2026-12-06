/**
 * src/lib/api.js
 * Satu-satunya modul untuk berkomunikasi dengan backend API.
 * - Menempelkan token Authorization secara otomatis
 * - Menangani 401 dengan callback logout (didaftarkan dari AuthContext)
 */

const BASE = '/api';
let _onUnauthorized = null;

/** Daftarkan callback yang dipanggil saat API menjawab 401 */
export function setUnauthorizedHandler(fn) {
  _onUnauthorized = fn;
}

/** Ambil token dari sessionStorage (tidak di-log) */
function getToken() {
  return sessionStorage.getItem('sa_token');
}

/** Simpan token */
export function saveToken(token) {
  sessionStorage.setItem('sa_token', token);
}

/** Hapus token */
export function removeToken() {
  sessionStorage.removeItem('sa_token');
}

/** Cek apakah token tersedia */
export function hasToken() {
  return Boolean(sessionStorage.getItem('sa_token'));
}

/** Helper build query string */
function toQueryString(params = {}) {
  const parts = [];
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(val)}`);
    }
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

/**
 * Request wrapper utama
 * @param {string} path - path relatif, mis. '/services'
 * @param {RequestInit} options
 */
async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...options.headers };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Jangan set Content-Type untuk FormData (biar browser atur boundary)
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const timeoutMs =
    options.timeoutMs ||
    (options.body instanceof FormData || options._blob ? 60000 : 20000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError(
        408,
        'Permintaan ke server melebihi batas waktu (timeout). Pastikan backend & database MySQL berjalan lancar.'
      );
    }
    throw new ApiError(
      0,
      'Gagal terhubung ke server aplikasi. Pastikan server frontend (npm run dev) dan backend (port 3000) sedang aktif.'
    );
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401) {
    const data = await res.json().catch(() => ({}));
    // Hanya trigger handler logout jika bukan dari endpoint login itu sendiri
    if (_onUnauthorized && !path.startsWith('/auth/login')) {
      _onUnauthorized();
    }
    throw new ApiError(res.status, data.message || 'Email atau kata sandi salah');
  }

  // Untuk download (blob)
  if (options._blob) {
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new ApiError(res.status, data.message || 'Terjadi kesalahan saat mengunduh file');
    }
    return res.blob();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallbackMsg =
      res.status >= 500 && !data.message
        ? 'Server API tidak merespons atau terjadi kesalahan. Pastikan backend dan database aktif.'
        : 'Terjadi kesalahan pada server';
    throw new ApiError(res.status, data.message || fallbackMsg);
  }
  return data;
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const auth = {
  register:       (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login:          (body) => request('/auth/login',    { method: 'POST', body: JSON.stringify(body) }),
  me:             ()     => request('/auth/me'),
  updateProfile:  (body) => request('/auth/me',       { method: 'PATCH', body: JSON.stringify(body) }),
  changePassword: (body) => request('/auth/password', { method: 'PATCH', body: JSON.stringify(body) }),
  forgotPassword: (body) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify(body) }),
  resetPassword:  (body) => request('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),
};

// ─── Services (Publik) ────────────────────────────────────────────────────────
export const services = {
  list: () => request('/services'),
};

// ─── Settings (Rekening & Pengaturan) ─────────────────────────────────────────
export const settings = {
  payment:             ()     => request('/settings/payment'),
  consultationOptions: ()     => request('/settings/consultation-options'),
  adminGet:            ()     => request('/admin/settings'),
  adminUpdate:         (body) => request('/admin/settings', { method: 'PUT', body: JSON.stringify(body) }),
};

// ─── Consultations ────────────────────────────────────────────────────────────
export const consultations = {
  create:       (body) => request('/consultations', { method: 'POST', body: JSON.stringify(body) }),
  summary:      ()     => request('/consultations/summary'),
  list:         (params) => request(`/consultations${toQueryString(params)}`),
  get:          (id)   => request(`/consultations/${id}`),
  assign:       (id, consultant_id) =>
    request(`/consultations/${id}/assign`, { method: 'PATCH', body: JSON.stringify({ consultant_id }) }),
  updateSession: (id, body) =>
    request(`/consultations/${id}/session`, { method: 'PATCH', body: JSON.stringify(body) }),
  updateStatus: (id, body) =>
    request(`/consultations/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) }),
  uploadManuscript: (id, formData) =>
    request(`/consultations/${id}/manuscripts`, { method: 'POST', body: formData }),
  submitReview: (id, formData) =>
    request(`/consultations/${id}/reviews`, { method: 'POST', body: formData }),
  downloadReviewAttachment: (reviewId) =>
    request(`/consultations/reviews/${reviewId}/attachment`, { _blob: true }),
  submitRating: (id, body) =>
    request(`/consultations/${id}/ratings`, { method: 'POST', body: JSON.stringify(body) }),
};

// ─── Payments ─────────────────────────────────────────────────────────────────
export const payments = {
  list:          (params) => request(`/payments${toQueryString(params)}`),
  uploadProof:   (consultationId, formData) =>
    request(`/consultations/${consultationId}/payments/proof`, { method: 'POST', body: formData }),
  downloadProof: (id) => request(`/payments/${id}/proof`, { _blob: true }),
  downloadInvoice: (id) => request(`/payments/${id}/invoice`, { _blob: true }),
  update:        (id, body) => request(`/payments/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
};

// ─── Messages & Diskusi ───────────────────────────────────────────────────────
export const messages = {
  list:               (consultationId, afterId) =>
    request(`/consultations/${consultationId}/messages${afterId ? `?after_id=${afterId}` : ''}`),
  send:               (consultationId, formData) =>
    request(`/consultations/${consultationId}/messages`, { method: 'POST', body: formData }),
  update:             (id, body) =>
    request(`/messages/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove:             (id) =>
    request(`/messages/${id}`, { method: 'DELETE' }),
  markRead:           (consultationId) =>
    request(`/consultations/${consultationId}/messages/read`, { method: 'PATCH' }),
  downloadAttachment: (id) => request(`/messages/${id}/attachment`, { _blob: true }),
};

// ─── Manuscripts ──────────────────────────────────────────────────────────────
export const manuscripts = {
  download: (id) => request(`/manuscripts/${id}/download`, { _blob: true }),
};

// ─── Public Fase 2 (Cek ID Paper, Diagnosa Gratis, Program & Batch) ──────────
export const publicApi = {
  tracking: {
    get: (code) => request(`/public/tracking/${encodeURIComponent(String(code || '').trim())}`),
  },
  leads: {
    create: (body) => request('/public/leads', { method: 'POST', body: JSON.stringify(body) }),
  },
  batches: {
    list:        (params)   => request(`/public/batches${toQueryString(params)}`),
    getBySlug:   (slug)     => request(`/public/batches/${encodeURIComponent(slug)}`),
    enroll:      (batchId, body) =>
      request(`/public/batches/${batchId}/enroll`, { method: 'POST', body: JSON.stringify(body) }),
    uploadProof: (enrollmentCode, formData) =>
      request(`/public/enrollments/${encodeURIComponent(enrollmentCode)}/proof`, {
        method: 'POST',
        body: formData,
      }),
  },
  references: {
    list:      (params) => request(`/public/references${toQueryString(params)}`),
    getByUuid: (uuid)   => request(`/public/references/${encodeURIComponent(uuid)}`),
  },
  articles: {
    list:      (params) => request(`/public/articles${toQueryString(params)}`),
    getBySlug: (slug)   => request(`/public/articles/${encodeURIComponent(slug)}`),
  },
  faqs: {
    list: () => request('/public/faqs'),
  },
  testimonials: {
    list: () => request('/public/testimonials'),
  },
  stats: {
    get: () => request('/public/stats'),
  },
};

// ─── Consultant Portal (Fase 4) ───────────────────────────────────────────────
export const consultant = {
  inbox:    () => request('/consultant/inbox'),
  schedule: () => request('/consultant/schedule'),
  earnings: () => request('/consultant/earnings'),
};

// ─── Client Portal ────────────────────────────────────────────────────────────
export const clientApi = {
  enrollments: () => request('/client/enrollments'),
};

// ─── Admin Management ─────────────────────────────────────────────────────────
export const admin = {
  consultants: () => request('/admin/consultants'),
  services: {
    list:   ()         => request('/admin/services'),
    create: (body)     => request('/admin/services', { method: 'POST', body: JSON.stringify(body) }),
    get:    (id)       => request(`/admin/services/${id}`),
    update: (id, body) => request(`/admin/services/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id)       => request(`/admin/services/${id}`, { method: 'DELETE' }),
  },
  leads: {
    list:   (params)   => request(`/admin/leads${toQueryString(params)}`),
    update: (id, body) => request(`/admin/leads/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  },
  batches: {
    list:   ()         => request('/admin/batches'),
    create: (body)     => request('/admin/batches', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/admin/batches/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id)       => request(`/admin/batches/${id}`, { method: 'DELETE' }),
  },
  enrollments: {
    list:          (params)   => request(`/admin/enrollments${toQueryString(params)}`),
    downloadProof: (id)       => request(`/admin/enrollments/${id}/proof`, { _blob: true }),
    update:        (id, body) => request(`/admin/enrollments/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  },
  references: {
    list:   (params)   => request(`/admin/references${toQueryString(params)}`),
    create: (body)     => request('/admin/references', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/admin/references/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id)       => request(`/admin/references/${id}`, { method: 'DELETE' }),
  },
  articles: {
    list:   (params)   => request(`/admin/articles${toQueryString(params)}`),
    create: (body)     => request('/admin/articles', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/admin/articles/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id)       => request(`/admin/articles/${id}`, { method: 'DELETE' }),
  },
  faqs: {
    list:   ()         => request('/admin/faqs'),
    create: (body)     => request('/admin/faqs', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/admin/faqs/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id)       => request(`/admin/faqs/${id}`, { method: 'DELETE' }),
  },
  testimonials: {
    list:   ()         => request('/admin/testimonials'),
    create: (body)     => request('/admin/testimonials', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/admin/testimonials/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id)       => request(`/admin/testimonials/${id}`, { method: 'DELETE' }),
  },
  reports: {
    exportCsv: (params) => request(`/admin/reports/export${toQueryString(params)}`, { _blob: true }),
  },
};
