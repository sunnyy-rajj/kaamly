import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Eye, EyeOff, HelpingHand, Mail, ShieldCheck } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { authApi, getErrorMessage, getFieldErrors } from '../../services/api.js';

export default function Register() {
  const { t } = useLanguage();
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  useDocumentTitle(t('nav.register'));

  const [role, setRole] = useState(searchParams.get('role') === 'employer' ? 'employer' : 'worker');
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Email check step
  const [step, setStep] = useState('details');
  const [emailCheck, setEmailCheck] = useState(null); // null = still checking
  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    authApi
      .otpStatus()
      .then((data) => active && setEmailCheck(Boolean(data.enabled)))
      .catch(() => active && setEmailCheck(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const payload = () => ({
    role,
    fullName: form.fullName.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    password: form.password,
  });

  const finish = (data) => {
    toast.success('Account created. Welcome to KAAMLY!');
    navigate(role === 'worker' ? '/worker/profile' : '/employer/profile', { replace: true, state: data });
  };

  const sendCode = async () => {
    setError('');
    setSending(true);
    try {
      const data = await authApi.sendOtp({ email: form.email.trim(), purpose: 'register' });
      setStep('code');
      setCode('');
      setCooldown(data.resendSeconds || 60);
      toast.success(`Code sent to ${form.email.trim()}`);
    } catch (sendError) {
      setError(getErrorMessage(sendError, 'Could not send the code'));
      setFieldErrors(getFieldErrors(sendError));
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});

    const errors = {};
    if (form.fullName.trim().length < 3) errors.fullName = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errors.email = 'Enter a valid email address';
    if (!/^[0-9+\-\s()]{7,16}$/.test(form.phone.trim())) errors.phone = 'Enter a valid 10 digit phone number';
    if (form.password.length < 6) errors.password = 'Password must be at least 6 characters';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError('Please check the highlighted fields');
      return;
    }

    let otpRequired = emailCheck;
    if (otpRequired === null) {
      try {
        const status = await authApi.otpStatus();
        otpRequired = Boolean(status.enabled);
        setEmailCheck(otpRequired);
      } catch {
        otpRequired = false;
        setEmailCheck(false);
      }
    }

    // Email checks are off on this server: create the account right away.
    if (otpRequired === false) {
      setSubmitting(true);
      try {
        finish(await register(payload()));
      } catch (registerError) {
        setError(getErrorMessage(registerError, 'Registration failed'));
        setFieldErrors(getFieldErrors(registerError));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    await sendCode();
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});

    const digits = code.replace(/\D/g, '');
    if (digits.length !== 6) {
      setError('Enter the 6-digit code from your email');
      return;
    }

    setSubmitting(true);
    try {
      finish(await register({ ...payload(), token: digits }));
    } catch (registerError) {
      setError(getErrorMessage(registerError, 'Registration failed'));
      setFieldErrors(getFieldErrors(registerError));
    } finally {
      setSubmitting(false);
    }
  };

  const backToDetails = () => {
    setStep('details');
    setCode('');
    setCooldown(0);
    setError('');
    setFieldErrors({});
  };

  if (step === 'code') {
    return (
      <div className="container auth-page auth-page-wide">
        <div className="auth-card card">
          <div className="auth-header">
            <h1>{t('auth.verifyEmailTitle')}</h1>
            <p>{t('auth.verifyEmailSubtitle')}</p>
          </div>

          <form className="form-stack" onSubmit={handleVerify} noValidate>
            {error && <Alert type="error">{error}</Alert>}

            <div className="otp-sent">
              <Mail size={18} />
              <div>
                <strong>
                  {t('auth.otpSentTo')} {form.email.trim()}
                </strong>
                <p>{t('auth.otpExpiry')}</p>
              </div>
            </div>

            <Field label={t('auth.otpCode')} htmlFor="register-code" error={fieldErrors.token} required>
              <Input
                id="register-code"
                name="register-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="otp-input"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                autoFocus
              />
            </Field>

            <Button type="submit" size="lg" fullWidth icon={ShieldCheck} loading={submitting}>
              {t('auth.verifyAndCreate')}
            </Button>

            <div className="otp-actions">
              <button
                type="button"
                className="link-button"
                onClick={sendCode}
                disabled={cooldown > 0 || sending}
              >
                {cooldown > 0 ? `${t('auth.resendIn')} ${cooldown}s` : t('auth.resendCode')}
              </button>
              <button type="button" className="link-button" onClick={backToDetails}>
                <ArrowLeft size={14} /> {t('auth.editDetails')}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="container auth-page auth-page-wide">
      <div className="auth-card card">
        <div className="auth-header">
          <h1>{t('auth.registerTitle')}</h1>
          <p>{t('auth.registerSubtitle')}</p>
        </div>

        <div className="role-picker" role="radiogroup" aria-label="Account type">
          <button
            type="button"
            role="radio"
            aria-checked={role === 'worker'}
            className={`role-option ${role === 'worker' ? 'selected' : ''}`}
            onClick={() => setRole('worker')}
          >
            <span className="role-icon">
              <HelpingHand size={22} />
            </span>
            <strong>{t('auth.worker')}</strong>
            <span>{t('auth.workerHint')}</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={role === 'employer'}
            className={`role-option ${role === 'employer' ? 'selected' : ''}`}
            onClick={() => setRole('employer')}
          >
            <span className="role-icon">
              <Briefcase size={22} />
            </span>
            <strong>{t('auth.employer')}</strong>
            <span>{t('auth.employerHint')}</span>
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          {error && <Alert type="error">{error}</Alert>}

          <div className="form-grid">
            <Field label={t('auth.fullName')} htmlFor="fullName" error={fieldErrors.fullName} required>
              <Input
                id="fullName"
                autoComplete="name"
                value={form.fullName}
                onChange={(event) => update('fullName', event.target.value)}
                placeholder="Ramesh Kumar"
              />
            </Field>

            <Field label={t('common.phone')} htmlFor="phone" error={fieldErrors.phone} required>
              <Input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
                placeholder="98450 12345"
              />
            </Field>
          </div>

          <Field
            label={t('common.email')}
            htmlFor="email"
            error={fieldErrors.email}
            hint={emailCheck ? t('auth.emailVerifyHint') : undefined}
            required
          >
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
              placeholder="you@example.com"
            />
          </Field>

          <Field
            label={t('common.password')}
            htmlFor="password"
            error={fieldErrors.password}
            hint={t('auth.passwordHint')}
            required
          >
            <div className="password-field">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                placeholder="At least 6 characters"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </Field>

          <Button type="submit" size="lg" fullWidth loading={submitting || sending}>
            {emailCheck ? t('auth.sendCode') : t('nav.register')}
          </Button>
        </form>

        <p className="auth-switch">
          {t('auth.haveAccount')} <Link to="/login">{t('nav.login')}</Link>
        </p>
      </div>
    </div>
  );
}
