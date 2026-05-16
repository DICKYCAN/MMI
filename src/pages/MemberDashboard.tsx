import { Award, Calendar, CheckCircle2, Clock, Crown, Download, ExternalLink, MapPin, X, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';
import { useAuth } from '../context/AuthContext';
import { apiRequest, getApiErrorMessage } from '../lib/api';

interface Transaction {
  order_id: string;
  title: string;
  category: string;
  gross_amount: number;
  status: string;
  can_resume: boolean;
  payment_method: string;
  created_at: string;
  date: string;
}

interface ResumePaymentResponse {
  order_id: string;
  status: string;
  payment_method: string;
  can_resume: boolean;
  snap_token: string;
  redirect_url: string;
}

export default function MemberDashboard() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  useEffect(() => {
    void refreshUser().catch(console.error);
  }, []);

  const firstName = user?.fullName?.split(' ')[0] || 'Member';
  const membership = user?.membership;
  const joinDate = user?.joinedAt
    ? new Date(user.joinedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    : '-';
  const membershipStartDate = membership?.startDate ? new Date(membership.startDate) : null;
  const membershipEndDate = membership?.expiryDate ? new Date(membership.expiryDate) : null;
  const isMembershipExpired = Boolean(membershipEndDate && membershipEndDate.getTime() <= Date.now());
  const isMembershipActive = Boolean(membership?.status && !isMembershipExpired);
  const membershipLabel = isMembershipActive ? membership?.planName || 'Non-Member' : 'Non-Member';
  const membershipStatus = isMembershipActive ? 'Active' : membership && !isMembershipExpired ? 'Pending' : 'Non-Member';
  const membershipExpiry = membershipEndDate
    ? membershipEndDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    : '-';
  const membershipExpiryPrefix = isMembershipActive ? 'Valid until' : membershipEndDate ? 'Expired on' : 'Valid until';

  // Membership duration calculations
  const totalDurationMonths = membership?.durationMonths ?? 1;
  const totalMembershipMs = membershipStartDate && membershipEndDate
    ? Math.max(0, membershipEndDate.getTime() - membershipStartDate.getTime())
    : 0;
  const elapsedMembershipMs = membershipStartDate
    ? Math.max(0, Date.now() - membershipStartDate.getTime())
    : 0;
  const progressPct = isMembershipActive && totalMembershipMs > 0
    ? Math.min(100, Math.round((elapsedMembershipMs / totalMembershipMs) * 100))
    : 0;

  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [resumingOrderId, setResumingOrderId] = useState<string | null>(null);

  // Real transactions from API
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const loadTransactions = async () => {
    const data = await apiRequest<{ transactions: Transaction[] }>('/api/payment/history/');
    setAllTransactions(data.transactions || []);
  };

  useEffect(() => {
    void loadTransactions().catch(console.error);
  }, []);
  const resumableOrderIds = new Set(
    allTransactions
      .filter((tx) => tx.status === 'pending' && tx.can_resume)
      .map((tx) => tx.order_id)
  );
  const prioritizedTransactions = [
    ...allTransactions.filter((tx) => resumableOrderIds.has(tx.order_id)),
    ...allTransactions.filter((tx) => tx.status !== 'cancel' && !resumableOrderIds.has(tx.order_id)),
  ];
  const displayedTransactions = (prioritizedTransactions.length > 0 ? prioritizedTransactions : allTransactions).slice(0, 3);

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      settlement: 'bg-green-50 text-green-700 border-green-200',
      capture: 'bg-green-50 text-green-700 border-green-200',
      pending: 'bg-amber-50 text-amber-700 border-amber-200',
      deny: 'bg-red-50 text-red-700 border-red-200',
      cancel: 'bg-red-50 text-red-700 border-red-200',
      expire: 'bg-red-50 text-red-700 border-red-200',
    };
    return map[status] || 'bg-gray-50 text-gray-600 border-gray-200';
  };

  const statusLabel = (status: string) => {
    const map: Record<string, string> = {
      settlement: 'Success',
      capture: 'Success',
      pending: 'Pending',
      deny: 'Denied',
      cancel: 'Canceled',
      expire: 'Canceled',
      refund: 'Refund',
    };
    return map[status] || status;
  };

  const statusIcon = (status: string) => {
    if (status === 'settlement' || status === 'capture') return <CheckCircle2 className="w-3.5 h-3.5" />;
    if (status === 'pending') return <Clock className="w-3.5 h-3.5" />;
    return <AlertCircle className="w-3.5 h-3.5" />;
  };

  const handleResumeTransaction = async (orderId: string) => {
    if (resumingOrderId) return;

    setResumingOrderId(orderId);
    try {
      const data = await apiRequest<ResumePaymentResponse>(`/api/payment/resume/${orderId}/`);

      if (data.status === 'settlement' || data.status === 'capture') {
        await refreshUser();
        await loadTransactions();
        setResumingOrderId(null);
        navigate(`/payment/finish?order_id=${orderId}&transaction_status=${data.status}`);
        return;
      }

      if (data.status === 'cancel' || data.status === 'deny' || data.status === 'expire') {
        await refreshUser();
        await loadTransactions();
        setResumingOrderId(null);
        window.alert('Pembayaran ini sudah dibatalkan atau melewati batas waktu.');
        return;
      }

      if (!data.can_resume) {
        await loadTransactions();
        setResumingOrderId(null);
        window.alert('Pembayaran ini tidak bisa dilanjutkan.');
        return;
      }

      if (data.snap_token) {
        window.snap.pay(data.snap_token, {
          onSuccess: () => {
            navigate(`/payment/finish?order_id=${orderId}&transaction_status=settlement`);
          },
          onPending: () => {
            navigate(`/payment/unfinish?order_id=${orderId}`);
          },
          onError: () => {
            navigate(`/payment/error?order_id=${orderId}`);
          },
          onClose: () => {
            setResumingOrderId(null);
            void loadTransactions().catch(console.error);
          },
        });
        return;
      }

      if (data.redirect_url) {
        window.location.href = data.redirect_url;
        return;
      }

      setResumingOrderId(null);
      window.alert('Pembayaran ini tidak bisa dilanjutkan.');
    } catch (error) {
      setResumingOrderId(null);
      window.alert(getApiErrorMessage(error));
    }
  };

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
                <p className="text-on-surface-variant font-medium">Akun Anda aktif sejak {joinDate}.</p>
              </div>
            </motion.header>

            <motion.section
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mb-12"
            >
              <div className="bg-primary p-10 rounded-[2.5rem] ambient-shadow relative overflow-hidden flex flex-col gap-8">
                <div className="absolute -right-20 -top-20 w-80 h-80 bg-secondary/20 rounded-full blur-3xl pointer-events-none organic-blob" />
                <div className="absolute bottom-[-20%] left-[-10%] w-64 h-64 bg-primary-fixed/20 rounded-full blur-2xl pointer-events-none organic-blob" style={{ animationDelay: '-7s' }} />
                <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start md:items-center justify-between">
                  <div className="flex-1 w-full text-white">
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
                      <span>{membershipExpiryPrefix} {membershipExpiry}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                      <span className="font-mono bg-white/10 px-2 py-1 rounded-md">
                        ID: {membership?.memberId || user?.idUser?.slice(0, 8).toUpperCase() || 'N/A'}
                      </span>
                    </div>
                  </div>
                  <div className="w-full md:w-auto flex flex-col gap-4 shrink-0">
                    <button
                      onClick={() => navigate('/membership-plan')}
                      className="w-full md:w-auto px-8 py-4 bg-white text-primary font-bold rounded-2xl hover:scale-[1.02] transition-transform flex items-center justify-center shadow-lg"
                    >
                      Manage Membership
                    </button>
                  </div>
                </div>

                {/* Duration Progress Bar */}
                {isMembershipActive && (
                  <div className="relative z-10 w-full">
                    <div className="flex items-center justify-between text-sm text-white/80 mb-2">
                      <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> Durasi Membership</span>
                      <span className="font-bold text-secondary">Plan {totalDurationMonths} bulan</span>
                    </div>
                    <div className="w-full h-3 bg-white/15 rounded-full overflow-hidden backdrop-blur-sm">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPct}%` }}
                        transition={{ duration: 1.2, ease: 'easeOut' }}
                        className="h-full bg-secondary rounded-full"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-white/50 mt-1.5">
                      <span>{membershipStartDate ? membershipStartDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}</span>
                      <span>{totalDurationMonths} bulan total</span>
                      <span>{membershipExpiryPrefix === 'Expired on' ? `Expired ${membershipExpiry}` : membershipExpiry}</span>
                    </div>
                  </div>
                )}
              </div>
            </motion.section>

            <div className="space-y-10">
              {/* Recent Transactions */}
              <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-on-surface">Recent Transactions</h2>
                  {allTransactions.length > 3 && (
                    <button onClick={() => setIsTxModalOpen(true)} className="text-sm font-bold text-primary hover:text-primary/80 transition-colors">View All</button>
                  )}
                </div>
                <div className="space-y-4">
                  {displayedTransactions.length === 0 ? (
                    <div className="p-8 text-center text-on-surface-variant rounded-2xl glass-card">
                      Belum ada transaksi.
                    </div>
                  ) : displayedTransactions.map((tx) => {
                    const isResumable = tx.status === 'pending' && tx.can_resume;
                    return (
                    <motion.div
                      key={tx.order_id}
                      whileHover={{ scale: 1.01, y: -2 }}
                      onClick={isResumable ? () => void handleResumeTransaction(tx.order_id) : undefined}
                      className={`flex items-center justify-between p-5 rounded-2xl glass-card transition-all ${isResumable ? 'cursor-pointer hover:ring-1 hover:ring-amber-300' : ''}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                          tx.category === 'membership' ? 'bg-primary/10 text-primary' : 'bg-secondary/10 text-secondary'
                        }`}>
                          {tx.category === 'membership' ? <Crown className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
                        </div>
                        <div>
                          <div className="font-bold text-on-surface">{tx.title}</div>
                          <div className="text-sm text-on-surface-variant flex items-center gap-2">
                            <span>{tx.date}</span>
                            <span className="w-1 h-1 rounded-full bg-surface-container-highest" />
                            <span className="capitalize">{tx.payment_method}</span>
                          </div>
                          {isResumable && (
                            <div className="text-xs font-bold text-amber-700 mt-1">
                              Klik untuk lanjutkan pembayaran
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className={`px-2 py-1 flex items-center gap-1 text-xs font-bold rounded-full border ${statusBadge(tx.status)}`}>
                          {statusIcon(tx.status)}
                          <span className="hidden sm:inline">{statusLabel(tx.status)}</span>
                        </div>
                        <div className="font-bold text-on-surface">{formatRupiah(tx.gross_amount)}</div>
                      </div>
                    </motion.div>
                  )})}
                </div>
              </motion.section>

              {/* Event History */}
              <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-on-surface">Event History</h2>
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
              <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="flex flex-col">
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
            </div>
          </div>
        </main>
      </div>

      {/* ── Modal Transactions ── */}
      <AnimatePresence>
        {isTxModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsTxModalOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-8 w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-on-surface">All Transactions</h2>
                <button onClick={() => setIsTxModalOpen(false)} className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors"><X className="w-6 h-6" /></button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2">
                {allTransactions.length === 0 ? (
                  <p className="text-center text-on-surface-variant py-8">Belum ada transaksi.</p>
                ) : allTransactions.map((tx) => {
                  const isResumable = tx.status === 'pending' && tx.can_resume;
                  return (
                  <div
                    key={tx.order_id}
                    onClick={isResumable ? () => void handleResumeTransaction(tx.order_id) : undefined}
                    className={`flex items-center justify-between p-4 rounded-xl bg-surface-container-low border border-surface-container-highest gap-4 ${isResumable ? 'cursor-pointer hover:border-amber-300' : ''}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        tx.category === 'membership' ? 'bg-primary/10 text-primary' : 'bg-secondary/10 text-secondary'
                      }`}>
                        {tx.category === 'membership' ? <Crown className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="font-bold text-on-surface">{tx.title}</div>
                        <div className="text-sm text-on-surface-variant flex flex-wrap items-center gap-2 mt-0.5">
                          <span>{tx.date}</span>
                          <span className="w-1 h-1 rounded-full bg-surface-container-highest" />
                          <span className="capitalize">{tx.payment_method}</span>
                          <span className="w-1 h-1 rounded-full bg-surface-container-highest" />
                          <span className="font-mono text-xs">{tx.order_id}</span>
                        </div>
                        {isResumable && (
                          <div className="text-xs font-bold text-amber-700 mt-1">
                            Klik untuk lanjutkan pembayaran
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className={`px-2 py-1 flex items-center gap-1 text-xs font-bold rounded-full border ${statusBadge(tx.status)}`}>
                        {statusIcon(tx.status)}
                        <span className="capitalize">{statusLabel(tx.status)}</span>
                      </div>
                      <div className="font-bold text-on-surface whitespace-nowrap">{formatRupiah(tx.gross_amount)}</div>
                    </div>
                  </div>
                )})}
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
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Modal Certifications ── */}
      <AnimatePresence>
        {isCertModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsCertModalOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-8 w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-on-surface">Complete Certification History</h2>
                <button onClick={() => setIsCertModalOpen(false)} className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors"><X className="w-6 h-6" /></button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2">
                {certificationHistory.map((cert) => (
                  <div key={cert.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-surface-container-low border border-surface-container-highest gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary shrink-0"><Award className="w-5 h-5" /></div>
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
