import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  User, Mail, Phone, Building2, MapPin, CreditCard, Loader2,
  Crown, CheckCircle2, Lock, ArrowLeft, Calendar, Tag, AlertCircle
} from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface UserData {
  full_name: string;
  email: string;
  phone: string;
  institution: string;
  address: string;
}

interface EventInfo {
  id: number;
  title: string;
  date: string;
  location: string;
  image: string;
  price: { member: string; nonMember: string };
  raw_member_price: number;
  raw_nonmember_price: number;
}

/* ─── Floating Label Input ─── */
function FloatingInput({
  label, value, onChange, disabled = false, type = 'text', icon: Icon,
  isValid
}: {
  label: string; value: string;
  onChange?: (v: string) => void;
  disabled?: boolean; type?: string;
  icon: any; isValid?: boolean;
}) {
  return (
    <div className="floating-group relative">
      <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
        <Icon className="w-4 h-4 text-on-surface-variant/60" />
      </div>
      <input
        type={type}
        value={value}
        onChange={e => onChange?.(e.target.value)}
        disabled={disabled}
        placeholder=" "
        className={`w-full pl-9 pr-10 py-4 pt-6 pb-2 rounded-xl border text-on-surface text-sm outline-none transition-all
          ${disabled
            ? 'bg-surface-container-low border-surface-container-highest opacity-70 cursor-not-allowed'
            : 'bg-surface border-surface-container-highest focus:border-primary focus:ring-2 focus:ring-primary/10'
          }`}
      />
      <label className="fl-label" style={{ left: '2.25rem' }}>{label}</label>
      {/* Validation indicator */}
      {isValid && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        </div>
      )}
      {disabled && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <div className="savings-badge text-[10px] py-0.5">✓ Terverifikasi</div>
        </div>
      )}
    </div>
  );
}

/* ─── Floating Textarea ─── */
function FloatingTextarea({
  label, value, onChange, rows = 3, icon: Icon
}: {
  label: string; value: string; onChange: (v: string) => void; rows?: number; icon: any;
}) {
  const charCount = value.length;
  return (
    <div className="floating-group textarea-group relative">
      <div className="absolute left-3 top-4 z-10 pointer-events-none">
        <Icon className="w-4 h-4 text-on-surface-variant/60" />
      </div>
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={rows}
        placeholder=" "
        className="w-full pl-9 pr-4 py-4 pt-6 pb-2 rounded-xl border border-surface-container-highest bg-surface text-on-surface text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all resize-none"
      />
      <label className="fl-label" style={{ left: '2.25rem' }}>{label}</label>
      <span className="absolute right-3 bottom-2.5 text-[10px] text-on-surface-variant/50">{charCount}</span>
    </div>
  );
}

export default function EventRegister() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();

  const [userData, setUserData] = useState<UserData | null>(null);
  const [eventInfo, setEventInfo] = useState<EventInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  const isMember = user?.membership?.status === true;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [userRes, eventRes] = await Promise.all([
          apiRequest<UserData>(`/api/events/register/${id}/`),
          apiRequest<EventInfo>(`/api/events/${id}/`),
        ]);
        setUserData(userRes);
        setEventInfo(eventRes);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchData();
  }, [id]);

  const applicablePrice = eventInfo
    ? (isMember ? eventInfo.raw_member_price : eventInfo.raw_nonmember_price)
    : 0;

  const applicablePriceLabel = eventInfo
    ? (isMember ? eventInfo.price.member : eventInfo.price.nonMember)
    : 'Rp0';

  const handlePayment = async () => {
    if (!id || paying) return;
    setPaying(true);
    try {
      if (userData) {
        await updateProfile({
          fullName: userData.full_name,
          email: userData.email,
          phoneNumber: userData.phone,
          institution: userData.institution,
          address: userData.address,
        });
      }
      const baseUrl = window.location.origin;
      const data = await apiRequest<{ snap_token?: string; redirect_url?: string; order_id?: string; free?: boolean }>('/api/payment/event/', {
        method: 'POST',
        body: {
          event_id: Number(id),
          finish_url: `${baseUrl}/payment/finish`,
          unfinish_url: `${baseUrl}/payment/unfinish`,
          error_url: `${baseUrl}/payment/error`,
        },
      });
      if (data.free) { navigate('/payment/finish?transaction_status=free'); return; }
      if (data.snap_token) {
        window.snap.pay(data.snap_token, {
          onSuccess: () => navigate(`/payment/finish?order_id=${data.order_id}&transaction_status=settlement`),
          onPending: () => navigate(`/payment/unfinish?order_id=${data.order_id}`),
          onError: () => navigate(`/payment/error?order_id=${data.order_id}`),
          onClose: () => navigate(`/payment/unfinish?order_id=${data.order_id}`),
        });
        return;
      }
      if (data.redirect_url) { window.location.href = data.redirect_url; return; }
      throw new Error('Transaksi tidak memiliki Snap token yang bisa dilanjutkan.');
    } catch (err: any) {
      if (err?.message?.includes('sudah terdaftar') || err?.message?.includes('bayar')) {
        alert('Anda sudah mendaftar pada event ini.');
        navigate('/member-dashboard');
      } else {
        alert(err?.message || 'Gagal memulai pembayaran');
      }
      setPaying(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-sm text-on-surface-variant font-medium">Memuat data pendaftaran...</p>
      </div>
    </div>
  );

  return (
    <PageTransition>
      <main className="min-h-screen bg-surface relative overflow-hidden">
        {/* BG blobs */}
        <div className="fixed top-[-10%] left-[-10%] -z-10 w-[500px] h-[500px] bg-primary/8 blur-[140px] rounded-full pointer-events-none" />
        <div className="fixed bottom-[-10%] right-[-10%] -z-10 w-[500px] h-[500px] bg-secondary/8 blur-[140px] rounded-full pointer-events-none" />

        <div className="max-w-6xl mx-auto px-4 py-10 md:py-16">
          {/* Back button */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors text-sm font-bold mb-8 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Kembali ke Event
          </button>

          {/* Page header */}
          <div className="mb-8">
            <p className="eyebrow mb-3">Langkah Terakhir</p>
            <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight">Konfirmasi Pendaftaran</h1>
            <p className="text-on-surface-variant mt-2">Periksa data Anda dan selesaikan pembayaran untuk mendaftar event ini.</p>
          </div>

          {/* ─── EVENT POSTER CARD — full width above grid ─── */}
          {eventInfo && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-8 bg-surface border border-surface-container-highest rounded-2xl overflow-hidden shadow-sm"
            >
              <div className="flex flex-col sm:flex-row">
                {/* Poster image — full, not cropped */}
                {eventInfo.image && (
                  <div className="sm:w-72 md:w-96 shrink-0 bg-surface-container-low flex items-center justify-center">
                    <img
                      src={eventInfo.image}
                      alt={eventInfo.title}
                      className="w-full object-contain"
                      style={{ minHeight: '200px', maxHeight: '320px' }}
                    />
                  </div>
                )}
                {/* Event details */}
                <div className="flex-1 p-7 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-2">Event Terpilih</p>
                    <h2 className="font-extrabold text-on-surface text-2xl leading-tight mb-5">{eventInfo.title}</h2>
                    <div className="space-y-3">
                      {eventInfo.date && (
                        <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                          <div className="w-8 h-8 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                            <Calendar className="w-4 h-4 text-secondary" />
                          </div>
                          <span className="font-semibold text-on-surface">{eventInfo.date}</span>
                        </div>
                      )}
                      {eventInfo.location && (
                        <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                          <div className="w-8 h-8 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                            <MapPin className="w-4 h-4 text-secondary" />
                          </div>
                          <span className="font-semibold text-on-surface">{eventInfo.location}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap pt-4 border-t border-surface-container-highest">
                    {isMember ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-gold-accent/10 border border-gold-accent/30 text-gold-accent text-sm font-bold rounded-full">
                        <Crown className="w-3.5 h-3.5" /> Harga Member: {eventInfo.price?.member || 'Gratis'}
                      </span>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-xs text-on-surface-variant font-medium">Harga Tiket (Non-Member)</p>
                        <p className="text-xl font-extrabold text-on-surface">{eventInfo.price?.nonMember || 'Gratis'}</p>
                      </div>
                    )}
                    {isMember && eventInfo.price?.nonMember && eventInfo.price?.member && eventInfo.price.nonMember !== eventInfo.price.member && (
                      <div className="text-xs text-on-surface-variant">
                        <span className="line-through">{eventInfo.price.nonMember}</span>
                        <span className="ml-1 text-emerald-600 font-bold">untuk non-member</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start"
          >
            {/* ─── LEFT: Form ─── */}
            <div className="lg:col-span-3 space-y-6">

              {/* Form card */}
              <div className="bg-surface border border-surface-container-highest rounded-2xl p-6 md:p-8 space-y-5">
                <div>
                  <h2 className="font-bold text-on-surface text-lg mb-1">Data Peserta</h2>
                  <p className="text-sm text-on-surface-variant">Pastikan semua data sudah benar sebelum melanjutkan.</p>
                </div>

                <div className="space-y-4">
                  <FloatingInput
                    label="Nama Lengkap"
                    value={userData?.full_name || ''}
                    onChange={v => setUserData(prev => prev ? { ...prev, full_name: v } : null)}
                    icon={User}
                    isValid={!!(userData?.full_name && userData.full_name.length > 2)}
                  />
                  <FloatingInput
                    label="Email"
                    value={userData?.email || ''}
                    disabled
                    icon={Mail}
                    type="email"
                  />
                  <FloatingInput
                    label="Nomor Telepon"
                    value={userData?.phone || ''}
                    onChange={v => setUserData(prev => prev ? { ...prev, phone: v } : null)}
                    icon={Phone}
                    type="tel"
                    isValid={!!(userData?.phone && userData.phone.length >= 10)}
                  />
                  <FloatingInput
                    label="Institusi / Perusahaan"
                    value={userData?.institution || ''}
                    onChange={v => setUserData(prev => prev ? { ...prev, institution: v } : null)}
                    icon={Building2}
                    isValid={!!(userData?.institution && userData.institution.length > 2)}
                  />
                  <FloatingTextarea
                    label="Alamat Lengkap"
                    value={userData?.address || ''}
                    onChange={v => setUserData(prev => prev ? { ...prev, address: v } : null)}
                    icon={MapPin}
                    rows={3}
                  />
                </div>

                {/* Note */}
                <div className="flex items-start gap-3 p-3 bg-surface-container-low rounded-xl border border-surface-container-highest">
                  <AlertCircle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    Data ini akan digunakan untuk keperluan administrasi event dan akan diperbarui di profil Anda.
                  </p>
                </div>
              </div>
            </div>

            {/* ─── RIGHT: Order Summary Sidebar ─── */}
            <div className="lg:col-span-2">
              <div className="sticky top-8 space-y-4">
                {/* Order summary card */}
                <div className="bg-surface border border-surface-container-highest rounded-2xl overflow-hidden shadow-sm">
                  {/* Header */}
                  <div className="px-6 py-4 border-b border-surface-container-highest">
                    <h3 className="font-bold text-on-surface flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-secondary" />
                      Rincian Pembayaran
                    </h3>
                  </div>

                  <div className="p-6 space-y-5">
                    {/* Membership tier */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-on-surface-variant">Tipe Keanggotaan</span>
                      {isMember ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-gold-accent/10 border border-gold-accent/20 text-gold-accent text-xs font-extrabold rounded-full">
                          <Crown className="w-3 h-3" /> Member
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-on-surface-variant px-3 py-1 bg-surface-container rounded-full border border-surface-container-highest">
                          Non-Member
                        </span>
                      )}
                    </div>

                    {/* Price rows */}
                    <div className="space-y-2.5 pb-4 border-b border-surface-container-highest">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-on-surface-variant">Harga Tiket</span>
                        <div className="text-right">
                          {isMember && eventInfo?.raw_nonmember_price && eventInfo.raw_nonmember_price !== eventInfo.raw_member_price && (
                            <p className="text-xs text-on-surface-variant/60 line-through">{eventInfo.price.nonMember}</p>
                          )}
                          <p className="text-sm font-bold text-on-surface">{applicablePriceLabel}</p>
                        </div>
                      </div>
                      {applicablePrice > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-on-surface-variant">Biaya Admin</span>
                          <span className="text-sm text-on-surface-variant">+ Rp4.450</span>
                        </div>
                      )}
                    </div>

                    {/* Savings badge */}
                    {isMember && eventInfo && eventInfo.raw_nonmember_price > eventInfo.raw_member_price && (
                      <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <p className="text-xs text-emerald-700 font-semibold">
                          Anda hemat <strong>Rp{(eventInfo.raw_nonmember_price - eventInfo.raw_member_price).toLocaleString('id-ID')}</strong> dengan harga member!
                        </p>
                      </div>
                    )}

                    {/* Total */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-base font-extrabold text-on-surface">Total</span>
                      <span className="text-2xl font-extrabold text-primary">
                        {applicablePrice > 0 ? `Rp${(applicablePrice + 4450).toLocaleString('id-ID')}` : 'Rp0'}
                      </span>
                    </div>

                    {/* CTA Button */}
                    <button
                      onClick={handlePayment}
                      disabled={paying}
                      className="w-full py-4 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed text-base"
                    >
                      {paying ? (
                        <><Loader2 className="w-5 h-5 animate-spin" /> Memproses...</>
                      ) : (
                        <><CreditCard className="w-5 h-5" /> Bayar & Daftar</>
                      )}
                    </button>

                    {/* Trust elements */}
                    <div className="flex flex-col items-center gap-2 pt-1">
                      <div className="flex items-center gap-1.5 text-on-surface-variant/60 text-xs">
                        <Lock className="w-3 h-3" />
                        <span>Pembayaran aman & terenkripsi</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-on-surface-variant/50 text-[10px]">
                        <span>Didukung oleh</span>
                        <span className="font-extrabold text-on-surface-variant/70">Midtrans</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Help note */}
                <div className="flex items-start gap-3 p-4 bg-surface-container-low rounded-xl border border-surface-container-highest">
                  <AlertCircle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    Butuh bantuan? Hubungi panitia MMI melalui email resmi kami.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </PageTransition>
  );
}
