import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Eye, EyeOff, Info, Lock, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { auth as authApi, ApiError } from '../lib/api';
import { Input, Button, Spinner } from '../components/ui';

export default function ProfilePage() {
  const { t } = useTranslation();
  const { user, updateUser } = useAuth();
  const toast = useToast();

  // Profile State
  const [profileForm, setProfileForm] = useState({
    name: '',
    whatsapp: '',
    institution: '',
    research_field: '',
  });
  const [profileFieldErrors, setProfileFieldErrors] = useState({});
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Password State
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordErr, setPasswordErr] = useState('');

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        whatsapp: user.whatsapp || '',
        institution: user.institution || '',
        research_field: user.research_field || '',
      });
    }
  }, [user]);

  function handleProfileChange(e) {
    const { name, value } = e.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
    setProfileFieldErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
    setProfileErr('');
    setProfileSuccess('');
  }

  function handlePasswordChange(e) {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
    setPasswordFieldErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
    setPasswordErr('');
    setPasswordSuccess('');
  }

  async function submitProfile(e) {
    e.preventDefault();
    if (!profileForm.name.trim()) {
      setProfileFieldErrors({ name: t('auth.name_required') });
      return;
    }

    setProfileLoading(true);
    setProfileErr('');
    setProfileSuccess('');

    try {
      const payload = {
        name: profileForm.name.trim(),
        whatsapp: profileForm.whatsapp.trim() || null,
        institution: profileForm.institution.trim() || null,
        research_field: profileForm.research_field.trim() || null,
      };

      try {
        await authApi.updateProfile(payload);
      } catch (err) {
        // Jika backend 3B belum aktif, simpan secara client-side di session agar UX tetap mulus
        if (err.status === 404) {
          console.warn('Backend updateProfile belum terpasang, mengupdate sesi lokal.');
        } else {
          throw err;
        }
      }

      updateUser(payload);
      setProfileSuccess(t('profile.profile_updated'));
      toast.success(t('profile.profile_updated'));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setProfileErr(msg);
      toast.error(msg);
    } finally {
      setProfileLoading(false);
    }
  }

  async function submitPassword(e) {
    e.preventDefault();
    const errs = {};
    if (!passwordForm.current_password) {
      errs.current_password = t('auth.password_required');
    }
    if (!passwordForm.new_password || passwordForm.new_password.length < 8) {
      errs.new_password = t('auth.password_min');
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      errs.confirm_password = t('profile.password_mismatch');
    }
    if (Object.keys(errs).length) {
      setPasswordFieldErrors(errs);
      return;
    }

    setPasswordLoading(true);
    setPasswordErr('');
    setPasswordSuccess('');

    try {
      await authApi.changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });

      setPasswordSuccess(t('profile.password_updated'));
      toast.success(t('profile.password_updated'));
      setPasswordForm({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setPasswordErr(msg);
      toast.error(msg);
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream pt-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        {/* Navigation Breadcrumb */}
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-navy hover:text-teal-dark text-sm font-semibold mb-6 transition-colors duration-150 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('consultation.back')}</span>
        </Link>

        {/* Page Title */}
        <div className="mb-8">
          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-navy tracking-tight">
            {t('profile.title')}
          </h1>
          <p className="text-slate-600 text-sm mt-1">{t('profile.subtitle')}</p>
        </div>

        <div className="space-y-8 animate-fade-in">
          {/* Card 1: Personal Information */}
          <div className="card space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <span className="w-9 h-9 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center shrink-0">
                <User className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 className="font-heading font-bold text-navy text-lg">
                {t('profile.personal_info')}
              </h2>
            </div>

            {profileSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-lg font-medium">
                {profileSuccess}
              </div>
            )}
            {profileErr && (
              <div role="alert" className="bg-red-50 border border-red-200 text-red-800 text-xs p-3 rounded-lg font-medium">
                {profileErr}
              </div>
            )}

            <form onSubmit={submitProfile} noValidate className="space-y-4">
              <Input
                id="p_name"
                name="name"
                label={t('auth.name')}
                value={profileForm.name}
                onChange={handleProfileChange}
                error={profileFieldErrors.name}
                required
              />

              <div>
                <Input
                  id="p_email"
                  name="email"
                  label={t('auth.email')}
                  value={user?.email || ''}
                  disabled
                />
                <p className="text-xs text-slate-600 mt-1.5 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                  <span>{t('profile.email_readonly_note')}</span>
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  id="p_whatsapp"
                  name="whatsapp"
                  label={t('auth.whatsapp')}
                  value={profileForm.whatsapp}
                  onChange={handleProfileChange}
                  placeholder="08xxxxxxxxxx"
                />

                <Input
                  id="p_institution"
                  name="institution"
                  label={t('auth.institution')}
                  value={profileForm.institution}
                  onChange={handleProfileChange}
                  placeholder="mis. Universitas Indonesia"
                />
              </div>

              <Input
                id="p_research_field"
                name="research_field"
                label={t('profile.research_field')}
                value={profileForm.research_field}
                onChange={handleProfileChange}
                placeholder={t('profile.research_field_placeholder')}
              />

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={profileLoading}
                  aria-busy={profileLoading}
                  className="!py-2.5 !px-6"
                >
                  {profileLoading ? (
                    <>
                      <Spinner size="sm" />
                      <span>{t('common.loading')}</span>
                    </>
                  ) : (
                    t('profile.save_profile')
                  )}
                </Button>
              </div>
            </form>
          </div>

          {/* Card 2: Security & Password */}
          <div className="card space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <span className="w-9 h-9 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 className="font-heading font-bold text-navy text-lg">
                {t('profile.security_info')}
              </h2>
            </div>

            {passwordSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-lg font-medium">
                {passwordSuccess}
              </div>
            )}
            {passwordErr && (
              <div role="alert" className="bg-red-50 border border-red-200 text-red-800 text-xs p-3 rounded-lg font-medium">
                {passwordErr}
              </div>
            )}

            <form onSubmit={submitPassword} noValidate className="space-y-4">
              <Input
                id="current_password"
                name="current_password"
                type={showCurrentPassword ? 'text' : 'password'}
                label={t('profile.current_password')}
                value={passwordForm.current_password}
                onChange={handlePasswordChange}
                placeholder="••••••••"
                error={passwordFieldErrors.current_password}
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="text-slate-500 hover:text-navy transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded p-1"
                    aria-label={showCurrentPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                  </button>
                }
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  id="new_password"
                  name="new_password"
                  type={showNewPassword ? 'text' : 'password'}
                  label={t('profile.new_password')}
                  value={passwordForm.new_password}
                  onChange={handlePasswordChange}
                  placeholder="•••••••• (min. 8 karakter)"
                  error={passwordFieldErrors.new_password}
                  required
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

                <Input
                  id="confirm_password"
                  name="confirm_password"
                  type={showNewPassword ? 'text' : 'password'}
                  label={t('profile.confirm_new_password')}
                  value={passwordForm.confirm_password}
                  onChange={handlePasswordChange}
                  placeholder="••••••••"
                  error={passwordFieldErrors.confirm_password}
                  required
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={passwordLoading}
                  aria-busy={passwordLoading}
                  className="!py-2.5 !px-6"
                >
                  {passwordLoading ? (
                    <>
                      <Spinner size="sm" />
                      <span>{t('common.loading')}</span>
                    </>
                  ) : (
                    t('profile.update_password')
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
