import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { useAuth } from '../context/AuthContext';

export default function PaymentFinish() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const orderId = searchParams.get('order_id') || '';
  const [countdown, setCountdown] = useState(10);
  const [confirming, setConfirming] = useState(!!orderId);

  // Confirm payment status with backend (queries Midtrans directly)
  useEffect(() => {
    if (!orderId) return;
    fetch(`/api/payment/confirm/${orderId}/`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
      .then(r => r.json())
      .then(async () => {
        await refreshUser().catch(console.error);
        setConfirming(false);
      })
      .catch(() => setConfirming(false));
  }, [orderId, refreshUser]);

  useEffect(() => {
    if (confirming) return; // wait for confirm to finish
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate('/dashboard');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [navigate, confirming]);

  return (
    <PageTransition>
      <main className="min-h-screen flex items-center justify-center p-8 bg-surface relative overflow-hidden">
        <div className="fixed top-[-10%] left-[-10%] -z-10 w-[500px] h-[500px] bg-green-500/10 blur-[140px] rounded-full"></div>
        <div className="fixed bottom-[-10%] right-[-10%] -z-10 w-[500px] h-[500px] bg-primary/10 blur-[140px] rounded-full"></div>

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
            className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 flex items-center justify-center"
          >
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </motion.div>

          <h1 className="text-3xl font-extrabold text-on-surface mb-3">Pembayaran Berhasil!</h1>
          <p className="text-on-surface-variant mb-2">
            Transaksi kamu telah dikonfirmasi.
          </p>

          {orderId && (
            <div className="inline-block px-4 py-2 bg-surface-container-low rounded-xl border border-surface-container-highest mb-6">
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Order ID</span>
              <p className="text-sm font-mono font-bold text-on-surface">{orderId}</p>
            </div>
          )}

          <p className="text-sm text-on-surface-variant mb-8">
            Kamu akan dialihkan ke dashboard dalam <span className="font-bold text-primary">{countdown}</span> detik.
          </p>

          <button
            onClick={() => navigate('/dashboard')}
            className="w-full py-4 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            Ke Dashboard
            <ArrowRight className="w-5 h-5" />
          </button>
        </motion.div>
      </main>
    </PageTransition>
  );
}
