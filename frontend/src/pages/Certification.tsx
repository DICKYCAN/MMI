import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award, BookOpen, Briefcase, ChevronRight, Crown, FileText, X,
  Shield, Clock, CheckCircle2, ArrowRight, Users, Star, BadgeCheck
} from 'lucide-react';
import PageTransition from '../components/PageTransition';
import TopNav from '../components/AuthTopNav';
import { apiRequest } from '../lib/api';

interface Program {
  id: string;
  title: string;
  description: string;
  cover_image: string;
  estimated_cost: number;
  price?: { member: string; nonMember: string };
  raw_member_price: number;
  raw_nonmember_price: number;
  min_education: string;
  min_experience_years: number;
  required_docs: string[];
  is_active: boolean;
}

const docLabels: Record<string, string> = {
  ktp: 'KTP / Paspor',
  ijazah: 'Ijazah Terakhir',
  foto: 'Pas Foto',
  cv: 'CV / Riwayat Hidup',
};

function formatDoc(key: string) {
  if (docLabels[key]) return docLabels[key];
  return key.replace(/_/g, ' ').split(' ').filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
}

function getPriceDisplay(program: Program, tier: 'member' | 'nonMember') {
  const amount = tier === 'member' ? program.raw_member_price : program.raw_nonmember_price;
  if (amount > 0) return program.price?.[tier] ?? `Rp${amount.toLocaleString('id-ID')}`;
  if (tier === 'nonMember' && program.estimated_cost > 0) return `Rp${program.estimated_cost.toLocaleString('id-ID')}`;
  return 'Harga belum tersedia';
}

/* ─── Difficulty label based on education requirement ─── */
function getDifficulty(minEdu: string) {
  if (['S2', 'S3'].includes(minEdu)) return { label: 'Mahir', color: 'text-red-600 bg-red-50 border-red-200' };
  if (['D4', 'S1'].includes(minEdu)) return { label: 'Menengah', color: 'text-amber-700 bg-amber-50 border-amber-200' };
  return { label: 'Pemula', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
}

/* ─── Accent color by index ─── */
const ACCENT_COLORS = [
  'border-l-primary',
  'border-l-gold-accent',
  'border-l-secondary',
  'border-l-primary',
];

export default function Certification() {
  const navigate = useNavigate();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selectedProgram, setSelectedProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'persyaratan' | 'proses'>('overview');

  useEffect(() => {
    apiRequest<Program[]>('/api/certification/programs/')
      .then(items => setPrograms(items.filter(p => p.is_active !== false)))
      .finally(() => setLoading(false));
  }, []);

  const processSteps = [
    { step: '01', title: 'Daftar & Upload Dokumen', desc: 'Isi formulir APL-01 dan unggah semua dokumen persyaratan.', icon: FileText },
    { step: '02', title: 'Verifikasi Berkas', desc: 'Tim LSP-MMI memverifikasi kelengkapan dan keabsahan dokumen.', icon: Shield },
    { step: '03', title: 'Asesmen Kompetensi', desc: 'Proses asesmen oleh asesor bersertifikat BNSP.', icon: Users },
    { step: '04', title: 'Sertifikat Diterbitkan', desc: 'Sertifikat resmi diterbitkan dan berlaku secara nasional.', icon: Award },
  ];

  return (
    <PageTransition>
      <div className="min-h-screen bg-surface relative overflow-hidden pb-24">
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[10%] -left-[10%] w-[50%] h-[50%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob" />
          <div className="absolute top-[40%] -right-[15%] w-[60%] h-[60%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob" style={{ animationDelay: '-5s' }} />
        </div>

        <TopNav />

        <main className="relative z-10 pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto">
          {/* ── HEADER ── */}
          <motion.header
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-14"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
              <div>
                <p className="eyebrow mb-4">LSP-MMI</p>
                <h1 className="text-4xl md:text-6xl font-extrabold text-on-surface tracking-tighter mb-4">
                  Program Sertifikasi
                </h1>
                <p className="text-lg text-on-surface-variant max-w-2xl">
                  Pilih skema sertifikasi dan lengkapi administrasi untuk mengikuti proses asesmen kompetensi bersertifikat BNSP.
                </p>
              </div>

              {/* Trust badges */}
              <div className="flex flex-col gap-3 shrink-0">
                <div className="flex items-center gap-3 p-3 bg-surface-container-low border border-surface-container-highest rounded-2xl">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <BadgeCheck className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-primary uppercase tracking-wider">Terakreditasi BNSP</p>
                    <p className="text-xs text-on-surface-variant">Badan Nasional Sertifikasi Profesi</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-surface-container-low border border-surface-container-highest rounded-2xl">
                  <div className="w-10 h-10 rounded-xl bg-gold-accent/10 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5 text-gold-accent" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gold-accent uppercase tracking-wider">ISO-Compliant</p>
                    <p className="text-xs text-on-surface-variant">Standar internasional metrologi</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Program count */}
            {programs.length > 0 && (
              <div className="mt-8 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <p className="text-sm text-on-surface-variant font-medium">
                  <strong className="text-on-surface">{programs.length}</strong> Program Sertifikasi Tersedia
                </p>
              </div>
            )}
          </motion.header>

          {/* ── PROGRAM LIST ── */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="credential-card overflow-hidden animate-pulse">
                  <div className="h-48 skeleton" />
                  <div className="p-6 space-y-3">
                    <div className="h-5 skeleton w-3/4" />
                    <div className="h-4 skeleton w-full" />
                    <div className="h-10 skeleton w-full rounded-xl mt-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : programs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-28 gap-4 text-center">
              <div className="w-24 h-24 rounded-3xl bg-surface-container-highest flex items-center justify-center mb-2">
                <Award className="w-12 h-12 text-on-surface-variant/40" />
              </div>
              <p className="text-xl font-bold text-on-surface">Belum Ada Skema Sertifikasi</p>
              <p className="text-on-surface-variant max-w-sm">Program sertifikasi MMI akan segera tersedia. Pantau terus halaman ini untuk informasi terbaru.</p>
            </div>
          ) : (
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {programs.map((program, idx) => {
                const difficulty = getDifficulty(program.min_education);
                const accentClass = ACCENT_COLORS[idx % ACCENT_COLORS.length];
                const savings = program.raw_nonmember_price > 0 && program.raw_member_price > 0
                  ? Math.round(((program.raw_nonmember_price - program.raw_member_price) / program.raw_nonmember_price) * 100)
                  : 0;

                return (
                  <motion.div
                    key={program.id}
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
                    }}
                    onClick={() => { setSelectedProgram(program); setActiveTab('overview'); }}
                    className={`credential-card ${accentClass} overflow-hidden cursor-pointer flex flex-col group hover:shadow-xl`}
                  >
                    {/* Cover image */}
                    <div className="relative h-44 overflow-hidden bg-surface-container-low">
                      {program.cover_image ? (
                        <img
                          src={program.cover_image}
                          alt={program.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/5">
                          <Award className="w-20 h-20 text-primary/20" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />

                      {/* Difficulty badge */}
                      <div className={`absolute top-4 right-4 px-2.5 py-1 rounded-full text-xs font-bold border ${difficulty.color}`}>
                        {difficulty.label}
                      </div>

                      {/* Active badge */}
                      <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1 bg-black/50 backdrop-blur-md text-white border border-white/10 rounded-full text-xs font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                        Aktif
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-6 flex-1 flex flex-col">
                      {/* Category eyebrow */}
                      <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-2">Sertifikasi LSP-MMI</p>

                      {/* Title */}
                      <h4 className="text-lg font-bold text-on-surface mb-3 group-hover:text-primary transition-colors leading-snug line-clamp-2">
                        {program.title}
                      </h4>

                      {/* Description */}
                      <p className="text-sm text-on-surface-variant leading-relaxed line-clamp-2 mb-5">{program.description}</p>

                      {/* Requirements chips */}
                      <div className="flex flex-wrap gap-2 mb-5">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container border border-surface-container-highest rounded-full text-xs text-on-surface-variant font-medium">
                          <BookOpen className="w-3 h-3" /> Min. {program.min_education}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container border border-surface-container-highest rounded-full text-xs text-on-surface-variant font-medium">
                          <Briefcase className="w-3 h-3" /> {program.min_experience_years}+ tahun
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container border border-surface-container-highest rounded-full text-xs text-on-surface-variant font-medium">
                          <Clock className="w-3 h-3" /> ~3 bulan
                        </span>
                      </div>

                      {/* Pricing footer */}
                      <div className="mt-auto">
                        <div className="flex items-center justify-between mb-4 pb-4 border-t border-surface-container-highest pt-4">
                          <div>
                            <p className="text-xs text-on-surface-variant mb-0.5">Non-Member</p>
                            <p className="text-sm font-bold text-on-surface">{getPriceDisplay(program, 'nonMember')}</p>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-1 justify-end">
                              <Crown className="w-3 h-3 text-gold-accent" />
                              <p className="text-xs text-gold-accent font-bold mb-0.5">Member</p>
                              {savings > 0 && (
                                <span className="savings-badge ml-1">-{savings}%</span>
                              )}
                            </div>
                            <p className="text-sm font-extrabold text-on-surface">{getPriceDisplay(program, 'member')}</p>
                          </div>
                        </div>

                        <button
                          onClick={e => { e.stopPropagation(); setSelectedProgram(program); setActiveTab('overview'); }}
                          className="w-full py-3 bg-surface border border-surface-container-highest text-on-surface font-bold rounded-xl group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all duration-300 text-sm flex items-center justify-center gap-2"
                        >
                          Lihat Detail <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </main>

        {/* ── PROGRAM DETAIL MODAL ── */}
        <AnimatePresence>
          {selectedProgram && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
              onClick={() => setSelectedProgram(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 24 }}
                transition={{ type: 'spring', damping: 26, stiffness: 300 }}
                className="bg-surface w-full max-w-4xl max-h-[92vh] rounded-3xl overflow-hidden shadow-2xl border border-surface-container-highest flex flex-col md:flex-row"
                onClick={e => e.stopPropagation()}
              >
                {/* Left column: Full size cover image — self-stretch fills full modal height */}
                <div className="w-full md:w-[42%] self-stretch bg-surface-container-low shrink-0 border-b md:border-b-0 md:border-r border-surface-container-highest relative flex flex-col" style={{ minHeight: '260px' }}>
                  {selectedProgram.cover_image ? (
                    <>
                      {/* Absolute-fill so image is never cropped and always fills the panel */}
                      <div className="absolute inset-0 flex items-center justify-center p-3">
                        <img 
                          src={selectedProgram.cover_image} 
                          alt={selectedProgram.title} 
                          className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl" 
                          style={{ display: 'block' }}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-secondary/5 flex items-center justify-center">
                      <Award className="w-24 h-24 text-primary/20" />
                    </div>
                  )}
                  {/* Category overlay */}
                  <div className="absolute top-4 left-4 z-10">
                    <span className="px-3 py-1 bg-black/55 backdrop-blur-md text-white border border-white/20 rounded-full text-xs font-bold uppercase tracking-widest shadow">
                      LSP-MMI
                    </span>
                  </div>
                </div>

                {/* Right column: Details, Tabs, Content */}
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Header Row */}
                  <div className="p-6 pb-4 border-b border-surface-container-highest flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="text-xs font-bold uppercase tracking-widest text-secondary">Sertifikasi LSP-MMI</span>
                        {(() => {
                          const d = getDifficulty(selectedProgram.min_education);
                          return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${d.color}`}>{d.label}</span>;
                        })()}
                      </div>
                      <h2 className="text-xl md:text-2xl font-extrabold text-on-surface leading-tight">{selectedProgram.title}</h2>
                    </div>
                    <button
                      onClick={() => setSelectedProgram(null)}
                      className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Tab bar */}
                  <div className="flex border-b border-surface-container-highest shrink-0 px-6">
                    {([
                      { key: 'overview', label: 'Overview' },
                      { key: 'persyaratan', label: 'Persyaratan' },
                      { key: 'proses', label: 'Proses' },
                    ] as { key: typeof activeTab; label: string }[]).map(tab => (
                      <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        className={`flex-1 py-3 text-sm font-bold transition-colors ${
                          activeTab === tab.key
                            ? 'text-primary border-b-2 border-primary'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Scrollable content */}
                  <div className="flex-1 overflow-y-auto">
                  {/* OVERVIEW TAB */}
                  {activeTab === 'overview' && (
                    <div className="p-6 md:p-8 space-y-6 slide-in-right">
                      {/* Quick stats grid */}
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: 'Pendidikan', value: `Min. ${selectedProgram.min_education}`, icon: BookOpen },
                          { label: 'Pengalaman', value: `${selectedProgram.min_experience_years}+ tahun`, icon: Briefcase },
                          { label: 'Durasi', value: '~3 bulan', icon: Clock },
                        ].map(({ label, value, icon: Icon }) => (
                          <div key={label} className="flex flex-col items-center text-center gap-1.5 p-3 bg-surface-container-low rounded-xl border border-surface-container-highest">
                            <Icon className="w-4 h-4 text-secondary" />
                            <p className="text-xs text-on-surface-variant font-medium">{label}</p>
                            <p className="text-xs font-extrabold text-on-surface leading-tight">{value}</p>
                          </div>
                        ))}
                      </div>

                      {/* Description */}
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-2">Deskripsi Program</p>
                        <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-wrap break-words">{selectedProgram.description}</p>
                      </div>

                      {/* Pricing */}
                      <div className="bg-surface-container-low p-5 rounded-2xl border border-surface-container-highest space-y-4">
                        <p className="text-xs font-bold uppercase tracking-widest text-secondary">Biaya Sertifikasi</p>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-4 rounded-xl border-2 border-surface-container-highest bg-surface text-center">
                            <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Non-Member</p>
                            <p className="text-xl font-extrabold text-on-surface">{getPriceDisplay(selectedProgram, 'nonMember')}</p>
                          </div>
                          <div className="p-4 rounded-xl border-2 border-primary/25 bg-primary/5 text-center relative overflow-hidden">
                            {(() => {
                              const savings = selectedProgram.raw_nonmember_price > 0 && selectedProgram.raw_member_price > 0
                                ? Math.round(((selectedProgram.raw_nonmember_price - selectedProgram.raw_member_price) / selectedProgram.raw_nonmember_price) * 100)
                                : 0;
                              return savings > 0 ? (
                                <div className="absolute top-0 right-0 bg-gold-accent text-white text-[9px] font-extrabold px-2 py-0.5 rounded-bl-lg">Hemat {savings}%</div>
                              ) : null;
                            })()}
                            <div className="flex items-center justify-center gap-1 mb-2">
                              <Crown className="w-3 h-3 text-gold-accent" />
                              <p className="text-xs font-bold uppercase tracking-widest text-gold-accent">Member</p>
                            </div>
                            <p className="text-xl font-extrabold text-on-surface">{getPriceDisplay(selectedProgram, 'member')}</p>
                          </div>
                        </div>

                        <button
                          className="w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 signature-gradient text-white hover:brightness-110 text-base"
                          onClick={() => {
                            const programId = selectedProgram.id;
                            setSelectedProgram(null);
                            navigate(`/certification/apply/${programId}`);
                          }}
                        >
                          Daftar Sekarang <ArrowRight className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* PERSYARATAN TAB */}
                  {activeTab === 'persyaratan' && (
                    <div className="p-6 md:p-8 space-y-6 slide-in-right">
                      {/* Eligibility checklist */}
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-4">Persyaratan Kelayakan</p>
                        <div className="space-y-3">
                          {[
                            { label: `Pendidikan minimal ${selectedProgram.min_education}`, met: true },
                            { label: `Pengalaman kerja minimal ${selectedProgram.min_experience_years} tahun`, met: true },
                            { label: 'Membayar biaya pendaftaran sertifikasi', met: true },
                          ].map(({ label, met }, i) => (
                            <div key={i} className="flex items-center gap-3 p-3.5 rounded-xl bg-surface-container-low border border-surface-container-highest">
                              <CheckCircle2 className={`w-5 h-5 shrink-0 ${met ? 'text-emerald-600' : 'text-on-surface-variant/40'}`} />
                              <span className="text-sm text-on-surface font-medium">{label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Required docs */}
                      {selectedProgram.required_docs.length > 0 && (
                        <div>
                          <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-4">Dokumen yang Diperlukan</p>
                          <div className="space-y-2">
                            {selectedProgram.required_docs.map(doc => (
                              <div key={doc} className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low border border-surface-container-highest">
                                <FileText className="w-4 h-4 text-primary shrink-0" />
                                <span className="text-sm text-on-surface font-medium">{formatDoc(doc)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <button
                        className="w-full py-4 rounded-xl font-bold signature-gradient text-white hover:brightness-110 transition-all flex items-center justify-center gap-2"
                        onClick={() => { const id = selectedProgram.id; setSelectedProgram(null); navigate(`/certification/apply/${id}`); }}
                      >
                        Mulai Pendaftaran <ArrowRight className="w-5 h-5" />
                      </button>
                    </div>
                  )}

                  {/* PROSES TAB */}
                  {activeTab === 'proses' && (
                    <div className="p-6 md:p-8 slide-in-right">
                      <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-6">Alur Proses Sertifikasi</p>
                      <div className="space-y-0">
                        {processSteps.map(({ step, title, desc, icon: Icon }, i) => (
                          <div key={step} className="flex gap-4">
                            {/* Timeline line */}
                            <div className="flex flex-col items-center">
                              <div className="w-10 h-10 rounded-xl bg-primary/10 border-2 border-primary/20 flex items-center justify-center shrink-0">
                                <span className="text-xs font-extrabold text-primary">{step}</span>
                              </div>
                              {i < processSteps.length - 1 && (
                                <div className="w-0.5 flex-1 bg-surface-container-highest my-1" />
                              )}
                            </div>
                            {/* Content */}
                            <div className="pb-6 flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <Icon className="w-4 h-4 text-secondary" />
                                <h4 className="font-bold text-on-surface text-sm">{title}</h4>
                              </div>
                              <p className="text-xs text-on-surface-variant leading-relaxed">{desc}</p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 p-4 bg-primary/5 rounded-2xl border border-primary/15">
                        <div className="flex items-start gap-3">
                          <Star className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <p className="text-xs text-on-surface-variant leading-relaxed">
                            Sertifikat yang diterbitkan LSP-MMI diakui secara nasional dan sesuai standar BNSP serta ISO/IEC 17024.
                          </p>
                        </div>
                      </div>

                      <button
                        className="w-full mt-5 py-4 rounded-xl font-bold signature-gradient text-white hover:brightness-110 transition-all flex items-center justify-center gap-2"
                        onClick={() => { const id = selectedProgram.id; setSelectedProgram(null); navigate(`/certification/apply/${id}`); }}
                      >
                        Daftar Sekarang <ArrowRight className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}
