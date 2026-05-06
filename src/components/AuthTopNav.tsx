<<<<<<< HEAD
import { Menu, X } from 'lucide-react';
import mmiLogo from '../assets/mmi-logo.png';
=======
import { Castle, Menu, X } from 'lucide-react';
>>>>>>> origin/main
import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';

import { useAuth } from '../context/AuthContext';

export default function AuthTopNav() {
  const location = useLocation();
  const { isAuthenticated, logout, user } = useAuth();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname, location.hash]);

  const navLinks = [
    { name: 'Home', path: '/' },
<<<<<<< HEAD
    { name: 'Tentang Kami', path: '/about' },
=======
>>>>>>> origin/main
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

  return (
    <nav className="w-full px-6 py-4 flex items-center justify-between bg-surface/80 backdrop-blur-md fixed top-0 z-50 border-b border-surface-container-highest">
      <Link to="/" className="flex items-center gap-3">
<<<<<<< HEAD
        <img src={mmiLogo} alt="MMI Logo" className="w-8 h-8 object-contain" />
=======
        <div className="w-8 h-8 signature-gradient rounded-lg flex items-center justify-center">
          <Castle className="text-white w-4 h-4" strokeWidth={2.5} />
        </div>
>>>>>>> origin/main
        <span className="text-xl font-extrabold tracking-tighter text-primary">MMI</span>
      </Link>

      <div className="hidden md:flex items-center gap-8">
        {navLinks.map((link) => (
          <Link
            key={link.name}
            to={link.path}
            className={`text-sm font-bold uppercase tracking-widest transition-colors ${
              isActive(link.path)
                ? 'text-primary'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            {link.name}
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-4">
        {isAuthenticated ? (
          <>
            <Link
              to="/dashboard"
              className="hidden md:block text-sm font-bold text-secondary hover:text-primary transition-colors"
            >
              {user?.fullName?.split(' ')[0] || 'Dashboard'}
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
          className="md:hidden p-2 text-on-surface hover:bg-surface-container-low rounded-xl transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {isMobileOpen ? (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-[60] backdrop-blur-sm transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      ) : null}

      <aside
        className={`md:hidden fixed top-0 left-0 h-screen w-72 bg-surface border-r border-surface-container-highest flex flex-col z-[70] transition-transform duration-300 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-surface-container-highest flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
<<<<<<< HEAD
            <img src={mmiLogo} alt="MMI Logo" className="w-8 h-8 object-contain shrink-0" />
=======
            <div className="w-8 h-8 signature-gradient rounded flex items-center justify-center shrink-0">
              <Castle className="text-white w-5 h-5" strokeWidth={2.5} />
            </div>
>>>>>>> origin/main
            <span className="text-xl font-extrabold tracking-tighter text-primary">MMI</span>
          </Link>
          <button
            onClick={() => setIsMobileOpen(false)}
            className="p-2 text-on-surface hover:bg-surface-container-low rounded-xl transition-colors"
          >
            <X className="w-6 h-6 text-on-surface-variant" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-6 px-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.path}
              className={`block px-4 py-3 rounded-xl text-sm font-bold uppercase tracking-widest transition-colors ${
                isActive(link.path)
                  ? 'bg-primary/10 text-primary'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
              }`}
            >
              {link.name}
            </Link>
          ))}
        </div>

        <div className="p-4 border-t border-surface-container-highest">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="flex items-center justify-center w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest text-secondary font-bold rounded-xl hover:bg-surface-container-highest transition-colors mb-3"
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
                className="flex items-center justify-center w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest text-secondary font-bold rounded-xl hover:bg-surface-container-highest transition-colors mb-3"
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
      </aside>
    </nav>
  );
}
