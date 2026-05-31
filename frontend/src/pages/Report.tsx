import { useState } from 'react';
import { FileText, Calendar, Filter, Download } from 'lucide-react';
// 1. UBAH IMPORT KE STANDAR FRAMER MOTION DAN TAMBAHKAN Variants
import { motion, Variants } from 'framer-motion';
import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';

export default function Report() {
  const [purpose, setPurpose] = useState('');
  const [startYear, setStartYear] = useState('2025');
  const [endYear, setEndYear] = useState('2026');

  // 2. TAMBAHKAN TIPE DATA : Variants
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  // 2. TAMBAHKAN TIPE DATA : Variants
  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  const handleGenerateReport = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Generating report for: ${purpose}\nRange: ${startYear} - ${endYear}`);
  };

  return (
    <PageTransition>
      <div className="h-screen bg-surface flex relative overflow-hidden">
        {/* Natural Organic Background Blobs */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute -top-[10%] -left-[5%] w-[40%] h-[40%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob"></div>
        </div>

        <div className="relative z-20 h-screen shrink-0">
          <AppSidebar />
        </div>
        
        <main className="flex-1 overflow-y-auto pt-16 md:pt-0 relative z-10 w-full relative">
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="p-8 md:p-12 max-w-4xl mx-auto"
          >
            <motion.header variants={itemVariants} className="mb-10 flex flex-col gap-2">
              <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight">Financial Reports</h1>
              <p className="text-on-surface-variant font-medium">Generate and view financial reports based on specific criteria.</p>
            </motion.header>

            <motion.section variants={itemVariants} className="bg-surface-container-low p-8 rounded-[2.5rem] border border-surface-container-highest shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 text-secondary/10 pointer-events-none">
                <FileText className="w-48 h-48" />
              </div>
              
              <div className="relative z-10">
                <h2 className="text-2xl font-bold text-on-surface mb-6">Report Generator</h2>
                
                <form onSubmit={handleGenerateReport} className="space-y-8 max-w-2xl">
                  {/* Keperluan Laporan */}
                  <div className="space-y-3 group">
                    <label htmlFor="purpose" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors flex items-center gap-2">
                      <Filter className="w-4 h-4" />
                      Keperluan Data Laporan Keuangan
                    </label>
                    <input 
                      type="text" 
                      id="purpose"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      placeholder="Contoh: Audit Tahunan, Evaluasi Aset, dll." 
                      className="w-full px-5 py-4 bg-surface border border-surface-container-highest rounded-2xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:border-primary/30"
                      required
                    />
                  </div>

                  {/* Range Tahun */}
                  <div className="space-y-3 group">
                    <label className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Range Tahun
                    </label>
                    <div className="flex items-center gap-4">
                      <div className="flex-1 relative">
                        <select 
                          value={startYear}
                          onChange={(e) => setStartYear(e.target.value)}
                          className="w-full px-5 py-4 appearance-none bg-surface border border-surface-container-highest rounded-2xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:border-primary/30 cursor-pointer"
                        >
                          <option value="2024">2024</option>
                          <option value="2025">2025</option>
                          <option value="2026">2026</option>
                        </select>
                      </div>
                      <span className="text-on-surface-variant font-bold px-2">to</span>
                      <div className="flex-1 relative">
                        <select 
                          value={endYear}
                          onChange={(e) => setEndYear(e.target.value)}
                          className="w-full px-5 py-4 appearance-none bg-surface border border-surface-container-highest rounded-2xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:border-primary/30 cursor-pointer"
                        >
                          <option value="2024">2024</option>
                          <option value="2025">2025</option>
                          <option value="2026">2026</option>
                          <option value="2027">2027</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4">
                    <button 
                      type="submit" 
                      className="w-full sm:w-auto px-8 py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-3"
                    >
                      <Download className="w-5 h-5" />
                      Generate Report
                    </button>
                  </div>
                </form>
              </div>
            </motion.section>
            
          </motion.div>
        </main>
      </div>
    </PageTransition>
  );
}