import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  UserCircle,
  Calendar,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Home,
  Users,
  CreditCard,
  Menu,
  X,
  Award,
  WalletCards
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import mmiLogo from '../assets/mmi-logo.png';

import { useAuth } from '../context/AuthContext';

export default function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  const userRoles = user?.roles || [];
  const isChairman = userRoles.includes('Chairman');

  const rawMenuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', roles: ['ALL'] },
    { icon: WalletCards, label: 'Finance', path: '/admin/finance', roles: ['Financial Admin'] },
    { icon: UserCircle, label: 'Profile Hub', path: '/profile', roles: ['ALL'] },
    { icon: Calendar, label: 'Events', path: '/manage-events', roles: ['General Admin'] },
    { icon: Award, label: 'Certifications', path: '/manage-certifications', roles: ['General Admin'] },
    { icon: Users, label: 'Membership', path: '/membership', roles: ['General Admin'] },
    { icon: CreditCard, label: 'Membership Plan', path: '/membership-plan', roles: ['Financial Admin'] },
  ];

  const menuItems = rawMenuItems.filter((item) => {
    if (item.roles.includes('ALL')) return true;
    if (isChairman) return true;
    return item.roles.some((role) => userRoles.includes(role));
  });

  const initials = user?.fullName
    ?.split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'MM';

  async function handleLogout() {
    setIsSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <>
      <div className="md:hidden fixed top-0 w-full bg-surface/80 backdrop-blur-md border-b border-surface-container-highest flex items-center justify-between p-4 z-40 h-16 shadow-sm">
        <Link to="/" className="flex items-center gap-2">
          <img src={mmiLogo} alt="MMI Logo" className="w-8 h-8 object-contain shrink-0" />
          <span className="text-xl font-extrabold tracking-tighter text-primary">MMI</span>
        </Link>
        <button
          onClick={() => setIsMobileOpen(true)}
          className="p-2 text-on-surface hover:bg-surface-container-low rounded-xl transition-colors"
        >
          <Menu className="w-6 h-6 text-on-surface-variant" />
        </button>
      </div>

      {isMobileOpen ? (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-[60] backdrop-blur-sm transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed md:sticky top-0 h-screen bg-surface border-r border-surface-container-highest flex flex-col z-[70] transition-all duration-300 md:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${isCollapsed ? 'md:w-20 w-72' : 'w-72 md:w-64'}`}
      >
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden md:flex absolute -right-3.5 top-8 bg-surface border border-surface-container-highest rounded-full p-1.5 shadow-sm hover:bg-surface-container-low transition-colors z-50 text-on-surface-variant items-center justify-center"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        <button
          onClick={() => setIsMobileOpen(false)}
          className="md:hidden absolute top-4 right-4 p-2 text-on-surface hover:bg-surface-container-low rounded-xl transition-colors z-50"
        >
          <X className="w-6 h-6 text-on-surface-variant" />
        </button>

        <div className={`p-6 border-b border-surface-container-highest flex items-center h-16 md:h-auto transition-all duration-300 ${isCollapsed ? 'md:justify-center md:px-0' : ''}`}>
          <Link to="/" className="flex items-center gap-3 overflow-hidden">
            <img src={mmiLogo} alt="MMI Logo" className="w-10 h-10 object-contain shrink-0" />
            <span className={`text-2xl font-extrabold tracking-tighter text-primary transition-all duration-300 overflow-hidden whitespace-nowrap ${isCollapsed ? 'md:max-w-0 md:opacity-0' : 'max-w-[100px] opacity-100'}`}>
              MMI
            </span>
          </Link>
        </div>

        <div className={`flex-1 overflow-y-auto py-6 space-y-2 transition-all duration-300 ${isCollapsed ? 'md:px-3 px-4' : 'px-4'}`}>
          <Link
            to="/"
            title={isCollapsed ? 'Home' : undefined}
            className={`group flex items-center gap-3 py-3 rounded-xl font-medium transition-all mb-6 relative ${
              isCollapsed ? 'md:justify-center md:px-0 px-4' : 'px-4'
            } ${
              location.pathname === '/'
                ? 'bg-primary text-white shadow-sm'
                : 'text-on-surface-variant hover:bg-primary/8 hover:text-primary'
            }`}
          >
            <Home className={`w-5 h-5 shrink-0 ${location.pathname === '/' ? 'text-white' : 'text-on-surface-variant group-hover:text-primary transition-colors'}`} />
            <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${isCollapsed ? 'md:max-w-0 md:opacity-0' : 'max-w-[200px] opacity-100'}`}>
              Home
            </span>
          </Link>

          <div className={`text-xs font-bold uppercase tracking-widest text-secondary mb-4 transition-all duration-300 overflow-hidden whitespace-nowrap ${isCollapsed ? 'md:max-h-0 md:opacity-0 md:m-0' : 'max-h-10 opacity-100 px-4'}`}>
            Menu
          </div>

          {menuItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path === '/admin/finance' && location.pathname.startsWith('/admin/finance'));
            return (
              <Link
                key={item.label}
                to={item.path}
                title={isCollapsed ? item.label : undefined}
                className={`group flex items-center gap-3 py-3 rounded-xl font-medium transition-all relative ${
                  isCollapsed ? 'md:justify-center md:px-0 px-4' : 'px-4'
                } ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-on-surface-variant hover:bg-primary/8 hover:text-primary'
                }`}
              >
                <item.icon className={`w-5 h-5 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-on-surface-variant group-hover:text-primary'}`} />
                <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${isCollapsed ? 'md:max-w-0 md:opacity-0' : 'max-w-[200px] opacity-100'}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t border-surface-container-highest">
          <div className={`mb-3 rounded-2xl border border-surface-container-highest bg-surface-container-low transition-all ${isCollapsed ? 'md:px-3 md:py-3 px-4 py-4' : 'px-4 py-4'}`}>
            <div className={`flex items-center gap-3 ${isCollapsed ? 'md:justify-center' : ''}`}>
              <div className="w-10 h-10 rounded-2xl signature-gradient text-white flex items-center justify-center shrink-0 font-bold">
                {initials}
              </div>
              <div className={`transition-all duration-300 overflow-hidden ${isCollapsed ? 'md:max-w-0 md:opacity-0' : 'max-w-[160px] opacity-100'}`}>
                <div className="font-bold text-on-surface truncate">{user?.fullName || 'MMI Member'}</div>
                <div className="text-xs text-on-surface-variant truncate">{user?.email || 'member@mmi.id'}</div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isSigningOut}
            title={isCollapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center gap-3 py-3 rounded-xl font-medium text-red-500 hover:bg-red-50 hover:text-red-700 transition-all disabled:opacity-70 ${
              isCollapsed ? 'md:justify-center md:px-0 px-4' : 'px-4'
            }`}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${isCollapsed ? 'md:max-w-0 md:opacity-0' : 'max-w-[200px] opacity-100'}`}>
              {isSigningOut ? 'Signing Out...' : 'Sign Out'}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
