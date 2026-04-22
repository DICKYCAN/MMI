import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, Users, Search, Filter, Plus, Trash2, FileText, CheckCircle, XCircle, X, Edit2, AlertTriangle } from 'lucide-react';
import Sidebar from '../components/AppSidebar';

const initialCertifications = [
  {
    id: 'cgc',
    title: 'Certified Global Curator (CGC)',
    level: 'Advanced',
    description: 'The pinnacle of asset curation certification, recognized globally by premier institutions and private wealth managers. Focuses on high-value asset provenance, secure digital ingestion, and preservation.',
    requirements: ['5+ years experience', 'Relevant Master\'s Degree', 'Portfolio review'],
    image: 'https://images.unsplash.com/photo-1541888009-84725afbc2f4?q=80&w=1200&auto=format&fit=crop',
    span: 'md:col-span-2'
  },
  {
    id: 'wps',
    title: 'Wealth Preservation Specialist (WPS)',
    level: 'Intermediate',
    description: 'Equips professionals with the methodologies to secure and catalog multi-generational wealth, including physical and digital estate planning integrations.',
    requirements: ['2+ years experience', 'Bachelor\'s Degree', 'Background check'],
    image: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?q=80&w=800&auto=format&fit=crop',
    span: 'md:col-span-1'
  },
  {
    id: 'dva',
    title: 'Digital Vault Architect (DVA)',
    level: 'Professional',
    description: 'A technical certification focusing on military-grade encryption, immutable ledger technologies, and building redundant, climate-controlled digital environments.',
    requirements: ['Technical background', 'Cloud storage certification', 'Security clearance'],
    image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=1200&auto=format&fit=crop',
    span: 'md:col-span-3'
  }
];

// Mock applicants data
const initialApplicants = [
  { id: '1', name: 'Alexander Wright', email: 'alex.w@example.com', certId: 'cgc', date: '2026-04-20', status: 'Pending', certificateUrl: '' },
  { id: '2', name: 'Sophia Sterling', email: 'sophia.s@example.com', certId: 'wps', date: '2026-04-19', status: 'Approved', certificateUrl: 'https://example.com/cert.pdf' },
  { id: '3', name: 'Marcus Chen', email: 'm.chen@example.com', certId: 'dva', date: '2026-04-21', status: 'Reviewed', certificateUrl: '' },
  { id: '4', name: 'Elena Rostova', email: 'elena.r@example.com', certId: 'cgc', date: '2026-04-15', status: 'Approved', certificateUrl: '' },
  { id: '5', name: 'James Kensington', email: 'james.k@example.com', certId: 'wps', date: '2026-04-22', status: 'Pending', certificateUrl: '' }
];

export default function ManageCertifications() {
  const [activeTab, setActiveTab] = useState<'programs' | 'applicants'>('programs');
  
  // State for Lists
  const [certs, setCerts] = useState(initialCertifications);
  const [applicants, setApplicants] = useState(initialApplicants);
  
  // State for applicant filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [certFilter, setCertFilter] = useState('All');

  // State for modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [certForm, setCertForm] = useState({
    id: '', title: '', description: '', image: '', level: 'Intermediate'
  });

  // State for delete modal
  const [certToDelete, setCertToDelete] = useState<string | null>(null);

  // Handle Delete Certification
  const confirmDeleteCert = () => {
    if (certToDelete) {
      setCerts(certs.filter(c => c.id !== certToDelete));
      setCertToDelete(null);
    }
  };

  const openAddModal = () => {
    setModalMode('add');
    setCertForm({ id: '', title: '', description: '', image: '', level: 'Intermediate' });
    setIsModalOpen(true);
  };

  const openEditModal = (cert: any) => {
    setModalMode('edit');
    setCertForm({
      id: cert.id,
      title: cert.title,
      description: cert.description,
      image: cert.image,
      level: cert.level || 'Intermediate'
    });
    setIsModalOpen(true);
  };

  // Handle Save Certification
  const handleSaveCert = (e: React.FormEvent) => {
    e.preventDefault();
    
    // @ts-ignore - span type
    const savedEntry = {
      id: modalMode === 'add' ? certForm.title.toLowerCase().replace(/\s+/g, '-') : certForm.id,
      title: certForm.title,
      level: certForm.level,
      description: certForm.description,
      requirements: ['No specifics'], // Default fallback if needed by other components, but removed from UI
      image: certForm.image || 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=1200&auto=format&fit=crop',
      span: 'md:col-span-1'
    };
    
    if (modalMode === 'add') {
      // @ts-ignore
      setCerts([savedEntry, ...certs]);
    } else {
      // @ts-ignore
      setCerts(certs.map(c => c.id === certForm.id ? savedEntry : c));
    }
    
    setIsModalOpen(false);
  };

  // Filtered applicants
  const filteredApplicants = applicants.filter(app => {
    const matchesSearch = app.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          app.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || app.status === statusFilter;
    const matchesCert = certFilter === 'All' || app.certId === certFilter;
    return matchesSearch && matchesStatus && matchesCert;
  });

  const handleStatusChange = (appId: string, newStatus: string) => {
    setApplicants(applicants.map(app => 
      app.id === appId ? { ...app, status: newStatus } : app
    ));
  };

  const handleCertificateUpload = (appId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const fileUrl = URL.createObjectURL(e.target.files[0]);
      setApplicants(applicants.map(app => 
        app.id === appId ? { ...app, certificateUrl: fileUrl } : app
      ));
    }
  };

  return (
    <div className="h-screen bg-surface flex relative overflow-hidden">
      <div className="relative z-20 h-screen shrink-0">
        <Sidebar />
      </div>

      <main className="flex-1 overflow-y-auto pt-16 md:pt-0 relative z-10 w-full">
        <div className="p-8 md:p-12 max-w-7xl mx-auto">
          
          {/* Header Section */}
        <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between border-b border-surface-container-highest pb-6 gap-6">
          <div>
            <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mb-2">Certification Management</h1>
            <p className="text-on-surface-variant">Manage certification programs and review applicant portfolios.</p>
          </div>
          
          {/* Tabs */}
          <div className="flex p-1 bg-surface-container-low rounded-xl border border-surface-container-highest w-full md:w-auto overflow-hidden">
            <button
              onClick={() => setActiveTab('programs')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${
                activeTab === 'programs' ? 'bg-primary text-white shadow-md' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest'
              }`}
            >
              <Award className="w-4 h-4" /> Programs
            </button>
            <button
              onClick={() => setActiveTab('applicants')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${
                activeTab === 'applicants' ? 'bg-primary text-white shadow-md' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest'
              }`}
            >
              <Users className="w-4 h-4" /> Applicants
            </button>
          </div>
        </div>

        {/* Tab Content: Programs */}
        {activeTab === 'programs' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-xl font-bold text-on-surface">Active Programs</h2>
              <button 
                onClick={openAddModal}
                className="flex items-center gap-2 px-4 py-2.5 signature-gradient text-white rounded-xl font-bold text-sm shadow-md hover:brightness-110 transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" /> Add Program
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {certs.map(cert => (
                <div key={cert.id} className="bg-surface-container-low rounded-3xl border border-surface-container-highest overflow-hidden hover:shadow-lg transition-all flex flex-col group">
                  <div className="relative h-48 sm:h-56">
                    <div className="absolute inset-0 bg-primary/20 group-hover:bg-primary/10 transition-colors z-10" />
                    <img src={cert.image} className="w-full h-full object-cover" alt={cert.title} />
                    
                    {/* Action Buttons */}
                    <div className="absolute top-4 right-4 z-20 flex gap-2">
                      <button 
                        onClick={() => openEditModal(cert)}
                        className="p-2 bg-white/90 text-primary hover:bg-white rounded-full shadow-lg transition-all"
                        title="Edit Certification"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setCertToDelete(cert.id)}
                        className="p-2 bg-white/90 text-red-600 hover:bg-white hover:text-red-700 rounded-full shadow-lg transition-all"
                        title="Delete Certification"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="text-2xl font-bold text-on-surface mb-4 line-clamp-1" title={cert.title}>{cert.title}</h3>
                    <p className="text-sm text-on-surface-variant line-clamp-2 mb-6 flex-1">{cert.description}</p>
                    
                    <div className="mt-4 pt-4 border-t border-surface-container-highest">
                      <button 
                        onClick={() => {
                          setActiveTab('applicants');
                          setCertFilter(cert.id);
                        }}
                        className="w-full py-2.5 bg-primary/10 text-primary hover:bg-primary/20 font-bold rounded-xl transition-colors flex justify-center items-center gap-2"
                      >
                        <Users className="w-4 h-4" /> View Applicants
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Tab Content: Applicants */}
        {activeTab === 'applicants' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {/* Filters */}
            <div className="bg-surface-container-low p-4 rounded-2xl border border-surface-container-highest mb-8 flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                <input 
                  type="text" 
                  placeholder="Search applicants by name or email..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-surface border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div className="flex gap-4">
                <div className="relative">
                  <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                  <select 
                    value={certFilter}
                    onChange={(e) => setCertFilter(e.target.value)}
                    className="pl-9 pr-8 py-2.5 bg-surface border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer"
                  >
                    <option value="All">All Programs</option>
                    {certs.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </div>
                <select 
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2.5 bg-surface border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Reviewed">Reviewed</option>
                  <option value="Approved">Approved</option>
                </select>
              </div>
            </div>

            {/* Applicants Table */}
            <div className="bg-surface rounded-2xl border border-surface-container-highest overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low/50 border-b border-surface-container-highest text-sm text-on-surface-variant">
                      <th className="p-4 font-bold">Applicant Name</th>
                      <th className="p-4 font-bold">Program</th>
                      <th className="p-4 font-bold">Applied Date</th>
                      <th className="p-4 font-bold">Status</th>
                      <th className="p-4 font-bold">Certificate</th>
                      <th className="p-4 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApplicants.length > 0 ? filteredApplicants.map(app => {
                      const programName = certs.find(c => c.id === app.certId)?.title || app.certId;
                      return (
                        <tr key={app.id} className="border-b border-surface-container-highest hover:bg-surface-container-low/30 transition-colors group">
                          <td className="p-4">
                            <p className="font-bold text-on-surface">{app.name}</p>
                            <p className="text-xs text-on-surface-variant">{app.email}</p>
                          </td>
                          <td className="p-4 text-sm font-medium text-on-surface-variant">{programName}</td>
                          <td className="p-4 text-sm text-on-surface-variant">{app.date}</td>
                          <td className="p-4">
                            <select
                              value={app.status}
                              onChange={(e) => handleStatusChange(app.id, e.target.value)}
                              className={`text-xs font-bold px-3 py-1.5 rounded-full border-none focus:ring-2 focus:ring-primary appearance-none cursor-pointer ${
                                app.status === 'Approved' ? 'bg-green-100 text-green-700' :
                                app.status === 'Reviewed' ? 'bg-blue-100 text-blue-700' :
                                'bg-amber-100 text-amber-700'
                              }`}
                            >
                              <option value="Pending">Pending</option>
                              <option value="Reviewed">Reviewed</option>
                              <option value="Approved">Approved</option>
                            </select>
                          </td>
                          <td className="p-4">
                            {app.status === 'Approved' && (
                              <div className="flex items-center gap-2">
                                {app.certificateUrl ? (
                                  <a href={app.certificateUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-secondary font-bold flex items-center gap-1 hover:underline">
                                    <CheckCircle className="w-3 h-3" /> Uploaded
                                  </a>
                                ) : (
                                  <label className="text-xs px-3 py-1.5 bg-primary/10 text-primary font-bold rounded-lg cursor-pointer hover:bg-primary/20 transition-colors inline-block text-center whitespace-nowrap">
                                    Upload Cert
                                    <input 
                                      type="file" 
                                      className="hidden" 
                                      accept="application/pdf,image/*" 
                                      onChange={(e) => handleCertificateUpload(app.id, e)} 
                                    />
                                  </label>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="p-4 text-right">
                            <button className="text-sm font-bold text-primary hover:text-secondary transition-colors underline-offset-4 hover:underline">
                              Review Set
                            </button>
                          </td>
                        </tr>
                      );
                    }) : (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-on-surface-variant">
                          No applicants found matching your criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* Add/Edit Modal */}
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={() => setIsModalOpen(false)}
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                className="relative bg-surface p-8 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar shadow-2xl"
              >
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-bold text-primary">
                    {modalMode === 'add' ? 'Create Program' : 'Edit Program'}
                  </h3>
                  <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-surface-container-low rounded-full transition-colors text-on-surface-variant">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveCert} className="space-y-5">
                  <div>
                    <label className="text-sm font-bold text-on-surface mb-1.5 block">Program Title</label>
                    <input type="text" required value={certForm.title} onChange={e => setCertForm({...certForm, title: e.target.value})} className="w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary" placeholder="e.g. Master Security Analyst" />
                  </div>
                  
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="text-sm font-bold text-on-surface mb-1.5 block">Cover Image <span className="text-on-surface-variant/50 font-normal">(Optional)</span></label>
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={e => {
                          if (e.target.files && e.target.files[0]) {
                            setCertForm({...certForm, image: URL.createObjectURL(e.target.files[0])});
                          }
                        }}
                        className="w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-on-surface mb-1.5 block">Description</label>
                    <textarea required rows={3} value={certForm.description} onChange={e => setCertForm({...certForm, description: e.target.value})} className="w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary resize-none" placeholder="Provide a detailed description of the program..."></textarea>
                  </div>

                  <div className="pt-4 border-t border-surface-container-highest flex gap-3 mt-8">
                    <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3.5 bg-surface-container-low text-on-surface font-bold rounded-xl hover:bg-surface-container-highest transition-colors">Cancel</button>
                    <button type="submit" className="flex-1 py-3.5 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all shadow-md">
                      {modalMode === 'add' ? 'Create Program' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {certToDelete !== null && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                className="bg-surface w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border border-surface-container-highest p-6 md:p-8 text-center"
              >
                <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-on-surface mb-2">Delete Certification?</h2>
                <p className="text-on-surface-variant mb-8">Are you sure you want to delete this certification program? This action cannot be undone.</p>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setCertToDelete(null)}
                    className="flex-1 px-6 py-3 font-bold text-on-surface bg-surface-container-low hover:bg-surface-container-highest rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={confirmDeleteCert}
                    className="flex-1 px-6 py-3 font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all"
                  >
                    Yes, Delete
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        </div>
      </main>
    </div>
  );
}
