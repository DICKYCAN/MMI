import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import mmiLogo from '../assets/mmi-logo.png';
import { motion, AnimatePresence } from 'motion/react';

import PageTransition from '../components/PageTransition';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../lib/api';
import imglogin from '../assets/login.webp';

export default function AuthLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');
    setIsError(false);

    try {
      const response = await login({ email, password, rememberMe });
      setMessage(response.message);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setIsError(true);
      setShakeKey((k) => k + 1);
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageTransition>
      <main className="min-h-screen grid grid-cols-1 md:grid-cols-2">
        {/* Left Panel — Brand */}
        <section className="hidden md:flex relative signature-gradient overflow-hidden items-center justify-center">
          {/* Decorative circles */}
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-full h-full border border-primary-container rounded-full scale-150" />
            <div className="absolute bottom-[-20%] right-[-20%] w-full h-full border border-primary-container rounded-full scale-125" />
          </div>
          {/* Gold shimmer strip */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-gold-accent/60 to-transparent" />

          <div className="relative z-10 p-16 flex flex-col items-start max-w-xl w-full">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="mb-8"
            >
              <span className="text-gold-accent text-sm font-bold tracking-[0.2em] uppercase mb-4 block">
                Portal Member
              </span>
              <h1 className="text-5xl lg:text-7xl font-extrabold text-white tracking-tighter leading-[0.9] mb-6">
                Masyarakat Metrologi
                <br />
                Indonesia.
              </h1>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.4 }}
              className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden shadow-2xl"
            >
              <img
                src={imglogin}
                alt="Abstract marble architecture"
                className="w-full h-full object-cover"
                decoding="async"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-primary/40 mix-blend-overlay" />
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              className="mt-8 text-on-primary-container text-lg leading-relaxed font-light italic"
            >
              "Platform kegiatan, sertifikasi, dan keanggotaan MMI."
            </motion.p>
          </div>
        </section>

        {/* Right Panel — Form */}
        <section className="flex items-center justify-center p-8 bg-surface relative z-10">
          <motion.div
            key={shakeKey}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0, ...(shakeKey > 0 ? {} : {}) }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="w-full max-w-md"
          >
            <header className="mb-12">
              <Link to="/" className="flex items-center gap-3 mb-10 w-fit group">
                <img src={mmiLogo} alt="MMI Logo" className="w-10 h-10 object-contain group-hover:scale-110 transition-transform duration-300" />
                <span className="text-2xl font-extrabold tracking-tighter text-primary">MMI</span>
              </Link>
              <h2 className="text-4xl font-bold text-on-surface tracking-tight mb-2">Welcome Back</h2>
              <p className="text-on-surface-variant font-medium">Akses portal MMI Anda</p>
            </header>

            <form className="space-y-6" onSubmit={handleSubmit}>
              {/* Alert message */}
              <AnimatePresence>
                {message && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className={`rounded-2xl border px-4 py-3 text-sm font-medium flex items-start gap-3 ${
                      isError
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-primary/5 border-primary/10 text-primary'
                    }`}
                  >
                    {isError && <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                    <span>{message}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email */}
              <div className="space-y-2 group">
                <label htmlFor="email" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@gmail.com"
                  className="w-full px-4 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                  autoComplete="email"
                  required
                />
              </div>

              {/* Password with eye toggle */}
              <div className="space-y-2 group">
                <div className="flex justify-between items-center">
                  <label htmlFor="password" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
                    Password
                  </label>
                  <Link to="/forgot-account" className="text-xs font-semibold text-primary hover:text-primary-container transition-colors">
                    Lupa akun?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Masukkan password"
                    className="w-full px-4 py-4 pr-12 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 text-on-surface-variant hover:text-primary transition-colors rounded-lg"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="remember"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="w-5 h-5 rounded border-none bg-surface-container-highest text-primary focus:ring-primary/20 focus:ring-offset-0 cursor-pointer"
                />
                <label htmlFor="remember" className="text-sm font-medium text-on-surface-variant cursor-pointer select-none">
                  Keep me logged in for 30 days
                </label>
              </div>

              {/* Submit */}
              <motion.button
                type="submit"
                disabled={isSubmitting}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow transition-all hover:brightness-110 flex items-center justify-center disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Membuka sesi...
                  </span>
                ) : (
                  'Login to Account'
                )}
              </motion.button>
            </form>

            <footer className="mt-12 text-center">
              <p className="text-on-surface-variant text-sm">
                Don&apos;t have access yet?{' '}
                <Link to="/register" className="text-secondary font-bold hover:text-gold-accent transition-colors">
                  Make Account
                </Link>
              </p>
            </footer>
          </motion.div>
        </section>

        <div className="fixed top-0 right-0 -z-10 w-64 h-64 bg-secondary/10 blur-[100px] rounded-full md:hidden" />
        <div className="fixed bottom-0 left-0 -z-10 w-96 h-96 bg-primary/5 blur-[120px] rounded-full md:hidden" />
      </main>
    </PageTransition>
  );
}
