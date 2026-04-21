import { Award, Calendar, CheckCircle2, Clock, Crown, Download, MapPin, X, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';
import { useAuth } from '../context/AuthContext';

export default function MemberDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const firstName = user?.fullName?.split(' ')[0] || 'Member';
  const membership = user?.membership;
  const membershipLabel = membership?.planName || 'Non-Member';
  const membershipStatus = membership?.status ? 'Active' : 'Pending';
  const membershipExpiry = membership?.expiryDate
    ? new Date(membership.expiryDate).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '-';
  const joinDate = user?.joinedAt
    ? new Date(user.joinedAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-';

  // --- STATE UNTUK MODAL ---
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  const recentTransactions = [
    { title: 'Annual Membership Renewal', date: '12 Okt 2026', amount: 'IDR 15.000.000' },
    { title: 'Digital Vault Insurance', date: '30 Sep 2026', amount: 'IDR 2.500.000' },
    { title: 'Archival Storage Upgrade', date: '20 Agu 2026', amount: 'IDR 1.250.000' },
    { title: 'Exclusive Gala Ticket', date: '05 Agu 2026', amount: 'IDR 5.000.000' },
    { title: 'Heritage Fund Dividend', date: '01 Jul 2026', amount: '+IDR 8.500.000', positive: true },
  ];

  const eventHistory = [
    { title: 'Global Heritage Summit', date: '15 Agu 2026', location: 'Paris, France' },
    { title: 'Digital Preservation Expo', date: '5 Nov 2025', location: 'Tokyo, Japan' },
    { title: 'Collectors Private Gala', date: '14 Mei 2025', location: 'Bordeaux, France' },
    { title: 'Annual Member Meetup', date: '10 Feb 2025', location: 'Jakarta, Indonesia' },
  ];

  // Hanya tampilkan 3 teratas di halaman utama
  const displayedTransactions = recentTransactions.slice(0, 3);
  const displayedEvents = eventHistory.slice(0, 3);

  function handleDownloadCertificate(eventName: string) {
    const content = `CERTIFICATE OF ATTENDANCE\n\nThis certifies that ${user?.fullName || 'MMI Member'} attended:\n\n${eventName}\n\nGenerated: ${new Date().toLocaleDateString('id-ID')}`;
    const encodedUri = encodeURI(`data:text/plain;charset=utf-8,${content}`);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${eventName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}_certificate.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <PageTransition>
      <div className="h-screen bg-surface flex relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob" />
          <div className="absolute top-[40%] -right-[10%] w-[50%] h-[70%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob" style={{ animationDelay: '-5s' }} />
        </div>

        <div className="relative z-20 h-screen shrink-0">
          <AppSidebar />
        </div>

        <main className="flex-1 overflow-y-auto pt-16 md:pt-0 relative z-10 w-full">
          <div className="p-8 md:p-12 max-w-6xl mx-auto">
            <motion.header
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4"
            >
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight mb-2">
                  Welcome back, {firstName}
                </h1>
                <p className="text-on-surface-variant font-medium">
                  Akun Anda aktif sejak {joinDate}.
                </p>
              </div>
            </motion.header>

            <motion.section
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mb-12"
            >
              <div className="bg-primary p-10 rounded-[2.5rem] ambient-shadow relative overflow-hidden flex flex-col md:flex-row gap-8 items-start md:items-center justify-between">
                <div className="absolute -right-20 -top-20 w-80 h-80 bg-secondary/20 rounded-full blur-3xl pointer-events-none organic-blob" />
                <div className="absolute bottom-[-20%] left-[-10%] w-64 h-64 bg-primary-fixed/20 rounded-full blur-2xl pointer-events-none organic-blob" style={{ animationDelay: '-7s' }} />

                <div className="relative z-10 flex-1 w-full text-white">
                  <div className="flex items-center gap-3 mb-3">
                    <Crown className="w-7 h-7 text-secondary" />
                    <span className="text-sm font-bold uppercase tracking-widest text-[#E6F1FF]">Current Status</span>
                  </div>
                  <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">{membershipLabel}</h2>
                  <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-white/80">
                    <span className="flex items-center gap-1 text-secondary">
                      <CheckCircle2 className="w-5 h-5 text-secondary" />
                      {membershipStatus}
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                    <span>Valid until {membershipExpiry}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                    <span className="font-mono bg-white/10 px-2 py-1 rounded-md">
                      ID: {membership?.memberId || user?.idUser.slice(0, 8).toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 w-full md:w-auto flex flex-col gap-4 shrink-0">
                  <button 
                    onClick={() => navigate('/membership-plan')}
                    className="w-full md:w-auto px-8 py-4 bg-white text-primary font-bold rounded-2xl hover:scale-[1.02] transition-transform flex items-center justify-center shadow-lg"
                  >
                    Manage Membership
                  </button>
                </div>
              </div>
            </motion.section>

            {/* TRANSACTIONS SECTION */}
            <motion.section
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="glass-card rounded-[2rem] p-8 mb-8"
            >
              <div className="flex items-center justify-between w-full mb-6">
                <h2 className="text-xl font-bold text-on-surface">Recent Transactions</h2>
                <button 
                  onClick={() => setIsTxModalOpen(true)}
                  className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1"
                >
                  View All <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
              
              <div className="space-y-4">
                {displayedTransactions.map((transaction) => (
                  <div key={transaction.title} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 rounded-2xl bg-surface-container-low border border-surface-container-highest hover:border-primary/30 transition-all group gap-4">
                    <div className="flex items-start sm:items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-highest group-hover:bg-primary/10 flex items-center justify-center text-on-surface-variant group-hover:text-primary transition-colors shrink-0 mt-0.5 sm:mt-0">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-on-surface group-hover:text-primary transition-colors">{transaction.title}</div>
                        <div className="text-sm text-on-surface-variant mt-1">{transaction.date}</div>
                      </div>
                    </div>
                    <div className={`font-bold shrink-0 ${transaction.positive ? 'text-green-600' : 'text-on-surface'}`}>
                      {transaction.amount}
                    </div>
                  </div>
                ))}
              </div>
            </motion.section>

            {/* EVENTS SECTION */}
            <motion.section
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <div className="flex items-center justify-between w-full mb-6 px-2">
                <h2 className="text-xl font-bold text-on-surface">Event History</h2>
                <button 
                  onClick={() => setIsEventModalOpen(true)}
                  className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1"
                >
                  View All <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4">
                {displayedEvents.map((event) => (
                  <div key={event.title} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 rounded-2xl bg-surface-container-low border border-surface-container-highest hover:border-primary/30 transition-all group gap-4">
                    <div className="flex items-start sm:items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-highest group-hover:bg-primary/10 flex items-center justify-center text-on-surface-variant group-hover:text-primary transition-colors shrink-0 mt-0.5 sm:mt-0">
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-on-surface group-hover:text-primary transition-colors">{event.title}</div>
                        <div className="text-sm text-on-surface-variant flex items-center gap-2 mt-1">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {event.date}
                          </span>
                          <span className="w-1 h-1 rounded-full bg-surface-container-highest hidden sm:block" />
                          <span className="flex items-center gap-1.5 hidden sm:flex">
                            <MapPin className="w-3.5 h-3.5" />
                            {event.location}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDownloadCertificate(event.title)}
                      className="w-full sm:w-auto px-4 py-2 bg-surface border border-surface-container-highest text-on-surface font-bold rounded-lg group-hover:text-primary group-hover:border-primary/30 group-hover:bg-primary/5 transition-all flex items-center justify-center gap-2 text-sm shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      Certificate
                    </button>
                  </div>
                ))}
              </div>
            </motion.section>
          </div>
        </main>
      </div>

      {/* --- MODAL TRANSAKSI KESELURUHAN --- */}
      <AnimatePresence>
        {isTxModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setIsTxModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 md:p-8 w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">All Transactions</h2>
                <button 
                  onClick={() => setIsTxModalOpen(false)} 
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl text-gray-500 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2">
                {recentTransactions.map((tx, i) => (
                  <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 hover:border-blue-200 dark:hover:border-blue-900/50 transition-colors group gap-4">
                    <div className="flex items-start sm:items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-700 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/30 flex items-center justify-center text-gray-600 dark:text-gray-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors mt-0.5 sm:mt-0 shrink-0">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{tx.title}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">{tx.date}</div>
                      </div>
                    </div>
                    <div className={`font-bold shrink-0 ${tx.positive ? 'text-green-600' : 'text-gray-900 dark:text-white'}`}>
                      {tx.amount}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- MODAL EVENT KESELURUHAN --- */}
      <AnimatePresence>
        {isEventModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setIsEventModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 md:p-8 w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Complete Event History</h2>
                <button 
                  onClick={() => setIsEventModalOpen(false)} 
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl text-gray-500 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2">
                {eventHistory.map((event, j) => (
                  <div key={j} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 hover:border-blue-200 dark:hover:border-blue-900/50 transition-colors group gap-4">
                    <div className="flex items-start sm:items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-700 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/30 flex items-center justify-center text-gray-600 dark:text-gray-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors mt-0.5 sm:mt-0 shrink-0">
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{event.title}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2 mt-1">
                          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{event.date}</span>
                          <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600 hidden sm:block"></span>
                          <span className="flex items-center gap-1.5 hidden sm:flex"><MapPin className="w-3.5 h-3.5" />{event.location}</span>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleDownloadCertificate(event.title)}
                      className="w-full sm:w-auto px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-bold rounded-lg group-hover:bg-blue-50 group-hover:border-blue-200 group-hover:text-blue-600 dark:group-hover:bg-blue-900/30 dark:group-hover:text-blue-400 transition-all flex items-center justify-center gap-2 text-sm shrink-0"
                    >
                      <Download className="w-4 h-4" /> Certificate
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}