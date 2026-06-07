import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle, Award, CheckCircle, CheckCircle2, ChevronDown, Download,
  Edit2, Eye, FileCheck, FileText, Filter, Loader2, Plus, RotateCcw,
  Search, Trash2, Upload, Users, X, LayoutDashboard, CreditCard,
  Image as ImageIcon, AlignLeft, BookOpen, Briefcase, Save
} from 'lucide-react';
import Sidebar from '../components/AppSidebar';
import { apiRequest } from '../lib/api';

interface Program {
  id: string;
  title: string;
  description: string;
  cover_image: string;
  min_education: string;
  min_experience_years: number;
  required_docs: string[];
  estimated_cost: number;
  price?: { member: string; nonMember: string };
  raw_member_price: number;
  raw_nonmember_price: number;
  whatsapp_group_link?: string | null;
  is_active: boolean;
  has_applicants: boolean;
}

interface Pendaftaran {
  id: string;
  program: { id: string; title: string; cover_image: string; whatsapp_group_link?: string | null };
  status: string;
  tanggal_daftar: string;
  paid: boolean;
  payment_status: string;
  transaction_id?: string | null;
  payment_url?: string | null;
  nama: string;
  email: string;
  nama_lengkap: string;
  nik: string;
  jenis_kelamin?: string;
  tempat_lahir?: string;
  tanggal_lahir?: string | null;
  nomor_hp?: string;
  alamat?: string;
  pendidikan_terakhir?: string;
  perusahaan: string;
  jabatan: string;
  riwayat_pelatihan?: Array<{ nama?: string; penyelenggara?: string; tahun?: string }>;
  riwayat_kerja?: Array<{ perusahaan?: string; jabatan?: string; tahun_mulai?: string; tahun_selesai?: string }>;
  catatan_admin?: string;
  assessment_result_file?: string | null;
  docs?: Record<string, string | null>;
  sertifikat?: {
    nomor: string;
    tanggal_terbit: string;
    file: string | null;
  } | null;
}

interface ProgramForm {
  title: string;
  description: string;
  cover_image_file: File | null;
  cover_image_preview: string;
  min_education: string;
  min_experience_years: number;
  member_price: string;
  nonmember_price: string;
  whatsapp_group_link: string;
  is_active: boolean;
  required_docs: string[];
  new_doc_label: string;
}

const EDUCATION_OPTIONS = ['SMA/SMK', 'D3', 'D4', 'S1', 'S2', 'S3'];
const DEFAULT_DOC_OPTIONS = [
  { key: 'ktp', label: 'KTP / Paspor' },
  { key: 'ijazah', label: 'Ijazah Pendidikan Terakhir' },
  { key: 'foto', label: 'Pas Foto Terbaru' },
  { key: 'cv', label: 'CV / Daftar Riwayat Hidup' },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  menunggu: { label: 'Menunggu Verifikasi', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  revisi: { label: 'Revisi Dokumen', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
  lulus_admin: { label: 'Lulus Administrasi', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
  kompeten: { label: 'Kompeten', color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
  belum_kompeten: { label: 'Belum Kompeten', color: 'text-red-700', bg: 'bg-red-50 border-red-200' },
  ditolak: { label: 'Ditolak', color: 'text-slate-700', bg: 'bg-slate-100 border-slate-200' },
  selesai: { label: 'Selesai', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
};
const STATUS_FILTER_OPTIONS = Object.entries(STATUS_CONFIG).filter(([key]) => key !== 'ditolak');

const PAYMENT_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pending_payment: { label: 'Belum lanjut pembayaran', color: 'text-slate-700', bg: 'bg-slate-100 border-slate-200' },
  waiting_payment: { label: 'Menunggu pembayaran', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  paid: { label: 'Sudah bayar', color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
  failed: { label: 'Gagal', color: 'text-red-700', bg: 'bg-red-50 border-red-200' },
  expired: { label: 'Kedaluwarsa', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
};

const DEFAULT_ADMIN_NOTES = {
  approve: 'Selamat, berkas administrasi Anda sudah sesuai. Silakan bergabung ke grup WhatsApp untuk informasi selanjutnya. Pastikan nomor WhatsApp sesuai data pendaftaran dan tunggu persetujuan admin.',
  kompeten: 'Selamat, Anda dinyatakan kompeten. Admin akan mengunggah sertifikat Anda.',
  belumKompeten: 'Terima kasih sudah mengikuti asesmen. Hasil saat ini belum kompeten, tetap semangat dan silakan persiapkan diri untuk kesempatan berikutnya.',
};

const DEFAULT_ASSESSMENT_NOTES = [DEFAULT_ADMIN_NOTES.kompeten, DEFAULT_ADMIN_NOTES.belumKompeten];

const inputCls = 'w-full px-4 py-2.5 bg-surface-container-low border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary transition-colors';
const labelCls = 'block text-sm font-semibold text-on-surface mb-1.5';

function formatDocLabel(key: string) {
  const known = DEFAULT_DOC_OPTIONS.find(doc => doc.key === key);
  if (known) return known.label;
  return key.replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
}

function formatDate(value?: string | null) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatRupiah(value: number) {
  return `Rp${Math.round(value).toLocaleString('id-ID')}`;
}

function getProgramPriceDisplay(program: Program, tier: 'member' | 'nonMember') {
  const amount = tier === 'member' ? program.raw_member_price : program.raw_nonmember_price;
  if (amount > 0) return program.price?.[tier] ?? formatRupiah(amount);
  if (tier === 'nonMember' && program.estimated_cost > 0) return formatRupiah(program.estimated_cost);
  return 'Harga belum tersedia';
}

function emptyProgramForm(): ProgramForm {
  return {
    title: '',
    description: '',
    cover_image_file: null,
    cover_image_preview: '',
    min_education: 'S1',
    min_experience_years: 0,
    member_price: '',
    nonmember_price: '',
    whatsapp_group_link: '',
    is_active: true,
    required_docs: ['ktp', 'ijazah', 'foto', 'cv'],
    new_doc_label: '',
  };
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: 'text-on-surface-variant', bg: 'bg-surface-container-low border-surface-container-highest' };
  return <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color} ${cfg.bg}`}>{cfg.label}</span>;
}

function getPaymentStatusLabel(status?: string) {
  return PAYMENT_STATUS_CONFIG[status || 'pending_payment']?.label || status || 'Belum lanjut pembayaran';
}

function PaymentStatusBadge({ status }: { status?: string }) {
  const cfg = PAYMENT_STATUS_CONFIG[status || 'pending_payment'] ?? {
    label: status || 'Belum lanjut pembayaran',
    color: 'text-on-surface-variant',
    bg: 'bg-surface-container-low border-surface-container-highest',
  };
  return <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color} ${cfg.bg}`}>{cfg.label}</span>;
}

function getDefaultAssessmentNote(result: 'kompeten' | 'belum_kompeten' | '') {
  if (result === 'kompeten') return DEFAULT_ADMIN_NOTES.kompeten;
  if (result === 'belum_kompeten') return DEFAULT_ADMIN_NOTES.belumKompeten;
  return '';
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-14 h-14 rounded-2xl bg-surface-container-low flex items-center justify-center mb-4">
        <FileText className="w-7 h-7 text-on-surface-variant/40" />
      </div>
      <p className="text-on-surface-variant text-sm">{text}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex gap-3 text-sm">
      <span className="text-on-surface-variant w-36 shrink-0">{label}</span>
      <span className="font-medium text-on-surface break-words">{value || '-'}</span>
    </div>
  );
}

export default function ManageCertifications() {
  const [activeTab, setActiveTab] = useState<'program' | 'pendaftar' | 'sertifikat'>('program');
  const [programs, setPrograms] = useState<Program[]>([]);
  const [pendaftaran, setPendaftaran] = useState<Pendaftaran[]>([]);
  const [loadingPrograms, setLoadingPrograms] = useState(true);
  const [loadingPendaftar, setLoadingPendaftar] = useState(true);

  const [programSearch, setProgramSearch] = useState('');
  const [participantSearch, setParticipantSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('semua');
  const [programFilter, setProgramFilter] = useState('semua');
  const [certSearch, setCertSearch] = useState('');

  const [detailModal, setDetailModal] = useState<Pendaftaran | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [programModal, setProgramModal] = useState<{ mode: 'add' | 'edit'; program?: Program } | null>(null);
  const [programForm, setProgramForm] = useState<ProgramForm>(emptyProgramForm());
  const [programError, setProgramError] = useState('');
  const [savingProgram, setSavingProgram] = useState(false);
  const [programToDelete, setProgramToDelete] = useState<Program | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [decisionTarget, setDecisionTarget] = useState<Pendaftaran | null>(null);

  const [actionModal, setActionModal] = useState<{
    type: 'approve' | 'revisi' | 'hasil' | 'sertifikat';
    pendaftaran: Pendaftaran;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [catatan, setCatatan] = useState('');
  const [assessmentResult, setAssessmentResult] = useState<'kompeten' | 'belum_kompeten' | ''>('');
  const [assessmentResultFile, setAssessmentResultFile] = useState<File | null>(null);
  const [sertForm, setSertForm] = useState({ nomor: '', tanggal_terbit: '', file: null as File | null });

  const fetchPrograms = useCallback(async () => {
    setLoadingPrograms(true);
    try {
      setPrograms(await apiRequest<Program[]>('/api/certification/programs/'));
    } finally {
      setLoadingPrograms(false);
    }
  }, []);

  const fetchPendaftar = useCallback(async () => {
    setLoadingPendaftar(true);
    try {
      setPendaftaran(await apiRequest<Pendaftaran[]>('/api/certification/admin/pendaftaran/'));
    } finally {
      setLoadingPendaftar(false);
    }
  }, []);

  useEffect(() => { fetchPrograms(); }, [fetchPrograms]);
  useEffect(() => { fetchPendaftar(); }, [fetchPendaftar]);

  const filteredPrograms = useMemo(() => programs.filter(program =>
    program.title.toLowerCase().includes(programSearch.toLowerCase())
  ), [programs, programSearch]);

  const filteredPendaftar = useMemo(() => pendaftaran.filter(item => {
    const q = participantSearch.toLowerCase();
    const name = (item.nama_lengkap || item.nama || '').toLowerCase();
    const matchesSearch = name.includes(q) || item.email.toLowerCase().includes(q) || item.program.title.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'semua' || item.status === statusFilter;
    const matchesProgram = programFilter === 'semua' || item.program.id === programFilter;
    return matchesSearch && matchesStatus && matchesProgram;
  }), [pendaftaran, participantSearch, programFilter, statusFilter]);

  const filteredCertificates = useMemo(() => pendaftaran.filter(item => {
    if (!['kompeten', 'selesai'].includes(item.status)) return false;
    const q = certSearch.toLowerCase();
    return (
      (item.nama_lengkap || item.nama).toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.program.title.toLowerCase().includes(q) ||
      (item.sertifikat?.nomor || '').toLowerCase().includes(q)
    );
  }), [pendaftaran, certSearch]);

  function openAddProgram() {
    setProgramForm(emptyProgramForm());
    setProgramError('');
    setProgramModal({ mode: 'add' });
  }

  function openEditProgram(program: Program) {
    setProgramForm({
      title: program.title,
      description: program.description,
      cover_image_file: null,
      cover_image_preview: program.cover_image,
      min_education: program.min_education,
      min_experience_years: program.min_experience_years,
      member_price: program.raw_member_price ? String(program.raw_member_price) : '',
      nonmember_price: program.raw_nonmember_price ? String(program.raw_nonmember_price) : '',
      whatsapp_group_link: program.whatsapp_group_link || '',
      is_active: program.is_active,
      required_docs: [...program.required_docs],
      new_doc_label: '',
    });
    setProgramError('');
    setProgramModal({ mode: 'edit', program });
  }

  function toggleDoc(key: string) {
    setProgramForm(form => ({
      ...form,
      required_docs: form.required_docs.includes(key)
        ? form.required_docs.filter(item => item !== key)
        : [...form.required_docs, key],
    }));
  }

  function addCustomDoc() {
    const label = programForm.new_doc_label.trim();
    if (!label) return;
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (!key || programForm.required_docs.includes(key)) return;
    setProgramForm(form => ({ ...form, required_docs: [...form.required_docs, key], new_doc_label: '' }));
  }

  async function handleSaveProgram() {
    if (!programForm.title.trim() || !programForm.description.trim()) {
      setProgramError('Judul dan deskripsi wajib diisi.');
      return;
    }

    setSavingProgram(true);
    setProgramError('');
    try {
      const fd = new FormData();
      fd.append('title', programForm.title);
      fd.append('description', programForm.description);
      fd.append('min_education', programForm.min_education);
      fd.append('min_experience_years', String(programForm.min_experience_years));
      fd.append('member_price', String(Math.round(Number(programForm.member_price) || 0)));
      fd.append('nonmember_price', String(Math.round(Number(programForm.nonmember_price) || 0)));
      fd.append('whatsapp_group_link', programForm.whatsapp_group_link.trim());
      fd.append('estimated_cost', String(Math.round(Number(programForm.nonmember_price || programForm.member_price) || 0)));
      fd.append('is_active', programForm.is_active ? 'true' : 'false');
      fd.append('required_docs', JSON.stringify(programForm.required_docs));
      if (programForm.cover_image_file) fd.append('cover_image', programForm.cover_image_file);

      const response = programModal?.mode === 'edit' && programModal.program
        ? await apiRequest<{ warning?: string }>(`/api/certification/programs/${programModal.program.id}/`, { method: 'POST', body: fd })
        : await apiRequest<{ warning?: string }>('/api/certification/programs/create/', { method: 'POST', body: fd });

      if (response?.warning) {
        alert(response.warning);
      }

      setProgramModal(null);
      fetchPrograms();
    } catch (error: any) {
      setProgramError(error.message || 'Gagal menyimpan skema.');
    } finally {
      setSavingProgram(false);
    }
  }

  async function handleDeleteProgram() {
    if (!programToDelete) return;
    setIsDeleting(true);
    try {
      await apiRequest(`/api/certification/programs/${programToDelete.id}/`, { method: 'DELETE' });
      setProgramToDelete(null);
      fetchPrograms();
      fetchPendaftar();
    } catch (error: any) {
      alert(error.message || 'Gagal menghapus skema.');
    } finally {
      setIsDeleting(false);
    }
  }

  async function openDetailModal(item: Pendaftaran) {
    setDetailModal(item);
    setDetailLoading(true);
    try {
      setDetailModal(await apiRequest<Pendaftaran>(`/api/certification/admin/pendaftaran/${item.id}/`));
    } finally {
      setDetailLoading(false);
    }
  }

  function openActionModal(type: 'approve' | 'revisi' | 'hasil' | 'sertifikat', item: Pendaftaran) {
    setDecisionTarget(null);
    setActionModal({ type, pendaftaran: item });
    setDetailModal(null);
    setCatatan(type === 'approve' ? DEFAULT_ADMIN_NOTES.approve : '');
    setAssessmentResult('');
    setAssessmentResultFile(null);
    setSertForm({
      nomor: item.sertifikat?.nomor || '',
      tanggal_terbit: item.sertifikat?.tanggal_terbit || new Date().toISOString().slice(0, 10),
      file: null,
    });
  }

  function handleAssessmentResultChange(value: 'kompeten' | 'belum_kompeten' | '') {
    setAssessmentResult(value);
    const defaultNote = getDefaultAssessmentNote(value);
    setCatatan(prev => {
      const current = prev.trim();
      if (!value) return DEFAULT_ASSESSMENT_NOTES.includes(current) ? '' : prev;
      if (!current || DEFAULT_ASSESSMENT_NOTES.includes(current)) return defaultNote;
      return prev;
    });
  }

  async function handleAction() {
    if (!actionModal) return;
    const { type, pendaftaran: item } = actionModal;

    if (type === 'revisi' && !catatan.trim()) {
      alert('Catatan wajib diisi.');
      return;
    }
    if (type === 'hasil' && !assessmentResult) {
      alert('Pilih hasil asesmen terlebih dahulu.');
      return;
    }
    if (type === 'sertifikat' && (!sertForm.nomor.trim() || (!sertForm.file && !item.sertifikat))) {
      alert('Nomor dan file sertifikat wajib diisi.');
      return;
    }

    setActionLoading(true);
    try {
      if (type === 'approve') {
        await apiRequest(`/api/certification/admin/pendaftaran/${item.id}/`, {
          method: 'POST',
          body: { action: 'approve', catatan_admin: catatan },
        });
      } else if (type === 'revisi') {
        await apiRequest(`/api/certification/admin/pendaftaran/${item.id}/`, {
          method: 'POST',
          body: { action: 'kembalikan', catatan_admin: catatan },
        });
      } else if (type === 'hasil') {
        const fd = new FormData();
        fd.append('action', 'hasil');
        fd.append('hasil_admin', assessmentResult);
        fd.append('catatan_admin', catatan);
        if (assessmentResultFile) fd.append('assessment_result_file', assessmentResultFile);
        await apiRequest(`/api/certification/admin/pendaftaran/${item.id}/`, { method: 'POST', body: fd });
      } else if (type === 'sertifikat') {
        const fd = new FormData();
        fd.append('nomor', sertForm.nomor);
        fd.append('tanggal_terbit', sertForm.tanggal_terbit);
        if (sertForm.file) fd.append('file', sertForm.file);
        await apiRequest(`/api/certification/admin/sertifikat/${item.id}/`, { method: 'POST', body: fd });
      }
      setActionModal(null);
      fetchPendaftar();
    } catch (error: any) {
      alert(error.message || 'Terjadi kesalahan.');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeletePendaftaran(item: Pendaftaran) {
    if (!window.confirm(`Hapus data peserta ${item.nama_lengkap || item.nama}? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      await apiRequest(`/api/certification/admin/pendaftaran/${item.id}/`, { method: 'DELETE' });
      fetchPendaftar();
    } catch (error: any) {
      alert(error.message || 'Gagal menghapus peserta.');
    }
  }

  function handleExportParticipants() {
    const headers = [
      'Nama Peserta',
      'Email',
      'Nomor HP',
      'Skema',
      'Tanggal Daftar',
      'Status',
      'Pembayaran',
      'Pendidikan',
      'Perusahaan',
      'Jabatan',
      'Catatan Admin',
    ];
    const rows = filteredPendaftar.map(item => ({
      'Nama Peserta': item.nama_lengkap || item.nama,
      Email: item.email,
      'Nomor HP': item.nomor_hp || '',
      Skema: item.program.title,
      'Tanggal Daftar': item.tanggal_daftar,
      Status: STATUS_CONFIG[item.status]?.label || item.status,
      Pembayaran: getPaymentStatusLabel(item.payment_status),
      Pendidikan: item.pendidikan_terakhir || '',
      Perusahaan: item.perusahaan || '',
      Jabatan: item.jabatan || '',
      'Catatan Admin': item.catatan_admin || '',
    }));
    const escapeCsv = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = [
      headers.map(escapeCsv).join(','),
      ...rows.map((row) => headers.map((header) => escapeCsv(row[header as keyof typeof row])).join(',')),
    ].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `peserta_sertifikasi_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="h-screen bg-surface flex relative overflow-hidden">
      <div className="relative z-20 h-screen shrink-0">
        <Sidebar />
      </div>

      <main className="flex-1 overflow-y-auto w-full pt-16 md:pt-0">
        <div className="p-8 md:p-12 max-w-6xl mx-auto">
          <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between border-b border-surface-container-highest pb-6 gap-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight mb-2">Certification Management</h1>
              <p className="text-on-surface-variant font-medium">Kelola dan atur skema sertifikasi, peserta, hasil asesmen, dan sertifikat MMI.</p>
            </div>
            <div className="flex p-1 bg-surface-container-low rounded-xl border border-surface-container-highest w-full md:w-auto overflow-hidden shrink-0">
              {([
                { key: 'program', label: 'Certifications', icon: Award },
                { key: 'pendaftar', label: 'Participants', icon: Users },
                { key: 'sertifikat', label: 'Certificates', icon: FileCheck },
              ] as const).map(({ key, label, icon: Icon }) => (
                <button key={key} onClick={() => setActiveTab(key)}
                  className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${
                    activeTab === key ? 'bg-primary text-white shadow-md' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest'
                  }`}>
                  <Icon className="w-4 h-4" /> {label}
                </button>
              ))}
            </div>
          </header>

          {activeTab === 'program' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex justify-between items-center mb-8 gap-4 flex-wrap">
                <div className="relative max-w-md flex-1 min-w-[200px]">
                  <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                  <input value={programSearch} onChange={event => setProgramSearch(event.target.value)}
                    placeholder="Search certifications by title..."
                    className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 outline-none transition-all" />
                </div>
                <button onClick={openAddProgram}
                  className="px-6 py-3 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center gap-2 active:scale-95 shrink-0">
                  <Plus className="w-5 h-5" /> Create New Certification
                </button>
              </div>

              {loadingPrograms ? (
                <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
              ) : filteredPrograms.length === 0 ? (
                <EmptyState text="No certifications found." />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {filteredPrograms.map(program => (
                    <div key={program.id} className={`rounded-3xl border border-surface-container-highest overflow-hidden hover:shadow-lg transition-all flex flex-col group ${
                      program.is_active ? 'bg-surface-container-low' : 'bg-surface-container-low/70'
                    }`}>
                      <div className="relative h-48 sm:h-56">
                        {program.cover_image
                          ? <img src={program.cover_image} className={`w-full h-full object-cover ${program.is_active ? '' : 'grayscale opacity-70'}`} alt={program.title} />
                          : <div className="w-full h-full bg-primary/5 flex items-center justify-center"><Award className="w-12 h-12 text-primary/20" /></div>}
                        <div className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase ${program.is_active ? 'bg-green-500 text-white' : 'bg-slate-700 text-white'}`}>
                          {program.is_active ? 'Active' : 'Inactive'}
                        </div>
                        <div className="absolute top-4 right-4 flex items-center gap-2">
                          <button onClick={() => openEditProgram(program)} className="p-2 bg-white/90 text-primary hover:bg-white rounded-full shadow" title="Edit">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => setProgramToDelete(program)} className="p-2 bg-white/90 text-red-600 hover:bg-white rounded-full shadow" title="Hapus">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="p-6 flex-1 flex flex-col">
                        <div className="text-secondary text-xs font-bold uppercase tracking-widest mb-2">Certification</div>
                        <h3 className="text-2xl font-bold text-on-surface mb-3">{program.title}</h3>
                        <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-line line-clamp-3 break-words mb-4 flex-1">{program.description}</p>
                        <div className="flex flex-wrap gap-2 text-xs mb-4">
                          <span className="px-2.5 py-1 bg-surface border border-surface-container-highest rounded-full text-on-surface-variant">Min. {program.min_education}</span>
                          {program.min_experience_years > 0 && <span className="px-2.5 py-1 bg-surface border border-surface-container-highest rounded-full text-on-surface-variant">{program.min_experience_years} thn pengalaman</span>}
                        </div>
                        {(program.raw_member_price > 0 || program.raw_nonmember_price > 0 || program.estimated_cost > 0) && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4 items-stretch">
                            <div className="min-h-[58px] rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5 flex flex-col justify-center">
                              <p className="text-[10px] font-bold uppercase tracking-widest text-primary/70 mb-1">Member</p>
                              <p className="text-sm font-extrabold text-on-surface leading-tight">{getProgramPriceDisplay(program, 'member')}</p>
                            </div>
                            <div className="min-h-[58px] rounded-xl border border-secondary/30 bg-secondary/10 px-3 py-2.5 flex flex-col justify-center">
                              <p className="text-[10px] font-bold uppercase tracking-widest text-secondary mb-1">Non-member</p>
                              <p className="text-sm font-extrabold text-on-surface leading-tight">{getProgramPriceDisplay(program, 'nonMember')}</p>
                            </div>
                          </div>
                        )}
                        <div className="mb-3">
                          <p className="text-xs font-semibold text-on-surface-variant mb-1.5">Dokumen diperlukan:</p>
                          <div className="flex flex-wrap gap-1.5">
                            {program.required_docs.map(doc => (
                              <span key={doc} className="px-2 py-0.5 bg-surface border border-surface-container-highest rounded-full text-xs text-on-surface-variant">{formatDocLabel(doc)}</span>
                            ))}
                          </div>
                        </div>
                        <button onClick={() => { setActiveTab('pendaftar'); setProgramFilter(program.id); }}
                          className="w-full py-2.5 bg-surface border border-surface-container-highest text-on-surface-variant hover:text-primary hover:border-primary/30 hover:bg-primary/5 font-semibold rounded-xl transition-colors flex items-center justify-center gap-2">
                          <Users className="w-4 h-4" /> View Participants
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'pendaftar' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex flex-col lg:flex-row gap-4 mb-8 justify-between">
                <div className="relative max-w-sm flex-1">
                  <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                  <input value={participantSearch} onChange={event => setParticipantSearch(event.target.value)}
                    placeholder="Search participants..."
                    className="w-full pl-10 pr-4 py-2.5 bg-surface border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary transition-colors" />
                </div>
                <div className="flex flex-wrap gap-3">
                  <div className="relative">
                    <Filter className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                    <select value={programFilter} onChange={event => setProgramFilter(event.target.value)}
                      className="pl-8 pr-8 py-2.5 bg-surface border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer">
                      <option value="semua">All Certifications</option>
                      {programs.map(program => <option key={program.id} value={program.id}>{program.title}</option>)}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                  </div>
                  <div className="relative">
                    <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}
                      className="px-4 py-2.5 bg-surface border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer pr-8">
                      <option value="semua">All Statuses</option>
                      {STATUS_FILTER_OPTIONS.map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                  </div>
                  <button onClick={handleExportParticipants}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-bold transition-colors">
                    <Download className="w-4 h-4" /> Export Excel
                  </button>
                </div>
              </div>

              {loadingPendaftar ? (
                <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
              ) : filteredPendaftar.length === 0 ? (
                <EmptyState text="No participants found." />
              ) : (
                <div className="bg-surface rounded-2xl border border-surface-container-highest overflow-hidden shadow-sm overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-surface-container-highest">
                        <th className="px-4 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider min-w-[190px]">Participant Name</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-on-surface-variant uppercase tracking-wider whitespace-nowrap min-w-[130px]">Registration Date</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-on-surface-variant uppercase tracking-wider min-w-[210px]">Certification</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-on-surface-variant uppercase tracking-wider min-w-[135px]">Payment</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-on-surface-variant uppercase tracking-wider min-w-[160px]">Status</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-on-surface-variant uppercase tracking-wider whitespace-nowrap min-w-[150px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container-highest">
                      {filteredPendaftar.map(item => (
                        <tr key={item.id} className="hover:bg-surface-container-highest/30 transition-colors">
                          <td className="px-4 py-4">
                            <div className="font-semibold text-sm text-on-surface">{item.nama_lengkap || item.nama}</div>
                            <div className="text-xs text-on-surface-variant">{item.email}</div>
                          </td>
                          <td className="px-4 py-4 text-center text-sm text-on-surface-variant whitespace-nowrap">{formatDate(item.tanggal_daftar)}</td>
                          <td className="px-4 py-4 text-center text-sm text-on-surface">
                            <span className="line-clamp-2 max-w-[260px] mx-auto">{item.program.title}</span>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <PaymentStatusBadge status={item.payment_status} />
                          </td>
                          <td className="px-4 py-4 text-center"><StatusBadge status={item.status} /></td>
                          <td className="px-4 py-4">
                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                              <button onClick={() => openDetailModal(item)} className="p-2 text-on-surface-variant hover:text-primary hover:bg-surface-container-highest rounded-full" title="Detail"><Eye className="w-4 h-4" /></button>
                              <button onClick={() => handleDeletePendaftaran(item)} className="p-2 text-on-surface-variant hover:text-red-600 hover:bg-surface-container-highest rounded-full" title="Hapus"><Trash2 className="w-4 h-4" /></button>
                              {item.status !== 'selesai' && (
                                <>
                                  {item.status === 'menunggu' && item.payment_status === 'paid' && (
                                    <button
                                      onClick={() => setDecisionTarget(item)}
                                      className="p-2 text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-full"
                                      title="Proses administrasi"
                                    >
                                      <CheckCircle2 className="w-4 h-4" />
                                    </button>
                                  )}
                                  {item.status === 'lulus_admin' && (
                                    <button onClick={() => openActionModal('hasil', item)} className="px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 font-semibold text-xs rounded-lg">Input Hasil</button>
                                  )}
                                  {item.status === 'kompeten' && (
                                    <button onClick={() => openActionModal('sertifikat', item)} className="px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 font-semibold text-xs rounded-lg">Upload Sertifikat</button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'sertifikat' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="relative mb-6 max-w-md">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                <input value={certSearch} onChange={event => setCertSearch(event.target.value)}
                  placeholder="Search certificates..."
                  className="w-full pl-10 pr-4 py-2.5 bg-surface border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary transition-colors" />
              </div>

              {loadingPendaftar ? (
                <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
              ) : filteredCertificates.length === 0 ? (
                <EmptyState text="No certificates found." />
              ) : (
                <div className="bg-surface rounded-2xl border border-surface-container-highest overflow-hidden shadow-sm overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-surface-container-highest">
                        <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Certificate Holder</th>
                        <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Certification</th>
                        <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Certificate No.</th>
                        <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Issued Date</th>
                        <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-center text-xs font-bold text-on-surface-variant uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container-highest">
                      {filteredCertificates.map(item => (
                        <tr key={item.id} className="hover:bg-surface-container-highest/30 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-sm text-on-surface">{item.nama_lengkap || item.nama}</div>
                            <div className="text-xs text-on-surface-variant">{item.email}</div>
                          </td>
                          <td className="px-6 py-4 text-sm text-on-surface max-w-[220px]"><span className="line-clamp-2">{item.program.title}</span></td>
                          <td className="px-6 py-4">{item.sertifikat?.nomor ? <span className="font-mono text-sm">{item.sertifikat.nomor}</span> : <span className="text-xs text-on-surface-variant italic">Belum diunggah</span>}</td>
                          <td className="px-6 py-4 text-sm text-on-surface-variant">{formatDate(item.sertifikat?.tanggal_terbit)}</td>
                          <td className="px-6 py-4"><StatusBadge status={item.status} /></td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              {item.sertifikat?.file && (
                                <a href={item.sertifikat.file} target="_blank" rel="noopener noreferrer" className="p-2 text-on-surface-variant hover:text-primary hover:bg-surface-container-highest rounded-full" title="Lihat Sertifikat">
                                  <FileCheck className="w-4 h-4" />
                                </a>
                              )}
                              <button onClick={() => openActionModal('sertifikat', item)} className="p-2 text-on-surface-variant hover:text-primary hover:bg-surface-container-highest rounded-full" title="Upload atau edit sertifikat">
                                {item.sertifikat ? <Edit2 className="w-4 h-4" /> : <Award className="w-4 h-4" />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </main>

      <AnimatePresence>
        {detailModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDetailModal(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-surface p-7 rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl">
              <div className="flex items-start justify-between mb-5">
                <div>
                  <h3 className="font-bold text-on-surface text-lg mb-2">Detail Peserta</h3>
                  <StatusBadge status={detailModal.status} />
                </div>
                <button onClick={() => setDetailModal(null)} className="p-2 hover:bg-surface-container-low rounded-full text-on-surface-variant"><X className="w-5 h-5" /></button>
              </div>

              {detailLoading ? (
                <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest space-y-2">
                    <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">Data Diri</p>
                    <Row label="Nama" value={detailModal.nama_lengkap || detailModal.nama} />
                    <Row label="Email" value={detailModal.email} />
                    <Row label="NIK" value={detailModal.nik} />
                    <Row label="No. HP" value={detailModal.nomor_hp} />
                    <Row label="Pendidikan" value={detailModal.pendidikan_terakhir} />
                    <Row label="Perusahaan" value={detailModal.perusahaan} />
                    <Row label="Jabatan" value={detailModal.jabatan} />
                  </div>
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                    <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">Riwayat Pelatihan</p>
                    {detailModal.riwayat_pelatihan?.length ? (
                      <div className="space-y-3">
                        {detailModal.riwayat_pelatihan.map((item, index) => (
                          <div key={`${item.nama || 'pelatihan'}-${index}`} className="text-sm border-b border-surface-container-highest last:border-0 pb-3 last:pb-0">
                            <p className="font-semibold text-on-surface">{item.nama || '-'}</p>
                            <p className="text-on-surface-variant">{item.penyelenggara || '-'}{item.tahun ? ` - ${item.tahun}` : ''}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-on-surface-variant italic">Belum diisi</p>
                    )}
                  </div>
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                    <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">Riwayat Kerja</p>
                    {detailModal.riwayat_kerja?.length ? (
                      <div className="space-y-3">
                        {detailModal.riwayat_kerja.map((item, index) => (
                          <div key={`${item.perusahaan || 'kerja'}-${index}`} className="text-sm border-b border-surface-container-highest last:border-0 pb-3 last:pb-0">
                            <p className="font-semibold text-on-surface">{item.perusahaan || '-'}</p>
                            <p className="text-on-surface-variant">{item.jabatan || '-'}{item.tahun_mulai || item.tahun_selesai ? ` - ${item.tahun_mulai || '?'} - ${item.tahun_selesai || 'Sekarang'}` : ''}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-on-surface-variant italic">Belum diisi</p>
                    )}
                  </div>
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest space-y-2">
                    <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">Skema</p>
                    <Row label="Skema" value={detailModal.program.title} />
                    <Row label="Tanggal Daftar" value={formatDate(detailModal.tanggal_daftar)} />
                    <div className="flex gap-3 text-sm items-center">
                      <span className="text-on-surface-variant w-36 shrink-0">Pembayaran</span>
                      <PaymentStatusBadge status={detailModal.payment_status} />
                    </div>
                  </div>
                  {detailModal.docs && (
                    <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                      <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">Dokumen</p>
                      <div className="space-y-2">
                        {Object.entries(detailModal.docs).map(([key, url]) => (
                          <div key={key} className="flex items-center justify-between gap-3">
                            <span className="text-sm text-on-surface-variant">{formatDocLabel(key)}</span>
                            {url ? (
                              <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-primary/10 text-primary hover:bg-primary/20 rounded-lg font-semibold shrink-0"><FileCheck className="w-3 h-3" /> Lihat</a>
                            ) : <span className="text-xs text-on-surface-variant italic">Belum diunggah</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {detailModal.assessment_result_file && (
                    <div className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-primary mb-1">Hasil Ujian/Asesmen</p>
                        <p className="text-sm text-on-surface-variant">File hasil asesmen tersedia.</p>
                      </div>
                      <a href={detailModal.assessment_result_file} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-2 text-xs bg-primary/10 text-primary hover:bg-primary/20 rounded-lg font-semibold shrink-0">
                        <FileCheck className="w-3 h-3" /> Lihat
                      </a>
                    </div>
                  )}
                  {detailModal.catatan_admin && (
                    <details className="p-4 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                      <summary className="cursor-pointer text-xs font-bold uppercase tracking-widest text-primary">Catatan Admin</summary>
                      <p className="text-sm leading-relaxed text-on-surface mt-3 whitespace-pre-wrap">{detailModal.catatan_admin}</p>
                    </details>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {decisionTarget && (
          <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDecisionTarget(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="relative bg-surface p-6 rounded-3xl w-full max-w-sm shadow-2xl border border-surface-container-highest">
              <div className="flex items-start justify-between mb-5">
                <div>
                  <h3 className="font-bold text-on-surface text-lg">Proses Administrasi</h3>
                  <p className="text-xs text-on-surface-variant mt-1">{decisionTarget.nama_lengkap || decisionTarget.nama}</p>
                </div>
                <button onClick={() => setDecisionTarget(null)} className="p-2 hover:bg-surface-container-low rounded-full text-on-surface-variant"><X className="w-5 h-5" /></button>
              </div>
              <div className="space-y-3">
                <button onClick={() => openActionModal('approve', decisionTarget)} className="w-full px-4 py-3 bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 rounded-xl font-semibold text-sm flex items-center justify-center gap-2">
                  <CheckCircle className="w-4 h-4" /> Lulus Administrasi
                </button>
                <button onClick={() => openActionModal('revisi', decisionTarget)} className="w-full px-4 py-3 bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 rounded-xl font-semibold text-sm flex items-center justify-center gap-2">
                  <RotateCcw className="w-4 h-4" /> Revisi Dokumen
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {actionModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !actionLoading && setActionModal(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-surface p-7 rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  {actionModal.type === 'approve' && <CheckCircle className="w-5 h-5" />}
                  {actionModal.type === 'revisi' && <RotateCcw className="w-5 h-5" />}
                  {actionModal.type === 'hasil' && <Award className="w-5 h-5" />}
                  {actionModal.type === 'sertifikat' && <Upload className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-bold text-on-surface">
                    {actionModal.type === 'approve' && 'Lulus Administrasi'}
                    {actionModal.type === 'revisi' && 'Kembalikan untuk Revisi'}
                    {actionModal.type === 'hasil' && 'Input Hasil Asesmen'}
                    {actionModal.type === 'sertifikat' && 'Upload Sertifikat'}
                  </h3>
                  <p className="text-xs text-on-surface-variant">{actionModal.pendaftaran.nama_lengkap || actionModal.pendaftaran.nama}</p>
                </div>
              </div>

              {actionModal.type === 'approve' && (
                <div>
                  <label className={labelCls}>Catatan untuk Peserta</label>
                  <textarea rows={4} className={`${inputCls} resize-none`} value={catatan} onChange={event => setCatatan(event.target.value)}
                    placeholder="Edit pesan default jika perlu." />
                </div>
              )}

              {actionModal.type === 'revisi' && (
                <div>
                  <label className={labelCls}>Catatan Revisi <span className="text-red-500">*</span></label>
                  <textarea rows={4} className={`${inputCls} resize-none`} value={catatan} onChange={event => setCatatan(event.target.value)}
                    placeholder="Jelaskan data atau dokumen yang perlu diperbaiki." />
                </div>
              )}

              {actionModal.type === 'hasil' && (
                <div className="space-y-4">
                  <div>
                    <label className={labelCls}>Hasil Asesmen <span className="text-red-500">*</span></label>
                    <select className={`${inputCls} appearance-none`} value={assessmentResult} onChange={event => handleAssessmentResultChange(event.target.value as 'kompeten' | 'belum_kompeten' | '')}>
                      <option value="">Pilih hasil</option>
                      <option value="kompeten">Kompeten</option>
                      <option value="belum_kompeten">Belum Kompeten</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Catatan</label>
                    <textarea rows={4} className={`${inputCls} resize-none`} value={catatan} onChange={event => setCatatan(event.target.value)}
                      placeholder="Pilih hasil asesmen untuk mengisi pesan otomatis, lalu edit jika perlu." />
                  </div>
                  {actionModal.pendaftaran.assessment_result_file && (
                    <div className="flex items-center justify-between gap-3 p-3 bg-surface-container-low rounded-xl border border-surface-container-highest">
                      <span className="text-sm text-on-surface-variant">File hasil asesmen sudah tersedia.</span>
                      <a href={actionModal.pendaftaran.assessment_result_file} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-primary">Lihat</a>
                    </div>
                  )}
                  <div>
                    <label className={labelCls}>Upload File Hasil Ujian/Asesmen</label>
                    <label className="flex items-center gap-3 p-3.5 border-2 border-dashed border-surface-container-highest rounded-xl hover:border-primary/50 hover:bg-surface-container-low/50 cursor-pointer transition-all">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${assessmentResultFile ? 'bg-green-100 text-green-600' : 'bg-surface-container-low text-on-surface-variant'}`}>
                        {assessmentResultFile ? <CheckCircle className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-on-surface-variant truncate">{assessmentResultFile ? assessmentResultFile.name : 'Klik untuk memilih PDF / gambar'}</p>
                        <p className="text-xs text-on-surface-variant">Maks. 10 MB</p>
                      </div>
                      <input type="file" className="hidden" accept=".pdf,image/*" onChange={event => {
                        const file = event.target.files?.[0];
                        if (file && file.size > 10 * 1024 * 1024) { alert('Ukuran file melebihi batas 10 MB'); return; }
                        setAssessmentResultFile(file || null);
                      }} />
                    </label>
                  </div>
                </div>
              )}

              {actionModal.type === 'sertifikat' && (
                <div className="space-y-4">
                  <div>
                    <label className={labelCls}>Nomor Sertifikat <span className="text-red-500">*</span></label>
                    <input className={`${inputCls} font-mono`} value={sertForm.nomor} onChange={event => setSertForm(form => ({ ...form, nomor: event.target.value }))} />
                  </div>
                  <div>
                    <label className={labelCls}>Tanggal Terbit <span className="text-red-500">*</span></label>
                    <input type="date" className={inputCls} value={sertForm.tanggal_terbit} onChange={event => setSertForm(form => ({ ...form, tanggal_terbit: event.target.value }))} />
                  </div>
                  <div>
                    <label className={labelCls}>File Sertifikat <span className="text-red-500">*</span></label>
                    <label className="flex items-center gap-3 p-3.5 border-2 border-dashed border-surface-container-highest rounded-xl hover:border-primary/50 hover:bg-surface-container-low/50 cursor-pointer transition-all">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${sertForm.file ? 'bg-green-100 text-green-600' : 'bg-surface-container-low text-on-surface-variant'}`}>
                        {sertForm.file ? <CheckCircle className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-on-surface-variant truncate">{sertForm.file ? sertForm.file.name : 'Klik untuk memilih PDF / gambar'}</p>
                        <p className="text-xs text-on-surface-variant">Maks. 10 MB</p>
                      </div>
                      <input type="file" className="hidden" accept=".pdf,image/*" onChange={event => {
                        const file = event.target.files?.[0];
                        if (file && file.size > 10 * 1024 * 1024) { alert('Ukuran file melebihi batas 10 MB'); return; }
                        setSertForm(form => ({ ...form, file: file || null }));
                      }} />
                    </label>
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-6 pt-5 border-t border-surface-container-highest">
                <button onClick={() => !actionLoading && setActionModal(null)} disabled={actionLoading}
                  className="flex-1 py-3 bg-surface-container-low text-on-surface font-semibold rounded-xl hover:bg-surface-container-highest transition-colors text-sm">
                  Batal
                </button>
                <button onClick={handleAction} disabled={actionLoading}
                  className="flex-1 py-3 font-semibold rounded-xl transition-all text-sm disabled:opacity-60 flex items-center justify-center gap-2 signature-gradient text-white hover:brightness-110">
                  {actionLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...</> : 'Simpan'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {programModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !savingProgram && setProgramModal(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-surface w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl border border-surface-container-highest flex flex-col max-h-[90vh]">
              <div className="p-6 border-b border-surface-container-highest flex items-center justify-between bg-surface shrink-0">
                <div>
                  <h2 className="text-2xl font-bold text-on-surface">{programModal.mode === 'add' ? 'Create New Certification' : 'Edit Certification'}</h2>
                </div>
                <button onClick={() => !savingProgram && setProgramModal(null)} className="p-2 bg-surface-container-low hover:bg-surface-container-highest text-on-surface rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 md:p-8 overflow-y-auto space-y-10">
                {programError && <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">{programError}</div>}

                <section>
                  <div className="flex items-center gap-3 mb-6 border-b border-surface-container-highest pb-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                      <LayoutDashboard className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-on-surface">Basic Information</h3>
                      <p className="text-xs text-on-surface-variant font-medium">Core details about the certification</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Certification Name <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={programForm.title}
                        onChange={event => setProgramForm(form => ({ ...form, title: event.target.value }))}
                        className="w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                        placeholder="e.g. Sertifikasi Praktisi Kalibrasi"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Min. Education <span className="text-red-500">*</span></label>
                        <div className="relative">
                          <BookOpen className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-secondary" />
                          <select
                            className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all appearance-none cursor-pointer"
                            value={programForm.min_education}
                            onChange={event => setProgramForm(form => ({ ...form, min_education: event.target.value }))}
                          >
                            {EDUCATION_OPTIONS.map(option => <option key={option}>{option}</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Min. Experience <span className="text-red-500">*</span></label>
                        <div className="relative">
                          <Briefcase className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-secondary" />
                          <input
                            type="number"
                            min={0}
                            value={programForm.min_experience_years}
                            onChange={event => setProgramForm(form => ({ ...form, min_experience_years: parseInt(event.target.value) || 0 }))}
                            className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                            placeholder="e.g. 2"
                          />
                        </div>
                      </div>
                    </div>

                    <label className="flex items-center gap-3 p-4 bg-surface-container-low rounded-xl border border-surface-container-highest cursor-pointer">
                      <input type="checkbox" className="w-5 h-5 accent-primary cursor-pointer" checked={programForm.is_active} onChange={event => setProgramForm(form => ({ ...form, is_active: event.target.checked }))} />
                      <span className="text-on-surface font-medium">Skema aktif dan terbuka untuk pendaftaran</span>
                    </label>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Link Grup WhatsApp</label>
                      <input
                        type="url"
                        value={programForm.whatsapp_group_link}
                        onChange={event => setProgramForm(form => ({ ...form, whatsapp_group_link: event.target.value }))}
                        className="w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                        placeholder="https://chat.whatsapp.com/..."
                      />
                      <p className="text-xs text-on-surface-variant">Link ini hanya ditampilkan kepada peserta yang lulus administrasi.</p>
                    </div>
                  </div>
                </section>

                <section>
                  <div className="flex items-center gap-3 mb-6 border-b border-surface-container-highest pb-3">
                    <div className="w-10 h-10 rounded-xl bg-gold-accent/10 flex items-center justify-center text-gold-accent">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-on-surface">Pricing & Requirements</h3>
                      <p className="text-xs text-on-surface-variant font-medium">Set prices and required applicant documents</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gold-accent uppercase tracking-wider">Member Price</label>
                        <input
                          type="text"
                          value={programForm.member_price}
                          onChange={event => setProgramForm(form => ({ ...form, member_price: event.target.value.replace(/\D/g, '') }))}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-gold-accent/30 focus:border-gold-accent/50 text-on-surface outline-none transition-all"
                          placeholder="e.g. 250000"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Non-Member Price</label>
                        <input
                          type="text"
                          value={programForm.nonmember_price}
                          onChange={event => setProgramForm(form => ({ ...form, nonmember_price: event.target.value.replace(/\D/g, '') }))}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                          placeholder="e.g. 500000"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Required Documents</label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {DEFAULT_DOC_OPTIONS.map(doc => (
                          <label key={doc.key} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                            programForm.required_docs.includes(doc.key) ? 'border-primary bg-primary/5 text-primary' : 'border-surface-container-highest bg-surface-container-low text-on-surface-variant'
                          }`}>
                            <input type="checkbox" className="w-4 h-4 accent-primary" checked={programForm.required_docs.includes(doc.key)} onChange={() => toggleDoc(doc.key)} />
                            <span className="text-sm font-medium">{doc.label}</span>
                          </label>
                        ))}
                      </div>
                      {programForm.required_docs.filter(key => !DEFAULT_DOC_OPTIONS.some(doc => doc.key === key)).map(key => (
                        <div key={key} className="flex items-center gap-2 p-2.5 bg-primary/5 border border-primary/20 rounded-xl">
                          <CheckCircle className="w-4 h-4 text-primary shrink-0" />
                          <span className="text-sm text-primary font-medium flex-1">{formatDocLabel(key)}</span>
                          <button onClick={() => setProgramForm(form => ({ ...form, required_docs: form.required_docs.filter(item => item !== key) }))} className="text-on-surface-variant hover:text-red-500">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          className="w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all flex-1"
                          placeholder="Dokumen tambahan"
                          value={programForm.new_doc_label}
                          onChange={event => setProgramForm(form => ({ ...form, new_doc_label: event.target.value }))}
                          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addCustomDoc(); } }}
                        />
                        <button onClick={addCustomDoc} className="px-4 py-3 bg-primary/10 text-primary hover:bg-primary/20 font-bold rounded-xl transition-colors whitespace-nowrap flex items-center gap-1.5">
                          <Plus className="w-4 h-4" /> Tambah
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                <section>
                  <div className="flex items-center gap-3 mb-6 border-b border-surface-container-highest pb-3">
                    <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center text-secondary">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-on-surface">Media & Description</h3>
                      <p className="text-xs text-on-surface-variant font-medium">Visuals and full description</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Cover Image</label>
                      <div className="flex items-start gap-4">
                        {programForm.cover_image_preview && (
                          <div className="relative w-32 h-32 rounded-xl overflow-hidden shrink-0 border border-surface-container-highest bg-surface-container-low">
                            <img src={programForm.cover_image_preview} alt="Preview" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setProgramForm(form => ({ ...form, cover_image_file: null, cover_image_preview: '' }))}
                              className="absolute top-2 right-2 p-1.5 bg-black/60 backdrop-blur-sm text-white rounded-full hover:bg-black/80 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                        <div className="flex-1">
                          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-surface-container-highest rounded-xl cursor-pointer hover:bg-surface-container-low hover:border-primary/50 transition-all group">
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                              <Upload className="w-8 h-8 text-secondary mb-3 group-hover:text-primary transition-colors" />
                              <p className="text-sm text-on-surface-variant font-medium">
                                <span className="text-primary font-bold">Click to upload</span> or drag and drop
                              </p>
                              <p className="text-xs text-on-surface-variant/70 mt-1">JPG, PNG, atau WebP maksimal 10 MB</p>
                            </div>
                            <input type="file" className="hidden" accept="image/*" onChange={event => {
                              const file = event.target.files?.[0];
                              if (!file) return;
                              if (file.size > 10 * 1024 * 1024) { alert('Ukuran gambar melebihi batas 10 MB'); return; }
                              setProgramForm(form => ({ ...form, cover_image_file: file, cover_image_preview: URL.createObjectURL(file) }));
                            }} />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Description <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <AlignLeft className="w-5 h-5 absolute left-4 top-4 text-secondary" />
                        <textarea
                          value={programForm.description}
                          onChange={event => setProgramForm(form => ({ ...form, description: event.target.value }))}
                          className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all min-h-[120px] resize-y"
                          placeholder="Describe certification scope, eligibility, and assessment process..."
                        />
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              <div className="p-6 border-t border-surface-container-highest flex justify-end gap-4 bg-surface shrink-0">
                <button onClick={() => !savingProgram && setProgramModal(null)} disabled={savingProgram} className="px-6 py-3 font-bold text-on-surface hover:bg-surface-container-low border border-transparent hover:border-surface-container-highest rounded-xl transition-all disabled:opacity-60">
                  Cancel
                </button>
                <button onClick={handleSaveProgram} disabled={savingProgram} className="px-8 py-3 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center gap-2 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed">
                  <Save className="w-5 h-5" />
                  {savingProgram ? 'Saving...' : programModal.mode === 'add' ? 'Save Certification' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {programToDelete && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-surface w-full max-w-sm rounded-3xl p-7 shadow-2xl text-center">
              <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-5"><AlertTriangle className="w-7 h-7" /></div>
              <h3 className="text-lg font-bold text-on-surface mb-2">Hapus Skema?</h3>
              <p className="text-sm font-semibold text-on-surface mb-3">"{programToDelete.title}"</p>
              <p className="text-sm text-on-surface-variant mb-6">Seluruh data peserta terkait juga akan ikut terhapus.</p>
              <div className="flex gap-3">
                <button onClick={() => setProgramToDelete(null)} disabled={isDeleting} className="flex-1 py-3 bg-surface-container-low text-on-surface font-semibold rounded-xl hover:bg-surface-container-highest transition-colors text-sm">Batal</button>
                <button onClick={handleDeleteProgram} disabled={isDeleting} className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-colors text-sm disabled:opacity-60 flex items-center justify-center gap-2">
                  {isDeleting ? <><Loader2 className="w-4 h-4 animate-spin" /> Menghapus...</> : 'Ya, Hapus'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
