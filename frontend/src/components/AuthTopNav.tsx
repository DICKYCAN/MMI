import { Menu, X, ChevronDown } from 'lucide-react';
import mmiLogo from '../assets/mmi-logo.png';
import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

import { useAuth } from '../context/AuthContext';

export default function AuthTopNav() {
  const location = useLocation();
  const { isAuthenticated, logout, user } = useAuth();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Tentang Kami', path: '/about' },
    { name: 'Membership', path: '/#membership' },
    { name: 'Events', path: '/events' },
    { name: 'Certification', path: '/certification' },
    { name: 'Dashboard', path: '/dashboard' },
  ];

  const isActive = (path: string) => {
    if (path.includes('#')) {
      return location.pathname === '/' && location.hash === path.replace('/', '');
    }
    return location.pathname === path && location.hash === '';
  };

  async function handleLogout() {
    setIsSigningOut(true);
    try {
      await logout();
    } finally {
      setIsSigningOut(false);
    }
  }

  const firstName = user?.fullName?.split(' ')[0] || 'Dashboard';

  return (
    <nav
      className={`w-full px-6 py-3.5 flex items-center justify-between fixed top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-surface/90 backdrop-blur-xl border-b border-surface-container-highest shadow-sm'
          : 'bg-surface/70 backdrop-blur-md border-b border-transparent'
      }`}
    >
      {/* Logo */}
      <Link to="/" className="flex items-center gap-2.5 group">
        <img
          src={mmiLogo}
          alt="MMI Logo"
          className="w-8 h-8 object-contain group-hover:scale-110 transition-transform duration-300"
        />
        <span className="text-xl font-extrabold tracking-tighter text-primary">MMI</span>
      </Link>

      {/* Desktop Nav Links */}
      <div className="hidden md:flex items-center gap-1">
        {navLinks.map((link) => {
          const active = isActive(link.path);
          return (
            <Link
              key={link.name}
              to={link.path}
              className={`relative px-3.5 py-2 text-sm font-bold uppercase tracking-widest transition-colors rounded-lg ${
                active
                  ? 'text-primary bg-primary/5'
                  : 'text-on-surface-variant hover:text-primary hover:bg-primary/5'
              }`}
            >
              {link.name}
              {active && (
                <motion.span
                  layoutId="nav-underline"
                  className="absolute bottom-0.5 left-3.5 right-3.5 h-0.5 bg-primary rounded-full"
                />
              )}
            </Link>
          );
        })}
      </div>

      {/* Desktop Auth Actions */}
      <div className="flex items-center gap-3">
        {isAuthenticated ? (
          <>
            <Link
              to="/dashboard"
              className="hidden md:flex items-center gap-1.5 text-sm font-bold text-secondary hover:text-primary transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
              {firstName}
              <ChevronDown className="w-3.5 h-3.5" />
            </Link>
            <button
              onClick={handleLogout}
              disabled={isSigningOut}
              className="px-5 py-2.5 signature-gradient text-white text-sm font-bold rounded-lg ambient-shadow hover:brightness-110 transition-all active:scale-95 flex-shrink-0 disabled:opacity-70"
            >
              {isSigningOut ? 'Signing Out...' : 'Sign Out'}
            </button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              className="hidden md:block text-sm font-bold text-secondary hover:text-primary transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-5 py-2.5 signature-gradient text-white text-sm font-bold rounded-lg ambient-shadow hover:brightness-110 transition-all active:scale-95 flex-shrink-0"
            >
              Apply
            </Link>
          </>
        )}

        <button
          onClick={() => setIsMobileOpen(true)}
          aria-label="Buka menu navigasi"
          className="md:hidden p-2 text-on-surface hover:bg-surface-container-low rounded-xl transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden fixed inset-0 bg-black/50 z-[60] backdrop-blur-sm"
            onClick={() => setIsMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile Drawer */}
      <motion.aside
        initial={false}
        animate={{ x: isMobileOpen ? 0 : '-100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 35 }}
        className="md:hidden fixed top-0 left-0 h-screen w-72 bg-surface border-r border-surface-container-highest flex flex-col z-[70]"
      >
        {/* Drawer Header */}
        <div className="p-4 border-b border-surface-container-highest flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <img src={mmiLogo} alt="MMI Logo" className="w-8 h-8 object-contain shrink-0" />
            <span className="text-xl font-extrabold tracking-tighter text-primary">MMI</span>
          </Link>
          <button
            onClick={() => setIsMobileOpen(false)}
            aria-label="Tutup menu"
            className="p-2 text-on-surface hover:bg-surface-container-low rounded-xl transition-colors"
          >
            <X className="w-6 h-6 text-on-surface-variant" />
          </button>
        </div>

        {/* Drawer Nav Items */}
        <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
          {navLinks.map((link, i) => (
            <motion.div
              key={link.name}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: isMobileOpen ? 1 : 0, x: isMobileOpen ? 0 : -16 }}
              transition={{ delay: i * 0.05 + 0.1, duration: 0.25 }}
            >
              <Link
                to={link.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold uppercase tracking-widest transition-colors ${
                  isActive(link.path)
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                }`}
              >
                {isActive(link.path) && (
                  <span className="w-1.5 h-1.5 rounded-full bg-gold-accent shrink-0" />
                )}
                {link.name}
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Drawer Footer Auth */}
        <div className="p-4 border-t border-surface-container-highest space-y-3">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-3 px-4 py-3 bg-surface-container-low rounded-xl mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
                <span className="text-sm font-bold text-on-surface truncate">{firstName}</span>
              </div>
              <Link
                to="/dashboard"
                className="flex items-center justify-center w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest text-secondary font-bold rounded-xl hover:bg-surface-container-highest transition-colors"
              >
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                disabled={isSigningOut}
                className="flex items-center justify-center w-full px-4 py-3 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all disabled:opacity-70"
              >
                {isSigningOut ? 'Signing Out...' : 'Sign Out'}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="flex items-center justify-center w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest text-secondary font-bold rounded-xl hover:bg-surface-container-highest transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="flex items-center justify-center w-full px-4 py-3 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all"
              >
                Apply
              </Link>
            </>
          )}
        </div>
      </motion.aside>
    </nav>
  );
}
