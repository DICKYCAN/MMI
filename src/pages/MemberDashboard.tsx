import { AlertCircle, Award, Calendar, CheckCircle2, Clock, Crown, Download, ExternalLink, FileCheck, Info, MapPin, X, type LucideIcon } from 'lucide-react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

interface CertificationRegistration {
  id: string;
  program: { id: string; title: string; cover_image: string; whatsapp_group_link?: string | null };
  status: string;
  tanggal_daftar: string;
  catatan_admin?: string;
  assessment_result_file?: string | null;
  sertifikat?: {
    nomor: string;
    tanggal_terbit: string;
    file: string | null;
  } | null;
}

const CERT_STATUS: Record<string, { label: string; className: string; icon: LucideIcon }> = {
  menunggu: { label: 'Menunggu Verifikasi', className: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
  revisi: { label: 'Revisi Dokumen', className: 'bg-orange-50 text-orange-700 border-orange-200', icon: AlertCircle },
  lulus_admin: { label: 'Lulus Administrasi', className: 'bg-blue-50 text-blue-700 border-blue-200', icon: CheckCircle2 },
  kompeten: { label: 'Kompeten', className: 'bg-green-50 text-green-700 border-green-200', icon: CheckCircle2 },
  belum_kompeten: { label: 'Belum Kompeten', className: 'bg-red-50 text-red-700 border-red-200', icon: X },
  ditolak: { label: 'Ditolak', className: 'bg-slate-100 text-slate-700 border-slate-200', icon: X },
  selesai: { label: 'Selesai', className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: FileCheck },
};

export default function MemberDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const firstName = user?.fullName?.split(' ')[0] || 'Member';
  const membership = user?.membership;
  const membershipLabel = membership?.planName || 'Non-Member';
  const membershipStatus = membership?.status ? 'Active' : 'Pending';
  const membershipExpiry = membership?.expiryDate
    ? new Date(membership.expiryDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    : '-';
  const joinDate = user?.joinedAt
    ? new Date(user.joinedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    : '-';

  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [certDetail, setCertDetail] = useState<CertificationRegistration | null>(null);

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  // Dummy transactions
  const allTransactions = [
    { title: 'Asset Acquisition: Emerald Vault', date: 'Oct 24, 2026', amount: '-$125,000' },
    { title: 'Annual Membership Renewal', date: 'Oct 12, 2026', amount: '-$10,000' },
    { title: 'Dividend: Heritage Fund', date: 'Sep 30, 2026', amount: '+$4,250', positive: true },
    { title: 'Fine Art Insurance Premium', date: 'Sep 15, 2026', amount: '-$2,500' },
    { title: 'Sale: Vintage Chronograph', date: 'Aug 20, 2026', amount: '+$45,000', positive: true },
    { title: 'Vault Storage Fee', date: 'Aug 01, 2026', amount: '-$1,200' },
  ];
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

  const [certificationHistory, setCertificationHistory] = useState<CertificationRegistration[]>([]);

  useEffect(() => {
    apiRequest<CertificationRegistration[]>('/api/certification/my/')
      .then(data => setCertificationHistory(Array.isArray(data) ? data : []))
      .catch(() => setCertificationHistory([]));
  }, []);

  const displayedCertifications = certificationHistory.slice(0, 3);

  const getCertificationInfoMessage = (cert: CertificationRegistration) => {
    if (cert.catatan_admin?.trim()) return cert.catatan_admin;
    if (cert.status === 'revisi') return 'Admin belum menambahkan catatan revisi.';
    if (cert.status === 'lulus_admin') {
      return 'Selamat, berkas administrasi Anda sudah sesuai. Silakan bergabung ke grup WhatsApp untuk informasi selanjutnya. Pastikan nomor WhatsApp sesuai data pendaftaran dan tunggu persetujuan admin.';
    }
    if (cert.status === 'kompeten') return 'Selamat, Anda dinyatakan kompeten.';
    if (cert.status === 'belum_kompeten') return 'Anda belum dinyatakan kompeten. Silakan lihat catatan dan hasil asesmen dari admin.';
    if (cert.status === 'selesai') return 'Proses sertifikasi telah selesai.';
    return 'Pendaftaran Anda sedang menunggu verifikasi admin.';
  };

  const openRevisionForm = (cert: CertificationRegistration, closeModal = false) => {
    if (closeModal) setIsCertModalOpen(false);
    setCertDetail(null);
    navigate(`/certification/apply/${cert.program.id}?mode=revise&id=${cert.id}`);
  };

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

  const CertificationRow = ({ cert, inModal = false }: { cert: CertificationRegistration; inModal?: boolean }) => {
    const status = CERT_STATUS[cert.status] ?? CERT_STATUS.menunggu;
    const StatusIcon = status.icon;
    const content = (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-on-surface truncate">{cert.program.title}</div>
            <div className="text-sm text-on-surface-variant flex items-center gap-2 mt-1">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />Daftar {new Date(cert.tanggal_daftar).toLocaleDateString('id-ID')}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setCertDetail(cert)}
            className="px-3 py-2 text-primary font-bold hover:bg-surface-container-highest rounded-lg transition-colors text-xs flex items-center gap-1.5"
          >
            <Info className="w-4 h-4" /> Detail
          </button>
          <div className={`px-2.5 py-1 flex items-center gap-1.5 text-xs font-bold rounded-full border ${status.className}`}>
            <StatusIcon className="w-3.5 h-3.5" />
            <span>{status.label}</span>
          </div>
        </div>
      </div>
    );

    return inModal ? (
      <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container-highest">
        {content}
      </div>
    ) : (
      <motion.div whileHover={{ scale: 1.01, y: -2 }} className="p-5 rounded-2xl glass-card transition-all">
        {content}
      </motion.div>
    );
  };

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
                      ID: {membership?.memberId || user?.idUser?.slice(0, 8).toUpperCase() || 'N/A'}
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

            <div className="space-y-10">
              {/* Recent Transactions */}
              <motion.section variants={itemVariants} initial="hidden" animate="visible">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-on-surface">Recent Transactions</h2>
                  <button onClick={() => setIsTxModalOpen(true)} className="text-sm font-bold text-primary hover:text-primary/80 transition-colors">View All</button>
                </div>
                <div className="space-y-4">
                  {displayedTransactions.map((tx, i) => (
                    <motion.div key={i} whileHover={{ scale: 1.01, y: -2 }} className="flex items-center justify-between p-5 rounded-2xl glass-card transition-all cursor-pointer">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary">
                          <Clock className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-on-surface">{tx.title}</div>
                          <div className="text-sm text-on-surface-variant">{tx.date}</div>
                        </div>
                      </div>
                      <div className={`font-bold ${tx.positive ? 'text-primary' : 'text-on-surface'}`}>{tx.amount}</div>
                    </motion.div>
                  ))}
                </div>
              </motion.section>

              {/* Event History */}
              <motion.section variants={itemVariants} initial="hidden" animate="visible" className="flex flex-col">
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
              <motion.section variants={itemVariants} initial="hidden" animate="visible" className="flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-on-surface">Certification History</h2>
                  <button onClick={() => setIsCertModalOpen(true)} className="text-sm font-bold text-primary hover:text-primary/80 transition-colors">View All</button>
                </div>
                <div className="space-y-4 flex-1">
                  {displayedCertifications.length === 0 ? (
                    <div className="p-8 text-center text-on-surface-variant rounded-2xl glass-card">
                      Belum ada pendaftaran sertifikasi.
                    </div>
                  ) : displayedCertifications.map((cert) => (
                    <CertificationRow key={cert.id} cert={cert} />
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
                {allTransactions.map((tx, i) => (
                  <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-surface-container-low border border-surface-container-highest">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-secondary"><Clock className="w-5 h-5" /></div>
                      <div>
                        <div className="font-bold text-on-surface">{tx.title}</div>
                        <div className="text-sm text-on-surface-variant">{tx.date}</div>
                      </div>
                    </div>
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
        {certDetail && (() => {
          const status = CERT_STATUS[certDetail.status] ?? CERT_STATUS.menunggu;
          const DetailStatusIcon = status.icon;
          const needsAssessmentInfo = ['kompeten', 'belum_kompeten', 'selesai'].includes(certDetail.status);
          const needsCertificateInfo = ['kompeten', 'selesai'].includes(certDetail.status);
          const showWhatsapp = certDetail.status === 'lulus_admin' && certDetail.program.whatsapp_group_link;

          return (
            <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={() => setCertDetail(null)}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-8 w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-2xl"
              >
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-on-surface">Detail Sertifikasi</h2>
                    <p className="text-sm text-on-surface-variant mt-1">{certDetail.program.title}</p>
                  </div>
                  <button onClick={() => setCertDetail(null)} className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold ${status.className}`}>
                    <DetailStatusIcon className="w-3.5 h-3.5" /> {status.label}
                  </div>

                  <div className="space-y-2 text-sm text-on-surface-variant">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary shrink-0" />
                      <span>Didaftarkan pada {new Date(certDetail.tanggal_daftar).toLocaleDateString('id-ID')}</span>
                    </div>
                    {certDetail.sertifikat?.nomor && (
                      <div className="flex items-center gap-2">
                        <FileCheck className="w-4 h-4 text-primary shrink-0" />
                        <span>No. Sertifikat: <span className="font-mono font-bold text-on-surface">{certDetail.sertifikat.nomor}</span></span>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-surface-container-highest pt-4">
                    <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Informasi Admin</p>
                    <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-wrap">
                      {getCertificationInfoMessage(certDetail)}
                    </p>
                  </div>

                  {certDetail.status === 'revisi' && (
                    <button
                      onClick={() => openRevisionForm(certDetail, isCertModalOpen)}
                      className="w-full py-3 flex items-center justify-center gap-2 bg-primary text-white font-bold rounded-xl hover:brightness-110 transition-all"
                    >
                      <AlertCircle className="w-4 h-4" /> Revisi Dokumen
                    </button>
                  )}

                  {showWhatsapp && (
                    <button
                      onClick={() => certDetail.program.whatsapp_group_link && window.open(certDetail.program.whatsapp_group_link, '_blank', 'noopener,noreferrer')}
                      className="w-full py-3 flex items-center justify-center gap-2 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-all"
                    >
                      <ExternalLink className="w-4 h-4" /> Buka Grup WhatsApp
                    </button>
                  )}

                  {needsAssessmentInfo && (
                    <div className="p-4 rounded-2xl bg-surface-container-low border border-surface-container-highest">
                      <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">Hasil Ujian/Asesmen</p>
                      {certDetail.assessment_result_file ? (
                        <a href={certDetail.assessment_result_file} target="_blank" rel="noopener noreferrer" className="w-full py-2.5 flex items-center justify-center gap-2 bg-primary/10 text-primary font-bold rounded-xl hover:bg-primary/20 transition-all">
                          <ExternalLink className="w-4 h-4" /> Lihat Hasil Ujian/Asesmen
                        </a>
                      ) : (
                        <p className="text-sm text-on-surface-variant italic">File hasil ujian/asesmen belum tersedia.</p>
                      )}
                    </div>
                  )}

                  {needsCertificateInfo && (
                    <div className="p-4 rounded-2xl bg-surface-container-low border border-surface-container-highest">
                      <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">Sertifikat</p>
                      {certDetail.sertifikat?.file ? (
                        <a href={certDetail.sertifikat.file} target="_blank" rel="noopener noreferrer" className="w-full py-2.5 flex items-center justify-center gap-2 bg-surface-container-highest text-on-surface font-bold rounded-xl hover:brightness-95 transition-all border border-surface-container-highest">
                          <Download className="w-4 h-4" /> Lihat Sertifikat
                        </a>
                      ) : (
                        <p className="text-sm text-on-surface-variant italic">Sertifikat belum tersedia.</p>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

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
                {certificationHistory.length === 0 ? (
                  <p className="text-center text-on-surface-variant py-8">Belum ada pendaftaran sertifikasi.</p>
                ) : certificationHistory.map((cert) => (
                  <CertificationRow key={cert.id} cert={cert} inModal />
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
