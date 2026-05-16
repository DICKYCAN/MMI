import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Award, BookOpen, Briefcase, ChevronRight, Crown, FileText, X } from 'lucide-react';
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
  return key
    .replace(/_/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export default function Certification() {
  const navigate = useNavigate();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selectedProgram, setSelectedProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<Program[]>('/api/certification/programs/')
      .then(items => setPrograms(items.filter(program => program.is_active !== false)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageTransition>
      <div className="min-h-screen bg-surface relative overflow-hidden pb-24">
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[10%] -left-[10%] w-[50%] h-[50%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob" />
          <div className="absolute top-[40%] -right-[15%] w-[60%] h-[60%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob" style={{ animationDelay: '-5s' }} />
        </div>

        <TopNav />

        <main className="relative z-10 pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto">
          <motion.header
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6"
          >
            <div>
              <h1 className="text-4xl md:text-6xl font-extrabold text-on-surface tracking-tighter mb-4">MMI Certifications</h1>
              <p className="text-lg text-on-surface-variant max-w-2xl">
                Pilih skema sertifikasi LSP-MMI dan lengkapi administrasi untuk mengikuti proses asesmen.
              </p>
            </div>
          </motion.header>

          {loading ? (
            <div className="text-center text-on-surface-variant py-20">Memuat skema...</div>
          ) : programs.length === 0 ? (
            <div className="text-center text-on-surface-variant py-20">Belum ada skema tersedia saat ini.</div>
          ) : (
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={{ visible: { transition: { staggerChildren: 0.12 } } }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {programs.map(program => (
                <motion.div
                  key={program.id}
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
                  }}
                  whileHover={{ y: -8 }}
                  onClick={() => setSelectedProgram(program)}
                  className="glass-card rounded-3xl overflow-hidden hover:border-primary/30 transition-all duration-300 group cursor-pointer flex flex-col"
                >
                  <div className="relative h-48 overflow-hidden bg-surface-container-low">
                    {program.cover_image ? (
                      <img src={program.cover_image} alt={program.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Award className="w-20 h-20 text-primary/20" />
                      </div>
                    )}
                    <div className="absolute top-4 left-4 px-3 py-1 bg-black/50 backdrop-blur-md text-white border border-white/10 rounded-full text-xs font-bold tracking-widest uppercase">
                      Sertifikasi
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <h4 className="text-xl font-bold text-on-surface mb-4 group-hover:text-primary transition-colors">{program.title}</h4>
                    <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-line line-clamp-3 break-words mb-5">
                      {program.description}
                    </p>

                    <div className="space-y-3 mb-6 flex-1">
                      <div className="flex items-center gap-3 text-on-surface-variant text-sm">
                        <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                          <BookOpen className="w-4 h-4 text-secondary" />
                        </div>
                        <span className="font-medium">Min. pendidikan {program.min_education}</span>
                      </div>
                      <div className="flex items-center gap-3 text-on-surface-variant text-sm">
                        <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                          <Briefcase className="w-4 h-4 text-secondary" />
                        </div>
                        <span className="font-medium">{program.min_experience_years} tahun pengalaman</span>
                      </div>
                    </div>

                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedProgram(program);
                      }}
                      className="w-full py-3 bg-white border border-surface-container-highest text-on-surface font-bold rounded-xl group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all duration-300 shadow-sm group-hover:shadow-lg"
                    >
                      Lihat Detail
                    </button>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </main>

        <AnimatePresence>
          {selectedProgram && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
              onClick={() => setSelectedProgram(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="bg-surface w-full max-w-2xl max-h-[85vh] rounded-3xl overflow-hidden shadow-2xl border border-surface-container-highest flex"
                onClick={event => event.stopPropagation()}
              >
                <div className="flex flex-col flex-1 overflow-hidden">
                  <div className="flex items-center justify-between p-6 pb-0 shrink-0">
                    <span className="px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full text-xs font-bold tracking-widest uppercase md:hidden">
                      Sertifikasi
                    </span>
                    <button onClick={() => setSelectedProgram(null)} className="ml-auto p-2 hover:bg-surface-container-low rounded-full transition-colors text-on-surface-variant">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 md:p-8 pt-4 flex flex-col gap-6">
                    <div>
                      <h2 className="text-2xl md:text-3xl font-extrabold text-on-surface mb-4">{selectedProgram.title}</h2>
                      <div className="flex flex-col gap-3 mb-4">
                        <div className="flex items-center gap-2 text-on-surface-variant text-sm">
                          <BookOpen className="w-4 h-4 text-secondary shrink-0" />
                          <span className="font-medium">Min. pendidikan {selectedProgram.min_education}</span>
                        </div>
                        <div className="flex items-center gap-2 text-on-surface-variant text-sm">
                          <Briefcase className="w-4 h-4 text-secondary shrink-0" />
                          <span className="font-medium">{selectedProgram.min_experience_years} tahun pengalaman</span>
                        </div>
                      </div>
                      <p className="text-on-surface-variant leading-relaxed text-sm whitespace-pre-wrap break-words">
                        {selectedProgram.description}
                      </p>
                    </div>

                    {selectedProgram.required_docs.length > 0 && (
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-2">Dokumen yang Diperlukan</p>
                        <div className="flex flex-wrap gap-2">
                          {selectedProgram.required_docs.map(doc => (
                            <span key={doc} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-surface-container-low border border-surface-container-highest rounded-full text-xs text-on-surface-variant font-medium">
                              <FileText className="w-3 h-3" /> {formatDoc(doc)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="bg-surface-container-low p-5 rounded-2xl border border-surface-container-highest flex flex-col gap-4 mt-auto">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl border border-surface-container-highest bg-surface">
                          <div className="text-xs font-bold uppercase tracking-widest text-secondary mb-1">Non-Member</div>
                          <div className="text-lg font-bold text-on-surface">
                            {selectedProgram.price?.nonMember ?? `Rp${selectedProgram.raw_nonmember_price.toLocaleString('id-ID')}`}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl border border-primary/30 bg-primary/5">
                          <div className="text-xs font-bold uppercase tracking-widest text-gold-accent mb-1 flex items-center gap-1">
                            <Crown className="w-3 h-3" /> Member
                          </div>
                          <div className="text-lg font-extrabold text-on-surface">
                            {selectedProgram.price?.member ?? `Rp${selectedProgram.raw_member_price.toLocaleString('id-ID')}`}
                          </div>
                        </div>
                      </div>

                      <button
                        className="w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 signature-gradient text-white hover:brightness-110"
                        onClick={() => {
                          const programId = selectedProgram.id;
                          setSelectedProgram(null);
                          navigate(`/certification/apply/${programId}`);
                        }}
                      >
                        Daftar Sekarang! <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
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
