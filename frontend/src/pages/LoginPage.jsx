import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { auth as authApi, ApiError } from '../lib/api';
import { Input, Button, Spinner } from '../components/ui';

function validate(form) {
  const errs = {};
  if (!form.email) errs.email = 'auth.email_required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'auth.email_invalid';
  if (!form.password) errs.password = 'auth.password_required';
  else if (form.password.length < 8) errs.password = 'auth.password_min';
  return errs;
}

export default function LoginPage() {
  const { t }      = useTranslation();
  const { login }  = useAuth();
  const toast      = useToast();
  const navigate   = useNavigate();

  // Mode: 'login' | 'forgot' | 'reset'
  const [viewMode, setViewMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [form, setForm]           = useState({ email: '', password: '' });
  const [resetForm, setResetForm] = useState({ email: '', code: '', new_password: '' });
  const [errors, setErrors]       = useState({});
  const [apiErr, setApiErr]       = useState('');
  const [apiSuccess, setApiSuccess] = useState('');
  const [loading, setLoading]     = useState(false);

  function change(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => { const copy = { ...e }; delete copy[name]; return copy; });
    setApiErr('');
    setApiSuccess('');
  }

  function changeReset(e) {
    const { name, value } = e.target;
    setResetForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => { const copy = { ...e }; delete copy[name]; return copy; });
    setApiErr('');
    setApiSuccess('');
  }

  async function submitLogin(e) {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    setApiErr('');
    try {
      await login(form.email.trim().toLowerCase(), form.password);
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setApiErr(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  async function submitRequestCode(e) {
    e.preventDefault();
    if (!resetForm.email) {
      setErrors({ email: 'auth.email_required' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetForm.email)) {
      setErrors({ email: 'auth.email_invalid' });
      return;
    }

    setLoading(true);
    setApiErr('');
    setApiSuccess('');
    try {
      const res = await authApi.forgotPassword({ email: resetForm.email.trim().toLowerCase() });
      const info = res.message || t('auth.code_sent_info');
      setApiSuccess(info);
      toast.success(info);
      setViewMode('reset');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setApiErr(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  async function submitResetPassword(e) {
    e.preventDefault();
    const errs = {};
    if (!resetForm.code.trim()) errs.code = 'auth.code_required';
    if (!resetForm.new_password) errs.new_password = 'auth.password_required';
    else if (resetForm.new_password.length < 8) errs.new_password = 'auth.password_min';

    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    setApiErr('');
    setApiSuccess('');
    try {
      const res = await authApi.resetPassword({
        email: resetForm.email.trim().toLowerCase(),
        code: resetForm.code.trim(),
        new_password: resetForm.new_password,
      });
      setApiSuccess(res.message);
      toast.success(res.message);
      // Pindah kembali ke login
      setTimeout(() => {
        setForm({ email: resetForm.email, password: '' });
        setViewMode('login');
      }, 1500);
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
        {/* Logo */}
        <div className="text-center mb-7">
          <Link to="/" className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded-xl">
            <img src="/logo.png" alt="Scientia Advantage" className="h-20 w-auto object-contain mx-auto mb-4" />
          </Link>
          <h1 className="font-heading font-bold text-2xl text-navy tracking-tight">
            {viewMode === 'login' ? t('auth.login_title') : t('auth.forgot_password_title')}
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            {viewMode === 'login' ? t('auth.login_subtitle') : t('auth.forgot_password_subtitle')}
          </p>
        </div>

        <div className="card shadow-lg border border-slate-200/80 border-t-4 border-t-teal">
          {apiErr && (
            <div role="alert" className="mb-4 bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm font-medium">
              {apiErr}
            </div>
          )}

          {apiSuccess && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-4 py-3 text-sm font-medium">
              {apiSuccess}
            </div>
          )}

          {/* VIEW: LOGIN */}
          {viewMode === 'login' && (
            <form onSubmit={submitLogin} noValidate className="space-y-5">
              <Input
                id="email" name="email" type="email"
                label={t('auth.email')}
                value={form.email}
                onChange={change}
                placeholder="anda@gmail.com"
                autoComplete="email"
                error={errors.email ? t(errors.email) : ''}
              />
              <div>
                <Input
                  id="password" name="password"
                  type={showPassword ? 'text' : 'password'}
                  label={t('auth.password')}
                  value={form.password}
                  onChange={change}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  error={errors.password ? t(errors.password) : ''}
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
                <div className="text-right mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResetForm((f) => ({ ...f, email: form.email }));
                      setApiErr('');
                      setApiSuccess('');
                      setErrors({});
                      setViewMode('forgot');
                    }}
                    className="text-xs text-teal-dark hover:text-navy hover:underline underline-offset-2 transition-colors duration-150 font-semibold"
                  >
                    {t('auth.forgot_password')}
                  </button>
                </div>
              </div>
              <Button type="submit" variant="gold" className="w-full" disabled={loading} aria-busy={loading}>
                {loading ? (
                  <>
                    <Spinner size="sm" />
                    <span>{t('auth.logging_in')}</span>
                  </>
                ) : (
                  t('auth.login_btn')
                )}
              </Button>
            </form>
          )}

          {/* VIEW: FORGOT PASSWORD (Kirim Kode) */}
          {viewMode === 'forgot' && (
            <form onSubmit={submitRequestCode} noValidate className="space-y-5">
              <Input
                id="reset_email" name="email" type="email"
                label={t('auth.email')}
                value={resetForm.email}
                onChange={changeReset}
                placeholder="anda@gmail.com"
                autoComplete="email"
                error={errors.email ? t(errors.email) : ''}
              />
              <Button type="submit" variant="gold" className="w-full" disabled={loading} aria-busy={loading}>
                {loading ? (
                  <>
                    <Spinner size="sm" />
                    <span>{t('auth.sending_code')}</span>
                  </>
                ) : (
                  t('auth.send_code')
                )}
              </Button>
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setApiErr('');
                    setApiSuccess('');
                    setErrors({});
                    setViewMode('login');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm text-teal-dark hover:text-navy font-semibold transition-colors duration-150"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>{t('auth.back_to_login')}</span>
                </button>
              </div>
            </form>
          )}

          {/* VIEW: RESET PASSWORD (Masukkan Kode & Password Baru) */}
          {viewMode === 'reset' && (
            <form onSubmit={submitResetPassword} noValidate className="space-y-4">
              <Input
                id="reset_code" name="code" type="text"
                label={t('auth.code_label')}
                value={resetForm.code}
                onChange={changeReset}
                placeholder={t('auth.code_placeholder')}
                error={errors.code ? t(errors.code) : ''}
              />
              <Input
                id="new_password" name="new_password"
                type={showNewPassword ? 'text' : 'password'}
                label={t('auth.new_password')}
                value={resetForm.new_password}
                onChange={changeReset}
                placeholder="Min. 8 karakter"
                autoComplete="new-password"
                error={errors.new_password ? t(errors.new_password) : ''}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="text-slate-500 hover:text-navy transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded p-1"
                    aria-label={showNewPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                  </button>
                }
              />
              <Button type="submit" variant="gold" className="w-full !mt-5" disabled={loading} aria-busy={loading}>
                {loading ? (
                  <>
                    <Spinner size="sm" />
                    <span>{t('auth.resetting_password')}</span>
                  </>
                ) : (
                  t('auth.reset_password_btn')
                )}
              </Button>
              <div className="flex justify-between items-center pt-2 text-xs">
                <button
                  type="button"
                  onClick={submitRequestCode}
                  disabled={loading}
                  className="text-teal-dark hover:text-navy font-semibold transition-colors duration-150"
                >
                  {t('auth.send_code')} ulang
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setApiErr('');
                    setApiSuccess('');
                    setErrors({});
                    setViewMode('login');
                  }}
                  className="inline-flex items-center gap-1 text-navy hover:text-teal-dark font-semibold transition-colors duration-150"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('auth.back_to_login')}</span>
                </button>
              </div>
            </form>
          )}

          {viewMode === 'login' && (
            <p className="text-center text-sm text-slate-600 mt-5">
              {t('auth.no_account')}{' '}
              <Link to="/daftar" className="text-teal-dark font-semibold hover:text-navy hover:underline underline-offset-2 transition-colors duration-150">
                {t('nav.register')}
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
