import { ArrowRight, Shield, Globe, Crown, Lock, Eye, Database, ChevronRight, Check, X, Target, Compass, Flag, Loader2, Users, TrendingUp, Award, Star, CheckCircle2, Clock, FileText } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useInView } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import PageTransition from '../components/PageTransition';
import AuthTopNav from '../components/AuthTopNav';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import event1 from '../assets/dokum1.webp';
import event2 from '../assets/event2.webp';
import event3 from '../assets/event3.webp';
import mmiLogo from '../assets/mmi-logo.png';
import sertifikat from '../assets/sertifikat.webp';

/* ─── Animated Counter Hook ─── */
function useCountUp(target: number, duration = 1800) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [inView, target, duration]);
  return { count, ref };
}

/* ─── Stat Card Component ─── */
function StatCard({ value, label, suffix = '', icon: Icon, delay = 0 }: {
  value: number; label: string; suffix?: string; icon: any; delay?: number;
}) {
  const { count, ref } = useCountUp(value);
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.5 }}
      className="stat-card group"
    >
      <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform duration-300">
        <Icon className="w-5 h-5 text-secondary" />
      </div>
      <div className="stat-number">{count}{suffix}</div>
      <div className="stat-label">{label}</div>
    </motion.div>
  );
}

export default function Landing() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [payingElite, setPayingElite] = useState(false);
  const isMember = user?.membership?.status === true && (!user?.membership?.expiryDate || new Date(user.membership.expiryDate) > new Date());
  const [membershipPlan, setMembershipPlan] = useState<{ price: string, duration: string } | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slideKey, setSlideKey] = useState(0);
  const [missionOpen, setMissionOpen] = useState<number | null>(null);

  useEffect(() => {
    apiRequest<{ plans: { id: string; name: string; price: number, duration: string }[] }>('/api/membership/plans/')
      .then(data => {
        const plan = data.plans?.[data.plans.length - 1];
        if (plan) {
          setMembershipPlan({
            price: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(plan.price).replace('Rp', 'IDR'),
            duration: plan.duration === '12' ? 'year' : `${plan.duration} months`
          });
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (location.hash === '#membership') {
      const element = document.getElementById('membership');
      if (element) element.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location]);

  const eventSlides = [
    { image: event1, title: 'Seminar Metrologi: World Metrology Day 2025', category: 'Seminar' },
    { image: event2, title: 'Bulan Mutu Nasional (BMN) 2024', category: 'Seminar' },
    { image: event3, title: 'Bulan Mutu Nasional (BMN) 2025', category: 'Seminar' },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % eventSlides.length);
      setSlideKey(prev => prev + 1);
    }, 5000);
    return () => clearInterval(timer);
  }, [eventSlides.length]);

  const handleApplyElite = async () => {
    if (isMember) { navigate('/dashboard'); return; }
    if (!isAuthenticated) { navigate('/register'); return; }
    setPayingElite(true);
    try {
      const plansData = await apiRequest<{ plans: { id: string; name: string; price: number }[] }>('/api/membership/plans/');
      const plan = plansData.plans?.[plansData.plans.length - 1];
      if (!plan) { alert('Belum ada plan membership yang tersedia.'); setPayingElite(false); return; }
      const baseUrl = window.location.origin;
      const data = await apiRequest<{ snap_token?: string; redirect_url?: string; order_id: string }>('/api/payment/membership/', {
        method: 'POST',
        body: { plan_id: plan.id, finish_url: `${baseUrl}/payment/finish`, unfinish_url: `${baseUrl}/payment/unfinish`, error_url: `${baseUrl}/payment/error` },
      });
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
      alert(err?.message || 'Gagal memulai pembayaran');
      setPayingElite(false);
    }
  };

  const tujuanItems = [
    'Membina anggota dalam mengembangkan profesionalisme dan kompetensi kemetrologian.',
    'Menegakkan imparsialitas dan standar etika profesi.',
    'Membangun jejaring yang terkait dengan kemetrologian nasional & internasional.',
    'Menjadi mitra pemerintah dalam penyusunan kebijakan kemetrologian.',
    'Memberikan advokasi dan perlindungan terhadap anggota.',
    'Memberikan pengabdian kepada masyarakat Indonesia.',
  ];

  const marqueeItems = [
    '🏆 407+ Member Aktif',
    '📅 50+ Event Diselenggarakan',
    '🎓 3+ Program Sertifikasi',
    '✅ ISO-Compliant Standards',
    '🤝 Mitra Resmi Pemerintah',
    '⭐ 98% Tingkat Kepuasan',
    '🌐 Jaringan Profesional Nasional',
  ];

  return (
    <PageTransition>
      <div className="min-h-screen bg-surface relative overflow-hidden">
        {/* Background Blobs */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[5%] -left-[10%] w-[50%] h-[50%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob" />
          <div className="absolute top-[20%] -right-[15%] w-[60%] h-[60%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob" style={{ animationDelay: '-5s' }} />
          <div className="absolute bottom-[10%] left-[20%] w-[40%] h-[40%] rounded-[100%] bg-primary-fixed/20 blur-[120px] organic-blob" style={{ animationDelay: '-12s' }} />
        </div>

        <AuthTopNav />

        {/* ── MARQUEE TRUST STRIP ── */}
        <div className="relative z-10 mt-[72px] border-y border-surface-container-highest bg-surface-container-low/60 backdrop-blur-sm overflow-hidden py-3">
          <div className="flex">
            <div className="marquee-track flex items-center gap-10 pr-10">
              {[...marqueeItems, ...marqueeItems].map((item, i) => (
                <span key={i} className="text-xs font-bold text-on-surface-variant uppercase tracking-widest whitespace-nowrap flex items-center gap-2">
                  {item}
                  <span className="w-1 h-1 rounded-full bg-secondary/50 inline-block" />
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ── HERO SECTION ── */}
        <section className="relative z-10 pt-16 pb-20 px-6 md:px-12 max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
          {/* Left: Text */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="flex-1 space-y-7 lg:max-w-[55%]"
          >
            {/* Live status chip */}
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/8 border border-primary/15 text-primary text-xs font-bold tracking-widest uppercase">
                <span className="live-dot" />
                Aktif & Beroperasi
              </span>
              <span className="trust-badge">
                <Award className="w-3 h-3" />
                Terakreditasi
              </span>
            </div>

            <div className="space-y-4">
              <p className="eyebrow">Organisasi Profesional</p>
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-on-surface tracking-tighter leading-[1.05]">
                Masyarakat<br />
                Metrologi{' '}
                <span className="inline-block text-white signature-gradient px-5 py-1.5 mt-2 rounded-2xl">
                  Indonesia.
                </span>
              </h1>
            </div>

            <p className="text-lg text-on-surface-variant max-w-lg leading-relaxed">
              Terwujudnya profesionalisme praktisi metrologi untuk meningkatkan kualitas hidup masyarakat dan daya saing bangsa Indonesia.
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="px-8 py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center gap-2 group text-base"
              >
                {isAuthenticated ? 'Buka Dashboard' : 'Bergabung Sekarang'}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/events"
                className="px-8 py-4 bg-surface-container-low text-on-surface font-bold rounded-xl hover:bg-surface-container transition-all border border-surface-container-highest text-base"
              >
                Lihat Event
              </Link>
            </div>

            {/* Mini social proof */}
            <div className="flex items-center gap-4 pt-2">
              <div className="avatar-stack">
                {['AK', 'BR', 'CD', 'DE'].map((init, i) => (
                  <div key={i} className="avatar-item" style={{ background: `hsl(${210 + i * 20}, 50%, ${30 + i * 8}%)` }}>
                    {init}
                  </div>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1 mb-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-secondary text-secondary" />
                  ))}
                </div>
                <p className="text-xs text-on-surface-variant font-medium">Dipercaya <strong className="text-on-surface">407+</strong> praktisi metrologi</p>
              </div>
            </div>
          </motion.div>

          {/* Right: Image stack */}
          <motion.div
            initial={{ opacity: 0, x: 30, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2, ease: 'easeOut' }}
            className="flex-1 relative w-full lg:max-w-[45%]"
          >
            <div className="absolute inset-0 bg-primary/15 blur-[80px] rounded-full" />

            {/* Main image */}
            <div className="relative aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border border-surface-container-highest group tilt-card">
              <img
                src={event1}
                alt="MMI Event"
                className="w-full h-full object-cover ken-burns-loop"
                fetchPriority="high"
                decoding="async"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <span className="inline-block px-3 py-1 bg-gold-accent text-white text-xs font-bold rounded-full mb-2 uppercase tracking-widest">
                  Seminar
                </span>
                <p className="text-white font-bold text-lg leading-tight">
                  World Metrology Day 2025
                </p>
              </div>

              {/* Floating card */}
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 1, duration: 0.5 }}
                className="absolute top-4 right-4 bg-white/90 backdrop-blur-md rounded-2xl px-4 py-3 shadow-xl border border-white/80"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-on-surface-variant font-medium">Member aktif</p>
                    <p className="text-sm font-extrabold text-primary">407+</p>
                  </div>
                </div>
              </motion.div>
            </div>

          </motion.div>
        </section>

        {/* ── STATISTICS — Navy Strip ── */}
        <section className="relative z-10 py-14 overflow-hidden">
          <div className="mesh-bg py-14 px-6 md:px-12">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-10">
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-secondary mb-2">Dampak Nyata</p>
                <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">Angka yang Berbicara</h2>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard value={407} label="Member Aktif" icon={Users} delay={0} />
                <StatCard value={50} label="Acara Digelar" suffix="+" icon={TrendingUp} delay={0.1} />
                <StatCard value={3} label="Skema Sertifikasi" suffix="+" icon={Award} delay={0.2} />
                <StatCard value={98} label="Tingkat Kepuasan" suffix="%" icon={Star} delay={0.3} />
              </div>
            </div>
          </div>
        </section>

        {/* ── PROFILE SECTION ── */}
        <section className="relative z-10 py-24 px-6 md:px-12 max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col items-center text-center mb-20 relative">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-full bg-primary/5 blur-[100px] rounded-[100%] z-0 pointer-events-none" />
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              className="relative z-10 max-w-3xl mb-10"
            >
              <p className="eyebrow mb-6">Tentang Kami</p>
              <h2 className="font-extrabold tracking-tighter leading-[1] mb-6">
                <span className="block text-gold-accent uppercase tracking-[0.2em] text-2xl md:text-3xl mb-4">Profile</span>
                <span className="block text-primary text-6xl md:text-8xl drop-shadow-2xl">MMI</span>
              </h2>
              <div className="flex gap-3 items-center justify-center">
                <div className="h-[1px] w-16 bg-primary/20 rounded-full" />
                <div className="w-2 h-2 rounded-full bg-gold-accent shadow-[0_0_10px_rgba(197,168,128,0.6)]" />
                <div className="h-[1px] w-16 bg-primary/20 rounded-full" />
              </div>
            </motion.div>

            <motion.div
              initial={{ scale: 0.8, opacity: 0, rotate: -5 }}
              whileInView={{ scale: 1, opacity: 1, rotate: 0 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 100, damping: 20 }}
              className="relative z-10 w-44 h-44 md:w-56 md:h-56 rounded-[3rem] bg-surface-container-low shadow-2xl p-8 hover:scale-105 hover:rotate-3 hover:shadow-primary/20 transition-all duration-500 border border-surface-container-highest cursor-pointer group"
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 to-transparent opacity-0 group-hover:opacity-100 rounded-[3rem] transition-opacity duration-500" />
              <img src={mmiLogo} alt="MMI Logo" className="w-full h-full object-contain relative z-10 drop-shadow-xl group-hover:scale-105 transition-transform duration-500" />
            </motion.div>
          </div>

          {/* VMT Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
            {/* Visi */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={{ y: -6, scale: 1.01 }}
              transition={{ delay: 0.1, duration: 0.4 }}
              className="md:col-span-2 signature-gradient text-white p-10 md:p-14 rounded-[3rem] shadow-2xl relative overflow-hidden group cursor-pointer"
            >
              {/* Decorative quote marks */}
              <div className="absolute top-4 right-8 text-[10rem] font-serif text-white opacity-[0.06] leading-none select-none pointer-events-none">"</div>
              <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3 transition-transform duration-700 group-hover:scale-150 group-hover:bg-white/20" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-gold-accent/10 rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3" />

              <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-8 md:gap-12 text-center md:text-left">
                <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-white/10 flex items-center justify-center shrink-0 group-hover:rotate-12 transition-transform duration-500 backdrop-blur-md border border-white/20">
                  <Compass className="w-10 h-10 md:w-12 md:h-12 text-gold-accent" />
                </div>
                <div>
                  <h3 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">Visi</h3>
                  <p className="text-white/95 leading-relaxed font-medium text-xl md:text-2xl">
                    Terwujudnya profesionalisme praktisi metrologi untuk meningkatkan kualitas hidup masyarakat dan daya saing bangsa.
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Misi */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={{ y: -6 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="glass-card p-10 md:p-12 rounded-[3rem] hover:shadow-2xl transition-all duration-500 border-t-[6px] border-t-primary group cursor-pointer relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl transform translate-x-1/2 -translate-y-1/2 group-hover:bg-primary/10 transition-colors duration-500" />
              <div className="relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500">
                  <Target className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-3xl font-bold mb-6 text-on-surface tracking-tight group-hover:text-primary transition-colors">Misi</h3>
                {/* Numbered timeline */}
                <div className="space-y-4">
                  {['Memfasilitasi para praktisi Metrologi dalam mengembangkan profesionalisme dan kompetensinya.', 'Menyelenggarakan program sertifikasi dan pelatihan berstandar nasional.', 'Membangun kolaborasi strategis dengan institusi metrologi di Indonesia.'].map((item, i) => (
                    <div key={i} className="flex gap-4 group/item">
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-extrabold text-primary mt-0.5 group-hover/item:bg-primary group-hover/item:text-white transition-all duration-200">{i + 1}</div>
                      <span className="text-on-surface-variant leading-relaxed text-sm group-hover/item:text-on-surface transition-colors">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Tujuan */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={{ y: -6 }}
              transition={{ delay: 0.3, duration: 0.4 }}
              className="glass-card p-10 md:p-12 rounded-[3rem] hover:shadow-2xl transition-all duration-500 md:translate-y-12 border-t-[6px] border-t-gold-accent group cursor-pointer relative overflow-hidden"
            >
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-gold-accent/5 rounded-full blur-2xl transform translate-x-1/2 translate-y-1/2 group-hover:bg-gold-accent/10 transition-colors duration-500" />
              <div className="relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-gold-accent/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-500">
                  <Flag className="w-8 h-8 text-gold-accent" />
                </div>
                <h3 className="text-3xl font-bold mb-6 text-on-surface tracking-tight group-hover:text-gold-accent transition-colors">Tujuan</h3>
                {/* Accordion items */}
                <div className="space-y-2">
                  {tujuanItems.map((item, i) => (
                    <div key={i}>
                      <button
                        onClick={() => setMissionOpen(missionOpen === i ? null : i)}
                        className="w-full flex items-center gap-3 text-left py-2 group/acc"
                      >
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 ${missionOpen === i ? 'bg-gold-accent text-white' : 'bg-gold-accent/10'}`}>
                          <ChevronRight className={`w-3 h-3 text-gold-accent transition-transform duration-200 ${missionOpen === i ? 'rotate-90 text-white' : ''}`} />
                        </div>
                        <span className="text-sm font-semibold text-on-surface-variant group-hover/acc:text-on-surface transition-colors line-clamp-1">
                          {item.split(' ').slice(0, 4).join(' ')}...
                        </span>
                      </button>
                      {missionOpen === i && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="text-xs text-on-surface-variant leading-relaxed pl-8 pb-2"
                        >
                          {item}
                        </motion.p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── MEMBERSHIP PRICING ── */}
        <section id="membership" className="relative z-10 py-24 px-6 md:px-12 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="eyebrow mb-4">Bergabung</p>
            <h2 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">Keanggotaan MMI</h2>
            <p className="text-on-surface-variant max-w-2xl mx-auto">Pilih tipe keanggotaan yang sesuai dan nikmati berbagai keuntungan eksklusif untuk profesional metrologi.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto items-center">
            {/* Non-Member */}
            <motion.div
              whileHover={{ y: -8 }}
              className="glass-card p-10 md:p-12 rounded-[2.5rem] flex flex-col transition-all hover:shadow-xl"
            >
              <div className="mb-8">
                <h3 className="text-2xl font-bold text-on-surface mb-2">Non-Member</h3>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-4xl font-extrabold text-on-surface">IDR 0</span>
                  <span className="text-on-surface-variant font-medium">/ selamanya</span>
                </div>
                <p className="text-on-surface-variant">Akses umum tanpa biaya.</p>
              </div>
              <div className="flex-1 space-y-3 mb-8">
                {[
                  { text: 'Akses ke event MMI', ok: true },
                  { text: 'Akses ke sertifikasi MMI', ok: true },
                  { text: 'Potongan pembelian dokumen', ok: false },
                  { text: 'Potongan harga event MMI', ok: false },
                ].map((item, i) => (
                  <div key={i} className={`flex items-start gap-3 ${!item.ok ? 'opacity-40' : ''}`}>
                    {item.ok
                      ? <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      : <X className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />}
                    <span className={item.ok ? 'text-on-surface' : 'text-on-surface-variant line-through'}>{item.text}</span>
                  </div>
                ))}
              </div>
              <Link
                to="/register"
                className="w-full py-4 bg-surface border border-surface-container-highest text-on-surface font-bold rounded-xl hover:bg-surface-container-highest transition-all text-center block"
              >
                Daftar sebagai Non-Member
              </Link>
            </motion.div>

            {/* Member — shimmer border */}
            <div className="shimmer-border rounded-[2.5rem] scale-[1.02] z-10">
              <motion.div
                whileHover={{ y: -8 }}
                className="signature-gradient p-10 md:p-12 rounded-[2.5rem] shadow-2xl flex flex-col relative overflow-hidden transition-all text-white"
              >
                <div className="absolute top-0 right-0 bg-primary-container text-gold-accent border-b border-l border-white/10 text-xs font-bold uppercase tracking-widest py-1.5 px-5 rounded-bl-2xl">
                  ⭐ Recommended
                </div>
                <div className="absolute -right-16 -top-16 w-64 h-64 bg-secondary/20 rounded-full blur-3xl pointer-events-none organic-blob" />

                <div className="mb-8 relative z-10">
                  <h3 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
                    <Crown className="w-6 h-6 text-secondary" /> Member
                  </h3>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-4xl font-extrabold text-white">{membershipPlan ? membershipPlan.price : 'IDR ...'}</span>
                    <span className="text-white/70 font-medium">/ {membershipPlan ? membershipPlan.duration : '...'}</span>
                  </div>
                  {/* Savings hint */}
                  <span className="savings-badge text-xs">
                    <CheckCircle2 className="w-3 h-3" /> Hemat hingga 60% diskon dokumen standar
                  </span>
                  <p className="text-white/70 text-sm mt-3">Akses penuh + benefit eksklusif member.</p>
                </div>

                <div className="flex-1 space-y-4 mb-10 relative z-10">
                  {[
                    'Akses ke semua event MMI',
                    'Akses ke semua sertifikasi MMI',
                    'Potongan 60% dokumen standar via pesta.bsn.go.id',
                    'Potongan 20% webinar & pelatihan MMI',
                  ].map((item, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3 text-secondary" />
                      </div>
                      <span className="text-white font-medium text-sm">{item}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleApplyElite}
                  disabled={payingElite}
                  className="w-full py-4 bg-white text-primary font-bold rounded-xl hover:scale-[1.02] transition-transform text-center relative z-10 shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {payingElite ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> Memproses...</>
                  ) : isMember ? (
                    <><Crown className="w-5 h-5 text-gold-accent" /> Buka Dashboard</>
                  ) : (
                    'Join Member'
                  )}
                </button>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── EVENT DOCUMENTATION SLIDER ── */}
        <section className="relative z-10 py-16 w-full overflow-hidden bg-surface-container-low/40">
          <div className="max-w-7xl mx-auto px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-6 mb-10">
            <div>
              <p className="eyebrow mb-3">Dokumentasi</p>
              <h2 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight">Event Kami</h2>
            </div>
            <Link
              to="/events"
              className="px-6 py-3 signature-gradient text-white font-bold rounded-xl shadow-lg hover:shadow-primary/30 transition-all hover:-translate-y-1 flex items-center gap-2 group whitespace-nowrap"
            >
              Lihat Semua Event <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="relative w-full h-[400px] md:h-[580px] overflow-hidden">
            {/* Slides */}
            <div
              className="flex w-full h-full transition-transform duration-[1400ms] ease-[cubic-bezier(0.25,1,0.5,1)]"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {eventSlides.map((slide, index) => (
                <div key={index} className="w-full h-full flex-shrink-0 relative">
                  <img
                    src={slide.image}
                    alt={slide.title}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    className={`w-full h-full object-cover ${currentSlide === index ? 'ken-burns-loop' : ''}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex flex-col justify-end p-8 md:p-14">
                    <div className="inline-block px-4 py-1.5 rounded-full bg-gold-accent text-white text-xs font-bold w-fit mb-3 uppercase tracking-widest shadow-md">
                      {slide.category}
                    </div>
                    <h3 className="text-3xl md:text-5xl font-extrabold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] max-w-2xl">
                      {slide.title}
                    </h3>
                  </div>
                </div>
              ))}
            </div>

            {/* Progress bar + dots */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 z-20">
              {/* Progress bar */}
              <div className="w-40 slide-progress-track">
                <div
                  className="slide-progress-fill"
                  style={{ width: `${((currentSlide + 1) / eventSlides.length) * 100}%` }}
                />
              </div>
              {/* Dots */}
              <div className="flex gap-2 bg-black/20 px-4 py-2 rounded-full backdrop-blur-sm">
                {eventSlides.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentSlide(index)}
                    className={`h-2 rounded-full transition-all duration-300 ${index === currentSlide ? 'w-8 bg-gold-accent' : 'w-2 bg-white/60 hover:bg-white'}`}
                    aria-label={`Go to slide ${index + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Slide counter */}
            <div className="absolute top-6 right-6 bg-black/30 backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-full">
              {currentSlide + 1} / {eventSlides.length}
            </div>
          </div>
        </section>

        {/* ── SERTIFIKASI BENTO GRID ── */}
        <section className="relative z-10 py-24 px-6 md:px-12">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <p className="eyebrow mb-4">LSP-MMI</p>
              <h2 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">Sertifikasi Personel</h2>
              <p className="text-on-surface-variant max-w-2xl mx-auto">Memberikan pengakuan formal atas pengetahuan, pengalaman, dan keterampilan praktisi untuk memenuhi kebutuhan industri dan persyaratan akreditasi.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1 */}
              <motion.div
                whileHover={{ y: -5 }}
                className="md:col-span-2 glass-card p-10 rounded-[2.5rem] shadow-sm relative overflow-hidden group"
              >
                <div className="absolute top-4 right-4 text-[6rem] font-serif text-primary opacity-[0.06] leading-none select-none">"</div>
                <Shield className="w-12 h-12 text-gold-accent mb-6" />
                <h3 className="text-2xl font-bold mb-3">Evaluasi Objektif & Independen</h3>
                <p className="text-on-surface-variant leading-relaxed mb-6">Setiap portofolio dievaluasi secara ketat oleh Panel Peninjau teknis ahli dan diputuskan oleh Komite Persetujuan independen.</p>
                {/* Testimonial */}
                <div className="bg-surface-container p-4 rounded-2xl border border-surface-container-highest">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-xs font-extrabold text-primary">DS</span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-on-surface mb-1">Dwi Santoso, ST. — Metrolog Laboratorium</p>
                      <p className="text-xs text-on-surface-variant leading-relaxed italic">"Proses asesmen MMI sangat profesional dan transparan. Sertifikat ini benar-benar meningkatkan kredibilitas saya."</p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Card 2 — 3D Tilt Sertifikat */}
              <motion.div
                whileHover={{ y: -5 }}
                className="md:row-span-2 glass-card p-6 rounded-[2.5rem] shadow-sm relative overflow-hidden group flex items-center justify-center"
              >
                <div className="w-full h-full rounded-2xl overflow-hidden relative flex items-center justify-center">
                  <div className="absolute inset-0 bg-gradient-to-tr from-gold-accent/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10 pointer-events-none" />
                  <img
                    src={sertifikat}
                    alt="Sertifikat MMI"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-contain drop-shadow-xl tilt-card group-hover:scale-[1.02] transition-transform duration-700 relative z-0"
                  />
                </div>
              </motion.div>

              {/* Card 3 */}
              <motion.div whileHover={{ y: -5 }} className="glass-card p-10 rounded-[2.5rem] shadow-sm">
                <Globe className="w-12 h-12 text-gold-accent mb-6" />
                <h3 className="text-2xl font-bold mb-3">Fokus pada Standar ISO</h3>
                <p className="text-on-surface-variant leading-relaxed">Memberikan bukti formal yang solid untuk memenuhi syarat kompetensi individu sesuai standar internasional.</p>
              </motion.div>

              {/* Card 4 */}
              <motion.div whileHover={{ y: -5 }} className="glass-card p-10 rounded-[2.5rem] shadow-sm">
                <Crown className="w-12 h-12 text-gold-accent mb-6" />
                <h3 className="text-2xl font-bold mb-3">Validasi Berkelanjutan</h3>
                <p className="text-on-surface-variant leading-relaxed">Memastikan keterampilan Anda selalu relevan dengan perkembangan teknologi metrologi termutakhir.</p>
              </motion.div>

              {/* Card 5 — Process Steps */}
              <motion.div
                whileHover={{ y: -5 }}
                className="md:col-span-3 glass-card p-10 rounded-[2.5rem] shadow-sm relative overflow-hidden group"
              >
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
                  <div className="md:max-w-sm">
                    <h3 className="text-2xl font-bold mb-3 text-on-surface">Proses Asesmen 4 Tahap</h3>
                    <p className="text-on-surface-variant mb-4">Dari pendaftaran hingga sertifikat diterima, prosesnya transparan dan terstandarisasi.</p>
                    <Link
                      to="/certification"
                      className="inline-flex items-center gap-2 font-bold text-primary hover:text-gold-accent transition-colors group/link"
                    >
                      Mulai Daftar <ChevronRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                  <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { step: '01', label: 'Pendaftaran & Upload Dokumen', icon: FileText },
                      { step: '02', label: 'Verifikasi & Review Berkas', icon: Eye },
                      { step: '03', label: 'Asesmen Kompetensi', icon: Database },
                      { step: '04', label: 'Sertifikat Diterbitkan', icon: Award },
                    ].map(({ step, label, icon: Icon }) => (
                      <div key={step} className="flex flex-col items-center text-center gap-2 p-4 rounded-2xl bg-surface-container-low border border-surface-container-highest hover:border-primary/30 transition-colors">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                          <span className="text-xs font-extrabold text-primary">{step}</span>
                        </div>
                        <p className="text-xs text-on-surface-variant leading-tight font-medium">{label}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="absolute right-0 bottom-0 w-64 h-64 bg-primary/5 blur-[50px] rounded-full" />
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── CTA SECTION ── */}
        <section className="relative z-10 py-24 px-6 md:px-12 overflow-hidden">
          <div className="mesh-bg rounded-3xl max-w-5xl mx-auto px-8 md:px-16 py-20 text-center relative overflow-hidden">
            {/* Decorative circles */}
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-secondary/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-white/5 rounded-full blur-3xl" />

            <div className="relative z-10">
              {/* Social proof */}
              <div className="flex items-center justify-center gap-3 mb-8">
                <div className="avatar-stack">
                  {['AK', 'BR', 'CD', 'DE', 'EF'].map((init, i) => (
                    <div key={i} className="avatar-item" style={{ background: `hsl(${200 + i * 25}, 40%, ${35 + i * 7}%)` }}>
                      {init}
                    </div>
                  ))}
                </div>
                <p className="text-white/80 text-sm font-medium">+12 bergabung bulan ini</p>
              </div>

              <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight mb-4 leading-tight">
                Siap Bergabung Bersama<br />
                <span className="text-secondary">Profesional Metrologi Indonesia?</span>
              </h2>
              <p className="text-xl text-white/70 mb-10 max-w-2xl mx-auto leading-relaxed">
                Bergabunglah dengan jaringan eksklusif praktisi kalibrasi dan tingkatkan standar kompetensi Anda bersama MMI.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  to="/register"
                  className="inline-flex px-10 py-4 bg-white text-primary font-bold rounded-xl hover:bg-secondary hover:text-white transition-all items-center gap-3 text-lg shadow-xl"
                >
                  Daftar Member Sekarang <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  to="/certification"
                  className="inline-flex px-10 py-4 bg-white/10 border border-white/20 text-white font-bold rounded-xl hover:bg-white/20 transition-all items-center gap-3 text-lg backdrop-blur-sm"
                >
                  Lihat Sertifikasi
                </Link>
              </div>

              {/* Trust indicators */}
              <div className="flex items-center justify-center gap-6 mt-10 flex-wrap">
                {['Terakreditasi BNSP', 'ISO-Compliant', 'Terpercaya Sejak 2008'].map(t => (
                  <span key={t} className="text-white/50 text-xs font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-secondary" /> {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── FOOTER ── */}
        <footer className="relative z-10 border-t border-surface-container-highest">
          <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 grid grid-cols-1 md:grid-cols-4 gap-12">
            {/* Brand */}
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <img src={mmiLogo} alt="MMI Logo" className="w-9 h-9 object-contain" />
                <span className="text-2xl font-extrabold tracking-tighter text-primary">MMI</span>
              </div>
              <p className="text-on-surface-variant text-sm leading-relaxed max-w-xs mb-6">
                Masyarakat Metrologi Indonesia — komunitas praktisi metrologi profesional Indonesia. Berdiri sejak 2008, berkomitmen pada standar kualitas tertinggi.
              </p>
              <div className="flex gap-2">
                {['Terakreditasi BNSP', 'ISO-Compliant'].map(t => (
                  <span key={t} className="trust-badge text-[10px]">{t}</span>
                ))}
              </div>
            </div>
            {/* Quick Links */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-5">Navigasi</p>
              <ul className="space-y-3">
                {[{ label: 'Tentang Kami', to: '/about' }, { label: 'Events', to: '/events' }, { label: 'Sertifikasi', to: '/certification' }, { label: 'Keanggotaan', to: '/#membership' }].map(link => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-on-surface-variant hover:text-primary transition-colors font-medium text-sm">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            {/* Auth Links */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-5">Akun</p>
              <ul className="space-y-3">
                {[{ label: 'Login', to: '/login' }, { label: 'Daftar Akun', to: '/register' }, { label: 'Pulihkan Akses', to: '/forgot-account' }].map(link => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-on-surface-variant hover:text-primary transition-colors font-medium text-sm">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-surface-container-highest">
            <div className="max-w-7xl mx-auto px-6 md:px-12 py-6 flex flex-col md:flex-row items-center justify-between gap-3">
              <p className="text-on-surface-variant text-sm font-medium">© 2026 Masyarakat Metrologi Indonesia. All rights reserved.</p>
              <p className="text-xs text-on-surface-variant/60">Designed for Indonesian Metrology Professionals</p>
            </div>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
}

