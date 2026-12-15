import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, LogIn, Mail, ShieldCheck } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { useAuth, ROLE_HOME } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { authApi, getErrorMessage, getFieldErrors } from '../../services/api.js';

const DEMO_ACCOUNTS = [
  { role: 'Worker', email: 'worker@kaamly.com', password: 'Worker@123' },
  { role: 'Employer', email: 'employer@kaamly.com', password: 'Employer@123' },
  { role: 'Admin', email: 'admin@kaamly.com', password: 'Admin@123' },
];

export default function Login() {
  const { t } = useLanguage();
  const { login, loginWithOtp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  useDocumentTitle(t('nav.login'));

  const [mode, setMode] = useState('password');

  // Password form
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Email-code form
  const [otpEmail, setOtpEmail] = useState('');
  const [code, setCode] = useState('');
  const [role, setRole] = useState('worker');
  const [codeSent, setCodeSent] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const redirect = searchParams.get('redirect');

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const goHome = (data) => {
    const safeRedirect = redirect && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : null;
    const target = safeRedirect || ROLE_HOME[data.user.role];
    navigate(target, { replace: true });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});

    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login({ email: form.email.trim(), password: form.password });
      toast.success(`Welcome back, ${data.user.fullName.split(' ')[0]}`);
      goHome(data);
    } catch (loginError) {
      setError(getErrorMessage(loginError, 'Sign in failed'));
      setFieldErrors(getFieldErrors(loginError));
    } finally {
      setSubmitting(false);
    }
  };

  const sendCode = async () => {
    setError('');
    setFieldErrors({});

    const email = otpEmail.trim();
    if (!email) {
      setError('Enter your email address');
      return;
    }

    setSending(true);
    try {
      const data = await authApi.sendOtp({ email });
      setCodeSent(true);
      setIsNewUser(Boolean(data.isNewUser));
      setCode('');
      setCooldown(data.resendSeconds || 60);
      toast.success(`Code sent to ${email}`);
    } catch (sendError) {
      setError(getErrorMessage(sendError, 'Could not send the code'));
      setFieldErrors(getFieldErrors(sendError));
    } finally {
      setSending(false);
    }
  };

  const handleSendCode = async (event) => {
    event.preventDefault();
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

    setVerifying(true);
    try {
      const data = await loginWithOtp({ email: otpEmail.trim(), token: digits, role });
      toast.success(
        data.isNewUser ? 'Account created. Welcome to KAAMLY!' : `Welcome back, ${data.user.fullName.split(' ')[0]}`
      );
      goHome(data);
    } catch (verifyError) {
      setError(getErrorMessage(verifyError, 'Could not check the code'));
      setFieldErrors(getFieldErrors(verifyError));
    } finally {
      setVerifying(false);
    }
  };

  const useAnotherEmail = () => {
    setCodeSent(false);
    setCode('');
    setCooldown(0);
    setError('');
  };

  const fillDemo = (account) => {
    setForm({ email: account.email, password: account.password });
    setError('');
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setFieldErrors({});
  };

  return (
    <div className="container auth-page">
      <div className="auth-card card">
        <div className="auth-header">
          <h1>{t('auth.loginTitle')}</h1>
          <p>{t('auth.loginSubtitle')}</p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'password'}
            className={`auth-tab ${mode === 'password' ? 'active' : ''}`}
            onClick={() => switchMode('password')}
          >
            <LogIn size={16} />
            {t('auth.passwordTab')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'otp'}
            className={`auth-tab ${mode === 'otp' ? 'active' : ''}`}
            onClick={() => switchMode('otp')}
          >
            <Mail size={16} />
            {t('auth.otpTab')}
          </button>
        </div>

        {mode === 'password' && (
          <>
            <form className="form-stack" onSubmit={handleSubmit} noValidate>
              {error && <Alert type="error">{error}</Alert>}

              <Field label={t('common.email')} htmlFor="email" error={fieldErrors.email} required>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  placeholder="you@example.com"
                />
              </Field>

              <Field label={t('common.password')} htmlFor="password" error={fieldErrors.password} required>
                <div className="password-field">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={form.password}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                    placeholder="••••••••"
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

              <Button type="submit" size="lg" fullWidth icon={LogIn} loading={submitting}>
                {t('nav.login')}
              </Button>
            </form>

            <div className="demo-accounts">
              <h2>{t('auth.demoAccounts')}</h2>
              <div className="demo-grid">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    className="demo-account"
                    onClick={() => fillDemo(account)}
                  >
                    <strong>{account.role}</strong>
                    <span>{account.email}</span>
                    <span className="mono">{account.password}</span>
                  </button>
                ))}
              </div>
              <p className="muted-text">Tap an account to fill the form. For local demonstration only.</p>
            </div>
          </>
        )}

        {mode === 'otp' && !codeSent && (
          <form className="form-stack" onSubmit={handleSendCode} noValidate>
            {error && <Alert type="error">{error}</Alert>}

            <div className="otp-intro">
              <ShieldCheck size={18} />
              <p>{t('auth.otpSubtitle')}</p>
            </div>

            <Field label={t('common.email')} htmlFor="otp-email" error={fieldErrors.email} required>
              <Input
                id="otp-email"
                name="otp-email"
                type="email"
                autoComplete="email"
                value={otpEmail}
                onChange={(event) => setOtpEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </Field>

            <Button type="submit" size="lg" fullWidth icon={Mail} loading={sending}>
              {t('auth.sendCode')}
            </Button>
          </form>
        )}

        {mode === 'otp' && codeSent && (
          <form className="form-stack" onSubmit={handleVerify} noValidate>
            {error && <Alert type="error">{error}</Alert>}

            <div className="otp-sent">
              <Mail size={18} />
              <div>
                <strong>{t('auth.otpSentTo')} {otpEmail.trim()}</strong>
                <p>{t('auth.otpExpiry')}</p>
              </div>
            </div>

            <Field label={t('auth.otpCode')} htmlFor="otp-code" error={fieldErrors.token} required>
              <Input
                id="otp-code"
                name="otp-code"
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

            {isNewUser && (
              <div className="role-choice">
                <p>{t('auth.newAccountRole')}</p>
                <div className="role-options">
                  <button
                    type="button"
                    className={`role-chip ${role === 'worker' ? 'active' : ''}`}
                    onClick={() => setRole('worker')}
                  >
                    {t('auth.worker')}
                  </button>
                  <button
                    type="button"
                    className={`role-chip ${role === 'employer' ? 'active' : ''}`}
                    onClick={() => setRole('employer')}
                  >
                    {t('auth.employer')}
                  </button>
                </div>
              </div>
            )}

            <Button type="submit" size="lg" fullWidth icon={ShieldCheck} loading={verifying}>
              {t('auth.verifyCode')}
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
              <button type="button" className="link-button" onClick={useAnotherEmail}>
                <ArrowLeft size={14} /> {t('auth.changeEmail')}
              </button>
            </div>
          </form>
        )}

        <p className="auth-switch">
          {t('auth.noAccount')} <Link to="/register">{t('nav.register')}</Link>
        </p>
      </div>
    </div>
  );
}
