import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye, EyeOff, AlertCircle, CheckCircle2, UserRound,
  Building2, MapPin, Phone, Mail, Lock, ShieldCheck, RefreshCw,
  ArrowLeft, Wrench,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import PageTransition from '../components/PageTransition';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../lib/api';

/* ─── Types ─── */
type Step = 'form' | 'otp';

const RESEND_COOLDOWN = 60; // detik

export default function AuthRegister() {
  const navigate = useNavigate();
  const { sendVerification, verifyAndRegister } = useAuth();

  /* ── Step 1: form fields ── */
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [institution, setInstitution] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  /* ── Step 2: OTP ── */
  const [step, setStep] = useState<Step>('form');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [isDevAutoFill, setIsDevAutoFill] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  /* ── Shared ── */
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /* ── Resend countdown timer ── */
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  /* ─────────────────────────────────────────────────────────
   * Step 1 — Send verification code
   * ───────────────────────────────────────────────────────── */
  async function handleSendVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');
    setIsError(false);

    try {
      const res = await sendVerification({
        fullName: `${firstName} ${lastName}`.trim(),
        email,
        phoneNumber,
        institution,
        address,
        password,
        confirmPassword,
        rememberMe,
      });

      setMessage(res.message);

      // Auto-fill kode OTP saat mode lokal (DEBUG=True)
      if (res.developmentVerificationCode) {
        const digits = res.developmentVerificationCode.split('').slice(0, 6);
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

  /* ─────────────────────────────────────────────────────────
   * Step 2 — Resend code
   * ───────────────────────────────────────────────────────── */
  async function handleResend() {
    if (resendCountdown > 0 || isSubmitting) return;
    setIsSubmitting(true);
    setMessage('');
    setIsError(false);

    try {
      const res = await sendVerification({
        fullName: `${firstName} ${lastName}`.trim(),
        email, phoneNumber, institution, address, password, confirmPassword, rememberMe,
      });
      setMessage(res.message);

      if (res.developmentVerificationCode) {
        const digits = res.developmentVerificationCode.split('').slice(0, 6);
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

  /* ─────────────────────────────────────────────────────────
   * Step 2 — Verify OTP & create account
   * ───────────────────────────────────────────────────────── */
  async function handleVerifyAndRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const verificationCode = otpDigits.join('');
    if (verificationCode.length < 6) {
      setIsError(true);
      setMessage('Masukkan 6 digit kode verifikasi.');
      return;
    }

    setIsSubmitting(true);
    setMessage('');
    setIsError(false);

    try {
      await verifyAndRegister({
        fullName: `${firstName} ${lastName}`.trim(),
        email, phoneNumber, institution, address, password, confirmPassword, rememberMe,
        verificationCode,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setIsError(true);
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  /* ─────────────────────────────────────────────────────────
   * OTP digit input handlers
   * ───────────────────────────────────────────────────────── */
  function handleOtpChange(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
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

  /* ── Styles ── */
  const inputClass = 'w-full pl-11 pr-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50';
  const labelClass = 'text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors';

  return (
    <PageTransition>
      <main className="min-h-screen flex items-center justify-center py-12 px-6 bg-surface relative overflow-hidden">
        {/* Background blobs */}
        <div className="fixed top-[-10%] left-[-10%] -z-10 w-96 h-96 bg-primary/10 blur-[120px] rounded-full" />
        <div className="fixed bottom-[-10%] right-[-10%] -z-10 w-96 h-96 bg-gold-accent/10 blur-[120px] rounded-full" />

        <AnimatePresence mode="wait">

          {/* ═══════════════════════════════════════════════
              STEP 1 — Registration Form
          ═══════════════════════════════════════════════ */}
          {step === 'form' && (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.97 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="w-full max-w-lg bg-white/70 backdrop-blur-xl p-10 rounded-3xl border border-surface-container-highest shadow-2xl"
            >
              {/* Header */}
              <header className="mb-10 text-center flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl signature-gradient flex items-center justify-center shadow-lg mb-1">
                  <UserRound className="w-7 h-7 text-white" />
                </div>
                <h2 className="text-3xl font-extrabold text-on-surface tracking-tight">Buat Akun MMI</h2>
                <p className="text-on-surface-variant text-sm font-medium">
                  Bergabung sebagai praktisi metrologi Indonesia
                </p>
              </header>

              <form className="space-y-4" onSubmit={handleSendVerification}>
                {/* Alert */}
                <AnimatePresence>
                  {message && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -8, height: 0 }}
                      className={`rounded-2xl border px-4 py-3 text-sm font-medium flex items-start gap-3 ${
                        isError
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      }`}
                    >
                      {isError ? <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                      <span>{message}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Name row */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 group">
                    <label htmlFor="firstName" className={labelClass}>First Name</label>
                    <div className="relative">
                      <UserRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                      <input
                        type="text" id="firstName" value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="John" className={inputClass}
                        autoComplete="given-name" required
                      />
                    </div>
                  </div>
                  <div className="space-y-2 group">
                    <label htmlFor="lastName" className={labelClass}>Last Name</label>
                    <div className="relative">
                      <UserRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                      <input
                        type="text" id="lastName" value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Doe" className={inputClass}
                        autoComplete="family-name"
                      />
                    </div>
                  </div>
                </div>

                {/* Phone */}
                <div className="space-y-2 group">
                  <label htmlFor="phoneNumber" className={labelClass}>Nomor Telepon</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                    <input
                      type="tel" id="phoneNumber" value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+62 812 3456 7890" className={inputClass}
                      autoComplete="tel"
                    />
                  </div>
                </div>

                {/* Institution */}
                <div className="space-y-2 group">
                  <label htmlFor="institution" className={labelClass}>Institusi / Perusahaan</label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                    <input
                      type="text" id="institution" value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="PT. Pertamina" className={inputClass}
                    />
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-2 group">
                  <label htmlFor="address" className={labelClass}>Alamat</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                    <input
                      type="text" id="address" value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Jl. Veteran" className={inputClass}
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-2 group">
                  <label htmlFor="email" className={labelClass}>Alamat Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                    <input
                      type="email" id="email" value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@gmail.com" className={inputClass}
                      autoComplete="email" required
                    />
                  </div>
                </div>

                {/* Password row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2 group">
                    <label htmlFor="password" className={labelClass}>Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        id="password" value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min. 8 karakter"
                        className={`${inputClass} pr-10`}
                        autoComplete="new-password" required
                      />
                      <button
                        type="button" onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Sembunyikan' : 'Tampilkan'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2 group">
                    <label htmlFor="confirmPassword" className={labelClass}>Konfirmasi Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        id="confirmPassword" value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi password"
                        className={`${inputClass} pr-10`}
                        autoComplete="new-password" required
                      />
                      <button
                        type="button" onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={showConfirmPassword ? 'Sembunyikan' : 'Tampilkan'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Remember Me */}
                <div className="flex items-center gap-3 pt-1">
                  <input
                    type="checkbox" id="rememberMe" checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-5 h-5 rounded border-none bg-surface-container-highest text-primary focus:ring-primary/20 focus:ring-offset-0 cursor-pointer"
                  />
                  <label htmlFor="rememberMe" className="text-sm font-medium text-on-surface-variant cursor-pointer select-none">
                    Pertahankan sesi selama 30 hari
                  </label>
                </div>

                {/* Submit */}
                <motion.button
                  type="submit"
                  disabled={isSubmitting}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-4 mt-2 signature-gradient text-white font-bold rounded-xl ambient-shadow transition-all hover:brightness-110 flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-70"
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
                      Kirim Kode Verifikasi
                    </>
                  )}
                </motion.button>
              </form>

              <footer className="mt-8 text-center">
                <p className="text-on-surface-variant text-sm">
                  Sudah punya akun?{' '}
                  <Link to="/login" className="text-secondary font-bold hover:text-gold-accent transition-colors">
                    Sign In
                  </Link>
                </p>
              </footer>
            </motion.div>
          )}

          {/* ═══════════════════════════════════════════════
              STEP 2 — OTP Verification
          ═══════════════════════════════════════════════ */}
          {step === 'otp' && (
            <motion.div
              key="otp"
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.97 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="w-full max-w-md bg-white/70 backdrop-blur-xl p-10 rounded-3xl border border-surface-container-highest shadow-2xl"
            >
              {/* Header */}
              <header className="mb-8 text-center flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shadow-md mb-1">
                  <ShieldCheck className="w-8 h-8 text-emerald-600" />
                </div>
                <h2 className="text-2xl font-extrabold text-on-surface tracking-tight">Verifikasi Email</h2>
                <p className="text-on-surface-variant text-sm font-medium leading-relaxed">
                  Kode 6 digit telah dikirim ke<br />
                  <span className="font-bold text-primary">{email}</span>
                </p>
              </header>

              <form className="space-y-6" onSubmit={handleVerifyAndRegister}>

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
                          Kode verifikasi diisi otomatis dari response API (DEBUG=True).
                          Tidak perlu membuka inbox email.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Alert */}
                <AnimatePresence>
                  {message && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className={`rounded-2xl border px-4 py-3 text-sm font-medium flex items-start gap-3 ${
                        isError
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      }`}
                    >
                      {isError ? <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                      <span>{message}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* OTP digit boxes */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.05em] text-secondary text-center mb-4">
                    Masukkan Kode Verifikasi
                  </p>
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

                {/* Submit */}
                <motion.button
                  type="submit"
                  disabled={isSubmitting || otpDigits.join('').length < 6}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow transition-all hover:brightness-110 flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                      </svg>
                      Membuat akun...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      Buat Akun
                    </>
                  )}
                </motion.button>

                {/* Resend + Back */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => { setStep('form'); setMessage(''); setIsError(false); }}
                    className="flex items-center gap-1.5 text-sm text-on-surface-variant hover:text-primary transition-colors font-medium"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Ubah data
                  </button>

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
              </form>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </PageTransition>
  );
}
