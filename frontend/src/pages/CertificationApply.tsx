import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft, ChevronRight, CheckCircle, Upload,
  Plus, Trash2, Loader2, Award, User, FileText, ClipboardList,
  AlertTriangle, X, Wallet, Building2, Phone, MapPin, Calendar,
  Briefcase, BookOpen, CheckCircle2, AlertCircle, ArrowLeft, Clock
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

interface PaymentInitiateResponse {
  snap_token?: string;
  redirect_url?: string;
  order_id?: string;
  gross_amount?: number;
  payment_status?: string;
  reused?: boolean;
  message?: string;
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
  return key.replace(/_/g, ' ').split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
}

const EDUCATION_OPTIONS = ['SMA/SMK', 'D3', 'D4', 'S1', 'S2', 'S3'];
const KEBANGSAAN_OPTIONS = ['Warga Negara Indonesia (WNI)', 'Warga Negara Asing (WNA)'];

const STEPS = [
  { label: 'Program', icon: Award },
  { label: 'Data Diri', icon: User },
  { label: 'Riwayat', icon: Briefcase },
  { label: 'Dokumen', icon: FileText },
  { label: 'Tinjauan', icon: ClipboardList },
];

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

function getPositiveAmount(value?: number | null): number | null {
  const amount = Number(value || 0);
  return amount > 0 ? amount : null;
}

function formatRupiah(value: number): string {
  return `Rp${Math.round(value).toLocaleString('id-ID')}`;
}

function getCertificationPaymentQuote(program: Program | null, tier: CertificationPaymentTier = 'non-member') {
  const memberAmount = getPositiveAmount(program?.raw_member_price);
  const nonMemberAmount = getPositiveAmount(program?.raw_nonmember_price);
  const generalAmount = getPositiveAmount(program?.estimated_cost);
  const amount = tier === 'member'
    ? memberAmount ?? nonMemberAmount ?? generalAmount
    : nonMemberAmount ?? generalAmount;
  return {
    tier,
    amount,
    displayAmount: amount ? formatRupiah(amount) : 'Harga belum tersedia',
  };
}

/* ─── Input Components ─── */
const inputBase = 'w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl text-sm text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all';
const labelBase = 'block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5';

function RequiredLabel({ label }: { label: string }) {
  const trimmedLabel = label.trimEnd();
  const isRequired = trimmedLabel.endsWith('*');
  const labelText = isRequired ? trimmedLabel.slice(0, -1).trimEnd() : label;

  return (
    <>
      {labelText}
      {isRequired && <span className="text-red-500"> *</span>}
    </>
  );
}

function FormInput({ label, value, onChange, placeholder = '', type = 'text', disabled = false }: {
  label: string; value: string; onChange?: (v: string) => void;
  placeholder?: string; type?: string; disabled?: boolean;
}) {
  const isValid = value.trim().length > 0;
  return (
    <div className="space-y-1.5">
      <label className={labelBase}><RequiredLabel label={label} /></label>
      <div className="relative">
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          onChange={e => onChange?.(e.target.value)}
          className={`${inputBase} ${isValid && !disabled ? 'border-emerald-300 focus:border-primary' : ''} ${disabled ? 'bg-surface-container-low opacity-70 cursor-not-allowed' : ''} pr-8`}
        />
        {isValid && !disabled && (
          <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-500" />
        )}
      </div>
    </div>
  );
}

function FormSelect({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: string[];
}) {
  return (
    <div className="space-y-1.5">
      <label className={labelBase}><RequiredLabel label={label} /></label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className={`${inputBase} appearance-none cursor-pointer`}
      >
        <option value="">Pilih...</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

/* ─── Drop Zone Component ─── */
function DropZone({ docKey, label, file, existingUrl, onFile, onRemoveExisting, mode }: {
  docKey: string; label: string; file: File | null; existingUrl: string | null | undefined;
  onFile: (f: File | null) => void; onRemoveExisting: () => void; mode?: string;
}) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasFile = !!file || !!existingUrl;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) {
      if (f.size > 10 * 1024 * 1024) { alert('Ukuran file melebihi 10 MB'); return; }
      onFile(f);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className={labelBase}>
        {label} <span className="text-red-500">*</span>
      </label>

      {/* Existing doc (revise mode) */}
      {mode === 'revise' && existingUrl && !file && (
        <div className="mb-2 flex items-center justify-between gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
          <div className="min-w-0 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <div>
              <p className="text-xs font-bold text-emerald-700 uppercase tracking-wide">Dokumen sebelumnya</p>
              <p className="text-sm text-emerald-800 truncate">{label}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a href={existingUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 text-xs font-bold bg-white text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-50">
              Lihat
            </a>
            <button type="button" onClick={onRemoveExisting} className="p-1.5 text-emerald-700 hover:text-red-600 hover:bg-white rounded-lg transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div
        className={`drop-zone ${dragOver ? 'drag-over' : ''} ${hasFile ? 'has-file' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
            file ? 'bg-emerald-100' : existingUrl ? 'bg-blue-50' : 'bg-surface-container'
          }`}>
            {file ? (
              <CheckCircle className="w-6 h-6 text-emerald-600" />
            ) : existingUrl ? (
              <CheckCircle className="w-6 h-6 text-blue-500" />
            ) : (
              <Upload className="w-6 h-6 text-on-surface-variant/50" />
            )}
          </div>

          {file ? (
            <div>
              <p className="text-sm font-bold text-on-surface truncate max-w-[200px]">{file.name}</p>
              <p className="text-xs text-on-surface-variant mt-0.5">{(file.size / 1024).toFixed(0)} KB</p>
              <p className="text-xs text-emerald-600 font-semibold mt-1">✓ File siap diupload</p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-semibold text-on-surface">
                {existingUrl ? 'Klik atau seret untuk mengganti' : 'Klik atau seret file ke sini'}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">PDF, JPG, PNG — maks. 10 MB</p>
            </div>
          )}

          {file && (
            <button
              type="button"
              onClick={e => { e.stopPropagation(); onFile(null); }}
              className="text-xs text-red-500 hover:text-red-700 font-medium flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Hapus file
            </button>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept=".pdf,image/*"
          onChange={e => {
            const f = e.target.files?.[0];
            if (f && f.size > 10 * 1024 * 1024) { alert('Ukuran file melebihi 10 MB'); return; }
            onFile(f || null);
          }}
        />
      </div>
    </div>
  );
}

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
  const [agreedTerms, setAgreedTerms] = useState(false);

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
  const [pengalamanKerja, setPengalamanKerja] = useState([{ perusahaan: '', jabatan: '', tahun_mulai: '', tahun_selesai: '', masih_bekerja: false }]);
  const [docs, setDocs] = useState<Record<string, File | null>>({});
  const [existingDocs, setExistingDocs] = useState<Record<string, string | null>>({});
  const [removedDocs, setRemovedDocs] = useState<string[]>([]);

  const requiredDocs = program?.required_docs?.length ? program.required_docs : ['ktp', 'ijazah', 'foto', 'cv'];
  const allowedEducationOptions = getAllowedEducationOptions(program?.min_education);
  const isMember = user?.membership?.status === true;
  const paymentQuote = getCertificationPaymentQuote(program, isMember ? 'member' : 'non-member');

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
          ? current.riwayat_pelatihan.map(item => ({ nama: item.nama || '', penyelenggara: item.penyelenggara || '', tahun: item.tahun || '' }))
          : [{ nama: '', penyelenggara: '', tahun: '' }]);
        setPengalamanKerja(current.riwayat_kerja?.length
          ? current.riwayat_kerja.map(item => ({
              perusahaan: item.perusahaan || '',
              jabatan: item.jabatan || '',
              tahun_mulai: item.tahun_mulai || '',
              tahun_selesai: item.tahun_selesai || '',
              masih_bekerja: item.tahun_selesai === 'Sekarang' || item.tahun_selesai === '',
            }))
          : [{ perusahaan: '', jabatan: '', tahun_mulai: '', tahun_selesai: '', masih_bekerja: false }]);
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
    if (file) setRemovedDocs(prev => prev.filter(key => key !== docKey));
  };

  const missingFieldsForStep = (s: number): string[] => {
    const missing: string[] = [];
    if (s === 1) {
      [['Nama Lengkap', dataDiri.nama_lengkap], ['Nomor KTP / Paspor', dataDiri.nik],
       ['Jenis Kelamin', dataDiri.jenis_kelamin], ['Tempat Lahir', dataDiri.tempat_lahir],
       ['Tanggal Lahir', dataDiri.tanggal_lahir], ['Kebangsaan', dataDiri.kebangsaan],
       ['Nomor HP / WhatsApp', dataDiri.nomor_hp], ['Alamat', dataDiri.alamat],
       ['Pendidikan Terakhir', dataDiri.pendidikan_terakhir]]
        .forEach(([label, value]) => { if (!String(value ?? '').trim()) missing.push(label as string); });
      if (program?.min_education && dataDiri.pendidikan_terakhir && !meetsMinEducation(dataDiri.pendidikan_terakhir, program.min_education))
        missing.push(`Pendidikan Terakhir minimal ${program.min_education}`);
    }
    if (s === 2) {
      [['Nama Perusahaan', dataDiri.perusahaan], ['Alamat Perusahaan', dataDiri.alamat_perusahaan], ['Jabatan', dataDiri.jabatan]]
        .forEach(([label, value]) => { if (!String(value ?? '').trim()) missing.push(label as string); });
    }
    if (s === 3 && mode !== 'revise') {
      requiredDocs.forEach(docKey => {
        if (!docs[`doc_${docKey}`]) missing.push(formatDocLabel(docKey));
      });
    }
    return missing;
  };

  const validateStep = (s: number): boolean => {
    const missing = missingFieldsForStep(s);
    if (missing.length > 0) { showMissingFields(missing); return false; }
    setError(''); return true;
  };

  const openCertificationPayment = async (registrationId: string) => {
    const response = await apiRequest<PaymentInitiateResponse>(`/api/certification/payment/initiate/${registrationId}/`, {
      method: 'POST',
    });

    if (response.snap_token) {
      window.snap.pay(response.snap_token, {
        onSuccess: () => navigate(`/payment/finish?order_id=${response.order_id}&transaction_status=settlement`),
        onPending: () => navigate(`/payment/unfinish?order_id=${response.order_id}`),
        onError: () => navigate(`/payment/error?order_id=${response.order_id}`),
        onClose: () => navigate(`/payment/unfinish?order_id=${response.order_id}`),
      });
      return;
    }

    if (response.redirect_url) {
      window.location.href = response.redirect_url;
      return;
    }

    throw new Error(response.message || 'Transaksi tidak memiliki Snap token yang bisa dilanjutkan.');
  };

  const handleSubmit = async () => {
    const allMissing = [1, 2, 3].flatMap(missingFieldsForStep);
    if (allMissing.length > 0) { showMissingFields(allMissing); return; }
    if (!agreedTerms) { setError('Mohon setujui pernyataan sebelum mengirim.'); return; }
    setSubmitting(true);
    setError('');
    try {
      if (mode === 'revise' && revisionId) {
        const fd = new FormData();
        Object.entries(dataDiri).forEach(([k, v]) => fd.append(k, v));
        fd.append('riwayat_pelatihan', JSON.stringify(pelatihan.filter(p => p.nama.trim())));
        fd.append('riwayat_kerja', JSON.stringify(pengalamanKerja.filter(p => p.perusahaan.trim()).map(p => ({
          ...p, tahun_selesai: p.masih_bekerja ? 'Sekarang' : p.tahun_selesai
        }))));
        fd.append('remove_docs', JSON.stringify(removedDocs));
        Object.entries(docs).forEach(([k, f]) => { if (f) fd.append(k, f); });
        await apiRequest(`/api/certification/revisi/${revisionId}/`, { method: 'POST', body: fd });
        setSuccess(true);
      } else {
        const fd = new FormData();
        fd.append('program_id', id!);
        Object.entries(dataDiri).forEach(([k, v]) => fd.append(k, v));
        fd.append('riwayat_pelatihan', JSON.stringify(pelatihan.filter(p => p.nama.trim())));
        fd.append('riwayat_kerja', JSON.stringify(pengalamanKerja.filter(p => p.perusahaan.trim()).map(p => ({
          ...p, tahun_selesai: p.masih_bekerja ? 'Sekarang' : p.tahun_selesai
        }))));
        Object.entries(docs).forEach(([k, f]) => { if (f) fd.append(k, f); });
        const response = await apiRequest<RegistrationResponse>('/api/certification/daftar/', { method: 'POST', body: fd });
        await openCertificationPayment(response.id);
      }
    } catch (e: any) {
      setError(e.message || 'Terjadi kesalahan. Silakan coba kembali.');
    } finally {
      setSubmitting(false);
    }
  };

  const dd = (field: string, val: string) => setDataDiri(prev => ({ ...prev, [field]: val }));
  const progressPct = step === 0 ? 0 : Math.round((step / (STEPS.length - 1)) * 100);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-sm text-on-surface-variant font-medium">Memuat formulir pendaftaran...</p>
      </div>
    </div>
  );

  /* ── SUCCESS STATE ── */
  if (success) return (
    <PageTransition>
      <div className="min-h-screen bg-surface flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          className="text-center max-w-md"
        >
          {/* Celebration icon */}
          <div className="success-pop w-24 h-24 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-emerald-200">
            <CheckCircle2 className="w-12 h-12 text-white" />
          </div>

          <h2 className="text-3xl font-extrabold text-on-surface mb-3 tracking-tight">
            {mode === 'revise' ? '🎉 Revisi Terkirim!' : '🎉 Pendaftaran Berhasil!'}
          </h2>
          <p className="text-on-surface-variant mb-2 leading-relaxed">
            {mode === 'revise'
              ? 'Dokumen revisi Anda telah diterima dan akan diverifikasi oleh tim LSP-MMI.'
              : 'Berkas pendaftaran Anda telah diterima oleh tim LSP-MMI.'}
          </p>

          {/* What's Next */}
          <div className="mt-8 mb-8 text-left bg-surface-container-low border border-surface-container-highest rounded-2xl p-5 space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-secondary">Apa Selanjutnya?</p>
            {[
              { step: '1', title: 'Verifikasi Dokumen', desc: '3-5 hari kerja', icon: FileText },
              { step: '2', title: 'Jadwal Asesmen', desc: 'Dihubungi via email', icon: Calendar },
              { step: '3', title: 'Sertifikat Diterbitkan', desc: 'Setelah asesmen berhasil', icon: Award },
            ].map(({ step, title, desc, icon: Icon }) => (
              <div key={step} className="flex items-center gap-4">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-bold text-on-surface">{title}</p>
                  <p className="text-xs text-on-surface-variant">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all"
            >
              Pantau Status <ChevronRight className="w-4 h-4" />
            </Link>
            <Link to="/certification" className="text-sm text-on-surface-variant hover:text-primary transition-colors font-medium">
              Lihat Program Lainnya
            </Link>
          </div>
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
          {/* Back */}
          <Link
            to="/certification"
            className="inline-flex items-center gap-2 text-on-surface-variant hover:text-primary font-bold text-sm mb-6 group transition-colors"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Kembali ke Program Sertifikasi
          </Link>

          {/* Program Poster Card \u2014 full width, image left + details right */}
          {program && (
            <div className="mb-8 bg-surface border border-surface-container-highest rounded-2xl overflow-hidden shadow-sm">
              <div className="flex flex-col sm:flex-row">
                {/* Cover image \u2014 full, not cropped */}
                <div className="sm:w-64 md:w-80 shrink-0 bg-surface-container-low flex items-center justify-center">
                  {program.cover_image ? (
                    <img
                      src={program.cover_image}
                      alt={program.title}
                      className="w-full object-contain"
                      style={{ minHeight: '200px', maxHeight: '320px' }}
                    />
                  ) : (
                    <div className="w-full flex items-center justify-center" style={{ minHeight: '200px' }}>
                      <Award className="w-20 h-20 text-primary/20" />
                    </div>
                  )}
                </div>

                {/* Program details */}
                <div className="flex-1 p-7 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Application Form APL-01</p>
                    <p className="text-xs text-on-surface-variant mb-3">LSP Masyarakat Metrologi Indonesia</p>
                    <h2 className="font-extrabold text-on-surface text-2xl leading-tight mb-5">{program.title}</h2>
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                        <div className="w-8 h-8 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                          <BookOpen className="w-4 h-4 text-secondary" />
                        </div>
                        <span className="font-medium text-on-surface">Min. Pendidikan: <strong>{program.min_education}</strong></span>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                        <div className="w-8 h-8 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                          <Briefcase className="w-4 h-4 text-secondary" />
                        </div>
                        <span className="font-medium text-on-surface">Pengalaman: <strong>{program.min_experience_years}+ tahun</strong></span>
                      </div>
                    </div>
                  </div>

                  {/* Pricing */}
                  {(program.raw_member_price > 0 || program.raw_nonmember_price > 0 || program.estimated_cost > 0) && (
                    <div className="pt-4 border-t border-surface-container-highest">
                      <p className="text-xs text-on-surface-variant font-medium mb-2">Biaya Sertifikasi</p>
                      <div className="flex items-center gap-4 flex-wrap">
                        <div>
                          <p className="text-[10px] text-on-surface-variant uppercase tracking-wide font-bold">Member</p>
                          <p className="text-lg font-extrabold text-primary">{program.price?.member ?? formatRupiah(program.raw_member_price)}</p>
                        </div>
                        <div className="w-px h-8 bg-surface-container-highest" />
                        <div>
                          <p className="text-[10px] text-on-surface-variant uppercase tracking-wide font-bold">Non-Member</p>
                          <p className="text-lg font-bold text-on-surface">{program.price?.nonMember ?? formatRupiah(program.raw_nonmember_price)}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── STEPPER ── */}
          <div className="mb-8">
            {/* Progress bar */}
            <div className="step-progress-bar mb-5">
              <div className="step-progress-bar-fill" style={{ width: `${progressPct}%` }} />
            </div>

            {/* Steps */}
            <div className="flex items-center">
              {STEPS.map((s, i) => {
                const Icon = s.icon;
                const isDone = i < step;
                const isCurrent = i === step;
                return (
                  <div key={i} className="flex items-center flex-1 last:flex-none">
                    <div className="flex flex-col items-center gap-1.5">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 border-2 ${
                        isDone ? 'bg-primary border-primary text-white' :
                        isCurrent ? 'bg-white border-primary text-primary shadow-md shadow-primary/20' :
                        'bg-surface-container-low border-surface-container-highest text-on-surface-variant/40'
                      }`}>
                        {isDone ? <CheckCircle className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${
                        isCurrent ? 'text-primary' : isDone ? 'text-on-surface' : 'text-on-surface-variant/50'
                      }`}>{s.label}</span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className={`flex-1 h-0.5 mx-1 mb-4 ${i < step ? 'bg-primary' : 'bg-surface-container-highest'}`} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Estimated time */}
            <div className="flex items-center justify-center gap-1.5 mt-3 text-xs text-on-surface-variant">
              <Clock className="w-3 h-3" />
              <span>Perkiraan waktu pengisian: 5-10 menit</span>
            </div>
          </div>

          {/* ── FORM CARD ── */}
          <div className="bg-surface border border-surface-container-highest rounded-3xl p-6 md:p-10 shadow-sm">
            {/* Revision banner */}
            {mode === 'revise' && (
              <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-xl text-orange-700 text-sm font-medium flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold mb-1">Mode Revisi Dokumen</p>
                  <p className="text-xs text-orange-700/80">Perbaiki data atau unggah ulang dokumen sesuai catatan admin.</p>
                </div>
              </div>
            )}

            {/* Error banner */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            <AnimatePresence mode="wait">
              {/* ── STEP 0: Pilih Program ── */}
              {step === 0 && (
                <motion.div key="s0" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Award className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-on-surface">Pilih Program Sertifikasi</h3>
                      <p className="text-xs text-on-surface-variant">Pilih program yang tersedia di halaman sertifikasi.</p>
                    </div>
                  </div>
                  <Link
                    to="/certification"
                    className="inline-flex items-center gap-2 px-6 py-3 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all"
                  >
                    Lihat Program <ChevronRight className="w-4 h-4" />
                  </Link>
                </motion.div>
              )}

              {/* ── STEP 1: Data Diri ── */}
              {step === 1 && (
                <motion.div key="s1" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-surface-container-highest">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <User className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-bold text-on-surface">Data Diri</h3>
                        <p className="text-xs text-on-surface-variant">Isi sesuai KTP / Paspor yang berlaku</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">20% selesai</span>
                  </div>

                  <div className="space-y-6">
                    {/* Section: Identitas */}
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-3">Identitas</p>
                      <div className="space-y-4">
                        <FormInput label="Nama Lengkap *" value={dataDiri.nama_lengkap} onChange={v => dd('nama_lengkap', v)} placeholder="Sesuai KTP / Paspor" />
                        <FormInput label="Nomor KTP / Paspor *" value={dataDiri.nik} onChange={v => dd('nik', v)} placeholder="16 digit NIK / Nomor Paspor" />
                        <div className="grid grid-cols-2 gap-4">
                          <FormSelect label="Jenis Kelamin *" value={dataDiri.jenis_kelamin} onChange={v => dd('jenis_kelamin', v)} options={['Laki-laki', 'Perempuan']} />
                          <FormSelect label="Kebangsaan *" value={dataDiri.kebangsaan} onChange={v => dd('kebangsaan', v)} options={KEBANGSAAN_OPTIONS} />
                        </div>
                      </div>
                    </div>

                    {/* Section: Kelahiran */}
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-3">Data Kelahiran</p>
                      <div className="grid grid-cols-2 gap-4">
                        <FormInput label="Tempat Lahir *" value={dataDiri.tempat_lahir} onChange={v => dd('tempat_lahir', v)} placeholder="Kota kelahiran" />
                        <FormInput label="Tanggal Lahir *" value={dataDiri.tanggal_lahir} onChange={v => dd('tanggal_lahir', v)} type="date" />
                      </div>
                    </div>

                    {/* Section: Kontak */}
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-3">Kontak</p>
                      <div className="space-y-4">
                        <div>
                          <FormInput label="Nomor HP / WhatsApp *" value={dataDiri.nomor_hp} onChange={v => dd('nomor_hp', v)} placeholder="08xxxxxxxxxx" type="tel" />
                          {user?.phoneNumber && (
                            <p className="text-xs text-on-surface-variant/60 mt-1 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Data dari profil Anda
                            </p>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          <label className={labelBase}><RequiredLabel label="Alamat *" /></label>
                          <textarea
                            rows={3}
                            value={dataDiri.alamat}
                            onChange={e => dd('alamat', e.target.value)}
                            placeholder="Alamat sesuai KTP / Paspor"
                            className={`${inputBase} resize-none`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Section: Pendidikan */}
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-3">Pendidikan</p>
                      <FormSelect
                        label="Pendidikan Terakhir *"
                        value={dataDiri.pendidikan_terakhir}
                        onChange={v => dd('pendidikan_terakhir', v)}
                        options={allowedEducationOptions}
                      />
                      {program?.min_education && (
                        <div className="mt-2 flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          Minimal pendidikan untuk skema ini: <strong>{program.min_education}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ── STEP 2: Riwayat & Pekerjaan ── */}
              {step === 2 && (
                <motion.div key="s2" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-8">
                  {/* Pekerjaan */}
                  <div>
                    <div className="flex items-center gap-3 mb-5 pb-3 border-b border-surface-container-highest">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-bold text-on-surface">Pekerjaan Saat Ini</h3>
                        <p className="text-xs text-on-surface-variant">Data perusahaan tempat Anda bekerja</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <FormInput label="Nama Perusahaan *" value={dataDiri.perusahaan} onChange={v => dd('perusahaan', v)} placeholder="PT / CV / Instansi" />
                      <div className="space-y-1.5">
                        <label className={labelBase}><RequiredLabel label="Alamat Perusahaan *" /></label>
                        <textarea rows={2} value={dataDiri.alamat_perusahaan} onChange={e => dd('alamat_perusahaan', e.target.value)} placeholder="Alamat lengkap" className={`${inputBase} resize-none`} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <FormInput label="Nomor Telepon" value={dataDiri.telepon_perusahaan} onChange={v => dd('telepon_perusahaan', v)} placeholder="021xxxxxxx" />
                        <FormInput label="Email Perusahaan" value={dataDiri.email_perusahaan} onChange={v => dd('email_perusahaan', v)} placeholder="info@perusahaan.com" type="email" />
                      </div>
                      <FormInput label="Jabatan *" value={dataDiri.jabatan} onChange={v => dd('jabatan', v)} placeholder="Jabatan Anda saat ini" />
                    </div>
                  </div>

                  {/* Riwayat Pelatihan */}
                  <div>
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-surface-container-highest">
                      <div>
                        <h3 className="font-bold text-on-surface">Riwayat Pelatihan</h3>
                        <p className="text-xs text-on-surface-variant">Pelatihan yang pernah diikuti (opsional)</p>
                      </div>
                      <button
                        onClick={() => setPelatihan(p => [...p, { nama: '', penyelenggara: '', tahun: '' }])}
                        className="flex items-center gap-1.5 text-xs font-bold text-primary px-3 py-2 rounded-xl border border-primary/30 hover:bg-primary/5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah
                      </button>
                    </div>
                    {pelatihan.map((p, i) => (
                      <div key={i} className="relative mb-4 p-5 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                        <div className="flex items-center justify-between mb-4">
                          <p className="text-xs font-bold text-primary uppercase tracking-wider">Pelatihan #{i + 1}</p>
                          {pelatihan.length > 1 && (
                            <button onClick={() => setPelatihan(prev => prev.filter((_, idx) => idx !== i))} className="text-on-surface-variant hover:text-red-500 transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                          <FormInput label="Nama Pelatihan" value={p.nama} onChange={v => setPelatihan(prev => prev.map((x, idx) => idx === i ? { ...x, nama: v } : x))} placeholder="Nama program pelatihan" />
                          <div className="grid grid-cols-2 gap-3">
                            <FormInput label="Penyelenggara" value={p.penyelenggara} onChange={v => setPelatihan(prev => prev.map((x, idx) => idx === i ? { ...x, penyelenggara: v } : x))} placeholder="Lembaga / instansi" />
                            <FormInput label="Tahun" value={p.tahun} onChange={v => setPelatihan(prev => prev.map((x, idx) => idx === i ? { ...x, tahun: v } : x))} placeholder="2023" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pengalaman Kerja */}
                  <div>
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-surface-container-highest">
                      <div>
                        <h3 className="font-bold text-on-surface">Pengalaman Kerja</h3>
                        <p className="text-xs text-on-surface-variant">Riwayat pekerjaan sebelumnya</p>
                      </div>
                      <button
                        onClick={() => setPengalamanKerja(p => [...p, { perusahaan: '', jabatan: '', tahun_mulai: '', tahun_selesai: '', masih_bekerja: false }])}
                        className="flex items-center gap-1.5 text-xs font-bold text-primary px-3 py-2 rounded-xl border border-primary/30 hover:bg-primary/5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah
                      </button>
                    </div>
                    {pengalamanKerja.map((p, i) => (
                      <div key={i} className="relative mb-4 p-5 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                        <div className="flex items-center justify-between mb-4">
                          <p className="text-xs font-bold text-primary uppercase tracking-wider">Pengalaman #{i + 1}</p>
                          {pengalamanKerja.length > 1 && (
                            <button onClick={() => setPengalamanKerja(prev => prev.filter((_, idx) => idx !== i))} className="text-on-surface-variant hover:text-red-500 transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <FormInput label="Nama Perusahaan" value={p.perusahaan} onChange={v => setPengalamanKerja(prev => prev.map((x, idx) => idx === i ? { ...x, perusahaan: v } : x))} placeholder="PT / CV / Instansi" />
                          <FormInput label="Jabatan" value={p.jabatan} onChange={v => setPengalamanKerja(prev => prev.map((x, idx) => idx === i ? { ...x, jabatan: v } : x))} placeholder="Jabatan" />
                          <FormInput label="Tahun Mulai" value={p.tahun_mulai} onChange={v => setPengalamanKerja(prev => prev.map((x, idx) => idx === i ? { ...x, tahun_mulai: v } : x))} placeholder="2020" />
                          <FormInput
                            label="Tahun Selesai"
                            value={p.masih_bekerja ? 'Sekarang' : p.tahun_selesai}
                            onChange={v => setPengalamanKerja(prev => prev.map((x, idx) => idx === i ? { ...x, tahun_selesai: v } : x))}
                            placeholder="2023"
                            disabled={p.masih_bekerja}
                          />
                        </div>
                        {/* "Masih Bekerja" checkbox */}
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <div
                            onClick={() => setPengalamanKerja(prev => prev.map((x, idx) => idx === i ? { ...x, masih_bekerja: !x.masih_bekerja, tahun_selesai: !x.masih_bekerja ? 'Sekarang' : '' } : x))}
                            className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${p.masih_bekerja ? 'bg-primary border-primary' : 'border-surface-container-highest'}`}
                          >
                            {p.masih_bekerja && <CheckCircle className="w-3 h-3 text-white" />}
                          </div>
                          <span className="text-sm text-on-surface-variant font-medium">Masih bekerja di sini</span>
                        </label>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* ── STEP 3: Dokumen ── */}
              {step === 3 && (
                <motion.div key="s3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-surface-container-highest">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-on-surface">Upload Dokumen</h3>
                      <p className="text-xs text-on-surface-variant">Format PDF / JPG / PNG, maks. 10 MB per file</p>
                    </div>
                  </div>

                  <div className="space-y-5">
                    {requiredDocs.map(docKey => (
                      <DropZone
                        key={docKey}
                        docKey={docKey}
                        label={formatDocLabel(docKey)}
                        file={docs[`doc_${docKey}`] || null}
                        existingUrl={existingDocs[docKey]}
                        onFile={f => setDocFile(docKey, f)}
                        onRemoveExisting={() => removeExistingDoc(docKey)}
                        mode={mode || undefined}
                      />
                    ))}
                  </div>
                </motion.div>
              )}

              {/* ── STEP 4: Tinjauan ── */}
              {step === 4 && (
                <motion.div key="s4" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-surface-container-highest">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <ClipboardList className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-on-surface">Tinjauan Pendaftaran</h3>
                      <p className="text-xs text-on-surface-variant">Periksa kembali sebelum mengirimkan</p>
                    </div>
                  </div>

                  <div className="space-y-4 text-sm">
                    {/* Data Diri */}
                    <div className="p-5 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                      <div className="flex items-center justify-between mb-4">
                        <p className="font-bold text-xs uppercase tracking-widest text-primary">Data Diri</p>
                        <button onClick={() => setStep(1)} className="text-xs font-bold text-secondary hover:text-primary transition-colors flex items-center gap-1">
                          <ChevronLeft className="w-3 h-3" /> Edit
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                        {[
                          ['Nama Lengkap', dataDiri.nama_lengkap],
                          ['NIK/Paspor', dataDiri.nik],
                          ['Jenis Kelamin', dataDiri.jenis_kelamin],
                          ['Kebangsaan', dataDiri.kebangsaan],
                          ['Tempat Lahir', dataDiri.tempat_lahir],
                          ['Tanggal Lahir', dataDiri.tanggal_lahir],
                          ['Nomor HP', dataDiri.nomor_hp],
                          ['Pendidikan', dataDiri.pendidikan_terakhir],
                        ].map(([k, v]) => (
                          <div key={k} className="min-w-0">
                            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">{k}</p>
                            <p className="font-semibold text-on-surface truncate">{v || '-'}</p>
                          </div>
                        ))}
                        <div className="col-span-2">
                          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Alamat</p>
                          <p className="font-semibold text-on-surface">{dataDiri.alamat || '-'}</p>
                        </div>
                      </div>
                    </div>

                    {/* Pekerjaan */}
                    <div className="p-5 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                      <div className="flex items-center justify-between mb-4">
                        <p className="font-bold text-xs uppercase tracking-widest text-primary">Pekerjaan</p>
                        <button onClick={() => setStep(2)} className="text-xs font-bold text-secondary hover:text-primary transition-colors flex items-center gap-1">
                          <ChevronLeft className="w-3 h-3" /> Edit
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                        {[['Perusahaan', dataDiri.perusahaan], ['Jabatan', dataDiri.jabatan], ['Email', dataDiri.email_perusahaan], ['Telepon', dataDiri.telepon_perusahaan]].map(([k, v]) => (
                          <div key={k}>
                            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">{k}</p>
                            <p className="font-semibold text-on-surface">{v || '-'}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Dokumen */}
                    <div className="p-5 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                      <div className="flex items-center justify-between mb-4">
                        <p className="font-bold text-xs uppercase tracking-widest text-primary">Dokumen</p>
                        <button onClick={() => setStep(3)} className="text-xs font-bold text-secondary hover:text-primary transition-colors flex items-center gap-1">
                          <ChevronLeft className="w-3 h-3" /> Edit
                        </button>
                      </div>
                      <div className="space-y-2.5">
                        {requiredDocs.map(k => {
                          const has = !!docs[`doc_${k}`] || !!existingDocs[k];
                          return (
                            <div key={k} className={`flex items-center gap-3 p-2.5 rounded-xl ${has ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
                              {has
                                ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                : <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />}
                              <span className={`text-sm font-medium ${has ? 'text-emerald-800' : 'text-red-700'}`}>{formatDocLabel(k)}</span>
                              {docs[`doc_${k}`] && <span className="ml-auto text-xs text-emerald-600 truncate max-w-[120px]">{docs[`doc_${k}`]?.name}</span>}
                              {!docs[`doc_${k}`] && existingDocs[k] && <span className="ml-auto text-xs text-emerald-600">Dokumen sebelumnya</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Payment summary */}
                    {mode !== 'revise' && (
                      <div className="p-5 bg-primary/5 border border-primary/15 rounded-2xl space-y-3">
                        <div className="flex items-center gap-2 mb-2">
                          <Wallet className="w-4 h-4 text-primary" />
                          <p className="font-bold text-xs uppercase tracking-widest text-primary">Rincian Pembayaran</p>
                        </div>
                        <div className="space-y-2 border-b border-primary/10 pb-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-on-surface-variant">Biaya Sertifikasi</span>
                            <span className="font-bold text-on-surface">{paymentQuote.displayAmount}</span>
                          </div>
                          {paymentQuote.amount && (
                            <div className="flex justify-between text-sm text-on-surface-variant">
                              <span>Biaya Admin</span>
                              <span>+ Rp4.450</span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-on-surface">Total</span>
                          <span className="text-2xl font-extrabold text-primary">
                            {paymentQuote.amount ? formatRupiah(paymentQuote.amount + 4450) : 'Harga belum tersedia'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Terms checkbox */}
                    <label className="flex items-start gap-3 cursor-pointer p-4 rounded-xl border border-surface-container-highest hover:bg-surface-container-low transition-colors">
                      <div
                        onClick={() => setAgreedTerms(v => !v)}
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${agreedTerms ? 'bg-primary border-primary' : 'border-surface-container-highest'}`}
                      >
                        {agreedTerms && <CheckCircle className="w-3.5 h-3.5 text-white" />}
                      </div>
                      <p className="text-sm text-on-surface-variant leading-relaxed">
                        Dengan mengirimkan formulir ini, saya menyatakan bahwa seluruh informasi dan dokumen yang tercantum <strong className="text-on-surface">adalah benar dan dapat dipertanggungjawabkan</strong> sesuai standar LSP-MMI.
                      </p>
                    </label>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation buttons */}
            <div className="flex gap-3 mt-8 pt-6 border-t border-surface-container-highest">
              {step > (id ? 1 : 0) && (
                <button
                  onClick={() => setStep(s => s - 1)}
                  className="flex-1 py-3.5 font-bold text-on-surface bg-surface-container-low hover:bg-surface-container-highest rounded-xl transition-colors flex items-center justify-center gap-2 border border-surface-container-highest"
                >
                  <ChevronLeft className="w-4 h-4" /> Sebelumnya
                </button>
              )}
              {step < STEPS.length - 1 ? (
                <button
                  onClick={() => { if (validateStep(step)) setStep(s => s + 1); }}
                  className="flex-1 py-3.5 font-bold text-white signature-gradient rounded-xl hover:brightness-110 transition-all flex items-center justify-center gap-2"
                >
                  Selanjutnya <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting || !agreedTerms}
                  className="flex-1 py-3.5 font-bold text-white signature-gradient rounded-xl hover:brightness-110 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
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
