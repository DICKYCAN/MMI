import { AlertCircle, Award, Calendar, CheckCircle2, Clock, Crown, Download, ExternalLink, FileCheck, Info, MapPin, X, type LucideIcon } from 'lucide-react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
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
  activated?: boolean;
  can_resume?: boolean;
  snap_token?: string;
  redirect_url?: string;
}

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
  const { user, refreshUser } = useAuth();

  useEffect(() => {
    void refreshUser().catch(console.error);
  }, []);

  const firstName = user?.fullName?.split(' ')[0] || 'Member';
  const membership = user?.membership;
  const joinDate = user?.joinedAt
    ? new Date(user.joinedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    : '-';

  // Dynamic greeting based on current hour
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 11) return 'Selamat Pagi';
    if (hour < 15) return 'Selamat Siang';
    if (hour < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  };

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

  const rawMemberId = membership?.memberId || user?.idUser || '';
  const shortId = rawMemberId ? rawMemberId.split('-')[0].slice(0, 8).toUpperCase() : '';
  const displayMemberId = shortId ? `MMI-${shortId}` : 'N/A';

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
  const [certDetail, setCertDetail] = useState<CertificationRegistration | null>(null);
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
    } catch (error: any) {
      setResumingOrderId(null);
      const errMsg = String(error?.message || error).toLowerCase();
      
      // If the API returns an error indicating the Midtrans transaction doesn't exist or is expired
      if (errMsg.includes("doesn't exist") || errMsg.includes("tidak ditemukan") || errMsg.includes("not found") || errMsg.includes("expire") || errMsg.includes("kadaluarsa") || errMsg.includes("404")) {
        setAllTransactions(prev => prev.map(tx => 
          tx.order_id === orderId ? { ...tx, status: 'expire', can_resume: false } : tx
        ));
        window.alert('Pembayaran ini sudah melewati batas waktu atau tidak ditemukan di sistem. Status telah diperbarui.');
      } else {
        // Fallback to getApiErrorMessage if available, otherwise just use error string
        try {
          // @ts-ignore
          window.alert(typeof getApiErrorMessage === 'function' ? getApiErrorMessage(error) : errMsg);
        } catch(e) {
          window.alert(errMsg);
        }
      }
    }
  };

  // ─── Real Event History ───────────────────────────────────────
  const [allEvents, setAllEvents] = useState<any[]>([]);

  useEffect(() => {
    apiRequest<any[]>('/api/events/myevents/')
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

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 500;
    const ctx = canvas.getContext('2d');
    if (!ctx || !user) return;

    // ────── Helper: roundRect polyfill ──────
    const roundRect = (
      x: number, y: number, w: number, h: number, r: number,
      fill?: string, stroke?: string, lineWidth = 1
    ) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
    };

    // ────── Helper: truncate text ──────
    const truncateText = (text: string, maxWidth: number, font: string) => {
      ctx.font = font;
      if (ctx.measureText(text).width <= maxWidth) return text;
      let truncated = text;
      while (ctx.measureText(truncated + '...').width > maxWidth && truncated.length > 0) {
        truncated = truncated.slice(0, -1);
      }
      return truncated + '...';
    };

    // [Layer 1] Background gradient
    const bgGradient = ctx.createLinearGradient(0, 0, 900, 0);
    bgGradient.addColorStop(0, '#0A1628');
    bgGradient.addColorStop(0.4, '#0F2D5E');
    bgGradient.addColorStop(1, '#1A4A8C');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, 900, 500);

    // [Layer 2] Ornamen lingkaran
    ctx.beginPath();
    ctx.arc(780, -60, 280, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(750, 80, 200, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-60, 400, 320, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(100,160,255,0.06)';
    ctx.fill();

    // [Layer 3] Accent strip kiri
    const accentGradient = ctx.createLinearGradient(0, 0, 0, 500);
    accentGradient.addColorStop(0, '#4A9EFF');
    accentGradient.addColorStop(1, '#7EC8FF');
    ctx.fillStyle = accentGradient;
    ctx.fillRect(0, 0, 8, 500);

    // [Layer 4] Badge MMI
    ctx.beginPath();
    ctx.arc(90, 90, 36, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.stroke();

    ctx.font = "bold 18px 'Arial'";
    ctx.fillStyle = '#7EC8FF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MMI', 90, 90);

    // [Layer 5] Header text
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic'; // default

    ctx.font = "bold 14px Arial";
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText("MASYARAKAT METROLOGI INDONESIA", 145, 72);

    ctx.font = "bold 22px Arial";
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText("KARTU ANGGOTA", 145, 97);

    ctx.font = "bold 11px Arial";
    ctx.fillStyle = '#4A9EFF';
    const planName = (user.membership?.planName || '').toUpperCase();
    ctx.fillText(planName, 145, 117);

    // [Layer 6] Divider
    ctx.beginPath();
    ctx.moveTo(50, 135);
    ctx.lineTo(850, 135);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // [Layer 7] Data anggota
    // Baris Nama (besar)
    ctx.font = "10px Arial";
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText("NAMA LENGKAP", 50, 175);

    ctx.font = "bold 34px Arial";
    ctx.fillStyle = '#FFFFFF';
    const fullNameText = (user.fullName || '').toUpperCase();
    ctx.fillText(truncateText(fullNameText, 500, "bold 34px Arial"), 50, 210);

    // Grid 3 Kolom (bawah nama)
    // Kolom 1
    ctx.font = "10px Arial";
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText("ID ANGGOTA", 50, 255);

    ctx.font = "bold 15px 'Courier New'";
    ctx.fillStyle = '#7EC8FF';
    ctx.fillText(displayMemberId, 50, 278);

    // Kolom 2
    ctx.font = "10px Arial";
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText("INSTANSI", 290, 255);

    ctx.font = "bold 14px Arial";
    ctx.fillStyle = '#FFFFFF';
    const instansiText = user.institution || '-';
    ctx.fillText(truncateText(instansiText, 200, "bold 14px Arial"), 290, 278);

    // Kolom 3
    ctx.font = "10px Arial";
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText("BERLAKU HINGGA", 580, 255);

    ctx.font = "bold 14px Arial";
    ctx.fillStyle = '#FFFFFF';
    let expiryText = '-';
    if (user.membership?.expiryDate) {
      expiryText = new Date(user.membership.expiryDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    }
    ctx.fillText(expiryText, 580, 278);

    // [Layer 8] Status badge
    roundRect(580, 307, 130, 26, 13, 'rgba(74,158,255,0.2)', 'rgba(74,158,255,0.5)', 1);
    
    ctx.font = "bold 11px Arial";
    ctx.fillStyle = '#7EC8FF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("● ANGGOTA AKTIF", 645, 320);

    // Reset textAlign, textBaseline
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // [Layer 9] Footer
    ctx.beginPath();
    ctx.moveTo(50, 370);
    ctx.lineTo(850, 370);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = "11px Arial";
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillText("Dokumen resmi keanggotaan MMI", 50, 400);

    ctx.textAlign = 'right';
    ctx.font = "bold 11px Arial";
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    const footerIdText = `#${shortId}`;
    ctx.fillText(footerIdText, 850, 400);

    // [Layer 10] Watermark
    ctx.textAlign = 'left';
    ctx.font = "11px Arial";
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let i = 0; i < 15; i++) {
      ctx.fillText('MMI  ', i * 62, 460);
    }

    // ─── Trigger download ───
    const link = document.createElement('a');
    link.download = `kartu-member-${shortId || 'card'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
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
                <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-1">{getGreeting()},</p>
                <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight mb-2 flex items-center gap-3">
                  {firstName}
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Online
                  </span>
                </h1>
                <p className="text-on-surface-variant font-medium">Member sejak {joinDate}.</p>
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
                        ID: {displayMemberId}
                      </span>
                    </div>
                  </div>
                  <div className="w-full md:w-auto flex flex-col gap-4 shrink-0">
                    {!isMembershipActive && (
                      <button
                        onClick={() => navigate('/#membership')}
                        className="w-full md:w-auto px-8 py-4 bg-white text-primary font-bold rounded-2xl hover:scale-[1.02] transition-transform flex items-center justify-center shadow-lg"
                      >
                        Join Membership
                      </button>
                    )}
                    {isMembershipActive && (
                      <button
                        id="btn-download-kartu-member"
                        onClick={handleDownloadCard}
                        className="w-full md:w-auto px-8 py-4 bg-secondary text-on-secondary font-bold rounded-2xl hover:scale-[1.02] transition-transform flex items-center justify-center gap-2 shadow-lg"
                      >
                        <Download className="w-5 h-5" />
                        Download Kartu Member
                      </button>
                    )}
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
                {prioritizedTransactions.length === 0 ? (
                  <p className="text-center text-on-surface-variant py-8">Belum ada transaksi.</p>
                ) : prioritizedTransactions.map((tx) => {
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
