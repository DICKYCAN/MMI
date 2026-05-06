import { FormEvent, useState } from 'react';
<<<<<<< HEAD
import { KeyRound, Mail, ShieldCheck } from 'lucide-react';
import mmiLogo from '../assets/mmi-logo.png';
=======
import { Castle, KeyRound, Mail, ShieldCheck } from 'lucide-react';
>>>>>>> origin/main
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';

import PageTransition from '../components/PageTransition';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../lib/api';

export default function ForgotAccount() {
  const navigate = useNavigate();
  const { requestAccountRecovery, resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [message, setMessage] = useState('');
  const [developmentCode, setDevelopmentCode] = useState('');
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleRequestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');

    try {
      const response = await requestAccountRecovery(email);
      setMessage(response.message);
      setDevelopmentCode(response.developmentRecoveryCode ?? '');
      setStep('reset');
    } catch (error) {
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');

    try {
      const response = await resetPassword({
        email,
        recoveryCode,
        password,
        confirmPassword,
        rememberMe,
      });
      setMessage(response.message);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageTransition>
      <main className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] bg-surface">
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
                Minta kode pemulihan, setel ulang password, lalu lanjutkan ke portal member tanpa perlu membuat akun baru.
              </p>
            </motion.div>

            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-lg">Kode 6 digit</h2>
                  <p className="text-white/75">Backend membuat recovery code yang berlaku 15 menit untuk setiap permintaan.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-lg">Session bertahan</h2>
                  <p className="text-white/75">Jika memilih remember me, akun akan tetap aktif hingga 30 hari di browser yang sama.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center p-8 md:p-12">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md"
          >
            <header className="mb-10">
              <Link to="/" className="flex items-center gap-3 mb-8 w-fit group">
<<<<<<< HEAD
                <img src={mmiLogo} alt="MMI Logo" className="w-10 h-10 object-contain group-hover:scale-105 transition-transform" />
=======
                <div className="w-10 h-10 signature-gradient rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Castle className="text-white w-6 h-6" strokeWidth={2.5} />
                </div>
>>>>>>> origin/main
                <span className="text-2xl font-extrabold tracking-tighter text-primary">MMI</span>
              </Link>

              <h2 className="text-4xl font-bold text-on-surface tracking-tight mb-2">Pulihkan Akses Akun</h2>
              <p className="text-on-surface-variant font-medium">
                {step === 'request'
                  ? 'Masukkan email akun untuk meminta kode pemulihan.'
                  : 'Masukkan kode pemulihan lalu buat password baru.'}
              </p>
            </header>

            {message ? (
              <div className="rounded-2xl border border-primary/10 bg-primary/5 px-4 py-3 text-sm font-medium text-primary mb-6">
                {message}
              </div>
            ) : null}

            {developmentCode ? (
              <div className="rounded-2xl border border-gold-accent/20 bg-gold-accent/10 px-4 py-3 text-sm text-on-surface mb-6">
                <div className="font-bold text-gold-accent mb-1">Kode dev untuk pengujian lokal</div>
                <div className="font-mono tracking-[0.3em] text-base">{developmentCode}</div>
              </div>
            ) : null}

            {step === 'request' ? (
              <form className="space-y-5" onSubmit={handleRequestCode}>
                <div className="space-y-2">
                  <label htmlFor="recoveryEmail" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary">
                    Email Address
                  </label>
                  <input
                    id="recoveryEmail"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@heritage.com"
                    className="w-full px-4 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                    autoComplete="email"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting ? 'Membuat kode...' : 'Kirim Kode Pemulihan'}
                </button>
              </form>
            ) : (
              <form className="space-y-5" onSubmit={handleResetPassword}>
                <div className="space-y-2">
                  <label htmlFor="resetEmail" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary">
                    Email Address
                  </label>
                  <input
                    id="resetEmail"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full px-4 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:bg-surface-container-highest/50"
                    autoComplete="email"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="recoveryCode" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary">
                    Recovery Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-secondary" />
                    <input
                      id="recoveryCode"
                      type="text"
                      value={recoveryCode}
                      onChange={(event) => setRecoveryCode(event.target.value)}
                      placeholder="6 digit code"
                      className="w-full pl-12 pr-4 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:bg-surface-container-highest/50 tracking-[0.3em] uppercase"
                      maxLength={6}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="newPassword" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary">
                      New Password
                    </label>
                    <input
                      id="newPassword"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Minimal 8 karakter"
                      className="w-full px-4 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:bg-surface-container-highest/50"
                      autoComplete="new-password"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="confirmNewPassword" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary">
                      Confirm Password
                    </label>
                    <input
                      id="confirmNewPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Ulangi password"
                      className="w-full px-4 py-4 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:bg-surface-container-highest/50"
                      autoComplete="new-password"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="rememberReset"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="w-5 h-5 rounded border-none bg-surface-container-highest text-primary focus:ring-primary/20 focus:ring-offset-0 cursor-pointer"
                  />
                  <label htmlFor="rememberReset" className="text-sm font-medium text-on-surface-variant cursor-pointer select-none">
                    Tetap login selama 30 hari setelah password diperbarui
                  </label>
                </div>

                <div className="flex flex-col gap-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isSubmitting ? 'Memulihkan akun...' : 'Reset Password & Login'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('request');
                      setRecoveryCode('');
                      setPassword('');
                      setConfirmPassword('');
                    }}
                    className="w-full py-4 bg-surface-container-low text-on-surface font-bold rounded-xl border border-surface-container-highest hover:bg-surface-container-highest/50 transition-all"
                  >
                    Minta Kode Baru
                  </button>
                </div>
              </form>
            )}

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
