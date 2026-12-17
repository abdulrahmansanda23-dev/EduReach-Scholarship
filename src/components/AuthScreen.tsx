import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import { StudentLevel } from '../types/edureach';
import {
  formatStudentLevel,
  GENDER_OPTIONS,
  STUDENT_LEVEL_OPTIONS,
  validateLoginForm,
  validateRegistrationForm,
} from '../utils/edureachLogic';
import { EduReachCrest } from './SplashAndOnboarding';

type AuthMode = 'login' | 'register' | 'forgot';
type LegalDoc = 'terms' | 'privacy' | null;

export const AuthScreen: React.FC = () => {
  const {
    isSupabaseBackend,
    isDemoModeAllowed,
    isPasswordRecovery,
    authSettings,
    authError,
    clearAuthError,
    loginWithEmail,
    loginWithGoogle,
    registerWithEmail,
    resendVerificationEmail,
    checkEmailVerification,
    resetPassword,
    updatePassword,
    enterDemoMode,
  } = useEduReach();

  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [gender, setGender] = useState('');
  const [institution, setInstitution] = useState('');
  const [department, setDepartment] = useState('');
  const [faculty, setFaculty] = useState('');
  const [academicLevel, setAcademicLevel] = useState<StudentLevel>('100');
  const [stateOfOrigin, setStateOfOrigin] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDoc>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setErrorMessage(null);
    clearAuthError();
    setStatusMessage(null);
    setPendingVerificationEmail(null);
  };

  const formatAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();
    if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
      return 'This sign-in method is not enabled for this Supabase project. Enable it in Supabase Dashboard → Authentication → Providers.';
    }
    if (lower.includes('email not confirmed') || lower.includes('verify your email')) {
      return 'Please verify your email address before logging in. Check your inbox or click Resend Verification below.';
    }
    if (lower.includes('invalid login credentials') || lower.includes('invalid credentials')) {
      return 'Incorrect email or password. Please verify your credentials and try again.';
    }
    if (lower.includes('already registered') || lower.includes('user already exists')) {
      return 'An account with this email already exists. Try signing in instead.';
    }
    if (lower.includes('weak password') || lower.includes('password should be at least')) {
      return 'Password is too weak. Use at least 8 characters with letters and numbers.';
    }
    if (lower.includes('suspended')) {
      return 'Your account has been suspended by an administrator. Please contact EduReach support.';
    }
    if (lower.includes('registrations_closed') || lower.includes('registrations are currently closed')) {
      return 'New student registrations are currently closed by an administrator.';
    }
    if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('for security purposes')) {
      return 'Too many attempts. Please wait a moment before trying again.';
    }
    if (lower.includes('failed to fetch') || lower.includes('network')) {
      return 'Network error. Please check your internet connection and try again.';
    }
    if (lower.includes('same_password') || lower.includes('different from the old password')) {
      return 'Your new password must be different from your current password.';
    }
    if (lower.includes('signups not allowed')) {
      return 'New student registrations are currently disabled.';
    }
    return msg;
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    clearAuthError();
    setStatusMessage(null);
    const errors = validateLoginForm(email, password);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors as Record<string, string>);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await loginWithEmail(email, password, rememberSession);
    } catch (err) {
      const formatted = formatAuthError(err);
      setErrorMessage(formatted);
      if (formatted.includes('verify your email')) {
        setPendingVerificationEmail(email.trim());
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    clearAuthError();
    setStatusMessage(null);
    setSubmitting(true);
    try {
      await loginWithGoogle(rememberSession);
    } catch (err) {
      setErrorMessage(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    clearAuthError();
    setStatusMessage(null);

    if (!authSettings.registrationsOpen) {
      setErrorMessage('New student registrations are currently closed by an administrator.');
      return;
    }

    const errors = validateRegistrationForm({
      fullName,
      email,
      phoneNumber,
      gender,
      institution,
      department,
      faculty,
      stateOfOrigin,
      password,
      confirmPassword,
      acceptedTerms,
      requireExtendedProfile: true,
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors as Record<string, string>);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      const { requiresEmailVerification } = await registerWithEmail({
        fullName,
        email,
        phoneNumber,
        gender,
        institution,
        department,
        faculty,
        courseOfStudy: department.trim() || 'General Studies',
        academicLevel,
        stateOfOrigin,
        password,
      });
      if (requiresEmailVerification) {
        setPendingVerificationEmail(email.trim());
        setStatusMessage(
          `Account created! We sent a verification link to ${email.trim()}. Please confirm your email before signing in.`
        );
      }
    } catch (err) {
      setErrorMessage(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setFieldErrors({ email: 'Enter a valid email address.' });
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await resetPassword(trimmed);
      setStatusMessage(`Password reset instructions have been sent to ${trimmed}.`);
    } catch (err) {
      setErrorMessage(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setFieldErrors({ password: 'Password must be at least 8 characters with a letter and a number.' });
      return;
    }
    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'Passwords do not match.' });
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await updatePassword(password);
      setStatusMessage('Your password has been updated.');
    } catch (err) {
      setErrorMessage(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationEmail) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await resendVerificationEmail(pendingVerificationEmail);
      setStatusMessage(`Verification link re-sent to ${pendingVerificationEmail}.`);
    } catch (err) {
      setErrorMessage(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const verified = await checkEmailVerification();
      if (!verified) {
        setErrorMessage('Email is not verified yet. Please click the link sent to your inbox first.');
      }
    } catch (err) {
      setErrorMessage(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1324] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
        {/* Left Branded Panel */}
        <div className="bg-gradient-to-br from-[#142B52] via-[#263E91] to-[#3D52D5] text-white p-6 sm:p-9 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <EduReachCrest className="w-14 h-12 shrink-0" />
              <div>
                <span className="text-xl font-bold tracking-tight block">EduReach</span>
                <span className="text-xs text-slate-200">Learn · Grow · Achieve</span>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold leading-snug mb-2.5 text-balance">
              {isPasswordRecovery || mode === 'forgot'
                ? 'Account Recovery'
                : mode === 'register'
                ? 'Start Your Academic Journey'
                : 'Your Gateway to Quality Education.'}
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              Your one-stop platform for verified scholarships, structured learning resources, progress tracking, and academic success.
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden border border-white/15 bg-white/10">
            <img
              src="/src/assets/images/hero_campus_study_1796640549469.jpg"
              alt="Students studying together at a university library"
              referrerPolicy="no-referrer"
              className="w-full h-44 object-cover"
            />
            <div className="p-4">
              <p className="text-xs font-medium text-[#BFD7FF] mb-1">
                UN SDG 4 Alignment
              </p>
              <p className="text-xs text-slate-100 leading-relaxed">
                Supporting equitable access to higher education scholarships and open learning materials.
              </p>
            </div>
          </div>
        </div>

        {/* Right Interactive Auth Form */}
        <div className="p-6 sm:p-10 flex flex-col justify-center">
          {!isPasswordRecovery && mode !== 'forgot' ? (
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-[#F5F7FA] dark:bg-slate-800 rounded-xl mb-6"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-[#142B52] dark:text-white shadow-sm'
                    : 'text-[#7B8794] dark:text-slate-400 hover:text-[#202B3C] dark:hover:text-white'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-[#142B52] dark:text-white shadow-sm'
                    : 'text-[#7B8794] dark:text-slate-400 hover:text-[#202B3C] dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          ) : (
            !isPasswordRecovery && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3D52D5] dark:text-[#8EC5FF] hover:underline mb-4 min-h-[44px] self-start"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to Login</span>
              </button>
            )
          )}

          <h2 className="text-2xl font-bold text-[#142B52] dark:text-white mb-1">
            {isPasswordRecovery
              ? 'Set New Password'
              : mode === 'login'
              ? 'Welcome Back!'
              : mode === 'register'
              ? 'Create Account'
              : 'Reset Your Password'}
          </h2>
          <p className="text-sm text-[#7B8794] dark:text-slate-400 mb-5">
            {isPasswordRecovery
              ? 'Choose a strong new password for your EduReach account.'
              : mode === 'login'
              ? 'Sign in to continue your educational journey with EduReach'
              : mode === 'register'
              ? 'Join EduReach and take the next step in your educational journey'
              : "Enter your email address and we'll send you a link to reset your password."}
          </p>

          {(errorMessage || authError) && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 leading-relaxed"
            >
              {errorMessage || authError}
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="mb-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed"
            >
              <p>{statusMessage}</p>
            </div>
          )}

          {pendingVerificationEmail && (
            <div className="mb-4 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-[#142B52] dark:text-slate-200 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={submitting}
                className="font-semibold text-[#3D52D5] dark:text-[#8EC5FF] underline"
              >
                Resend verification email
              </button>
              <button
                type="button"
                onClick={handleCheckVerification}
                disabled={submitting}
                className="font-semibold text-[#3D52D5] dark:text-[#8EC5FF] underline"
              >
                I&apos;ve verified my email
              </button>
            </div>
          )}

          {isPasswordRecovery && (
            <form onSubmit={handlePasswordRecoverySubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="recover-password" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
                  New Password
                </label>
                <input
                  id="recover-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters with a number"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                />
                {fieldErrors.password && <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>}
              </div>
              <div>
                <label htmlFor="recover-confirm" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  id="recover-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                />
                {fieldErrors.confirmPassword && <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>}
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
              >
                {submitting ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          {!isPasswordRecovery && mode === 'login' && (
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-medium text-[#3D52D5] dark:text-[#8EC5FF] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full min-h-[46px] pl-10 pr-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#7B8794] hover:text-[#202B3C] dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.password}</p>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#202B3C] dark:text-slate-300 cursor-pointer select-none">
                <input
                  id="login-remember"
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#3D52D5] focus:ring-[#3D52D5]"
                />
                <span>Remember Me</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{submitting ? 'Signing in...' : 'Log In'}</span>
              </button>
            </form>
          )}

          {!isPasswordRecovery && mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
              {!authSettings.registrationsOpen && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    New student registrations are currently paused by an administrator. Existing students can still log in.
                  </span>
                </div>
              )}

              {/* Personal Information */}
              <fieldset className="space-y-3" disabled={!authSettings.registrationsOpen || submitting}>
                <legend className="text-[11px] font-semibold uppercase tracking-wider text-[#3D52D5] dark:text-[#8EC5FF]">
                  Personal Information
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-fullname" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        id="reg-fullname"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                      />
                    </div>
                    {fieldErrors.fullName && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@university.edu"
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                      />
                    </div>
                    {fieldErrors.email && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-phone" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        id="reg-phone"
                        type="tel"
                        autoComplete="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="e.g. +234 800 000 0000"
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                      />
                    </div>
                    {fieldErrors.phoneNumber && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.phoneNumber}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-gender" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                      Gender (Optional)
                    </label>
                    <select
                      id="reg-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                    >
                      {GENDER_OPTIONS.map((opt) => (
                        <option key={opt || 'unspecified'} value={opt}>
                          {opt || 'Select gender (optional)'}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.gender && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.gender}</p>
                    )}
                  </div>
                </div>
              </fieldset>

              {/* Educational Information */}
              <fieldset className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800" disabled={!authSettings.registrationsOpen || submitting}>
                <legend className="text-[11px] font-semibold uppercase tracking-wider text-[#3D52D5] dark:text-[#8EC5FF] pt-1">
                  Educational Information
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-state" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                      State of Origin
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        id="reg-state"
                        type="text"
                        value={stateOfOrigin}
                        onChange={(e) => setStateOfOrigin(e.target.value)}
                        placeholder="e.g. Zamfara State"
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                      />
                    </div>
                    {fieldErrors.stateOfOrigin && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.stateOfOrigin}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-institution" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                      Institution Name
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        id="reg-institution"
                        type="text"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="University / College"
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                      />
                    </div>
                    {fieldErrors.institution && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.institution}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-faculty" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                      Faculty
                    </label>
                    <input
                      id="reg-faculty"
                      type="text"
                      value={faculty}
                      onChange={(e) => setFaculty(e.target.value)}
                      placeholder="e.g. Faculty of Computing"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                    />
                    {fieldErrors.faculty && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.faculty}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-department" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                      Department
                    </label>
                    <input
                      id="reg-department"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. Computer Science"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                    />
                    {fieldErrors.department && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.department}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-level" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                    Current Level
                  </label>
                  <div className="relative">
                    <GraduationCap className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <select
                      id="reg-level"
                      value={academicLevel}
                      onChange={(e) => setAcademicLevel(e.target.value as StudentLevel)}
                      className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                    >
                      {STUDENT_LEVEL_OPTIONS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {formatStudentLevel(lvl)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </fieldset>

              {/* Account Information */}
              <fieldset className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800" disabled={!authSettings.registrationsOpen || submitting}>
                <legend className="text-[11px] font-semibold uppercase tracking-wider text-[#3D52D5] dark:text-[#8EC5FF] pt-1">
                  Account Information
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-password" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="8+ chars + number"
                        className="w-full min-h-[44px] pl-9 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-[#7B8794]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.password}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-confirm-password" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        id="reg-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full min-h-[44px] pl-9 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-[#7B8794]"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {fieldErrors.confirmPassword && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.confirmPassword}</p>
                    )}
                  </div>
                </div>
              </fieldset>

              <div>
                <div className="flex items-start gap-2.5 text-xs text-[#202B3C] dark:text-slate-300">
                  <input
                    id="reg-terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    disabled={!authSettings.registrationsOpen || submitting}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#3D52D5] focus:ring-[#3D52D5]"
                  />
                  <label htmlFor="reg-terms" className="leading-relaxed cursor-pointer">
                    I agree to the{' '}
                    <button
                      type="button"
                      onClick={() => setActiveLegalDoc('terms')}
                      className="font-semibold text-[#3D52D5] dark:text-[#8EC5FF] underline"
                    >
                      Terms and Conditions
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => setActiveLegalDoc('privacy')}
                      className="font-semibold text-[#3D52D5] dark:text-[#8EC5FF] underline"
                    >
                      Privacy Policy
                    </button>
                    .
                  </label>
                </div>
                {fieldErrors.acceptedTerms && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.acceptedTerms}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || !authSettings.registrationsOpen}
                className="w-full min-h-[48px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
              </button>
            </form>
          )}

          {!isPasswordRecovery && mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="forgot-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
              >
                {submitting ? 'Sending link...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          {!isPasswordRecovery && (
            <>
              {(isSupabaseBackend || isDemoModeAllowed) && (
                <>
                  <div className="my-5 flex items-center gap-3">
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                    <span className="text-xs text-[#7B8794]">Or</span>
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                  </div>

                  <div className="space-y-2.5">
                    {isSupabaseBackend && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleGoogleSignIn}
                        className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#3D52D5] bg-white dark:bg-slate-800 text-sm font-semibold text-[#142B52] dark:text-white transition-colors"
                      >
                        Continue with Google
                      </button>
                    )}
                    {isDemoModeAllowed && (
                      <button
                        type="button"
                        onClick={() => enterDemoMode('student')}
                        className="w-full min-h-[46px] px-4 rounded-xl bg-[#3D52D5]/10 hover:bg-[#3D52D5]/20 text-sm font-semibold text-[#142B52] dark:text-[#8EC5FF] transition-colors"
                      >
                        Explore Demo Student Workspace (Dev Only)
                      </button>
                    )}
                  </div>
                </>
              )}

              {mode !== 'forgot' && (
                <p className="text-center text-xs text-[#7B8794] dark:text-slate-400 mt-5">
                  {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                    className="font-semibold text-[#3D52D5] dark:text-[#8EC5FF] hover:underline"
                  >
                    {mode === 'login' ? 'Create New Account' : 'Log In'}
                  </button>
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {activeLegalDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-dialog-title"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 id="legal-dialog-title" className="text-lg font-bold text-[#142B52] dark:text-white">
                {activeLegalDoc === 'terms' ? 'Terms and Conditions' : 'Privacy Policy'}
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setActiveLegalDoc(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-[#7B8794]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="text-xs text-[#202B3C] dark:text-slate-300 leading-relaxed space-y-2.5 max-h-[60vh] overflow-y-auto">
              {activeLegalDoc === 'terms' ? (
                <>
                  <p>
                    By creating an EduReach account, you agree to provide accurate personal and academic details for scholarship matching, learning progress tracking, and official student communication.
                  </p>
                  <p>
                    Student accounts are strictly for educational use. You are responsible for safeguarding your login credentials. Administrators may suspend accounts that submit fraudulent information or misuse the platform.
                  </p>
                  <p>
                    Scholarship listings and external application links are provided for informational convenience. Final eligibility decisions rest with the respective scholarship providers.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    EduReach collects only the profile details you submit during registration (name, email, phone number, optional gender, state of origin, institution, faculty, department, and current level) along with your saved scholarships, applications, and learning progress.
                  </p>
                  <p>
                    Your password is handled exclusively by Supabase Authentication and is never stored in our database. Your profile is private to you and authorized EduReach administrators.
                  </p>
                  <p>
                    You can update your profile details, change your password, or permanently delete your account at any time from your Profile and Settings pages.
                  </p>
                </>
              )}
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveLegalDoc(null)}
                className="min-h-[42px] px-5 rounded-xl bg-[#142B52] hover:bg-[#1d3b6f] text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
