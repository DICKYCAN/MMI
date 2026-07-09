import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { KeyRound, Mail, ShieldCheck, CheckCircle2, AlertCircle, Lock, Eye, EyeOff, RefreshCw, ArrowLeft, Wrench } from 'lucide-react';
import mmiLogo from '../assets/mmi-logo.png';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

import PageTransition from '../components/PageTransition';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../lib/api';

const RESEND_COOLDOWN = 60; // detik

export default function ForgotAccount() {
  const navigate = useNavigate();
  const { user, requestAccountRecovery, resetPassword } = useAuth();

  /* ── Step 1: request ── */
  // Jika user sudah login, gunakan email akun yang aktif dan kunci field
  const isEmailLocked = Boolean(user?.email);
  const [email, setEmail] = useState(user?.email ?? '');

  /* ── Step 2: OTP digits ── */
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [isDevAutoFill, setIsDevAutoFill] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  /* ── Step 3: reset password ── */
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  /* ── Shared ── */
  const [step, setStep] = useState<'request' | 'otp' | 'reset'>('request');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /* ── Resend countdown timer ── */
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  /* ────────────────────────────────────────────────
   * Step 1 — Request recovery code
   * ──────────────────────────────────────────────── */
  async function handleRequestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');
    setIsError(false);

    try {
      const response = await requestAccountRecovery(email);
      setMessage(response.message);

      // Auto-fill OTP saat mode lokal (DEBUG=True)
      if (response.developmentRecoveryCode) {
        const digits = response.developmentRecoveryCode.split('').slice(0, 6);
        setOtpDigits(digits);
        setIsDevAutoFill(true);
      } else {
        setOtpDigits(['', '', '', '', '', '']);
        setIsDevAutoFill(false);
      }

      setResendCountdown(RESEND_COOLDOWN);
      setStep('otp');
    } catch (error) {
      setIsError(true);
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  /* ────────────────────────────────────────────────
   * Step 2 — Resend code
   * ──────────────────────────────────────────────── */
  async function handleResend() {
    if (resendCountdown > 0 || isSubmitting) return;
    setIsSubmitting(true);
    setMessage('');
    setIsError(false);

    try {
      const response = await requestAccountRecovery(email);
      setMessage(response.message);

      if (response.developmentRecoveryCode) {
        const digits = response.developmentRecoveryCode.split('').slice(0, 6);
        setOtpDigits(digits);
        setIsDevAutoFill(true);
      }
      setResendCountdown(RESEND_COOLDOWN);
    } catch (error) {
      setIsError(true);
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  /* ────────────────────────────────────────────────
   * Step 2 — Confirm OTP → go to reset form
   * ──────────────────────────────────────────────── */
  function handleConfirmOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (otpDigits.join('').length < 6) {
      setIsError(true);
      setMessage('Masukkan 6 digit kode pemulihan.');
      return;
    }
    setMessage('');
    setIsError(false);
    setStep('reset');
  }

  /* ────────────────────────────────────────────────
   * Step 3 — Reset password
   * ──────────────────────────────────────────────── */
  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');
    setIsError(false);

    try {
      await resetPassword({
        email,
        recoveryCode: otpDigits.join(''),
        password,
        confirmPassword,
        rememberMe,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setIsError(true);
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  /* ────────────────────────────────────────────────
   * OTP digit input handlers
   * ──────────────────────────────────────────────── */
  function handleOtpChange(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
    setIsDevAutoFill(false);
  }

  function handleOtpKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = [...otpDigits];
    pasted.split('').forEach((ch, i) => { if (i < 6) next[i] = ch; });
    setOtpDigits(next);
    setIsDevAutoFill(false);
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  }

  /* ── Reusable styles ── */
  const inputClass = 'w-full px-4 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50';
  const labelClass = 'text-xs font-bold uppercase tracking-[0.05em] text-secondary';

  /* ── Step indicator data ── */
  const steps = [
    { label: '1. Minta Kode', icon: Mail, key: 'request' },
    { label: '2. Verifikasi', icon: ShieldCheck, key: 'otp' },
    { label: '3. Reset', icon: Lock, key: 'reset' },
  ] as const;

  const stepOrder: Record<typeof step, number> = { request: 0, otp: 1, reset: 2 };

  return (
    <PageTransition>
      <main className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] bg-surface">
        {/* Left decorative panel */}
        <section className="hidden lg:flex relative signature-gradient overflow-hidden items-center justify-center">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-full h-full border border-primary-container rounded-full scale-150" />
            <div className="absolute bottom-[-20%] right-[-20%] w-full h-full border border-primary-container rounded-full scale-125" />
          </div>
          <div className="relative z-10 p-16 max-w-xl text-white">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="mb-10"
            >
              <span className="text-gold-accent text-sm font-bold tracking-[0.2em] uppercase mb-4 block">
                Account Recovery
              </span>
              <h1 className="text-5xl font-extrabold tracking-tighter leading-[0.95] mb-6">
                Regain access
                <br />
                without losing
                <br />
                your session.
              </h1>
              <p className="text-on-primary-container text-lg leading-relaxed font-light">
                Minta kode pemulihan, verifikasi via email, setel ulang password, lalu lanjutkan ke portal member tanpa perlu membuat akun baru.
              </p>
            </motion.div>

            <div className="space-y-5">
              {[
                { Icon: Mail, title: 'Kode 6 digit', desc: 'Recovery code berlaku 15 menit dikirim langsung ke email Anda.' },
                { Icon: ShieldCheck, title: 'Verifikasi OTP', desc: 'Masukkan 6 digit kode untuk konfirmasi identitas Anda.' },
                { Icon: KeyRound, title: 'Password Baru', desc: 'Buat password baru yang kuat untuk mengamankan akun Anda.' },
              ].map(({ Icon, title, desc }) => (
                <div key={title} className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg">{title}</h2>
                    <p className="text-white/75">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right form panel */}
        <section className="flex items-center justify-center p-8 md:p-12">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md"
          >
            {/* Logo */}
            <header className="mb-8">
              <Link to="/" className="flex items-center gap-3 mb-8 w-fit group">
                <img src={mmiLogo} alt="MMI Logo" className="w-10 h-10 object-contain group-hover:scale-105 transition-transform" />
                <span className="text-2xl font-extrabold tracking-tighter text-primary">MMI</span>
              </Link>
              <h2 className="text-4xl font-bold text-on-surface tracking-tight mb-2">Pulihkan Akses Akun</h2>
              <p className="text-on-surface-variant font-medium">
                {step === 'request' && 'Masukkan email akun untuk meminta kode pemulihan.'}
                {step === 'otp' && 'Masukkan kode 6 digit yang telah dikirim ke email Anda.'}
                {step === 'reset' && 'Buat password baru untuk akun Anda.'}
              </p>
            </header>

            {/* Step indicator */}
            <div className="flex items-center gap-2 mb-8">
              {steps.map((s, i) => {
                const Icon = s.icon;
                const done = stepOrder[step] > i;
                const active = stepOrder[step] === i;
                return (
                  <div key={s.key} className="flex items-center gap-2 flex-1">
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                      active ? 'bg-primary text-white shadow-sm' :
                      done ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      'bg-surface-container text-on-surface-variant'
                    }`}>
                      {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                      {s.label}
                    </div>
                    {i < steps.length - 1 && (
                      <div className={`flex-1 h-px transition-colors ${done ? 'bg-emerald-300' : 'bg-surface-container-highest'}`} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Alert */}
            <AnimatePresence mode="wait">
              {message && (
                <motion.div
                  key={message}
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -8, height: 0 }}
                  className={`rounded-2xl border px-4 py-3 text-sm font-medium flex items-start gap-3 mb-6 ${
                    isError
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  {isError
                    ? <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    : <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{message}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">

              {/* ══════════════════════════════════════
                  STEP 1 — Request email
              ══════════════════════════════════════ */}
              {step === 'request' && (
                <motion.form
                  key="request"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-5"
                  onSubmit={handleRequestCode}
                >
                  <div className="space-y-2">
                    <label htmlFor="recoveryEmail" className={labelClass}>Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                      <input
                        id="recoveryEmail"
                        type="email"
                        value={email}
                        onChange={(e) => !isEmailLocked && setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className={`${inputClass} pl-12 ${isEmailLocked ? 'opacity-75 cursor-not-allowed select-none' : ''}`}
                        autoComplete="email"
                        readOnly={isEmailLocked}
                        required
                      />
                      {isEmailLocked && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-lg">
                          <Lock className="w-3 h-3" />
                          Akun Aktif
                        </span>
                      )}
                    </div>
                    {isEmailLocked && (
                      <p className="text-xs text-on-surface-variant/70 mt-1">
                        Kode pemulihan akan dikirim ke email akun yang sedang aktif.
                      </p>
                    )}
                  </div>

                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all disabled:cursor-not-allowed disabled:opacity-70 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                        </svg>
                        Mengirim kode...
                      </>
                    ) : (
                      <>
                        <Mail className="w-4 h-4" />
                        Kirim Kode Pemulihan
                      </>
                    )}
                  </motion.button>
                </motion.form>
              )}

              {/* ══════════════════════════════════════
                  STEP 2 — OTP Verification
              ══════════════════════════════════════ */}
              {step === 'otp' && (
                <motion.form
                  key="otp"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                  onSubmit={handleConfirmOtp}
                >
                  {/* Dev auto-fill banner */}
                  <AnimatePresence>
                    {isDevAutoFill && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-3"
                      >
                        <Wrench className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                        <div>
                          <p className="font-bold">🔧 Mode Lokal</p>
                          <p className="text-xs mt-0.5 opacity-80">
                            Kode pemulihan diisi otomatis dari response API (DEBUG=True).
                            Tidak perlu membuka inbox email.
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Email chip */}
                  <div className="rounded-2xl bg-surface-container-low px-4 py-3 flex items-center gap-3">
                    <Mail className="w-4 h-4 text-primary shrink-0" />
                    <p className="text-sm text-on-surface-variant">
                      Kode dikirim ke <span className="font-bold text-primary">{email}</span>
                    </p>
                  </div>

                  {/* OTP digit boxes */}
                  <div>
                    <p className={`${labelClass} text-center mb-4`}>Masukkan Kode Pemulihan</p>
                    <div className="flex items-center justify-center gap-3">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => { otpRefs.current[idx] = el; }}
                          id={`otp-digit-${idx}`}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          onPaste={idx === 0 ? handleOtpPaste : undefined}
                          className={`w-12 h-14 text-center text-xl font-bold rounded-xl outline-none transition-all border-2 bg-surface-container-low text-on-surface
                            ${digit
                              ? 'border-primary bg-primary/5 text-primary'
                              : 'border-surface-container-highest focus:border-primary/50'
                            }
                            focus:ring-2 focus:ring-primary/20
                            ${isDevAutoFill ? 'border-amber-400 bg-amber-50 text-amber-800' : ''}
                          `}
                          aria-label={`Digit ${idx + 1}`}
                          autoFocus={idx === 0}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Confirm OTP button */}
                  <motion.button
                    type="submit"
                    disabled={otpDigits.join('').length < 6}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Verifikasi Kode
                  </motion.button>

                  {/* Resend + Back */}
                  <div className="flex items-center justify-between">
                    {/* Tombol ubah email hanya tampil jika email tidak di-lock */}
                    {isEmailLocked ? (
                      <span />
                    ) : (
                      <button
                        type="button"
                        onClick={() => { setStep('request'); setMessage(''); setIsError(false); }}
                        className="flex items-center gap-1.5 text-sm text-on-surface-variant hover:text-primary transition-colors font-medium"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Ubah email
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={resendCountdown > 0 || isSubmitting}
                      onClick={handleResend}
                      className="flex items-center gap-1.5 text-sm font-semibold text-primary disabled:text-on-surface-variant/50 disabled:cursor-not-allowed hover:text-gold-accent transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {resendCountdown > 0 ? `Kirim ulang (${resendCountdown}s)` : 'Kirim ulang'}
                    </button>
                  </div>
                </motion.form>
              )}

              {/* ══════════════════════════════════════
                  STEP 3 — Reset Password
              ══════════════════════════════════════ */}
              {step === 'reset' && (
                <motion.form
                  key="reset"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-5"
                  onSubmit={handleResetPassword}
                >
                  {/* Kode terkonfirmasi chip */}
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-3">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <p className="text-sm text-emerald-700 font-medium">
                      Kode verifikasi <span className="font-bold">dikonfirmasi</span>. Buat password baru Anda.
                    </p>
                  </div>

                  {/* New Password */}
                  <div className="space-y-2">
                    <label htmlFor="newPassword" className={labelClass}>New Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                      <input
                        id="newPassword"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 8 karakter"
                        className="w-full pl-12 pr-12 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:bg-surface-container-highest/50"
                        autoComplete="new-password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                        aria-label={showPassword ? 'Sembunyikan' : 'Tampilkan'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-2">
                    <label htmlFor="confirmNewPassword" className={labelClass}>Confirm Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                      <input
                        id="confirmNewPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi password baru"
                        className="w-full pl-12 pr-12 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:bg-surface-container-highest/50"
                        autoComplete="new-password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                        aria-label={showConfirmPassword ? 'Sembunyikan' : 'Tampilkan'}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me */}
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="rememberReset"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-5 h-5 rounded border-none bg-surface-container-highest text-primary focus:ring-primary/20 focus:ring-offset-0 cursor-pointer"
                    />
                    <label htmlFor="rememberReset" className="text-sm font-medium text-on-surface-variant cursor-pointer select-none">
                      Tetap login selama 30 hari setelah password diperbarui
                    </label>
                  </div>

                  <div className="flex flex-col gap-3">
                    <motion.button
                      type="submit"
                      disabled={isSubmitting}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all disabled:cursor-not-allowed disabled:opacity-70 flex items-center justify-center gap-2"
                    >
                      {isSubmitting ? (
                        <>
                          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                          </svg>
                          Memulihkan akun...
                        </>
                      ) : (
                        <>
                          <KeyRound className="w-4 h-4" />
                          Reset Password & Login
                        </>
                      )}
                    </motion.button>

                    <button
                      type="button"
                      onClick={() => { setStep('otp'); setMessage(''); setIsError(false); }}
                      className="w-full py-3.5 bg-surface-container-low text-on-surface font-semibold rounded-xl border border-surface-container-highest hover:bg-surface-container-highest/50 transition-all flex items-center justify-center gap-2"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Kembali ke Verifikasi
                    </button>
                  </div>
                </motion.form>
              )}

            </AnimatePresence>

            <footer className="mt-10 text-center">
              <p className="text-on-surface-variant text-sm">
                Sudah ingat akses akun Anda?{' '}
                <Link to="/login" className="text-secondary font-bold hover:text-gold-accent transition-colors">
                  Kembali ke Login
                </Link>
              </p>
            </footer>
          </motion.div>
        </section>
      </main>
    </PageTransition>
  );
}
