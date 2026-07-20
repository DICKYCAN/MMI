import { Link } from 'react-router-dom';
import mmiLogo from '../assets/LOGO MMI final Horizontal.png';

export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-surface-container-highest bg-surface mt-auto">
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 grid grid-cols-1 md:grid-cols-4 gap-12">
        {/* Brand */}
        <div className="md:col-span-2">
          <div className="flex items-center gap-3 mb-4">
            <img src={mmiLogo} alt="MMI Logo" className="w-9 h-9 object-contain" />
            <span className="text-2xl font-extrabold tracking-tighter text-primary">MMI</span>
          </div>
          <p className="text-on-surface-variant text-sm leading-relaxed max-w-xs mb-6">
            Masyarakat Metrologi Indonesia — komunitas praktisi metrologi profesional Indonesia. Berdiri sejak 2008, berkomitmen pada standar kualitas tertinggi.
          </p>
        </div>
        {/* Quick Links */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-5">Navigasi</p>
          <ul className="space-y-3">
            {[
              { label: 'Tentang Kami', to: '/about' },
              { label: 'Events', to: '/events' },
              { label: 'Sertifikasi', to: '/certification' },
              { label: 'Keanggotaan', to: '/#membership' }
            ].map(link => (
              <li key={link.label}>
                <Link to={link.to} className="text-on-surface-variant hover:text-primary transition-colors font-medium text-sm">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {/* Auth Links */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-5">Akun</p>
          <ul className="space-y-3">
            {[
              { label: 'Login', to: '/login' },
              { label: 'Daftar Akun', to: '/register' },
              { label: 'Pulihkan Akses', to: '/forgot-account' }
            ].map(link => (
              <li key={link.label}>
                <Link to={link.to} className="text-on-surface-variant hover:text-primary transition-colors font-medium text-sm">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-surface-container-highest">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-6 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-on-surface-variant text-sm font-medium">© 2026 Masyarakat Metrologi Indonesia. All rights reserved.</p>
          <p className="text-xs text-on-surface-variant/60">Designed for Indonesian Metrology Professionals</p>
        </div>
      </div>
    </footer>
  );
}
