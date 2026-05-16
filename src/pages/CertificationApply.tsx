import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ChevronLeft, ChevronRight, CheckCircle, Upload,
  Plus, Trash2, Loader2, Award, User, FileText, ClipboardList, AlertTriangle, X, Wallet
} from 'lucide-react';
import PageTransition from '../components/PageTransition';
import TopNav from '../components/AuthTopNav';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface Program {
  id: string;
  title: string;
  description: string;
  cover_image: string;
  min_education: string;
  min_experience_years: number;
  required_docs: string[];
  assessment_methods: string[];
  estimated_cost: number;
  price?: { member: string; nonMember: string };
  raw_member_price: number;
  raw_nonmember_price: number;
}

interface RegistrationResponse {
  id: string;
  message: string;
  payment_status: string;
}

interface RegistrationDetail {
  id: string;
  nama_lengkap?: string;
  nik?: string;
  jenis_kelamin?: string;
  tempat_lahir?: string;
  tanggal_lahir?: string | null;
  kebangsaan?: string;
  nomor_hp?: string;
  alamat?: string;
  pendidikan_terakhir?: string;
  perusahaan?: string;
  alamat_perusahaan?: string;
  telepon_perusahaan?: string;
  email_perusahaan?: string;
  jabatan?: string;
  riwayat_pelatihan?: Array<{ nama?: string; penyelenggara?: string; tahun?: string }>;
  riwayat_kerja?: Array<{ perusahaan?: string; jabatan?: string; tahun_mulai?: string; tahun_selesai?: string }>;
  docs?: Record<string, string | null>;
}

const KNOWN_DOC_LABELS: Record<string, string> = {
  ktp: 'KTP / Paspor',
  ijazah: 'Ijazah Pendidikan Terakhir',
  foto: 'Pas Foto Terbaru',
  cv: 'CV / Daftar Riwayat Hidup',
};

function formatDocLabel(key: string): string {
  if (KNOWN_DOC_LABELS[key]) return KNOWN_DOC_LABELS[key];
  return key
    .replace(/_/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

const EDUCATION_OPTIONS = ['SMA/SMK', 'D3', 'D4', 'S1', 'S2', 'S3'];
const KEBANGSAAN_OPTIONS = ['Warga Negara Indonesia (WNI)', 'Warga Negara Asing (WNA)'];
const STEPS = ['Pilih Program', 'Data Diri', 'Riwayat & Pekerjaan', 'Dokumen', 'Tinjauan'];

function getEducationIndex(value?: string): number {
  return EDUCATION_OPTIONS.indexOf(String(value || ''));
}

function getAllowedEducationOptions(minEducation?: string): string[] {
  const minIndex = getEducationIndex(minEducation);
  return minIndex >= 0 ? EDUCATION_OPTIONS.slice(minIndex) : EDUCATION_OPTIONS;
}

function meetsMinEducation(value?: string, minEducation?: string): boolean {
  const minIndex = getEducationIndex(minEducation);
  if (minIndex < 0) return true;
  return getEducationIndex(value) >= minIndex;
}

type CertificationPaymentTier = 'member' | 'non-member';

const DEFAULT_CERTIFICATION_PAYMENT_TIER: CertificationPaymentTier = 'non-member';

function getPositiveAmount(value?: number | null): number | null {
  const amount = Number(value || 0);
  return amount > 0 ? amount : null;
}

function formatRupiah(value: number): string {
  return `Rp${Math.round(value).toLocaleString('id-ID')}`;
}

function getCertificationPaymentQuote(
  program: Program | null,
  tier: CertificationPaymentTier = DEFAULT_CERTIFICATION_PAYMENT_TIER,
) {
  const memberAmount = getPositiveAmount(program?.raw_member_price);
  const nonMemberAmount = getPositiveAmount(program?.raw_nonmember_price);
  const generalAmount = getPositiveAmount(program?.estimated_cost);
  const amount = tier === 'member'
    ? memberAmount ?? nonMemberAmount ?? generalAmount
    : nonMemberAmount ?? generalAmount;

  return {
    tier,
    label: 'TOTAL PEMBAYARAN',
    amount,
    displayAmount: amount ? formatRupiah(amount) : 'Harga belum tersedia',
  };
}

function getProgramPriceDisplay(program: Program, tier: 'member' | 'nonMember') {
  const amount = tier === 'member' ? program.raw_member_price : program.raw_nonmember_price;
  if (amount > 0) return program.price?.[tier] ?? formatRupiah(amount);
  if (tier === 'nonMember' && program.estimated_cost > 0) return formatRupiah(program.estimated_cost);
  return 'Harga belum tersedia';
}

const inputClass = 'w-full px-4 py-2.5 bg-surface-container-low border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary transition-colors';
const labelClass = 'block text-sm font-semibold text-on-surface mb-1.5';
const selectClass = inputClass + ' appearance-none cursor-pointer';

export default function CertificationApply() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const searchParams = new URLSearchParams(window.location.search);
  const mode = searchParams.get('mode');
  const revisionId = searchParams.get('id');

  const [program, setProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(id ? 1 : 0);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const [dataDiri, setDataDiri] = useState({
    nama_lengkap: user?.fullName || '',
    nik: '',
    jenis_kelamin: '',
    tempat_lahir: '',
    tanggal_lahir: '',
    kebangsaan: 'Warga Negara Indonesia (WNI)',
    nomor_hp: user?.phoneNumber || '',
    alamat: user?.address || '',
    pendidikan_terakhir: 'S1',
    perusahaan: '',
    alamat_perusahaan: '',
    telepon_perusahaan: '',
    email_perusahaan: '',
    jabatan: '',
  });

  const [pelatihan, setPelatihan] = useState([{ nama: '', penyelenggara: '', tahun: '' }]);
  const [pengalamanKerja, setPengalamanKerja] = useState([{ perusahaan: '', jabatan: '', tahun_mulai: '', tahun_selesai: '' }]);
  const [docs, setDocs] = useState<Record<string, File | null>>({});
  const [existingDocs, setExistingDocs] = useState<Record<string, string | null>>({});
  const [removedDocs, setRemovedDocs] = useState<string[]>([]);
  const requiredDocs = program?.required_docs?.length ? program.required_docs : ['ktp', 'ijazah', 'foto', 'cv'];
  const allowedEducationOptions = getAllowedEducationOptions(program?.min_education);
  const paymentQuote = getCertificationPaymentQuote(program);

  useEffect(() => {
    if (id) {
      apiRequest<Program>(`/api/certification/programs/${id}/`)
        .then(setProgram)
        .catch(() => navigate('/certification'))
        .finally(() => setLoading(false));
      
      setStep(1);
    } else {
      setLoading(false);
    }
  }, [id, navigate, mode]);

  useEffect(() => {
    if (!program?.min_education) return;
    setDataDiri(prev => {
      if (meetsMinEducation(prev.pendidikan_terakhir, program.min_education)) return prev;
      const [minimumOption] = getAllowedEducationOptions(program.min_education);
      return { ...prev, pendidikan_terakhir: minimumOption || prev.pendidikan_terakhir };
    });
  }, [program]);

  useEffect(() => {
    if (mode !== 'revise' || !revisionId) return;

    apiRequest<RegistrationDetail[]>('/api/certification/my/')
      .then(items => {
        const current = items.find(item => item.id === revisionId);
        if (!current) return;

        setDataDiri(prev => ({
          ...prev,
          nama_lengkap: current.nama_lengkap || prev.nama_lengkap,
          nik: current.nik || '',
          jenis_kelamin: current.jenis_kelamin || '',
          tempat_lahir: current.tempat_lahir || '',
          tanggal_lahir: current.tanggal_lahir || '',
          kebangsaan: current.kebangsaan || 'Warga Negara Indonesia (WNI)',
          nomor_hp: current.nomor_hp || '',
          alamat: current.alamat || '',
          pendidikan_terakhir: current.pendidikan_terakhir || prev.pendidikan_terakhir,
          perusahaan: current.perusahaan || '',
          alamat_perusahaan: current.alamat_perusahaan || '',
          telepon_perusahaan: current.telepon_perusahaan || '',
          email_perusahaan: current.email_perusahaan || '',
          jabatan: current.jabatan || '',
        }));

        setPelatihan(current.riwayat_pelatihan?.length
          ? current.riwayat_pelatihan.map(item => ({
              nama: item.nama || '',
              penyelenggara: item.penyelenggara || '',
              tahun: item.tahun || '',
            }))
          : [{ nama: '', penyelenggara: '', tahun: '' }]
        );

        setPengalamanKerja(current.riwayat_kerja?.length
          ? current.riwayat_kerja.map(item => ({
              perusahaan: item.perusahaan || '',
              jabatan: item.jabatan || '',
              tahun_mulai: item.tahun_mulai || '',
              tahun_selesai: item.tahun_selesai || '',
            }))
          : [{ perusahaan: '', jabatan: '', tahun_mulai: '', tahun_selesai: '' }]
        );
        setExistingDocs(current.docs || {});
        setRemovedDocs([]);
      })
      .catch(() => undefined);
  }, [mode, revisionId]);

  const showMissingFields = (fields: string[]) => {
    setError(`Mohon lengkapi data berikut: ${fields.join(', ')}.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const removeExistingDoc = (docKey: string) => {
    setExistingDocs(prev => ({ ...prev, [docKey]: null }));
    setRemovedDocs(prev => prev.includes(docKey) ? prev : [...prev, docKey]);
    setDocs(prev => ({ ...prev, [`doc_${docKey}`]: null }));
  };

  const setDocFile = (docKey: string, file: File | null) => {
    setDocs(prev => ({ ...prev, [`doc_${docKey}`]: file }));
    if (file) {
      setRemovedDocs(prev => prev.filter(key => key !== docKey));
    }
  };

  const missingFieldsForStep = (stepToValidate: number) => {
    const missing: string[] = [];

    if (stepToValidate === 1) {
      [
        ['Nama Lengkap', dataDiri.nama_lengkap],
        ['Nomor KTP / Paspor', dataDiri.nik],
        ['Jenis Kelamin', dataDiri.jenis_kelamin],
        ['Tempat Lahir', dataDiri.tempat_lahir],
        ['Tanggal Lahir', dataDiri.tanggal_lahir],
        ['Kebangsaan', dataDiri.kebangsaan],
        ['Nomor HP / WhatsApp', dataDiri.nomor_hp],
        ['Alamat', dataDiri.alamat],
        ['Pendidikan Terakhir', dataDiri.pendidikan_terakhir],
      ].forEach(([label, value]) => {
        if (!String(value ?? '').trim()) missing.push(label);
      });

      if (
        program?.min_education &&
        dataDiri.pendidikan_terakhir &&
        !meetsMinEducation(dataDiri.pendidikan_terakhir, program.min_education)
      ) {
        missing.push(`Pendidikan Terakhir minimal ${program.min_education}`);
      }
    }

    if (stepToValidate === 2) {
      [
        ['Nama Perusahaan', dataDiri.perusahaan],
        ['Alamat Perusahaan', dataDiri.alamat_perusahaan],
        ['Jabatan', dataDiri.jabatan],
      ].forEach(([label, value]) => {
        if (!String(value ?? '').trim()) missing.push(label);
      });
    }

    if (stepToValidate === 3 && mode !== 'revise') {
      requiredDocs.forEach(docKey => {
        if (!docs[`doc_${docKey}`]) {
          missing.push(formatDocLabel(docKey));
        }
      });
    }

    return missing;
  };

  const validateStep = (stepToValidate: number) => {
    const missing = missingFieldsForStep(stepToValidate);
    if (missing.length > 0) {
      showMissingFields(missing);
      return false;
    }
    setError('');
    return true;
  };

  const validateAllRequiredFields = () => {
    const missing = [1, 2, 3].flatMap(missingFieldsForStep);
    if (missing.length > 0) {
      showMissingFields(missing);
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateAllRequiredFields()) return;
    const confirmed = window.confirm('Apakah Anda yakin ingin mengirim pendaftaran ini? Pastikan semua data dan dokumen sudah benar.');
    if (!confirmed) return;
    setSubmitting(true);
    setError('');
    try {
      if (mode === 'revise' && revisionId) {
        const fd = new FormData();
        Object.entries(dataDiri).forEach(([k, v]) => fd.append(k, v));
        fd.append('riwayat_pelatihan', JSON.stringify(pelatihan.filter(p => p.nama.trim())));
        fd.append('riwayat_kerja', JSON.stringify(pengalamanKerja.filter(p => p.perusahaan.trim())));
        fd.append('remove_docs', JSON.stringify(removedDocs));
        Object.entries(docs).forEach(([k, f]) => { if (f) fd.append(k, f); });
        await apiRequest(`/api/certification/revisi/${revisionId}/`, { method: 'POST', body: fd });
        setSuccess(true);
      } else {
        const fd = new FormData();
        fd.append('program_id', id!);
        Object.entries(dataDiri).forEach(([k, v]) => fd.append(k, v));
        fd.append('riwayat_pelatihan', JSON.stringify(pelatihan.filter(p => p.nama.trim())));
        fd.append('riwayat_kerja', JSON.stringify(pengalamanKerja.filter(p => p.perusahaan.trim())));
        Object.entries(docs).forEach(([k, f]) => { if (f) fd.append(k, f); });
        const response = await apiRequest<RegistrationResponse>('/api/certification/daftar/', { method: 'POST', body: fd });
        navigate(`/payment/certification/${response.id}`);
      }
    } catch (e: any) {
      setError(e.message || 'Terjadi kesalahan. Silakan coba kembali.');
    } finally {
      setSubmitting(false);
    }
  };

  const dd = (field: string, val: string) => setDataDiri(prev => ({ ...prev, [field]: val }));

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (success) return (
    <PageTransition>
      <div className="min-h-screen bg-surface flex items-center justify-center px-6">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md">
          <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6 border border-green-200">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-on-surface mb-3">
            {mode === 'revise' ? 'Revisi Terkirim' : 'Pendaftaran Terkirim'}
          </h2>
          <p className="text-on-surface-variant mb-2 leading-relaxed">
            {mode === 'revise'
              ? 'Dokumen revisi Anda telah diterima dan akan diverifikasi oleh tim LSP-MMI.'
              : 'Berkas pendaftaran Anda telah diterima dan akan diverifikasi oleh tim LSP-MMI.'}
          </p>
          <p className="text-sm text-on-surface-variant mb-8">
            Pantau status pendaftaran melalui dasbor sertifikasi Anda.
          </p>
          <Link to="/dashboard"
            className="inline-flex items-center gap-2 px-8 py-3 signature-gradient text-white font-semibold rounded-xl hover:brightness-110 transition-all">
            Pantau Status <ChevronRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    </PageTransition>
  );

  return (
    <PageTransition>
      <div className="min-h-screen bg-surface pb-24 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[10%] -left-[10%] w-[40%] h-[40%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob" />
        </div>
        <TopNav />

        <div className="relative z-10 pt-28 px-4 md:px-8 max-w-3xl mx-auto">
          <Link to="/certification"
            className="inline-flex items-center gap-2 text-on-surface-variant hover:text-primary font-semibold text-sm mb-6 group transition-colors">
            <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Kembali ke Program Sertifikasi
          </Link>

          {program && (
            <div className="mb-6 p-4 bg-surface-container-low border border-surface-container-highest rounded-2xl flex items-center gap-4">
              {program.cover_image
                ? <img src={program.cover_image} className="w-14 h-14 rounded-xl object-cover shrink-0" alt="" />
                : <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Award className="w-7 h-7 text-primary/40" />
                  </div>
              }
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-primary uppercase tracking-widest mb-0.5">Application Form APL-01</p>
                <h2 className="font-bold text-on-surface text-lg">{program.title}</h2>
                {(program.raw_member_price > 0 || program.raw_nonmember_price > 0 || program.estimated_cost > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 items-stretch">
                    <div className="min-h-[54px] rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 flex flex-col justify-center">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-primary/70 mb-1">Member</p>
                      <p className="text-sm font-extrabold text-on-surface leading-tight">{getProgramPriceDisplay(program, 'member')}</p>
                    </div>
                    <div className="min-h-[54px] rounded-xl border border-secondary/30 bg-secondary/10 px-3 py-2 flex flex-col justify-center">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-secondary mb-1">Non-member</p>
                      <p className="text-sm font-extrabold text-on-surface leading-tight">{getProgramPriceDisplay(program, 'nonMember')}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center mb-8 overflow-x-auto pb-2 gap-0">
            {STEPS.map((s, i) => (
              <div key={i} className="flex items-center shrink-0">
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                    i < step ? 'bg-primary border-primary text-white' :
                    i === step ? 'bg-white border-primary text-primary' :
                    'bg-surface-container-low border-surface-container-highest text-on-surface-variant'
                  }`}>
                    {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
                  </div>
                  <span className="text-xs mt-1 text-on-surface-variant whitespace-nowrap">{s}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`w-6 md:w-12 h-0.5 mx-1 mb-4 shrink-0 ${i < step ? 'bg-primary' : 'bg-surface-container-highest'}`} />
                )}
              </div>
            ))}
          </div>

          <div className="bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-10 shadow-sm">
            {mode === 'revise' && (
              <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-xl text-orange-700 text-sm font-medium flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold mb-1">Revisi Dokumen</p>
                  <p className="text-xs text-orange-700/80">Silakan perbaiki data atau unggah ulang dokumen sesuai catatan admin.</p>
                </div>
              </div>
            )}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-medium">
                {error}
              </div>
            )}

            {step === 0 && (
              <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                <h3 className="text-lg font-bold text-on-surface mb-2">Pilih Program Sertifikasi</h3>
                <p className="text-sm text-on-surface-variant mb-6">Silakan pilih program yang tersedia di halaman sertifikasi.</p>
                <Link to="/certification"
                  className="inline-flex items-center gap-2 px-6 py-3 signature-gradient text-white font-semibold rounded-xl hover:brightness-110 transition-all">
                  Lihat Program <ChevronRight className="w-4 h-4" />
                </Link>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-surface-container-highest">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold text-on-surface">Data Diri</h3>
                    <p className="text-xs text-on-surface-variant">Isi sesuai KTP / Paspor yang berlaku</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className={labelClass}>Nama Lengkap <span className="text-red-500">*</span></label>
                    <input className={inputClass} placeholder="Sesuai KTP / Paspor"
                      value={dataDiri.nama_lengkap} onChange={e => dd('nama_lengkap', e.target.value)} />
                  </div>
                  <div>
                    <label className={labelClass}>Nomor KTP / Paspor <span className="text-red-500">*</span></label>
                    <input className={inputClass} placeholder="Nomor identitas"
                      value={dataDiri.nik} onChange={e => dd('nik', e.target.value)} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Jenis Kelamin <span className="text-red-500">*</span></label>
                      <select className={selectClass} value={dataDiri.jenis_kelamin} onChange={e => dd('jenis_kelamin', e.target.value)}>
                        <option value="">Pilih</option>
                        <option>Laki-laki</option>
                        <option>Perempuan</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Kebangsaan <span className="text-red-500">*</span></label>
                      <select className={selectClass} value={dataDiri.kebangsaan} onChange={e => dd('kebangsaan', e.target.value)}>
                        {KEBANGSAAN_OPTIONS.map(k => <option key={k}>{k}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Tempat Lahir <span className="text-red-500">*</span></label>
                      <input className={inputClass} placeholder="Kota kelahiran"
                        value={dataDiri.tempat_lahir} onChange={e => dd('tempat_lahir', e.target.value)} />
                    </div>
                    <div>
                      <label className={labelClass}>Tanggal Lahir <span className="text-red-500">*</span></label>
                      <input type="date" className={inputClass}
                        value={dataDiri.tanggal_lahir} onChange={e => dd('tanggal_lahir', e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Nomor HP / WhatsApp <span className="text-red-500">*</span></label>
                    <input className={inputClass} placeholder="08xxxxxxxxxx"
                      value={dataDiri.nomor_hp} onChange={e => dd('nomor_hp', e.target.value)} />
                  </div>
                  <div>
                    <label className={labelClass}>Alamat <span className="text-red-500">*</span></label>
                    <textarea rows={2} className={inputClass + ' resize-none'} placeholder="Sesuai KTP / Paspor"
                      value={dataDiri.alamat} onChange={e => dd('alamat', e.target.value)} />
                  </div>
                  <div>
                    <label className={labelClass}>Pendidikan Terakhir <span className="text-red-500">*</span></label>
                    <select className={selectClass} value={dataDiri.pendidikan_terakhir} onChange={e => dd('pendidikan_terakhir', e.target.value)}>
                      {allowedEducationOptions.map(o => <option key={o}>{o}</option>)}
                    </select>
                    {program?.min_education && (
                      <p className="text-xs text-on-surface-variant mt-1">Minimal pendidikan untuk skema ini: {program.min_education}</p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                <div>
                  <div className="flex items-center gap-3 mb-4 pb-3 border-b border-surface-container-highest">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                      <ClipboardList className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-on-surface">Pekerjaan</h3>
                      <p className="text-xs text-on-surface-variant">Data perusahaan tempat Anda bekerja saat ini</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className={labelClass}>Nama Perusahaan <span className="text-red-500">*</span></label>
                      <input className={inputClass} placeholder="PT / CV / Instansi"
                        value={dataDiri.perusahaan} onChange={e => dd('perusahaan', e.target.value)} />
                    </div>
                    <div>
                      <label className={labelClass}>Alamat Perusahaan <span className="text-red-500">*</span></label>
                      <textarea rows={2} className={inputClass + ' resize-none'} placeholder="Alamat lengkap"
                        value={dataDiri.alamat_perusahaan} onChange={e => dd('alamat_perusahaan', e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>Nomor Telepon Perusahaan</label>
                        <input className={inputClass} placeholder="021xxxxxxx"
                          value={dataDiri.telepon_perusahaan} onChange={e => dd('telepon_perusahaan', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelClass}>Email Perusahaan</label>
                        <input type="email" className={inputClass} placeholder="info@perusahaan.com"
                          value={dataDiri.email_perusahaan} onChange={e => dd('email_perusahaan', e.target.value)} />
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Jabatan <span className="text-red-500">*</span></label>
                      <input className={inputClass} placeholder="Jabatan Anda saat ini"
                        value={dataDiri.jabatan} onChange={e => dd('jabatan', e.target.value)} />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-surface-container-highest">
                    <div>
                      <h3 className="font-bold text-on-surface">Riwayat Pelatihan</h3>
                      <p className="text-xs text-on-surface-variant">Pelatihan yang pernah diikuti</p>
                    </div>
                    <button onClick={() => setPelatihan(p => [...p, { nama: '', penyelenggara: '', tahun: '' }])}
                      className="flex items-center gap-1.5 text-xs font-bold text-primary px-3 py-1.5 rounded-lg border border-primary/30 hover:border-primary transition-colors">
                      <Plus className="w-3.5 h-3.5" /> Tambah
                    </button>
                  </div>
                  {pelatihan.map((p, i) => (
                    <div key={i} className="relative mb-3 p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                      {pelatihan.length > 1 && (
                        <button onClick={() => setPelatihan(prev => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-3 right-3 text-on-surface-variant hover:text-red-500 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                          <label className={labelClass}>Nama Pelatihan</label>
                          <input className={inputClass} placeholder="Nama program pelatihan" value={p.nama}
                            onChange={e => setPelatihan(prev => prev.map((x, idx) => idx === i ? { ...x, nama: e.target.value } : x))} />
                        </div>
                        <div>
                          <label className={labelClass}>Penyelenggara</label>
                          <input className={inputClass} placeholder="Lembaga / instansi" value={p.penyelenggara}
                            onChange={e => setPelatihan(prev => prev.map((x, idx) => idx === i ? { ...x, penyelenggara: e.target.value } : x))} />
                        </div>
                        <div>
                          <label className={labelClass}>Tahun</label>
                          <input className={inputClass} placeholder="2023" value={p.tahun}
                            onChange={e => setPelatihan(prev => prev.map((x, idx) => idx === i ? { ...x, tahun: e.target.value } : x))} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-surface-container-highest">
                    <div>
                      <h3 className="font-bold text-on-surface">Pengalaman Kerja</h3>
                      <p className="text-xs text-on-surface-variant">Riwayat pekerjaan sebelumnya</p>
                    </div>
                    <button onClick={() => setPengalamanKerja(p => [...p, { perusahaan: '', jabatan: '', tahun_mulai: '', tahun_selesai: '' }])}
                      className="flex items-center gap-1.5 text-xs font-bold text-primary px-3 py-1.5 rounded-lg border border-primary/30 hover:border-primary transition-colors">
                      <Plus className="w-3.5 h-3.5" /> Tambah
                    </button>
                  </div>
                  {pengalamanKerja.map((p, i) => (
                    <div key={i} className="relative mb-3 p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                      {pengalamanKerja.length > 1 && (
                        <button onClick={() => setPengalamanKerja(prev => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-3 right-3 text-on-surface-variant hover:text-red-500 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>Nama Perusahaan</label>
                          <input className={inputClass} placeholder="PT / CV / Instansi" value={p.perusahaan}
                            onChange={e => setPengalamanKerja(prev => prev.map((x, idx) => idx === i ? { ...x, perusahaan: e.target.value } : x))} />
                        </div>
                        <div>
                          <label className={labelClass}>Jabatan</label>
                          <input className={inputClass} placeholder="Jabatan" value={p.jabatan}
                            onChange={e => setPengalamanKerja(prev => prev.map((x, idx) => idx === i ? { ...x, jabatan: e.target.value } : x))} />
                        </div>
                        <div>
                          <label className={labelClass}>Tahun Mulai</label>
                          <input className={inputClass} placeholder="2020" value={p.tahun_mulai}
                            onChange={e => setPengalamanKerja(prev => prev.map((x, idx) => idx === i ? { ...x, tahun_mulai: e.target.value } : x))} />
                        </div>
                        <div>
                          <label className={labelClass}>Tahun Selesai</label>
                          <input className={inputClass} placeholder="2023 / Sekarang" value={p.tahun_selesai}
                            onChange={e => setPengalamanKerja(prev => prev.map((x, idx) => idx === i ? { ...x, tahun_selesai: e.target.value } : x))} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-surface-container-highest">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold text-on-surface">Unggah Dokumen</h3>
                    <p className="text-xs text-on-surface-variant">Format PDF / JPG / PNG, maks. 10 MB per file</p>
                  </div>
                </div>
                <div className="space-y-4">
                  {requiredDocs.map(docKey => {
                    const label = formatDocLabel(docKey);
                    const fieldKey = `doc_${docKey}`;
                    const file = docs[fieldKey];
                    const existingUrl = existingDocs[docKey];
                    return (
                      <div key={docKey}>
                        <label className={labelClass}>
                          {label} <span className="text-red-500">*</span>
                        </label>
                        {mode === 'revise' && existingUrl && !file && (
                          <div className="mb-2 flex items-center justify-between gap-3 p-3 bg-green-50 border border-green-200 rounded-xl">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-green-700 uppercase tracking-widest">Dokumen sebelumnya</p>
                              <p className="text-sm text-green-800 truncate">{label}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <a href={existingUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 text-xs font-bold bg-white text-green-700 border border-green-200 rounded-lg hover:bg-green-100">
                                Lihat
                              </a>
                              <button type="button" onClick={() => removeExistingDoc(docKey)} className="p-1.5 text-green-700 hover:text-red-600 hover:bg-white rounded-lg">
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                        <label className="flex items-center gap-4 p-4 border-2 border-dashed border-surface-container-highest rounded-xl hover:border-primary/50 hover:bg-surface-container-low/50 cursor-pointer transition-all group">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${file || existingUrl ? 'bg-green-100 text-green-600' : 'bg-surface-container-low text-on-surface-variant group-hover:bg-primary/10 group-hover:text-primary'}`}>
                            {file || existingUrl ? <CheckCircle className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            {file
                              ? <p className="text-sm font-semibold text-on-surface truncate">{file.name}</p>
                              : <p className="text-sm text-on-surface-variant">{existingUrl ? 'Klik untuk mengganti file' : 'Klik untuk memilih file'}</p>
                            }
                            <p className="text-xs text-on-surface-variant mt-0.5">PDF, JPG, PNG — maks. 10 MB</p>
                          </div>
                          <input type="file" className="hidden" accept=".pdf,image/*"
                            onChange={e => {
                              const f = e.target.files?.[0];
                              if (f && f.size > 10 * 1024 * 1024) { alert('Ukuran file melebihi batas 10 MB'); return; }
                              setDocFile(docKey, f || null);
                            }} />
                        </label>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-surface-container-highest">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Award className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold text-on-surface">Tinjauan Pendaftaran</h3>
                    <p className="text-xs text-on-surface-variant">Periksa kembali sebelum mengirimkan</p>
                  </div>
                </div>
                <div className="space-y-4 text-sm">
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest space-y-2">
                    <p className="font-bold text-xs uppercase tracking-widest text-primary mb-3">Data Diri</p>
                    {[
                      ['Nama Lengkap', dataDiri.nama_lengkap],
                      ['Nomor KTP/Paspor', dataDiri.nik],
                      ['Jenis Kelamin', dataDiri.jenis_kelamin],
                      ['Tempat, Tanggal Lahir', `${dataDiri.tempat_lahir}, ${dataDiri.tanggal_lahir}`],
                      ['Kebangsaan', dataDiri.kebangsaan],
                      ['Nomor HP/WA', dataDiri.nomor_hp],
                      ['Alamat', dataDiri.alamat],
                      ['Pendidikan Terakhir', dataDiri.pendidikan_terakhir],
                    ].map(([k, v]) => (
                      <div key={k} className="flex gap-2">
                        <span className="text-on-surface-variant w-44 shrink-0">{k}</span>
                        <span className="font-medium text-on-surface">{v || '-'}</span>
                      </div>
                    ))}
                  </div>
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest space-y-2">
                    <p className="font-bold text-xs uppercase tracking-widest text-primary mb-3">Pekerjaan Saat Ini</p>
                    {[
                      ['Perusahaan', dataDiri.perusahaan],
                      ['Jabatan', dataDiri.jabatan],
                      ['Email Perusahaan', dataDiri.email_perusahaan],
                      ['Telepon Perusahaan', dataDiri.telepon_perusahaan],
                    ].map(([k, v]) => (
                      <div key={k} className="flex gap-2">
                        <span className="text-on-surface-variant w-44 shrink-0">{k}</span>
                        <span className="font-medium text-on-surface">{v || '-'}</span>
                      </div>
                    ))}
                  </div>
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                    <p className="font-bold text-xs uppercase tracking-widest text-primary mb-3">Riwayat Pelatihan</p>
                    {pelatihan.some(item => item.nama.trim() || item.penyelenggara.trim() || item.tahun.trim()) ? (
                      <div className="space-y-3">
                        {pelatihan
                          .filter(item => item.nama.trim() || item.penyelenggara.trim() || item.tahun.trim())
                          .map((item, index) => (
                            <div key={`${item.nama || 'pelatihan'}-${index}`} className="border-b border-surface-container-highest last:border-0 pb-3 last:pb-0">
                              <p className="font-semibold text-on-surface">{item.nama || '-'}</p>
                              <p className="text-on-surface-variant">{item.penyelenggara || '-'}{item.tahun ? ` - ${item.tahun}` : ''}</p>
                            </div>
                          ))}
                      </div>
                    ) : (
                      <p className="text-on-surface-variant italic">Belum diisi</p>
                    )}
                  </div>
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                    <p className="font-bold text-xs uppercase tracking-widest text-primary mb-3">Riwayat Kerja</p>
                    {pengalamanKerja.some(item => item.perusahaan.trim() || item.jabatan.trim() || item.tahun_mulai.trim() || item.tahun_selesai.trim()) ? (
                      <div className="space-y-3">
                        {pengalamanKerja
                          .filter(item => item.perusahaan.trim() || item.jabatan.trim() || item.tahun_mulai.trim() || item.tahun_selesai.trim())
                          .map((item, index) => (
                            <div key={`${item.perusahaan || 'kerja'}-${index}`} className="border-b border-surface-container-highest last:border-0 pb-3 last:pb-0">
                              <p className="font-semibold text-on-surface">{item.perusahaan || '-'}</p>
                              <p className="text-on-surface-variant">{item.jabatan || '-'}{item.tahun_mulai || item.tahun_selesai ? ` - ${item.tahun_mulai || '?'} - ${item.tahun_selesai || 'Sekarang'}` : ''}</p>
                            </div>
                          ))}
                      </div>
                    ) : (
                      <p className="text-on-surface-variant italic">Belum diisi</p>
                    )}
                  </div>
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                    <p className="font-bold text-xs uppercase tracking-widest text-primary mb-3">Dokumen</p>
                    {requiredDocs.map(k => (
                      <div key={k} className="flex items-center gap-2 py-1.5">
                        {docs[`doc_${k}`] || existingDocs[k]
                          ? <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                          : <div className="w-4 h-4 rounded-full border-2 border-surface-container-highest shrink-0" />}
                        <span className="text-on-surface-variant">{formatDocLabel(k)}</span>
                        {docs[`doc_${k}`] && (
                          <span className="text-xs text-on-surface-variant ml-auto truncate max-w-[150px]">{docs[`doc_${k}`]?.name}</span>
                        )}
                        {!docs[`doc_${k}`] && existingDocs[k] && (
                          <span className="text-xs text-on-surface-variant ml-auto">Dokumen lama</span>
                        )}
                      </div>
                    ))}
                  </div>
                  {mode !== 'revise' && (
                    <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                      <div className="flex items-center gap-1.5 text-on-surface-variant mb-2">
                        <Wallet className="w-3.5 h-3.5 shrink-0" />
                        <p className="font-extrabold text-xs uppercase tracking-wide">{paymentQuote.label}</p>
                      </div>
                      <p className={`text-xl font-extrabold leading-tight mb-2 ${paymentQuote.amount ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                        {paymentQuote.displayAmount}
                      </p>
                    </div>
                  )}
                  <p className="text-xs text-on-surface-variant text-center leading-relaxed">
                    Dengan mengirimkan formulir ini, Anda menyatakan bahwa seluruh informasi yang tercantum adalah benar dan dapat dipertanggungjawabkan.
                  </p>
                </div>  
              </motion.div>
            )}

            <div className="flex gap-3 mt-8 pt-6 border-t border-surface-container-highest">
              {step > (id ? 1 : 0) && (
                <button onClick={() => setStep(s => s - 1)}
                  className="flex-1 py-3 font-semibold text-on-surface bg-surface-container-low hover:bg-surface-container-highest rounded-xl transition-colors flex items-center justify-center gap-2">
                  <ChevronLeft className="w-4 h-4" /> Sebelumnya
                </button>
              )}
              {step < STEPS.length - 1 ? (
                <button onClick={() => {
                  if (validateStep(step)) setStep(s => s + 1);
                }}
                  className="flex-1 py-3 font-semibold text-white signature-gradient rounded-xl hover:brightness-110 transition-all flex items-center justify-center gap-2">
                  Selanjutnya <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={handleSubmit} disabled={submitting}
                  className="flex-1 py-3 font-semibold text-white signature-gradient rounded-xl hover:brightness-110 transition-all flex items-center justify-center gap-2 disabled:opacity-60">
                  {submitting
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> {mode === 'revise' ? 'Mengirim Revisi...' : 'Mengirim...'}</>
                    : <><Award className="w-4 h-4" /> {mode === 'revise' ? 'Kirim Revisi' : 'Lanjut ke Pembayaran'}</>}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
