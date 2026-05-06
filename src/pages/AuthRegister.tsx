import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';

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
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');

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
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageTransition>
      <main className="min-h-screen flex items-center justify-center p-8 bg-surface relative overflow-hidden">
        <div className="fixed top-[-10%] left-[-10%] -z-10 w-96 h-96 bg-primary/10 blur-[120px] rounded-full" />
        <div className="fixed bottom-[-10%] right-[-10%] -z-10 w-96 h-96 bg-gold-accent/10 blur-[120px] rounded-full" />

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="w-full max-w-md bg-surface/50 backdrop-blur-xl p-10 rounded-3xl border border-surface-container-highest shadow-2xl"
        >
          <header className="mb-10 text-center flex flex-col items-center">
            <h2 className="text-3xl font-bold text-on-surface tracking-tight mb-2">Make Account</h2>
            <p className="text-on-surface-variant font-medium text-sm">
<<<<<<< HEAD
              Buat akun untuk akses portal MMI
=======
              Create an account to join the elite heritage
>>>>>>> origin/main
            </p>
          </header>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {message ? (
              <div className="rounded-2xl border border-primary/10 bg-primary/5 px-4 py-3 text-sm font-medium text-primary">
                {message}
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 group">
                <label htmlFor="firstName" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
                  First Name
                </label>
                <input
                  type="text"
                  id="firstName"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder="John"
                  className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                  autoComplete="given-name"
                  required
                />
              </div>
              <div className="space-y-2 group">
                <label htmlFor="lastName" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
                  Last Name
                </label>
                <input
                  type="text"
                  id="lastName"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  placeholder="Doe"
                  className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                  autoComplete="family-name"
                />
              </div>
            </div>

            <div className="space-y-2 group">
              <label htmlFor="phoneNumber" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
<<<<<<< HEAD
                Nomor Telepon
=======
                Phone Number
>>>>>>> origin/main
              </label>
              <input
                type="tel"
                id="phoneNumber"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder="+62 812 3456 7890"
                className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                autoComplete="tel"
              />
            </div>

            <div className="space-y-2 group">
              <label htmlFor="institution" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
<<<<<<< HEAD
                Institusi
=======
                Institution
>>>>>>> origin/main
              </label>
              <input
                type="text"
                id="institution"
                value={institution}
                onChange={(event) => setInstitution(event.target.value)}
<<<<<<< HEAD
                placeholder="PT. Pertamina"
=======
                placeholder="Heritage Museum"
>>>>>>> origin/main
                className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
              />
            </div>

            <div className="space-y-2 group">
              <label htmlFor="address" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
<<<<<<< HEAD
                Alamat
=======
                Address
>>>>>>> origin/main
              </label>
              <input
                type="text"
                id="address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
<<<<<<< HEAD
                placeholder="Jl. Veteran"
=======
                placeholder="123 Archive Street"
>>>>>>> origin/main
                className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
              />
            </div>

            <div className="space-y-2 group">
              <label htmlFor="email" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
<<<<<<< HEAD
                Alamat Email
=======
                Email Address
>>>>>>> origin/main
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
                className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                autoComplete="email"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 group">
                <label htmlFor="password" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                  autoComplete="new-password"
                  required
                />
              </div>
              <div className="space-y-2 group">
                <label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">
                  Confirm Password
                </label>
                <input
                  type="password"
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Ulangi password"
                  className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="rememberMe"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="w-5 h-5 rounded border-none bg-surface-container-highest text-primary focus:ring-primary/20 focus:ring-offset-0 cursor-pointer"
              />
              <label htmlFor="rememberMe" className="text-sm font-medium text-on-surface-variant cursor-pointer select-none">
                Pertahankan sesi login selama 30 hari setelah akun dibuat
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 mt-4 signature-gradient text-white font-bold rounded-xl ambient-shadow active:scale-[0.98] transition-transform hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
            >
<<<<<<< HEAD
              {isSubmitting ? 'Membuat akun...' : 'Submit Resistration'}
=======
              {isSubmitting ? 'Membuat akun...' : 'Submit Application'}
>>>>>>> origin/main
            </button>
          </form>

          <footer className="mt-8 text-center">
            <p className="text-on-surface-variant text-sm">
              Already a member?{' '}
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
