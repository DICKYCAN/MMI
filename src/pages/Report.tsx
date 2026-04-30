import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Calendar, Download, FileSpreadsheet, Loader2, Plus, ReceiptText, ShieldCheck } from 'lucide-react';
import { motion, type Variants } from 'framer-motion';

import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';
import { apiDownload, apiRequest, getApiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface Account {
  id: string;
  code: string;
  name: string;
  accountCategory: string;
  taxCategory: string;
  isCalculated: boolean;
}

const taxCategories = [
  { value: 'objek_tidak_final', label: 'Objek Pajak Tidak Final' },
  { value: 'final', label: 'PPh Final' },
  { value: 'non_objek', label: 'Bukan Objek Pajak' },
];

const manualIncomeTypes = [
  { value: 'pendapatan_lain_lain', label: 'Pendapatan Lain-lain' },
  { value: 'sponsorship', label: 'Sponsorship' },
];

export default function Report() {
  const { user } = useAuth();
  const currentYear = new Date().getFullYear();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);
  const [isSavingManual, setIsSavingManual] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const [reportForm, setReportForm] = useState({
    npwp: '',
    entityName: '',
    taxYear: String(currentYear),
    periodStart: `${currentYear}-01-01`,
    periodEnd: `${currentYear}-12-31`,
    corporateTaxRate: '22',
  });
  const [manualForm, setManualForm] = useState({
    entryType: 'pendapatan',
    accountCode: '4199',
    amount: '',
    transactionDate: new Date().toISOString().slice(0, 10),
    description: '',
    incomeType: 'pendapatan_lain_lain',
    taxCategory: 'objek_tidak_final',
    expenseType: 'Pengeluaran Lainnya',
    vendor: '',
  });

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };
  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 18 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } },
  };

  const incomeAccounts = useMemo(
    () => accounts.filter((account) => account.accountCategory === 'pendapatan' && !account.isCalculated),
    [accounts],
  );
  const expenseAccounts = useMemo(
    () => accounts.filter((account) => account.accountCategory === 'beban' && !account.isCalculated),
    [accounts],
  );
  const balanceAccounts = useMemo(
    () => accounts.filter((account) => account.accountCategory === manualForm.entryType && !account.isCalculated),
    [accounts, manualForm.entryType],
  );
  const visibleAccounts = useMemo(() => {
    if (manualForm.entryType === 'pendapatan') {
      return incomeAccounts;
    }
    if (manualForm.entryType === 'pengeluaran') {
      return expenseAccounts;
    }
    return balanceAccounts;
  }, [balanceAccounts, expenseAccounts, incomeAccounts, manualForm.entryType]);

  useEffect(() => {
    if (!user?.isStaff) {
      return;
    }
    let isMounted = true;
    async function loadAccounts() {
      setIsLoadingAccounts(true);
      try {
        const data = await apiRequest<{ accounts: Account[] }>('/api/finance/accounts/');
        if (isMounted) {
          setAccounts(data.accounts);
        }
      } catch (err) {
        if (isMounted) {
          setError(getApiErrorMessage(err));
        }
      } finally {
        if (isMounted) {
          setIsLoadingAccounts(false);
        }
      }
    }
    void loadAccounts();
    return () => {
      isMounted = false;
    };
  }, [user?.isStaff]);

  function updateReportField(field: keyof typeof reportForm, value: string) {
    setReportForm((current) => ({ ...current, [field]: value }));
  }

  function updateNpwp(value: string) {
    setReportForm((current) => ({
      ...current,
      npwp: value.replace(/\D/g, '').slice(0, 16),
    }));
  }

  function updateManualField(field: keyof typeof manualForm, value: string) {
    setManualForm((current) => ({ ...current, [field]: value }));
  }

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSavingManual(true);
    try {
      if (manualForm.entryType === 'pendapatan') {
        await apiRequest('/api/finance/income/', {
          method: 'POST',
          body: {
            accountCode: manualForm.accountCode,
            amount: manualForm.amount,
            transactionDate: manualForm.transactionDate,
            description: manualForm.description,
            incomeType: manualForm.incomeType,
            taxCategory: manualForm.taxCategory,
            paymentMethod: 'manual',
          },
        });
      } else if (manualForm.entryType === 'pengeluaran') {
        await apiRequest('/api/finance/expense/', {
          method: 'POST',
          body: {
            accountCode: manualForm.accountCode,
            amount: manualForm.amount,
            transactionDate: manualForm.transactionDate,
            description: manualForm.description,
            expenseType: manualForm.expenseType,
            vendor: manualForm.vendor,
            paymentMethod: 'manual',
          },
        });
      } else {
        await apiRequest('/api/finance/journal/', {
          method: 'POST',
          body: {
            accountCode: manualForm.accountCode,
            amount: manualForm.amount,
            transactionDate: manualForm.transactionDate,
            description: manualForm.description,
          },
        });
      }
      setMessage('Input manual finance berhasil disimpan.');
      setManualForm((current) => ({ ...current, amount: '', description: '', vendor: '' }));
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setIsSavingManual(false);
    }
  }

  async function handleGenerateReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsGenerating(true);
    try {
      const { blob, filename } = await apiDownload('/api/finance/reports/annual/', {
        method: 'POST',
        body: reportForm,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage('Laporan tahunan berhasil digenerate.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-surface flex relative overflow-hidden">
        <div className="relative z-20 h-screen shrink-0">
          <AppSidebar />
        </div>

        <main className="flex-1 overflow-y-auto pt-16 md:pt-0 relative z-10 w-full">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="p-6 md:p-10 max-w-6xl mx-auto"
          >
            <motion.header variants={itemVariants} className="mb-8 flex flex-col gap-2">
              <div className="flex items-center gap-3 text-secondary font-bold text-sm uppercase tracking-[0.08em]">
                <ShieldCheck className="w-4 h-4" />
                Admin Finance
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight">Laporan Keuangan</h1>
              <p className="text-on-surface-variant font-medium">
                Input transaksi manual dan generate SPT Tahunan PPh Badan untuk sheet L1D, L4, dan L8.
              </p>
            </motion.header>

            {!user?.isStaff ? (
              <motion.section variants={itemVariants} className="bg-surface-container-low border border-surface-container-highest rounded-2xl p-8">
                <AlertTriangle className="w-10 h-10 text-error mb-4" />
                <h2 className="text-xl font-bold text-on-surface mb-2">Akses admin diperlukan</h2>
                <p className="text-on-surface-variant">Halaman laporan dan input finance hanya dapat digunakan oleh admin.</p>
              </motion.section>
            ) : (
              <div className="grid xl:grid-cols-[0.9fr_1.1fr] gap-6">
                <motion.section variants={itemVariants} className="bg-surface-container-low border border-surface-container-highest rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-11 h-11 rounded-xl signature-gradient text-white flex items-center justify-center">
                      <ReceiptText className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-on-surface">Input Manual Finance</h2>
                      <p className="text-sm text-on-surface-variant">Sponsorship, pendapatan lain-lain, dan pengeluaran manual.</p>
                    </div>
                  </div>

                  <form onSubmit={handleManualSubmit} className="space-y-5">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <label className="space-y-2">
                        <span className="text-xs font-bold uppercase text-secondary">Jenis Input</span>
                      <select
                        value={manualForm.entryType}
                          onChange={(event) => {
                            const entryType = event.target.value;
                            setManualForm((current) => ({
                              ...current,
                              entryType,
                              accountCode: {
                                pendapatan: '4199',
                                pengeluaran: '5399',
                                aset: '1101',
                                liabilitas: '2102',
                                ekuitas: '3102',
                              }[entryType] ?? '4199',
                            }));
                          }}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                        >
                          <option value="pendapatan">Pendapatan Manual</option>
                          <option value="pengeluaran">Pengeluaran Manual</option>
                          <option value="aset">Saldo Aset</option>
                          <option value="liabilitas">Saldo Liabilitas</option>
                          <option value="ekuitas">Saldo Ekuitas</option>
                        </select>
                      </label>
                      <label className="space-y-2">
                        <span className="text-xs font-bold uppercase text-secondary">Tanggal</span>
                        <input
                          type="date"
                          value={manualForm.transactionDate}
                          onChange={(event) => updateManualField('transactionDate', event.target.value)}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                          required
                        />
                      </label>
                    </div>

                    <label className="space-y-2 block">
                      <span className="text-xs font-bold uppercase text-secondary">Akun</span>
                      <select
                        value={manualForm.accountCode}
                        onChange={(event) => updateManualField('accountCode', event.target.value)}
                        className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                        disabled={isLoadingAccounts}
                      >
                        {visibleAccounts.map((account) => (
                          <option key={account.id} value={account.code}>
                            {account.code} - {account.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <label className="space-y-2">
                        <span className="text-xs font-bold uppercase text-secondary">Nominal</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={manualForm.amount}
                          onChange={(event) => updateManualField('amount', event.target.value)}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                          required
                        />
                      </label>
                      {manualForm.entryType === 'pendapatan' ? (
                        <label className="space-y-2">
                          <span className="text-xs font-bold uppercase text-secondary">Jenis Pendapatan Manual</span>
                          <select
                            value={manualForm.incomeType}
                            onChange={(event) => updateManualField('incomeType', event.target.value)}
                            className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                          >
                            {manualIncomeTypes.map((type) => (
                              <option key={type.value} value={type.value}>{type.label}</option>
                            ))}
                          </select>
                        </label>
                      ) : manualForm.entryType === 'pengeluaran' ? (
                        <label className="space-y-2">
                          <span className="text-xs font-bold uppercase text-secondary">Vendor</span>
                          <input
                            value={manualForm.vendor}
                            onChange={(event) => updateManualField('vendor', event.target.value)}
                            className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                          />
                        </label>
                      ) : (
                        <div className="rounded-xl border border-surface-container-highest bg-surface px-4 py-3 text-sm text-on-surface-variant">
                          Nilai akan dicatat sebagai penyesuaian saldo akun untuk L1D.
                        </div>
                      )}
                    </div>

                    {manualForm.entryType === 'pendapatan' ? (
                      <label className="space-y-2 block">
                        <span className="text-xs font-bold uppercase text-secondary">Kategori Pajak</span>
                        <select
                          value={manualForm.taxCategory}
                          onChange={(event) => updateManualField('taxCategory', event.target.value)}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                        >
                          {taxCategories.map((category) => (
                            <option key={category.value} value={category.value}>{category.label}</option>
                          ))}
                        </select>
                      </label>
                    ) : null}

                    <label className="space-y-2 block">
                      <span className="text-xs font-bold uppercase text-secondary">Keterangan</span>
                      <textarea
                        value={manualForm.description}
                        onChange={(event) => updateManualField('description', event.target.value)}
                        className="w-full min-h-24 px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={isSavingManual}
                      className="w-full px-5 py-3 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                    >
                      {isSavingManual ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                      Simpan Input Manual
                    </button>
                  </form>
                </motion.section>

                <motion.section variants={itemVariants} className="bg-surface-container-low border border-surface-container-highest rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-11 h-11 rounded-xl signature-gradient text-white flex items-center justify-center">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-on-surface">Generate SPT Tahunan</h2>
                      <p className="text-sm text-on-surface-variant">Output Excel berisi sheet L1D, L4, dan L8.</p>
                    </div>
                  </div>

                  <form onSubmit={handleGenerateReport} className="space-y-5">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <label className="space-y-2">
                        <span className="text-xs font-bold uppercase text-secondary">NPWP</span>
                        <input
                          value={reportForm.npwp}
                          onChange={(event) => updateNpwp(event.target.value)}
                          placeholder="16 digit NPWP"
                          inputMode="numeric"
                          maxLength={16}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                          required
                        />
                      </label>
                      <label className="space-y-2">
                        <span className="text-xs font-bold uppercase text-secondary">Nama Badan</span>
                        <input
                          value={reportForm.entityName}
                          onChange={(event) => updateReportField('entityName', event.target.value)}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                          required
                        />
                      </label>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4">
                      <label className="space-y-2">
                        <span className="text-xs font-bold uppercase text-secondary">Tahun Pajak</span>
                        <input
                          type="number"
                          value={reportForm.taxYear}
                          onChange={(event) => updateReportField('taxYear', event.target.value)}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                          required
                        />
                      </label>
                      <label className="space-y-2">
                        <span className="text-xs font-bold uppercase text-secondary">Awal Periode</span>
                        <input
                          type="date"
                          value={reportForm.periodStart}
                          onChange={(event) => updateReportField('periodStart', event.target.value)}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                          required
                        />
                      </label>
                      <label className="space-y-2">
                        <span className="text-xs font-bold uppercase text-secondary">Akhir Periode</span>
                        <input
                          type="date"
                          value={reportForm.periodEnd}
                          onChange={(event) => updateReportField('periodEnd', event.target.value)}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                          required
                        />
                      </label>
                    </div>

                    <label className="space-y-2 block">
                      <span className="text-xs font-bold uppercase text-secondary flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Tarif PPh Badan (%)
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={reportForm.corporateTaxRate}
                        onChange={(event) => updateReportField('corporateTaxRate', event.target.value)}
                        className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                        required
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={isGenerating}
                      className="w-full px-5 py-3 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                    >
                      {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                      Download Excel L1D, L4, L8
                    </button>
                  </form>
                </motion.section>
              </div>
            )}

            {(message || error) && (
              <motion.div
                variants={itemVariants}
                className={`mt-6 rounded-xl border px-4 py-3 font-medium ${
                  error
                    ? 'border-error/30 bg-error-container text-on-error-container'
                    : 'border-primary/20 bg-primary-fixed text-on-primary-fixed'
                }`}
              >
                {error || message}
              </motion.div>
            )}
          </motion.div>
        </main>
      </div>
    </PageTransition>
  );
}
