import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  Building2,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import { AcademicLevel } from '../types/edureach';
import { validateLoginForm, validateRegistrationForm } from '../utils/edureachLogic';
import { EduReachCrest } from './SplashAndOnboarding';

type AuthMode = 'login' | 'register' | 'forgot';

export const AuthScreen: React.FC = () => {
  const {
    isSupabaseBackend,
    isPasswordRecovery,
    loginWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    resetPassword,
    updatePassword,
    enterDemoMode,
  } = useEduReach();

  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [institution, setInstitution] = useState('');
  const [department, setDepartment] = useState('');
  const [courseOfStudy, setCourseOfStudy] = useState('');
  const [academicLevel, setAcademicLevel] = useState<AcademicLevel>('Undergraduate');
  const [stateOfOrigin, setStateOfOrigin] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setErrorMessage(null);
    setStatusMessage(null);
    setPendingVerificationEmail(null);
  };

  const formatAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('email not confirmed')) {
      return 'Please verify your email address before logging in. Check your inbox or click Resend Verification below.';
    }
    if (msg.toLowerCase().includes('invalid login credentials')) {
      return 'Incorrect email or password. Please verify your credentials and try again.';
    }
    if (msg.toLowerCase().includes('already registered')) {
      return 'An account with this email already exists. Try signing in instead.';
    }
    return msg;
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    const errors = validateLoginForm(email, password);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors as Record<string, string>);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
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

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    const errors = validateRegistrationForm({
      fullName,
      email,
      phoneNumber,
      institution,
      department,
      courseOfStudy,
      stateOfOrigin,
      password,
      confirmPassword,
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
        institution,
        department,
        courseOfStudy,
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

  return (
    <main className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1324] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
        {/* Left Branded Panel */}
        <div className="bg-gradient-to-br from-[#142B52] via-[#263E91] to-[#3D52D5] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <EduReachCrest className="w-14 h-12" />
              <div>
                <span className="text-xl font-bold tracking-tight block">EduReach</span>
                <span className="text-xs text-slate-200">Learn · Access · Achieve</span>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold leading-snug mb-3">
              {isPasswordRecovery || mode === 'forgot'
                ? 'Account Recovery'
                : mode === 'register'
                ? 'Start Your Academic Journey'
                : 'Your Gateway to Quality Education.'}
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed mb-8">
              Discover verified scholarships, structured learning resources, and guided coursework in one student workspace.
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden border border-white/15 bg-white/10">
            <img
              src="/src/assets/images/hero_campus_study_1796640549469.jpg"
              alt="Students collaborating in a sunlit campus library"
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
            <div className="mb-4">
              {!isPasswordRecovery && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3D52D5] dark:text-[#8EC5FF] hover:underline min-h-[44px]"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back to Login</span>
                </button>
              )}
              <div className="w-16 h-16 rounded-2xl bg-[#3D52D5]/10 flex items-center justify-center mt-2">
                <ShieldCheck className="w-9 h-9 text-[#3D52D5]" aria-hidden="true" />
              </div>
            </div>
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

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 leading-relaxed"
            >
              {errorMessage}
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="mb-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed"
            >
              <p>{statusMessage}</p>
              {pendingVerificationEmail && (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={submitting}
                  className="mt-2 font-semibold underline"
                >
                  Resend verification email
                </button>
              )}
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
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="login-email"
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

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
              >
                {submitting ? 'Signing in...' : 'Log In'}
              </button>
            </form>
          )}

          {!isPasswordRecovery && mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3">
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
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address"
                      className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                  Phone Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="reg-phone"
                    type="tel"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-institution" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                    Institution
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

                <div>
                  <label htmlFor="reg-department" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                    Department
                  </label>
                  <input
                    id="reg-department"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Department"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-course" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                  Course of Study
                </label>
                <div className="relative">
                  <BookOpen className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="reg-course"
                    type="text"
                    value={courseOfStudy}
                    onChange={(e) => setCourseOfStudy(e.target.value)}
                    placeholder="e.g. B.Sc. Computer Science"
                    className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                  />
                </div>
                {fieldErrors.courseOfStudy && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.courseOfStudy}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-level" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                    Academic Level
                  </label>
                  <div className="relative">
                    <GraduationCap className="w-4 h-4 text-[#7B8794] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <select
                      id="reg-level"
                      value={academicLevel}
                      onChange={(e) => setAcademicLevel(e.target.value as AcademicLevel)}
                      className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                    >
                      <option value="High School">High School</option>
                      <option value="Undergraduate">Undergraduate</option>
                      <option value="Postgraduate">Postgraduate</option>
                      <option value="Doctoral">Doctoral</option>
                    </select>
                  </div>
                </div>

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
                </div>
              </div>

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

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
              >
                {submitting ? 'Creating account...' : 'Create Account'}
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
              <div className="my-5 flex items-center gap-3">
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                <span className="text-xs text-[#7B8794]">Or</span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => enterDemoMode('student')}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#3D52D5]/10 hover:bg-[#3D52D5]/20 text-sm font-semibold text-[#142B52] dark:text-[#8EC5FF] transition-colors"
                >
                  Explore Demo Student Workspace
                </button>
                {!isSupabaseBackend && (
                  <button
                    type="button"
                    onClick={() => enterDemoMode('admin')}
                    className="w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#3D52D5] text-xs font-semibold text-[#7B8794] dark:text-slate-300 transition-colors"
                  >
                    Preview Administrator Dashboard
                  </button>
                )}
              </div>

              {mode !== 'forgot' && (
                <p className="text-center text-xs text-[#7B8794] dark:text-slate-400 mt-5">
                  {mode === 'login' ? "Don't Have an Account? " : 'Already Have an Account? '}
                  <button
                    type="button"
                    onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                    className="font-semibold text-[#3D52D5] dark:text-[#8EC5FF] hover:underline"
                  >
                    {mode === 'login' ? 'Sign Up' : 'Log In'}
                  </button>
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
};
