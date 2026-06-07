import React, { useState, useEffect } from 'react';
import { Search, Shield, User, Calendar, Crown, Pencil, AlertTriangle, Loader2, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import * as XLSX from 'xlsx';
import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface MemberData {
  id: string;
  name: string;
  email: string;
  registrationDate: string;
  expirationDate: string;
  status: 'Member' | 'Non-Member';
  rawUserId: string;
  phoneNumber?: string;
  institution?: string;
  address?: string;
}

export default function Membership() {
  const { user } = useAuth();
  const isAdmin = user?.isAdmin ?? false;

  const [members, setMembers] = useState<MemberData[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Edit Modal state
  const [editTarget, setEditTarget] = useState<MemberData | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [newExpiryDate, setNewExpiryDate] = useState('');
  const [confirmStep, setConfirmStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  function openEditModal(member: MemberData) {
    setEditTarget(member);
    setNewExpiryDate('');
    setConfirmStep(1);
    setEditError(null);
    setEditModalOpen(true);
  }

  function closeEditModal() {
    setEditModalOpen(false);
    setEditTarget(null);
    setConfirmStep(1);
  }

  async function handleEditSubmit() {
    if (!editTarget || !newExpiryDate) return;
    setIsSubmitting(true);
    setEditError(null);
    try {
      await apiRequest('/api/membership/edit/', {
        method: 'PATCH',
        body: {
          user_id: editTarget.rawUserId,
          expiry_date: newExpiryDate,
        },
      });
      // Refresh data
      const data = await apiRequest<{ members: MemberData[] }>('/api/membership/all/');
      setMembers(data.members);
      closeEditModal();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengupdate membership.';
      setEditError(msg);
      setConfirmStep(1);
    } finally {
      setIsSubmitting(false);
    }
  }

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        setIsLoading(true);
        const data = await apiRequest<{members: MemberData[]}>('/api/membership/all/');
        setMembers(data.members);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMembers();
  }, []);

  const handleExportExcel = () => {
    const dataToExport = members.map((m, index) => ({
      'No.': index + 1,
      'ID Anggota': m.id,
      'Nama': m.name,
      'Email': m.email,
      'No. HP': m.phoneNumber || '-',
      'Institusi': m.institution || '-',
      'Alamat': m.address || '-',
      'Tanggal Daftar': m.registrationDate,
      'Tanggal Kadaluarsa': m.expirationDate,
      'Status': m.status === 'Member' ? 'Aktif' : 'Non-Aktif'
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    
    // Auto-size columns slightly
    const colWidths = [
      { wch: 5 },  // No.
      { wch: 15 }, // ID
      { wch: 25 }, // Nama
      { wch: 30 }, // Email
      { wch: 15 }, // No. HP
      { wch: 25 }, // Institusi
      { wch: 35 }, // Alamat
      { wch: 20 }, // Tanggal Daftar
      { wch: 20 }, // Tanggal Kadaluarsa
      { wch: 15 }  // Status
    ];
    worksheet['!cols'] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Keanggotaan');
    XLSX.writeFile(workbook, 'Data_Keanggotaan_MMI.xlsx');
  };
  
  const filteredMembers = React.useMemo(() => {
    return members.filter(m => 
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [members, searchQuery]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'Member': return <Crown className="w-4 h-4" />;
      case 'Non-Member': return <User className="w-4 h-4" />;
      default: return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Member': return 'text-gold-accent bg-gold-accent/10 border-gold-accent/20';
      case 'Non-Member': return 'text-on-surface-variant bg-surface-container-highest border-surface-container-highest';
      default: return 'text-on-surface-variant bg-surface-container-highest border-surface-container-highest';
    }
  };

  return (
    <PageTransition>
      <div className="h-screen bg-surface flex relative overflow-hidden">
        <AppSidebar />
        
        <main className="flex-1 overflow-y-auto w-full pt-16 md:pt-0">
          <div className="p-8 md:p-12 max-w-7xl mx-auto">
            <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight mb-2">Membership Data</h1>
                <p className="text-on-surface-variant font-medium">Manage data anggota dan status keanggotaan.</p>
              </div>
            </header>

            {/* Controls */}
            <div className="mb-8 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
              {/* Search Bar */}
              <div className="relative w-full max-w-md">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                  <Search className="w-5 h-5" />
                </div>
                <input 
                  type="text" 
                  placeholder="Cari nama, ID, atau email..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                />
              </div>

              {/* Export Button */}
              {isAdmin && (
                <button
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#107c41] text-white rounded-xl font-bold hover:bg-[#0e6b38] transition-all shadow-md hover:shadow-lg shrink-0"
                >
                  <Download className="w-5 h-5" />
                  Export Excel
                </button>
              )}
            </div>

            {/* Table Container */}
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="bg-surface-container-low rounded-3xl border border-surface-container-highest overflow-hidden shadow-sm overflow-x-auto"
            >
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-highest/50 border-b border-surface-container-highest">
                    <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Member Details</th>
                    <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Registration Date</th>
                    <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Expiration Date</th>
                    <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-center text-xs font-bold text-on-surface-variant uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container-highest">
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-on-surface-variant">
                        <div className="flex justify-center items-center">
                          <Loader2 className="w-8 h-8 text-primary animate-spin" />
                        </div>
                      </td>
                    </tr>
                  ) : filteredMembers.map((member) => (
                    <motion.tr variants={itemVariants} key={member.id} className="hover:bg-surface-container-highest/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center text-secondary shrink-0">
                            <User className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-bold text-on-surface">{member.name}</div>
                            <div className="text-sm text-on-surface-variant flex items-center gap-2">
                              <span>{member.id}</span>
                              <span className="w-1 h-1 rounded-full bg-surface-container-highest"></span>
                              <span>{member.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-on-surface flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-secondary" />
                          {member.registrationDate}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-on-surface flex items-center gap-2">
                          {member.expirationDate !== '-' && <Calendar className="w-4 h-4 text-secondary" />}
                          {member.expirationDate}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(member.status)}`}>
                          {getStatusIcon(member.status)}
                          {member.status}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {isAdmin ? (
                          <button
                            id={`edit-membership-${member.id}`}
                            onClick={() => openEditModal(member)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold
                                       text-primary border border-primary/30 rounded-lg
                                       hover:bg-primary/10 transition-all"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                        ) : (
                          <span className="text-on-surface-variant/40">—</span>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                  {!isLoading && filteredMembers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-on-surface-variant">
                        Tidak ada anggota yang cocok dengan pencarian Anda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </motion.div>
          </div>
        </main>
      </div>

      {/* Double Verification Modal */}
      <AnimatePresence>
        {editModalOpen && editTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              className="bg-surface-container rounded-3xl shadow-2xl p-6 w-full max-w-md mx-4 border border-surface-container-highest flex flex-col gap-4 text-left"
            >
              {confirmStep === 1 ? (
                <>
                  <div>
                    <h2 className="text-xl font-bold text-on-surface mb-1 flex items-center gap-2">
                      <Pencil className="w-5 h-5 text-primary" />
                      Edit Membership
                    </h2>
                    <p className="text-sm text-on-surface-variant">
                      Ubah atau tambahkan kadaluarsa membership untuk <span className="font-semibold text-on-surface">{editTarget.name}</span>.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {/* Member Details */}
                    <div className="bg-surface-container-low rounded-2xl p-4 border border-surface-container-highest text-sm space-y-2">
                      <div className="flex justify-between">
                        <span className="text-on-surface-variant">ID Member</span>
                        <span className="font-medium text-on-surface">{editTarget.id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-on-surface-variant">Kadaluarsa Saat Ini</span>
                        <span className="font-medium text-on-surface">{editTarget.expirationDate}</span>
                      </div>
                    </div>

                    {/* New Date Input */}
                    <div>
                      <label htmlFor="edit-expiry-date" className="block text-sm font-semibold text-on-surface mb-1.5">
                        Tanggal Kadaluarsa Baru <span className="text-error">*</span>
                      </label>
                      <input
                        type="date"
                        id="edit-expiry-date"
                        value={newExpiryDate}
                        onChange={(e) => setNewExpiryDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className="w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest
                                   rounded-xl text-on-surface focus:ring-2 focus:ring-primary/20 focus:border-primary/50
                                   outline-none transition-all text-sm"
                        required
                      />
                    </div>
                  </div>

                  {editError && (
                    <div className="text-xs text-error bg-error/10 border border-error/20 px-3 py-2 rounded-lg font-medium">
                      {editError}
                    </div>
                  )}

                  <div className="flex justify-end gap-3 mt-2">
                    <button
                      type="button"
                      onClick={closeEditModal}
                      className="px-4 py-2.5 text-sm font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest rounded-xl transition-all"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={!newExpiryDate}
                      onClick={() => setConfirmStep(2)}
                      className="px-5 py-2.5 text-sm font-semibold bg-primary text-on-primary rounded-xl
                                 hover:bg-primary/95 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
                    >
                      Lanjutkan
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-warning/10 border border-warning/20 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-5 h-5 text-warning" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-on-surface mb-1">Konfirmasi Perubahan</h2>
                      <p className="text-sm text-on-surface-variant">
                        Harap verifikasi detail perubahan berikut sebelum menyimpan ke server:
                      </p>
                    </div>
                  </div>

                  <div className="bg-surface-container-low rounded-2xl p-4 border border-surface-container-highest text-sm space-y-3">
                    <div className="flex justify-between border-b border-surface-container-highest pb-2">
                      <span className="text-on-surface-variant">Nama User</span>
                      <span className="font-semibold text-on-surface">{editTarget.name}</span>
                    </div>
                    <div className="flex justify-between border-b border-surface-container-highest pb-2">
                      <span className="text-on-surface-variant">Kadaluarsa Lama</span>
                      <span className="font-medium text-on-surface">{editTarget.expirationDate}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-on-surface-variant">Kadaluarsa Baru</span>
                      <span className="font-bold text-primary">{newExpiryDate}</span>
                    </div>
                  </div>

                  {editError && (
                    <div className="text-xs text-error bg-error/10 border border-error/20 px-3 py-2 rounded-lg font-medium">
                      {editError}
                    </div>
                  )}

                  <div className="flex justify-end gap-3 mt-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setConfirmStep(1)}
                      className="px-4 py-2.5 text-sm font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest rounded-xl transition-all"
                    >
                      Kembali
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleEditSubmit}
                      className="px-5 py-2.5 text-sm font-bold bg-primary text-on-primary rounded-xl
                                 hover:bg-primary/95 disabled:opacity-50 flex items-center gap-2 transition-all shadow-md hover:shadow-lg"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Menyimpan...
                        </>
                      ) : (
                        'Konfirmasi & Simpan'
                      )}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
