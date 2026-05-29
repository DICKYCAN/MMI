import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle, ChevronRight, CreditCard, Loader2 } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import TopNav from '../components/AuthTopNav';
import { apiRequest } from '../lib/api';

interface PaymentInitiateResponse {
  snap_token?: string;
  redirect_url?: string;
  order_id?: string;
  gross_amount?: number;
  payment_status: string;
  reused?: boolean;
  message?: string;
}

export default function CertificationPayment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [payment, setPayment] = useState<PaymentInitiateResponse | null>(null);
  const [error, setError] = useState('');

  const handlePayNow = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<PaymentInitiateResponse>(`/api/certification/payment/initiate/${id}/`, {
        method: 'POST',
      });

      if (response.snap_token) {
        window.snap.pay(response.snap_token, {
          onSuccess: () => {
            navigate(`/payment/finish?order_id=${response.order_id}&transaction_status=settlement`);
          },
          onPending: () => {
            navigate(`/payment/unfinish?order_id=${response.order_id}`);
          },
          onError: () => {
            navigate(`/payment/error?order_id=${response.order_id}`);
          },
          onClose: () => {
            navigate(`/payment/unfinish?order_id=${response.order_id}`);
          },
        });
        return;
      }

      if (response.redirect_url) {
        window.location.href = response.redirect_url;
        return;
      }

      setPayment(response);
    } catch (err: any) {
      setError(err.message || 'Gagal memulai pembayaran sertifikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-surface pb-24 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[12%] -left-[10%] w-[42%] h-[42%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob" />
          <div className="absolute bottom-[5%] -right-[12%] w-[48%] h-[48%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob" />
        </div>
        <TopNav />

        <main className="relative z-10 pt-32 px-4 md:px-8 max-w-2xl mx-auto">
          <div className="bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-10 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6">
              <CreditCard className="w-7 h-7" />
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-on-surface mb-3">Pembayaran Sertifikasi</h1>
            <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
              Data pendaftaran Anda sudah tersimpan.
            </p>

            <div className="p-4 bg-surface-container-low border border-surface-container-highest rounded-2xl mb-6">
              <p className="text-xs font-bold uppercase tracking-widest text-primary mb-1">ID Pendaftaran</p>
              <p className="font-mono text-sm text-on-surface break-all">{id || '-'}</p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-medium flex items-start gap-3">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {payment && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 text-sm font-medium flex items-start gap-3">
                <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">Pembayaran sedang menunggu proses.</p>
                  <p className="text-xs text-green-700/80 mt-1">
                    {payment.order_id ? `Order ID: ${payment.order_id}` : payment.message || 'Silakan lanjutkan pembayaran dari riwayat transaksi.'}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handlePayNow}
                disabled={loading || !id}
                className="flex-1 py-3 signature-gradient text-white font-semibold rounded-xl hover:brightness-110 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Memproses...</> : <><CreditCard className="w-4 h-4" /> Bayar Sekarang</>}
              </button>
              <Link
                to="/dashboard"
                className="flex-1 py-3 bg-surface-container-low text-on-surface font-semibold rounded-xl hover:bg-surface-container-highest transition-colors flex items-center justify-center gap-2"
              >
                Lihat Dashboard <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </main>
      </div>
    </PageTransition>
  );
}
