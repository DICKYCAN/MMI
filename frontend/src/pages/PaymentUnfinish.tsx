import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Clock, ArrowRight, RefreshCw, Loader2 } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { useAuth } from '../context/AuthContext';
import { apiRequest, getApiErrorMessage } from '../lib/api';

interface ResumePaymentResponse {
  order_id: string;
  status: string;
  payment_method: string;
  can_resume: boolean;
  snap_token: string;
  redirect_url: string;
}

export default function PaymentUnfinish() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const orderId = searchParams.get('order_id') || '';
  const [isResuming, setIsResuming] = useState(false);

  const handleResumePayment = async () => {
    if (!orderId || isResuming) return;

    setIsResuming(true);
    try {
      const data = await apiRequest<ResumePaymentResponse>(`/api/payment/resume/${orderId}/`);

      if (data.status === 'settlement' || data.status === 'capture') {
        await refreshUser();
        navigate(`/payment/finish?order_id=${orderId}&transaction_status=${data.status}`);
        return;
      }

      if (data.status === 'cancel' || data.status === 'deny' || data.status === 'expire') {
        setIsResuming(false);
        window.alert('Pembayaran ini sudah dibatalkan atau melewati batas waktu.');
        return;
      }

      if (data.snap_token) {
        window.snap.pay(data.snap_token, {
          onSuccess: () => {
            navigate(`/payment/finish?order_id=${orderId}&transaction_status=settlement`);
          },
          onPending: () => {
            setIsResuming(false);
          },
          onError: () => {
            navigate(`/payment/error?order_id=${orderId}`);
          },
          onClose: () => {
            setIsResuming(false);
          },
        });
        return;
      }

      if (data.redirect_url) {
        window.location.href = data.redirect_url;
        return;
      }

      setIsResuming(false);
      window.alert('Pembayaran ini tidak bisa dilanjutkan.');
    } catch (error: any) {
      setIsResuming(false);
      const errMsg = String(error?.message || error).toLowerCase();
      
      if (errMsg.includes("doesn't exist") || errMsg.includes("tidak ditemukan") || errMsg.includes("not found") || errMsg.includes("expire") || errMsg.includes("kadaluarsa") || errMsg.includes("404")) {
        window.alert('Pembayaran ini sudah melewati batas waktu atau tidak ditemukan di sistem.');
        navigate('/dashboard');
      } else {
        window.alert(getApiErrorMessage(error));
      }
    }
  };

  return (
    <PageTransition>
      <main className="min-h-screen flex items-center justify-center p-8 bg-surface relative overflow-hidden">
        <div className="fixed top-[-10%] left-[-10%] -z-10 w-[500px] h-[500px] bg-amber-500/10 blur-[140px] rounded-full"></div>
        <div className="fixed bottom-[-10%] right-[-10%] -z-10 w-[500px] h-[500px] bg-secondary/10 blur-[140px] rounded-full"></div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-lg bg-surface/60 backdrop-blur-xl p-12 rounded-3xl border border-surface-container-highest shadow-2xl text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}
            className="w-20 h-20 mx-auto mb-6 rounded-full bg-amber-100 flex items-center justify-center"
          >
            <Clock className="w-10 h-10 text-amber-600" />
          </motion.div>

          <h1 className="text-3xl font-extrabold text-on-surface mb-3">Pembayaran Belum Selesai</h1>
          <p className="text-on-surface-variant mb-2">
            Transaksi kamu belum selesai. Kamu bisa menyelesaikannya nanti atau mencoba lagi.
          </p>

          {orderId && (
            <div className="inline-block px-4 py-2 bg-surface-container-low rounded-xl border border-surface-container-highest mb-6">
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Order ID</span>
              <p className="text-sm font-mono font-bold text-on-surface">{orderId}</p>
            </div>
          )}

          <p className="text-sm text-on-surface-variant mb-8">
            Jika sudah melakukan transfer, status akan otomatis terupdate dalam beberapa menit.
          </p>

          <div className="flex flex-col gap-3">
            <button
              onClick={() => void handleResumePayment()}
              disabled={!orderId || isResuming}
              className="w-full py-4 bg-amber-500 text-white font-bold rounded-xl hover:brightness-110 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isResuming ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Membuka Pembayaran...
                </>
              ) : (
                <>
                  <RefreshCw className="w-5 h-5" />
                  Lanjutkan Pembayaran
                </>
              )}
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full py-4 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              Ke Dashboard
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={() => navigate('/events')}
              className="w-full py-3 bg-surface-container-low border border-surface-container-highest text-on-surface font-bold rounded-xl hover:bg-surface-container transition-all flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Kembali ke Events
            </button>
          </div>
        </motion.div>
      </main>
    </PageTransition>
  );
}
