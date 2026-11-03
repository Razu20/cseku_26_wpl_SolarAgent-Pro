
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { PasswordInput } from '../components/PasswordInput';
import { FiSun, FiArrowRight, FiArrowLeft } from 'react-icons/fi';
import { SiteImage } from '../components/SiteImage';
import { LocaleLink as Link } from '../i18n/LocaleProvider';
import { LanguageSwitcher } from '../i18n/LocaleProvider';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { dashboardPath } from '../lib/workspace';
import { api } from '../lib/api';
import { BANGLADESH_DIVISIONS, getDistrictsByDivision, getUpazilas } from '../data/bangladeshLocations';

type Mode = 'login' | 'signup';
type Profile = {
  fullName: string;
  contactNumber: string;
  division: string;
  district: string;
  upazila: string;
  village: string;
};

export function AuthPage({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const registrationRole = mode === 'signup' && ['technician', 'supplier'].includes(params.get('role') || '') ? params.get('role')! : 'customer';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profile, setProfile] = useState<Profile>({
    fullName: '',
    contactNumber: '',
    division: '',
    district: '',
    upazila: '',
    village: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isSignup = mode === 'signup';

  const availableDistricts = profile.division ? getDistrictsByDivision(profile.division) : [];
  const availableUpazilas = profile.district ? getUpazilas(profile.district) : [];

  function onDivisionChange(div: string) {
    setProfile({
      ...profile,
      division: div,
      district: '',
      upazila: '',
    });
  }

  function onDistrictChange(dist: string) {
    setProfile({
      ...profile,
      district: dist,
      upazila: '',
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');

    if (isSignup) {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!profile.division || !profile.district || !profile.upazila || !profile.village.trim()) {
        setError('Please complete the full Bangladesh administrative location hierarchy.');
        return;
      }
    }

    setLoading(true);
    try {
      const body = isSignup ? { email, password, confirmPassword, ...profile, role: registrationRole } : { email, password };
      const result = await api<{ token: string; user: { role: string; email: string; fullName?: string } }>(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      localStorage.setItem('solaragent.token', result.token);
      localStorage.setItem('solaragent.role', result.user.role);
      localStorage.setItem('solaragent.user', JSON.stringify(result.user));

      router.push(dashboardPath(result.user.role));
    } catch (reason) {
      const msg = (reason as Error).message;
      if (msg === 'invalid_credentials') {
        setError('Invalid email or password. Please verify your credentials.');
      } else if (msg === 'email_already_registered') {
        setError('This email address is already registered. Please sign in instead.');
      } else if (msg === 'account_deactivated_contact_support') {
        setError('Your account has been deactivated. Please contact SolarAgent Pro support.');
      } else {
        setError(msg || 'Authentication failed. Please check your network connection.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <L as="div" className="auth-experience">
      <L as="header" className="auth-site-header"><LanguageSwitcher /><Link className="public-brand" href="/"><FiSun aria-hidden="true" />SolarAgent<L as="span">Pro</L></Link><Link href="/" className="auth-back-link"><FiArrowLeft aria-hidden="true" />Back to website</Link></L>
      <L as="main" className="auth-page">
      <L as="div" className="auth-art">

        <L as="div" className="auth-art-content">
          <L as="span" className="eyebrow">{isSignup ? 'Create your account' : 'Welcome back'}</L>
          <L as="h1">{isSignup ? 'Your next energy project starts here.' : 'Your energy project. All in one place.'}</L>
          <L as="p">
            Plan your system, review equipment, and follow your project from the first estimate to installation.
          </L>

        </L>
        <SiteImage className="auth-project-image" src="/images/solar-installation.jpg" fallback="/solar-energy-hero.svg" alt="Solar panels generating energy in daylight" width={1200} height={800} />
        <L as="p" className="auth-art-note">Solar. Wind. Your next step forward.</L>
      </L>

      <L as="section" className="auth-card">
        <L as="div" className="auth-card-heading">
          <L as="span" className="eyebrow">{isSignup ? 'Join the energy workspace' : 'Secure workspace access'}</L>
          <L as="h2">{isSignup ? 'Create your account' : 'Sign in'}</L>
          <L as="p">{isSignup ? 'Provide your Bangladesh installation details to get started.' : 'Continue to your workspace.'}</L>
        </L>

        <L as="form" className={`auth-form${isSignup ? ' auth-signup-form' : ''}`} onSubmit={submit}>
          {isSignup && (
            <>
              <L as="label">
                Full Name
                <L as="input"
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  placeholder="e.g., Tanvir Ahmed"
                  required
                />
              </L>

              <L as="label">
                Contact Number (Bangladesh Phone)
                <L as="input"
                  type="tel"
                  value={profile.contactNumber}
                  onChange={(e) => setProfile({ ...profile, contactNumber: e.target.value })}
                  placeholder="+8801700000000"
                  required
                />
              </L>

              <L as="div" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <L as="label">
                  Division
                  <L as="select" value={profile.division} onChange={(e) => onDivisionChange(e.target.value)} required>
                    <L as="option" value="">Select Division</L>
                    {BANGLADESH_DIVISIONS.map((div) => (
                      <L as="option" key={div} value={div}>
                        {div}
                      </L>
                    ))}
                  </L>
                </L>

                <L as="label">
                  District
                  <L as="select"
                    value={profile.district}
                    onChange={(e) => onDistrictChange(e.target.value)}
                    disabled={!profile.division}
                    required
                  >
                    <L as="option" value="">{profile.division ? 'Select District' : 'Choose Division first'}</L>
                    {availableDistricts.map((d) => (
                      <L as="option" key={d.name} value={d.name}>
                        {d.name}
                      </L>
                    ))}
                  </L>
                </L>
              </L>

              <L as="div" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <L as="label">
                  Upazila / Thana
                  <L as="select"
                    value={profile.upazila}
                    onChange={(e) => setProfile({ ...profile, upazila: e.target.value })}
                    disabled={!profile.district}
                    required
                  >
                    <L as="option" value="">{profile.district ? 'Select Upazila' : 'Choose District first'}</L>
                    {availableUpazilas.map((u) => (
                      <L as="option" key={u} value={u}>
                        {u}
                      </L>
                    ))}
                  </L>
                </L>

                <L as="label">
                  Village / Area / Ward
                  <L as="input"
                    value={profile.village}
                    onChange={(e) => setProfile({ ...profile, village: e.target.value })}
                    placeholder="e.g., Road 8/A, Ward 4"
                    required
                  />
                </L>
              </L>
            </>
          )}

          <L as="label">
            Email address
            <L as="input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              required
            />
          </L>

          <L as="label">
            Password
            <PasswordInput
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              minLength={8}
              required
            />
          </L>

          {isSignup && (
            <L as="label">
              Confirm Password
              <PasswordInput
                visibilityLabel="confirm password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                minLength={8}
                required
              />
            </L>
          )}

          {error && <L as="div" className="auth-error" role="alert"><L as="span">!</L>{error}</L>}

          <L as="button" className="primary-button auth-submit" type="submit" disabled={loading}>
            {loading ? 'Processing…' : isSignup ? 'Create account' : 'Sign in'} <FiArrowRight aria-hidden="true" />
          </L>
        </L>
        {!isSignup && <Link className="auth-forgot-link" href="/forgot-password">Forgot password?</Link>}
        <L as="p" className="auth-switch">
          {isSignup ? 'Already have an account?' : 'New to SolarAgent Pro?'}{' '}
          <Link href={isSignup ? '/login' : '/signup'}>
            {isSignup ? 'Sign in' : 'Create an account'}
          </Link>
        </L>
      </L>
      </L>
    </L>
  );
}
