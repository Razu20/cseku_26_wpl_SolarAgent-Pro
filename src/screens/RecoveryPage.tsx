'use client';
import { LocaleElement as L } from '../i18n/LocaleProvider';

import { PasswordInput } from '../components/PasswordInput';
import { SiteImage } from '../components/SiteImage';
import { FiSun, FiArrowLeft, FiArrowRight, FiMail, FiLock, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { LanguageSwitcher } from '../i18n/LocaleProvider';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';

export function RecoveryPage({ reset = false }: { reset?: boolean }) {
  const [token, setToken] = useState('');
  const [ready, setReady] = useState(!reset);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!reset) return;
    const readResetLink = () => {
      const value = new URLSearchParams(window.location.hash.slice(1)).get('token') || '';
      setToken(/^[a-f0-9]{64}$/.test(value) ? value : '');
      setMessage(''); setError('');
      window.history.replaceState(null, '', window.location.pathname);
      setReady(true);
    };
    readResetLink();
    window.addEventListener('hashchange', readResetLink);
    return () => window.removeEventListener('hashchange', readResetLink);
  }, [reset]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || (reset && !token)) return;
    setError('');
    if (reset && password !== confirmation) { setError('Passwords do not match. Please enter the same password in both fields.'); return; }
    setBusy(true);
    try {
      const result = await api<{ message: string }>(`/auth/${reset ? 'reset-password' : 'forgot-password'}`, {
        method: 'POST', body: JSON.stringify(reset ? { token, newPassword: password } : { email: email.trim().toLowerCase() }),
      });
      if (reset) {
        for (const key of ['token', 'role', 'user']) localStorage.removeItem(`solaragent.${key}`);
        setPassword(''); setConfirmation('');
      }
      setMessage(result.message || (reset ? 'Your password has been updated. Sign in with your new password.' : 'If an account matches this email, you’ll receive a password reset link.'));
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to complete your request. Please try again.'); }
    finally { setBusy(false); }
  }
  const invalidLink = reset && ready && !token;
  return <L as="div" className="auth-experience recovery-experience">
    <L as="header" className="auth-site-header"><LanguageSwitcher /><Link className="public-brand" href="/"><FiSun aria-hidden="true" />SolarAgent<L as="span">Pro</L></Link><Link href="/login" className="auth-back-link" aria-label="Back to sign in"><FiArrowLeft aria-hidden="true" />Back to sign in</Link></L>
    <L as="main" className="auth-page">
      <L as="aside" className="auth-art recovery-art"><L as="div" className="auth-art-content"><L as="span" className="eyebrow">Your energy workspace</L><L as="h2">Get back to your next project.</L><L as="p">Restore access to your equipment lists, project plans, and installation updates.</L></L><SiteImage className="auth-project-image" src="/images/home-solar-rooftop.webp" alt="Solar panels on a rooftop in daylight" width={1200} height={800} /><L as="p" className="auth-art-note"><FiLock aria-hidden="true" />Account recovery for every workspace.</L></L>
      <L as="section" className="auth-card recovery-content" aria-labelledby="recovery-title">
        <L as="span" className="recovery-symbol">{message ? <FiCheckCircle aria-hidden="true" /> : invalidLink ? <FiAlertCircle aria-hidden="true" /> : reset ? <FiLock aria-hidden="true" /> : <FiMail aria-hidden="true" />}</L>
        <L as="div" className="auth-card-heading"><L as="span" className="eyebrow">Account recovery</L><L as="h1" id="recovery-title">{message ? reset ? 'Password updated.' : 'Check your inbox.' : invalidLink ? 'Request a new link.' : reset ? 'Set a new password.' : 'Forgot your password?'}</L><L as="p">{message ? reset ? 'Your workspace is ready when you are.' : 'A reset link will be sent if this email is registered.' : invalidLink ? 'This reset link is missing or invalid. Request a new one to continue.' : reset ? 'Choose a password with at least 8 characters that you haven’t used before.' : 'Enter your account email and we’ll help you regain access.'}</L></L>
        {message ? <L as="div" className="recovery-result"><L as="p" role="status">{message}</L>{!reset && <><L as="p" className="recovery-hint">Check your spam folder if you don’t see the email.</L><L as="button" type="button" className="recovery-text-button" onClick={() => { setMessage(''); setError(''); }}>Use a different email<FiArrowRight aria-hidden="true" /></L></>}<Link className="primary-button auth-submit" href="/login">Back to sign in<FiArrowRight aria-hidden="true" /></Link></L> : invalidLink ? <Link className="primary-button auth-submit" href="/forgot-password">Request a reset link<FiArrowRight aria-hidden="true" /></Link> : <L as="form" className="auth-form" onSubmit={submit} aria-busy={busy}>
          {reset ? <><L as="label" htmlFor="recovery-password">New password<PasswordInput id="recovery-password" autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} disabled={busy} required /></L><L as="label" htmlFor="recovery-confirmation">Confirm password<PasswordInput id="recovery-confirmation" visibilityLabel="confirm password" autoComplete="new-password" minLength={8} maxLength={128} value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={busy} required /></L></> : <L as="label" htmlFor="recovery-email">Email address<L as="input" id="recovery-email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} disabled={busy} required /></L>}
          {error && <L as="p" className="recovery-error" role="alert"><FiAlertCircle aria-hidden="true" /><L as="span">{error}</L></L>}
          <L as="button" className="primary-button auth-submit" type="submit" disabled={busy || !ready}>{busy ? reset ? 'Updating password…' : 'Sending reset link…' : reset ? 'Update password' : 'Send reset link'}<FiArrowRight aria-hidden="true" /></L>
          {!reset && <L as="p" className="recovery-hint"><FiLock aria-hidden="true" />We’ll never ask you to share your password by email.</L>}
        </L>}
        {!message && <L as="p" className="recovery-return"><Link href="/login"><FiArrowLeft aria-hidden="true" />Back to sign in</Link></L>}
        <L as="p" className="recovery-support">Need help? <Link href="/contact">Contact us<FiArrowRight aria-hidden="true" /></Link></L>
      </L>
    </L>
  </L>;
}
