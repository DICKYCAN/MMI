import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, CheckCircle2, UserRound, Building2, MapPin, Phone, Mail, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import PageTransition from '../components/PageTransition';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../lib/api';

export default function AuthRegister() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [institution, setInstitution] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');
    setIsError(false);

    try {
      const response = await register({
        fullName: `${firstName} ${lastName}`.trim(),
        email,
        phoneNumber,
        institution,
        address,
        password,
        confirmPassword,
        rememberMe,
      });
      setMessage(response.message);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setIsError(true);
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass = "w-full pl-11 pr-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50";
  const labelClass = "text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors";

  return (
    <PageTransition>
      <main className="min-h-screen flex items-center justify-center py-12 px-6 bg-surface relative overflow-hidden">
        {/* Background blobs */}
        <div className="fixed top-[-10%] left-[-10%] -z-10 w-96 h-96 bg-primary/10 blur-[120px] rounded-full" />
        <div className="fixed bottom-[-10%] right-[-10%] -z-10 w-96 h-96 bg-gold-accent/10 blur-[120px] rounded-full" />

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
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

          <form className="space-y-4" onSubmit={handleSubmit}>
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
                  {isError
                    ? <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    : <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  }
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
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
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
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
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
                  Membuat akun...
                </>
              ) : (
                'Daftar Sekarang'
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
      </main>
    </PageTransition>
  );
}
