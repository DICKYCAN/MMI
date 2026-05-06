<<<<<<< HEAD
import { Award, Calendar, CheckCircle2, Clock, Crown, Download, ExternalLink, MapPin, X } from 'lucide-react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { useState, useEffect } from 'react';
=======
import { Award, Calendar, CheckCircle2, Clock, Crown, Download, MapPin, X } from 'lucide-react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { useState } from 'react';
>>>>>>> origin/main
import { useNavigate } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';
import { useAuth } from '../context/AuthContext';

export default function MemberDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
<<<<<<< HEAD

=======
  
  // Ekstraksi data user & membership
>>>>>>> origin/main
  const firstName = user?.fullName?.split(' ')[0] || 'Member';
  const membership = user?.membership;
  const membershipLabel = membership?.planName || 'Non-Member';
  const membershipStatus = membership?.status ? 'Active' : 'Pending';
  const membershipExpiry = membership?.expiryDate
<<<<<<< HEAD
    ? new Date(membership.expiryDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    : '-';
  const joinDate = user?.joinedAt
    ? new Date(user.joinedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    : '-';

  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
=======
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

  // State untuk Modal
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);

  // Animasi Framer Motion (Sudah ditambahkan tipe Variants)
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };
>>>>>>> origin/main

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

<<<<<<< HEAD
=======
  // Menambahkan tipe data string pada parameter
>>>>>>> origin/main
  const handleDownloadCertificate = (eventName: string) => {
    const content = `CERTIFICATE OF ATTENDANCE\n\nThis certifies that the member successfully attended:\n\n${eventName}\n\nDate: ${new Date().toLocaleDateString()}`;
    const encodedUri = encodeURI("data:text/plain;charset=utf-8," + content);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${eventName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}_certificate.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

<<<<<<< HEAD
  // Dummy transactions
=======
  // Dummy Data
>>>>>>> origin/main
  const allTransactions = [
    { title: 'Asset Acquisition: Emerald Vault', date: 'Oct 24, 2026', amount: '-$125,000' },
    { title: 'Annual Membership Renewal', date: 'Oct 12, 2026', amount: '-$10,000' },
    { title: 'Dividend: Heritage Fund', date: 'Sep 30, 2026', amount: '+$4,250', positive: true },
    { title: 'Fine Art Insurance Premium', date: 'Sep 15, 2026', amount: '-$2,500' },
    { title: 'Sale: Vintage Chronograph', date: 'Aug 20, 2026', amount: '+$45,000', positive: true },
    { title: 'Vault Storage Fee', date: 'Aug 01, 2026', amount: '-$1,200' },
  ];
<<<<<<< HEAD
  const displayedTransactions = allTransactions.slice(0, 3);

  // ─── Real Event History ───────────────────────────────────────
  const [allEvents, setAllEvents] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/events/myevents/', { credentials: 'include' })
      .then(r => r.json())
      .then(data => setAllEvents(Array.isArray(data) ? data : []))
      .catch(console.error);
  }, []);

  const displayedEvents = allEvents.slice(0, 3);
  // ─────────────────────────────────────────────────────────────

  const certificationHistory = [
    { id: 'cert-1', name: 'Certified Governance Consultant', date: 'Apr 20, 2026', status: 'Approved', certUrl: '#' },
    { id: 'cert-2', name: 'Wealth Preservation Specialist', date: 'Jan 15, 2025', status: 'Approved', certUrl: '#' },
    { id: 'cert-3', name: 'Digital Vault Architect', date: 'May 10, 2026', status: 'Pending', certUrl: null },
    { id: 'cert-4', name: 'Legacy Trust Administrator', date: 'Feb 28, 2026', status: 'Failed', certUrl: null }
  ];

  // Reusable event card row
  const EventRow = ({ event, onClick }: { event: any; onClick: () => void }) => (
    <motion.div
      whileHover={{ scale: 1.01, y: -2 }}
      onClick={onClick}
      className="flex items-center justify-between p-5 rounded-2xl glass-card transition-all cursor-pointer"
    >
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary shrink-0">
          <Calendar className="w-5 h-5" />
        </div>
        <div>
          <div className="font-bold text-on-surface">{event.title}</div>
          <div className="text-sm text-on-surface-variant flex flex-wrap items-center gap-2 mt-1">
            <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{event.date}</span>
            <span className="w-1 h-1 rounded-full bg-surface-container-highest hidden sm:block"></span>
            <span className="flex items-center gap-1.5 hidden sm:flex"><MapPin className="w-3.5 h-3.5" />{event.location}</span>
          </div>
        </div>
      </div>
      <div className="text-xs text-on-surface-variant shrink-0 text-right ml-4">
        <div className="font-medium">Daftar</div>
        <div>{event.registered_at}</div>
      </div>
    </motion.div>
  );
=======

  const allEvents = [
    { title: 'Global Heritage Summit', date: 'Aug 15, 2026', location: 'Paris, France' },
    { title: 'Elite Membership Gala', date: 'Jan 10, 2026', location: 'New York City, NY' },
    { title: 'Digital Preservation Expo', date: 'Nov 05, 2025', location: 'Tokyo, Japan' },
    { title: 'Annual Collectors Auction', date: 'Jul 22, 2025', location: 'London, UK' },
    { title: 'Private Vineyard Tour', date: 'May 14, 2025', location: 'Bordeaux, France' },
  ];

  const displayedTransactions = allTransactions.slice(0, 3);
  const displayedEvents = allEvents.slice(0, 3);

  const certificationHistory = [
    {
      id: 'cert-1',
      name: 'Certified Governance Consultant',
      date: 'Apr 20, 2026',
      status: 'Approved',
      certUrl: '#'
    },
    {
      id: 'cert-2',
      name: 'Wealth Preservation Specialist',
      date: 'Jan 15, 2025',
      status: 'Approved',
      certUrl: '#'
    },
    {
      id: 'cert-3',
      name: 'Digital Vault Architect',
      date: 'May 10, 2026',
      status: 'Pending',
      certUrl: null
    },
    {
      id: 'cert-4',
      name: 'Legacy Trust Administrator',
      date: 'Feb 28, 2026',
      status: 'Failed',
      certUrl: null
    }
  ];
>>>>>>> origin/main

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
<<<<<<< HEAD
                <p className="text-on-surface-variant font-medium">Akun Anda aktif sejak {joinDate}.</p>
=======
                <p className="text-on-surface-variant font-medium">
                  Akun Anda aktif sejak {joinDate}.
                </p>
>>>>>>> origin/main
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
<<<<<<< HEAD
=======

>>>>>>> origin/main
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
                      ID: {membership?.memberId || user?.idUser?.slice(0, 8).toUpperCase() || 'N/A'}
                    </span>
                  </div>
                </div>
<<<<<<< HEAD
                <div className="relative z-10 w-full md:w-auto flex flex-col gap-4 shrink-0">
                  <button
=======

                <div className="relative z-10 w-full md:w-auto flex flex-col gap-4 shrink-0">
                  <button 
>>>>>>> origin/main
                    onClick={() => navigate('/membership-plan')}
                    className="w-full md:w-auto px-8 py-4 bg-white text-primary font-bold rounded-2xl hover:scale-[1.02] transition-transform flex items-center justify-center shadow-lg"
                  >
                    Manage Membership
                  </button>
                </div>
              </div>
            </motion.section>

<<<<<<< HEAD
=======
            {/* Sections */}
>>>>>>> origin/main
            <div className="space-y-10">
              {/* Recent Transactions */}
              <motion.section variants={itemVariants} initial="hidden" animate="visible">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-on-surface">Recent Transactions</h2>
<<<<<<< HEAD
                  <button onClick={() => setIsTxModalOpen(true)} className="text-sm font-bold text-primary hover:text-primary/80 transition-colors">View All</button>
                </div>
                <div className="space-y-4">
                  {displayedTransactions.map((tx, i) => (
                    <motion.div key={i} whileHover={{ scale: 1.01, y: -2 }} className="flex items-center justify-between p-5 rounded-2xl glass-card transition-all cursor-pointer">
=======
                  <button 
                    onClick={() => setIsTxModalOpen(true)}
                    className="text-sm font-bold text-primary hover:text-primary/80 transition-colors"
                  >
                    View All
                  </button>
                </div>
                <div className="space-y-4">
                  {displayedTransactions.map((tx, i) => (
                    <motion.div 
                      key={i} 
                      whileHover={{ scale: 1.01, y: -2 }}
                      className="flex items-center justify-between p-5 rounded-2xl glass-card transition-all cursor-pointer"
                    >
>>>>>>> origin/main
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary">
                          <Clock className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-on-surface">{tx.title}</div>
                          <div className="text-sm text-on-surface-variant">{tx.date}</div>
                        </div>
                      </div>
<<<<<<< HEAD
                      <div className={`font-bold ${tx.positive ? 'text-primary' : 'text-on-surface'}`}>{tx.amount}</div>
=======
                      <div className={`font-bold ${tx.positive ? 'text-primary' : 'text-on-surface'}`}>
                        {tx.amount}
                      </div>
>>>>>>> origin/main
                    </motion.div>
                  ))}
                </div>
              </motion.section>

              {/* Event History */}
              <motion.section variants={itemVariants} initial="hidden" animate="visible" className="flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-on-surface">Event History</h2>
<<<<<<< HEAD
                  <button onClick={() => setIsEventModalOpen(true)} className="text-sm font-bold text-primary hover:text-primary/80 transition-colors">View All</button>
                </div>
                <div className="space-y-4 flex-1">
                  {allEvents.length === 0 ? (
                    <div className="p-8 text-center text-on-surface-variant rounded-2xl glass-card">
                      Belum ada event yang diikuti.
                    </div>
                  ) : (
                    displayedEvents.map((event, j) => (
                      <EventRow key={j} event={event} onClick={() => setSelectedEvent(event)} />
                    ))
                  )}
                </div>
              </motion.section>

              {/* Certification History */}
              <motion.section variants={itemVariants} initial="hidden" animate="visible" className="flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-on-surface">Certification History</h2>
                  <button onClick={() => setIsCertModalOpen(true)} className="text-sm font-bold text-primary hover:text-primary/80 transition-colors">View All</button>
                </div>
                <div className="space-y-4 flex-1">
                  {certificationHistory.map((cert) => (
                    <motion.div key={cert.id} whileHover={{ scale: 1.01, y: -2 }} className="flex items-center justify-between p-5 rounded-2xl glass-card transition-all cursor-pointer">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary shrink-0">
                          <Award className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-on-surface">{cert.name}</div>
                          <div className="text-sm text-on-surface-variant flex items-center gap-2 mt-1">
                            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />Applied on {cert.date}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className={`px-2.5 py-1 flex items-center gap-1.5 text-xs font-bold rounded-full border ${
                          cert.status === 'Approved' ? 'bg-green-50 text-green-700 border-green-200' :
                          cert.status === 'Failed' ? 'bg-red-50 text-red-700 border-red-200' :
                          'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {cert.status === 'Approved' ? <CheckCircle2 className="w-3.5 h-3.5" /> : cert.status === 'Failed' ? <X className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          <span className="hidden sm:inline">{cert.status}</span>
                        </div>
                        {cert.status === 'Approved' && cert.certUrl && (
                          <button className="px-3 py-2 text-primary font-bold hover:bg-surface-container-highest rounded-lg transition-colors flex items-center" title="Download Certificate">
                            <Download className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.section>
=======
                  <button 
                    onClick={() => setIsEventModalOpen(true)}
                    className="text-sm font-bold text-primary hover:text-primary/80 transition-colors"
                  >
                    View All
                  </button>
                </div>
                  <div className="space-y-4 flex-1">
                    {displayedEvents.map((event, j) => (
                      <motion.div 
                        key={j} 
                        whileHover={{ scale: 1.01, y: -2 }}
                        className="flex items-center justify-between p-5 rounded-2xl glass-card transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary shrink-0">
                            <Calendar className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-bold text-on-surface">{event.title}</div>
                            <div className="text-sm text-on-surface-variant flex items-center gap-2 mt-1">
                              <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{event.date}</span>
                              <span className="w-1 h-1 rounded-full bg-surface-container-highest hidden sm:block"></span>
                              <span className="flex items-center gap-1.5 hidden sm:flex"><MapPin className="w-3.5 h-3.5" />{event.location}</span>
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleDownloadCertificate(event.title)}
                          className="px-3 py-2 text-primary font-bold hover:bg-surface-container-highest rounded-lg transition-colors flex items-center shrink-0"
                          title="Download Certificate"
                        >
                          <Download className="w-5 h-5" />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                </motion.section>

                {/* Certification History */}
                <motion.section variants={itemVariants} initial="hidden" animate="visible" className="flex flex-col">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-on-surface">Certification History</h2>
                    <button 
                      onClick={() => setIsCertModalOpen(true)}
                      className="text-sm font-bold text-primary hover:text-primary/80 transition-colors"
                    >
                      View All
                    </button>
                  </div>
                  <div className="space-y-4 flex-1">
                    {certificationHistory.map((cert) => (
                      <motion.div 
                        key={cert.id} 
                        whileHover={{ scale: 1.01, y: -2 }}
                        className="flex items-center justify-between p-5 rounded-2xl glass-card transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary shrink-0">
                            <Award className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-bold text-on-surface">{cert.name}</div>
                            <div className="text-sm text-on-surface-variant flex items-center gap-2 mt-1">
                              <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />Applied on {cert.date}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <div className={`px-2.5 py-1 flex items-center gap-1.5 text-xs font-bold rounded-full border ${
                            cert.status === 'Approved' ? 'bg-green-50 text-green-700 border-green-200' : 
                            cert.status === 'Failed' ? 'bg-red-50 text-red-700 border-red-200' :
                            'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {cert.status === 'Approved' ? <CheckCircle2 className="w-3.5 h-3.5" /> : cert.status === 'Failed' ? <X className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                            <span className="hidden sm:inline">{cert.status}</span>
                          </div>
                          {cert.status === 'Approved' && cert.certUrl && (
                            <button className="px-3 py-2 text-primary font-bold hover:bg-surface-container-highest rounded-lg transition-colors flex items-center" title="Download Certificate">
                              <Download className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.section>
>>>>>>> origin/main
            </div>
          </div>
        </main>
      </div>

<<<<<<< HEAD
      {/* ── Modal Transactions ── */}
      <AnimatePresence>
        {isTxModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsTxModalOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-8 w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-on-surface">All Transactions</h2>
                <button onClick={() => setIsTxModalOpen(false)} className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors"><X className="w-6 h-6" /></button>
=======
      {/* Pop-up Modal for All Transactions */}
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
              className="relative bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-8 w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-on-surface">All Transactions</h2>
                <button 
                  onClick={() => setIsTxModalOpen(false)} 
                  className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
>>>>>>> origin/main
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2">
                {allTransactions.map((tx, i) => (
                  <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-surface-container-low border border-surface-container-highest">
                    <div className="flex items-center gap-4">
<<<<<<< HEAD
                      <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary"><Clock className="w-5 h-5" /></div>
=======
                      <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary">
                        <Clock className="w-5 h-5" />
                      </div>
>>>>>>> origin/main
                      <div>
                        <div className="font-bold text-on-surface">{tx.title}</div>
                        <div className="text-sm text-on-surface-variant">{tx.date}</div>
                      </div>
                    </div>
<<<<<<< HEAD
                    <div className={`font-bold ${tx.positive ? 'text-primary' : 'text-on-surface'}`}>{tx.amount}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Modal All Events ── */}
      <AnimatePresence>
        {isEventModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsEventModalOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-8 w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-on-surface">Complete Event History</h2>
                <button onClick={() => setIsEventModalOpen(false)} className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors"><X className="w-6 h-6" /></button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2">
                {allEvents.length === 0 ? (
                  <p className="text-center text-on-surface-variant py-8">Belum ada event yang diikuti.</p>
                ) : allEvents.map((event, j) => (
                  <div
                    key={j}
                    onClick={() => { setIsEventModalOpen(false); setSelectedEvent(event); }}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-surface-container-low border border-surface-container-highest gap-4 cursor-pointer hover:border-primary/30 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-on-surface">{event.title}</div>
                        <div className="text-sm text-on-surface-variant flex flex-wrap items-center gap-2 mt-1">
                          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{event.date}</span>
                          <span className="w-1 h-1 rounded-full bg-surface-container-highest hidden sm:block"></span>
                          <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{event.location}</span>
                        </div>
                        <div className="text-xs text-on-surface-variant mt-1">Daftar: {event.registered_at}</div>
                      </div>
=======
                    <div className={`font-bold ${tx.positive ? 'text-primary' : 'text-on-surface'}`}>
                      {tx.amount}
>>>>>>> origin/main
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

<<<<<<< HEAD
      {/* ── Modal Detail Event ── */}
      <AnimatePresence>
        {selectedEvent && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSelectedEvent(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-8 w-full max-w-lg shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-on-surface">Detail Event</h2>
                <button onClick={() => setSelectedEvent(null)} className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors"><X className="w-6 h-6" /></button>
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-extrabold text-on-surface">{selectedEvent.title}</h3>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-3 text-on-surface-variant">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <span>{selectedEvent.date}</span>
                  </div>
                  <div className="flex items-center gap-3 text-on-surface-variant">
                    <MapPin className="w-4 h-4 text-primary shrink-0" />
                    <span>{selectedEvent.location || 'TBA'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-on-surface-variant">
                    <Clock className="w-4 h-4 text-primary shrink-0" />
                    <span>Didaftarkan pada {selectedEvent.registered_at}</span>
                  </div>
                </div>

                {selectedEvent.description && (
                  <p className="text-sm text-on-surface-variant leading-relaxed border-t border-surface-container-highest pt-4">
                    {selectedEvent.description}
                  </p>
                )}

                {/* Location Link — hanya muncul kalau admin sudah isi */}
                {selectedEvent.location_link && (
                  <a
                    href={selectedEvent.location_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full mt-2 py-3 flex items-center justify-center gap-2 bg-primary text-white font-bold rounded-xl hover:brightness-110 transition-all"
                  >
                    <ExternalLink className="w-4 h-4" /> Buka Link di Sini
                  </a>
                )}

                {/* Sertifikat — hanya muncul kalau admin sudah upload link */}
                {selectedEvent.certificate_link && (
                  <a
                    href={selectedEvent.certificate_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full mt-2 py-3 flex items-center justify-center gap-2 bg-surface-container-highest text-on-surface font-bold rounded-xl hover:brightness-95 transition-all border border-surface-container-highest"
                  >
                    <Award className="w-4 h-4" /> Lihat Sertifikat
                  </a>
                )}
=======
      {/* Pop-up Modal for All Events */}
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
              className="relative bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-8 w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-on-surface">Complete Event History</h2>
                <button 
                  onClick={() => setIsEventModalOpen(false)} 
                  className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2">
                {allEvents.map((event, j) => (
                  <div key={j} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-surface-container-low border border-surface-container-highest gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-on-surface">{event.title}</div>
                        <div className="text-sm text-on-surface-variant flex items-center gap-2 mt-1">
                          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{event.date}</span>
                          <span className="w-1 h-1 rounded-full bg-surface-container-highest hidden sm:block"></span>
                          <span className="flex items-center gap-1.5 hidden sm:flex"><MapPin className="w-3.5 h-3.5" />{event.location}</span>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleDownloadCertificate(event.title)}
                      className="w-full sm:w-auto px-4 py-2 bg-surface border border-surface-container-highest text-primary font-bold rounded-lg hover:bg-primary/5 hover:border-primary/30 transition-all flex items-center justify-center gap-2 text-sm shrink-0"
                    >
                      <Download className="w-4 h-4" /> Certificate
                    </button>
                  </div>
                ))}
>>>>>>> origin/main
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

<<<<<<< HEAD
      {/* ── Modal Certifications ── */}
      <AnimatePresence>
        {isCertModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsCertModalOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-8 w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-on-surface">Complete Certification History</h2>
                <button onClick={() => setIsCertModalOpen(false)} className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors"><X className="w-6 h-6" /></button>
=======
      {/* Pop-up Modal for All Certifications */}
      <AnimatePresence>
        {isCertModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setIsCertModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-8 w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-on-surface">Complete Certification History</h2>
                <button 
                  onClick={() => setIsCertModalOpen(false)} 
                  className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
>>>>>>> origin/main
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2">
                {certificationHistory.map((cert) => (
                  <div key={cert.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-surface-container-low border border-surface-container-highest gap-4">
                    <div className="flex items-center gap-4">
<<<<<<< HEAD
                      <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary shrink-0"><Award className="w-5 h-5" /></div>
=======
                      <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary shrink-0">
                        <Award className="w-5 h-5" />
                      </div>
>>>>>>> origin/main
                      <div>
                        <div className="font-bold text-on-surface">{cert.name}</div>
                        <div className="text-sm text-on-surface-variant flex items-center gap-2 mt-1">
                          <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />Applied on {cert.date}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className={`px-2.5 py-1 flex items-center gap-1.5 text-xs font-bold rounded-full border ${
<<<<<<< HEAD
                        cert.status === 'Approved' ? 'bg-green-50 text-green-700 border-green-200' :
=======
                        cert.status === 'Approved' ? 'bg-green-50 text-green-700 border-green-200' : 
>>>>>>> origin/main
                        cert.status === 'Failed' ? 'bg-red-50 text-red-700 border-red-200' :
                        'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {cert.status === 'Approved' ? <CheckCircle2 className="w-3.5 h-3.5" /> : cert.status === 'Failed' ? <X className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                        <span className="hidden sm:inline">{cert.status}</span>
                      </div>
                      {cert.status === 'Approved' && cert.certUrl && (
                        <button className="px-3 py-2 text-primary font-bold hover:bg-surface-container-highest rounded-lg transition-colors flex items-center" title="Download Certificate">
                          <Download className="w-5 h-5" />
                        </button>
                      )}
                    </div>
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