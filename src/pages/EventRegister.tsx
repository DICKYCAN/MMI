import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { User, Mail, Phone, Building2, MapPin } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { useNavigate } from 'react-router-dom';

interface UserData {
  full_name: string;
  email: string;
  phone: string;
  institution: string;
  address: string;
}

export default function EventRegister() {
  const { id } = useParams();

  const [user, setUser] = useState<UserData | null>(null);
  const [paid, setPaid] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/events/register/${id}/`, {
          credentials: "include"
        });
        const data = await res.json();
        setUser(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchData();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append("paid", paid.toString());

      const res = await fetch(`/api/events/register/${id}/`, {
        method: "POST",
        body: formData,
        credentials: "include"
      });

      const data = await res.json();

      if (res.ok) {
        alert("Berhasil daftar!");
        navigate('/events');
      } else {
        alert(data.error);
      }
    } catch (err) {
      console.error(err);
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
            <p className="text-center text-on-surface-variant">Loading...</p>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>

              {/* FULL NAME */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4" /> Nama Lengkap
                </label>
                <input
                  value={user?.full_name || ""}
                  disabled
                  className="w-full px-4 py-3 bg-surface-container-low rounded-xl text-on-surface border border-surface-container-highest opacity-70 cursor-not-allowed"
                />
              </div>

              {/* EMAIL */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                  <Mail className="w-4 h-4" /> Email
                </label>
                <input
                  value={user?.email || ""}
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
                  value={user?.phone || ""}
                  disabled
                  className="w-full px-4 py-3 bg-surface-container-low rounded-xl text-on-surface border border-surface-container-highest opacity-70 cursor-not-allowed"
                />
              </div>

              {/* INSTITUTION */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                  <Building2 className="w-4 h-4" /> Institusi
                </label>
                <input
                  value={user?.institution || ""}
                  disabled
                  className="w-full px-4 py-3 bg-surface-container-low rounded-xl text-on-surface border border-surface-container-highest opacity-70 cursor-not-allowed"
                />
              </div>

              {/* ADDRESS */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Alamat
                </label>
                <textarea
                  value={user?.address || ""}
                  disabled
                  rows={3}
                  className="w-full px-4 py-3 bg-surface-container-low rounded-xl text-on-surface border border-surface-container-highest opacity-70 cursor-not-allowed resize-none"
                />
              </div>

              {/* PAYMENT */}
              <div className="p-4 bg-surface-container-low rounded-xl border border-surface-container-highest">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paid}
                    onChange={(e) => setPaid(e.target.checked)}
                    className="w-5 h-5 rounded accent-primary cursor-pointer"
                  />
                  <span className="text-on-surface font-medium">Saya sudah melakukan pembayaran</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-4 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all active:scale-95"
              >
                Confirm Registration
              </button>

            </form>
          )}
        </motion.div>
      </main>
    </PageTransition>
  );
}