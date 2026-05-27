import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { User, Mail, Phone, Building2, MapPin, CreditCard, Loader2, Crown } from 'lucide-react';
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
  price: { member: string; nonMember: string };
  raw_member_price: number;
  raw_nonmember_price: number;
}

export default function EventRegister() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();

  const [userData, setUserData] = useState<UserData | null>(null);
  const [eventInfo, setEventInfo] = useState<EventInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  // Determine if user is a member via AuthContext
  const isMember = user?.membership?.status === true;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        
        const [userRes, eventRes] = await Promise.all([
          fetch(`/api/events/register/${id}/`, { headers }).then(r => {
            if (!r.ok) throw new Error("Gagal mengambil data user");
            return r.json();
          }),
          fetch(`/api/events/${id}/`, { headers }).then(r => {
            if (!r.ok) throw new Error("Gagal mengambil data event");
            return r.json();
          }),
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

      // Build callback URLs dynamically (works with ngrok)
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

      // Free event — no payment needed
      if (data.free) {
        navigate('/payment/finish?transaction_status=free');
        return;
      }

      if (data.snap_token) {
        window.snap.pay(data.snap_token, {
          onSuccess: () => {
            navigate(`/payment/finish?order_id=${data.order_id}&transaction_status=settlement`);
          },
          onPending: () => {
            navigate(`/payment/unfinish?order_id=${data.order_id}`);
          },
          onError: () => {
            navigate(`/payment/error?order_id=${data.order_id}`);
          },
          onClose: () => {
            navigate(`/payment/unfinish?order_id=${data.order_id}`);
          },
        });
        return;
      }

      if (data.redirect_url) {
        window.location.href = data.redirect_url;
        return;
      }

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

  return (
    <PageTransition>
      <main className="min-h-screen flex items-center justify-center p-8 bg-surface relative overflow-hidden">
        <div className="fixed top-[-10%] left-[-10%] -z-10 w-[500px] h-[500px] bg-primary/10 blur-[140px] rounded-full"></div>
        <div className="fixed bottom-[-10%] right-[-10%] -z-10 w-[500px] h-[500px] bg-gold-accent/10 blur-[140px] rounded-full"></div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-2xl bg-surface/60 backdrop-blur-xl p-12 rounded-3xl border border-surface-container-highest shadow-2xl"
        >
          <header className="mb-10 text-center">
            <h2 className="text-4xl font-bold text-on-surface mb-2">Event Registration</h2>
            <p className="text-secondary text-sm">Konfirmasi data kamu sebelum mendaftar</p>
          </header>

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : (
            <div className="space-y-5">
              {/* Event Title */}
              {eventInfo && (
                <div className="p-4 bg-primary/5 rounded-xl border border-primary/20 mb-2">
                  <h3 className="font-bold text-on-surface text-lg">{eventInfo.title}</h3>
                </div>
              )}

              {/* FULL NAME */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4" /> Nama Lengkap
                </label>
                <input
                  value={userData?.full_name || ''}
                  onChange={(e) => setUserData(prev => prev ? { ...prev, full_name: e.target.value } : null)}
                  className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl text-on-surface focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                />
              </div>

              {/* EMAIL */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                  <Mail className="w-4 h-4" /> Email
                </label>
                <input
                  value={userData?.email || ''}
                  disabled
                  className="w-full px-4 py-3 bg-surface-container-low rounded-xl text-on-surface border border-surface-container-highest opacity-70 cursor-not-allowed"
                />
              </div>

              {/* PHONE */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                  <Phone className="w-4 h-4" /> Nomor Telepon
                </label>
                <input
                  value={userData?.phone || ''}
                  onChange={(e) => setUserData(prev => prev ? { ...prev, phone: e.target.value } : null)}
                  className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl text-on-surface focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                />
              </div>

              {/* INSTITUTION */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                  <Building2 className="w-4 h-4" /> Institusi
                </label>
                <input
                  value={userData?.institution || ''}
                  onChange={(e) => setUserData(prev => prev ? { ...prev, institution: e.target.value } : null)}
                  className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl text-on-surface focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                />
              </div>

              {/* ADDRESS */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Alamat
                </label>
                <textarea
                  value={userData?.address || ''}
                  onChange={(e) => setUserData(prev => prev ? { ...prev, address: e.target.value } : null)}
                  rows={3}
                  className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl text-on-surface focus:ring-2 focus:ring-primary/20 transition-all outline-none resize-y"
                />
              </div>

              {/* PAYMENT SUMMARY */}
              <div className="p-5 bg-surface-container-low rounded-xl border border-surface-container-highest space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                    <CreditCard className="w-4 h-4" /> Total Pembayaran
                  </span>
                  {isMember && (
                    <span className="text-xs font-bold text-gold-accent bg-gold-accent/10 px-2 py-1 rounded-full flex items-center gap-1 border border-gold-accent/20">
                      <Crown className="w-3 h-3" /> Harga Member
                    </span>
                  )}
                </div>
                <div className="text-2xl font-extrabold text-primary">{applicablePriceLabel}</div>
              </div>

              <button
                onClick={handlePayment}
                disabled={paying}
                className="w-full py-4 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {paying ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-5 h-5" />
                    Bayar & Daftar
                  </>
                )}
              </button>
            </div>
          )}
        </motion.div>
      </main>
    </PageTransition>
  );
}
