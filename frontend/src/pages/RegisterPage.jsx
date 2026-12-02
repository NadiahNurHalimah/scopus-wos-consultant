import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';
import { Input, Button, Spinner } from '../components/ui';

function validate(form) {
  const errs = {};
  if (!form.name.trim()) errs.name = 'auth.name_required';
  if (!form.email) errs.email = 'auth.email_required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'auth.email_invalid';
  if (!form.password) errs.password = 'auth.password_required';
  else if (form.password.length < 8) errs.password = 'auth.password_min';
  return errs;
}

export default function RegisterPage() {
  const { t } = useTranslation();
  const { register } = useAuth();
<<<<<<< Updated upstream
  const navigate = useNavigate();
=======
  const toast        = useToast();
  const navigate     = useNavigate();
>>>>>>> Stashed changes

  const [form, setForm] = useState({ name: '', email: '', password: '', whatsapp: '', institution: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiErr, setApiErr] = useState('');
  const [loading, setLoading] = useState(false);

  function change(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => { const copy = { ...e }; delete copy[name]; return copy; });
    setApiErr('');
  }

  async function submit(e) {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        whatsapp: form.whatsapp || undefined,
        institution: form.institution || undefined,
      });
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setApiErr(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-24">
      <div className="w-full max-w-md">
        <div className="text-center mb-7">
          <Link to="/" className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded-xl">
            <img src="/logo.png" alt="Scientia Advantage" className="h-20 w-auto object-contain mx-auto mb-4" />
          </Link>
          <h1 className="font-heading font-bold text-2xl text-navy tracking-tight">{t('auth.register_title')}</h1>
          <p className="text-slate-600 text-sm mt-1">{t('auth.register_subtitle')}</p>
        </div>

        <div className="card shadow-lg border border-slate-200/80 border-t-4 border-t-teal">
          {apiErr && (
            <div role="alert" className="mb-4 bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm font-medium">
              {apiErr}
            </div>
          )}

          <form onSubmit={submit} noValidate className="space-y-4">
            <Input
              id="name" name="name" type="text"
              label={t('auth.name')}
              value={form.name} onChange={change}
              placeholder="Nama lengkap Anda"
              autoComplete="name"
              error={errors.name ? t(errors.name) : ''}
              required
            />
            <Input
              id="email" name="email" type="email"
              label={t('auth.email')}
              value={form.email} onChange={change}
              placeholder="email anda@gmail.com"
              autoComplete="email"
              error={errors.email ? t(errors.email) : ''}
              required
            />
            <Input
              id="password" name="password"
              type={showPassword ? 'text' : 'password'}
              label={t('auth.password')}
              value={form.password} onChange={change}
              placeholder="Min. 8 karakter"
              autoComplete="new-password"
              error={errors.password ? t(errors.password) : ''}
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-500 hover:text-navy transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded p-1"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              }
            />
            <Input
              id="whatsapp" name="whatsapp" type="tel"
              label={`${t('auth.whatsapp')} (opsional)`}
              value={form.whatsapp} onChange={change}
              placeholder="+62812..."
              autoComplete="tel"
            />
            <Input
              id="institution" name="institution" type="text"
              label={`${t('auth.institution')} (opsional)`}
              value={form.institution} onChange={change}
              placeholder="Universitas / Lembaga Anda"
            />
            <Button type="submit" variant="gold" className="w-full !mt-6" disabled={loading} aria-busy={loading}>
              {loading ? (
                <>
                  <Spinner size="sm" />
                  <span>{t('auth.registering')}</span>
                </>
              ) : (
                t('auth.register_btn')
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600 mt-5">
            {t('auth.have_account')}{' '}
            <Link to="/masuk" className="text-teal-dark font-semibold hover:text-navy hover:underline underline-offset-2 transition-colors duration-150">
              {t('nav.login')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
