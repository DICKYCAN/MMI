import { FormEvent, useState } from 'react';
<<<<<<< HEAD
import { Link, useLocation, useNavigate } from 'react-router-dom';
import mmiLogo from '../assets/mmi-logo.png';
=======
import { Castle } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
>>>>>>> origin/main
import { motion } from 'motion/react';

import PageTransition from '../components/PageTransition';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../lib/api';
<<<<<<< HEAD
import imglogin from '../assets/login.png'
=======
>>>>>>> origin/main

export default function AuthLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');

    try {
      const response = await login({ email, password, rememberMe });
      setMessage(response.message);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageTransition>
      <main className="min-h-screen grid grid-cols-1 md:grid-cols-2">
        <section className="hidden md:flex relative signature-gradient overflow-hidden items-center justify-center">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-full h-full border border-primary-container rounded-full scale-150" />
            <div className="absolute bottom-[-20%] right-[-20%] w-full h-full border border-primary-container rounded-full scale-125" />
          </div>

          <div className="relative z-10 p-16 flex flex-col items-start max-w-xl w-full">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="mb-8"
            >
              <span className="text-gold-accent text-sm font-bold tracking-[0.2em] uppercase mb-4 block">
<<<<<<< HEAD
              </span>
              <h1 className="text-5xl lg:text-7xl font-extrabold text-white tracking-tighter leading-[0.9] mb-6">
                Masyarakat Metrologi
                <br />
                Indonesia.
=======
                Elite Heritage
              </span>
              <h1 className="text-5xl lg:text-7xl font-extrabold text-white tracking-tighter leading-[0.9] mb-6">
                The Modern
                <br />
                Archivist.
>>>>>>> origin/main
              </h1>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.4 }}
              className="relative aspect-[4/5] w-full rounded-xl overflow-hidden shadow-2xl"
            >
              <img
<<<<<<< HEAD
                src={imglogin}
=======
                src="https://picsum.photos/seed/marble/800/1000"
>>>>>>> origin/main
                alt="Abstract marble architecture"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-primary/40 mix-blend-overlay" />
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              className="mt-8 text-on-primary-container text-lg leading-relaxed font-light"
            >
<<<<<<< HEAD
              Platform kegiatan dan sertifikasi MMI.
=======
              Preserving the past, engineering the future. Welcome to the exclusive digital gallery of MMI.
>>>>>>> origin/main
            </motion.p>
          </div>
        </section>

        <section className="flex items-center justify-center p-8 bg-surface relative z-10">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="w-full max-w-md"
          >
            <header className="mb-12">
              <Link to="/" className="flex items-center gap-3 mb-10 w-fit group">
<<<<<<< HEAD
                <img src={mmiLogo} alt="MMI Logo" className="w-10 h-10 object-contain group-hover:scale-105 transition-transform" />
                <span className="text-2xl font-extrabold tracking-tighter text-primary">MMI</span>
              </Link>
              <h2 className="text-4xl font-bold text-on-surface tracking-tight mb-2">Welcome Back</h2>
              <p className="text-on-surface-variant font-medium">Akses portal MMI</p>
=======
                <div className="w-10 h-10 signature-gradient rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Castle className="text-white w-6 h-6" strokeWidth={2.5} />
                </div>
                <span className="text-2xl font-extrabold tracking-tighter text-primary">MMI</span>
              </Link>
              <h2 className="text-4xl font-bold text-on-surface tracking-tight mb-2">Welcome Back</h2>
              <p className="text-on-surface-variant font-medium">Access your elite heritage portal</p>
>>>>>>> origin/main
            </header>

            <form className="space-y-6" onSubmit={handleSubmit}>
              {message ? (
                <div className="rounded-2xl border border-primary/10 bg-primary/5 px-4 py-3 text-sm font-medium text-primary">
                  {message}
                </div>
              ) : null}

              <div className="space-y-2 group">
                <label htmlFor="email" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
<<<<<<< HEAD
                  placeholder="nama@gmail.com"
=======
                  placeholder="name@heritage.com"
>>>>>>> origin/main
                  className="w-full px-4 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="space-y-2 group">
                <div className="flex justify-between items-center">
                  <label htmlFor="password" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
                    Password
                  </label>
                  <Link to="/forgot-account" className="text-xs font-semibold text-primary hover:text-primary-container transition-colors">
                    Lupa akun?
                  </Link>
                </div>
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Masukkan password"
                  className="w-full px-4 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                  autoComplete="current-password"
                  required
                />
              </div>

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

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow active:scale-[0.98] transition-transform hover:brightness-110 flex items-center justify-center disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? 'Membuka sesi...' : 'Login to Account'}
              </button>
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
