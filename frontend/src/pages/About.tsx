import React from 'react';
import { motion } from 'motion/react';
import { Shield, Anchor, Leaf, Box, Cog, CheckCircle, Scale, Building2, Calendar, Target, Flag, Compass, ScrollText, Users, Award, Phone, Mail, MapPin } from 'lucide-react';
import AuthTopNav from '../components/AuthTopNav';
import PageTransition from '../components/PageTransition';
import Footer from '../components/Footer';
import mmiLogo from '../assets/LOGO MMI final Horizontal.png';
import mmiStruktur from '../assets/struktur.png';

export default function About() {
  const safetyPoints = [
    { text: 'Aman dan selamat terhadap asset', icon: <Shield className="w-6 h-6" /> },
    { text: 'Aman dan selamat sumber daya', icon: <Anchor className="w-6 h-6" /> },
    { text: 'Aman dan selamat lingkungan', icon: <Leaf className="w-6 h-6" /> },
    { text: 'Aman dan selamat produknya', icon: <Box className="w-6 h-6" /> },
    { text: 'Aman dan selamat prosesnya', icon: <Cog className="w-6 h-6" /> },
    { text: 'Aman dan selamat digunakan atau dioperasikan', icon: <CheckCircle className="w-6 h-6" /> },
    { text: 'Aman dan selamat dalam ukuran, takaran dan timbangan (berkeadilan)', icon: <Scale className="w-6 h-6" /> }
  ];

  const purposes = [
    'Membina anggota dalam mengembangkan profesionalisme dan kompetensi kemetrologian',
    'Menegakkan imparsialitas',
    'Membangun jejaring yang terkait dengan kemetrologian',
    'Menjadi mitra pemerintah dalam penyusunan kebijakan',
    'Memberikan advokasi dan perlindungan terhadap anggota',
    'Memberikan pengabdian kepada masyarakat'
  ];

  return (
    <PageTransition>
      <div className="min-h-screen bg-surface selection:bg-primary/20">
        <AuthTopNav />

        {/* Hero Section */}
        <section className="relative pt-36 pb-16 px-6 md:px-12 overflow-hidden flex items-center justify-center">
          <div className="absolute inset-0 z-0">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl h-[500px] bg-primary/5 blur-[120px] rounded-full pointer-events-none"></div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-gold-accent/10 blur-[100px] rounded-full pointer-events-none"></div>
          </div>
          
          <div className="relative z-10 max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="text-center"
            >
              <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter text-on-surface mb-10">
                Tentang <span className="text-primary">MMI</span>
              </h1>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
              className="grid grid-cols-1 place-items-center gap-6 md:gap-8 text-center"
            >
              <img
                src={mmiLogo}
                alt="MMI Logo"
                className="w-54 md:w-74 h-auto object-contain drop-shadow-xl mx-auto"
              />
              <p className="text-xl md:text-2xl text-on-surface-variant font-medium leading-relaxed max-w-3xl mx-auto">
                Masyarakat Metrologi Indonesia hadir sebagai wadah pemersatu para metrolog untuk memastikan setiap ukur memiliki kepastian, keadilan, dan standar yang diakui.
              </p>
            </motion.div>

          </div>
        </section>
        
        {/* Struktur Organisasi Section */}
        <section className="py-24 px-6 md:px-12 relative z-10 max-w-5xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">Struktur Organisasi</h2>
            <div className="w-24 h-1 bg-primary mx-auto rounded-full mb-12"></div>
            
            <div className="glass-card p-4 md:p-8 rounded-[2rem] shadow-xl inline-block w-full overflow-hidden border border-surface-container-highest">
              <img 
                src={mmiStruktur} 
                alt="Struktur Organisasi MMI" 
                className="w-full h-auto object-contain rounded-xl hover:scale-[1.02] transition-transform duration-500" 
              />
            </div>
          </motion.div>
        </section>

        {/* Latar Belakang Section */}
        <section className="py-24 px-6 md:px-12 relative z-10 bg-surface-container-low border-y border-surface-container-highest">
          <div className="max-w-7xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <h2 className="text-4xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">Latar Belakang</h2>
              <div className="w-24 h-1 bg-gold-accent mx-auto rounded-full"></div>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <motion.div 
                initial={{ opacity: 0, x: -40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="space-y-8"
              >
                <div className="glass-card p-8 rounded-[2rem] shadow-sm relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-2 h-full bg-primary group-hover:w-4 transition-all duration-300"></div>
                  <h3 className="text-2xl font-bold mb-4 text-on-surface">Kebutuhan Masyarakat</h3>
                  <p className="text-on-surface-variant leading-relaxed mb-6">
                    Pencapaian kebenaran sebuah ukuran merupakan fondasi mutu dan kepuasan yang merefleksikan unsur keselamatan, keamanan, dan kelaikan. Hal ini sangat krusial agar terjamin:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {safetyPoints.map((point, idx) => (
                      <div key={idx} className="flex items-start gap-3 group/item">
                        <div className="text-gold-accent mt-0.5 group-hover/item:scale-110 transition-transform">{point.icon}</div>
                        <span className="text-sm font-medium text-on-surface-variant group-hover/item:text-on-surface transition-colors">{point.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="space-y-6"
              >
                {[
                  { title: "Koordinasi & Sinergi", desc: "Adanya kebutuhan kuat untuk koordinasi dan sinergi bagi para metrolog di seluruh wilayah Indonesia." },
                  { title: "Tuntutan Pengembangan", desc: "Tuntutan adaptasi dan percepatan pengembangan keilmuan serta teknologi metrologi di Indonesia." },
                  { title: "Pemahaman Masyarakat", desc: "Pencapaian pemahaman dan kesadaran masyarakat yang lebih baik terhadap penerapan metrologi di kehidupan sehari-hari." },
                  { title: "Peningkatan Profesionalisme", desc: "Tuntutan mutlak terhadap peningkatan profesionalisme dan kompetensi teknis para metrolog secara berkelanjutan." }
                ].map((item, idx) => (
                  <div key={idx} className="flex gap-6 items-start glass-card p-6 rounded-[1.5rem] hover:-translate-y-1 transition-transform cursor-default">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 text-primary font-bold text-xl">
                      0{idx + 2}
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-on-surface mb-1">{item.title}</h4>
                      <p className="text-on-surface-variant text-sm leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </motion.div>
            </div>
          </div>
        </section>

        {/* Deklarasi Section */}
        <section className="py-24 px-6 md:px-12 relative z-10 max-w-5xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="signature-gradient rounded-[3rem] p-10 md:p-16 text-white shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
            
            <div className="flex flex-col md:flex-row gap-12 items-center justify-between relative z-10">
              <div className="flex-1 text-center md:text-left">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-white font-bold text-sm mb-6 border border-white/20">
                  <ScrollText className="w-4 h-4" /> Sejarah Pembentukan
                </div>
                <h2 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight">Deklarasi MMI</h2>
                <p className="text-xl text-white/80 leading-relaxed font-medium">
                  Pembentukan suatu wadah organisasi resmi bagi para ahli dan praktisi metrologi di tingkat nasional.
                </p>
              </div>
              
              <div className="flex-1 w-full bg-surface-container-highest/20 backdrop-blur-md rounded-2xl p-8 border border-white/10">
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-gold-accent" />
                    </div>
                    <div>
                      <div className="text-sm text-white/60 font-medium uppercase tracking-wider mb-1">Tempat</div>
                      <div className="font-bold text-lg">Ruang Rapat Badan Standardisasi Nasional (BSN), Jakarta</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5 text-gold-accent" />
                    </div>
                    <div>
                      <div className="text-sm text-white/60 font-medium uppercase tracking-wider mb-1">Tanggal</div>
                      <div className="font-bold text-lg">11 Maret 2020</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5 text-gold-accent" />
                    </div>
                    <div>
                      <div className="text-sm text-white/60 font-medium uppercase tracking-wider mb-1">Nama Resmi</div>
                      <div className="font-bold text-lg">Masyarakat Metrologi Indonesia (MMI)</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Visi Misi Section */}
        <section className="py-24 px-6 md:px-12 relative z-10 bg-surface-container-low border-y border-surface-container-highest">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="glass-card p-12 rounded-[3rem] relative overflow-hidden group hover:shadow-xl transition-all border-t-[6px] border-gold-accent"
            >
              <div className="w-16 h-16 rounded-2xl bg-gold-accent/10 flex items-center justify-center mb-8">
                <Compass className="w-8 h-8 text-gold-accent" />
              </div>
              <h3 className="text-3xl font-bold mb-6 text-on-surface">Visi</h3>
              <p className="text-xl text-on-surface-variant leading-relaxed">
                Terwujudnya profesionalisme praktisi metrologi untuk meningkatkan kualitas hidup masyarakat dan daya saing bangsa.
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="glass-card p-12 rounded-[3rem] relative overflow-hidden group hover:shadow-xl transition-all border-t-[6px] border-primary"
            >
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-8">
                <Target className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-3xl font-bold mb-6 text-on-surface">Misi</h3>
              <p className="text-xl text-on-surface-variant leading-relaxed">
                Memfasilitasi para praktisi Metrologi dalam mengembangkan profesionalisme dan kompetensinya melalui berbagai inisiatif strategis.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Azas & Tujuan Section */}
        <section className="py-24 px-6 md:px-12 relative z-10 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Azas & Sifat */}
            <motion.div 
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:col-span-5 space-y-8"
            >
              <h2 className="text-3xl md:text-4xl font-bold text-on-surface tracking-tight">Azas & Sifat</h2>
              
              <div className="glass-card p-8 rounded-3xl border-l-4 border-l-primary hover:translate-x-2 transition-transform cursor-default">
                <div className="flex gap-4 items-start">
                  <div className="mt-1"><Flag className="w-6 h-6 text-primary" /></div>
                  <div>
                    <h4 className="font-bold text-lg mb-2 text-on-surface">Landasan Ideologis</h4>
                    <p className="text-on-surface-variant leading-relaxed">Berazaskan Pancasila dan berdasarkan Undang–Undang Dasar 1945.</p>
                  </div>
                </div>
              </div>

              <div className="glass-card p-8 rounded-3xl border-l-4 border-l-gold-accent hover:translate-x-2 transition-transform cursor-default">
                <div className="flex gap-4 items-start">
                  <div className="mt-1"><Award className="w-6 h-6 text-gold-accent" /></div>
                  <div>
                    <h4 className="font-bold text-lg mb-2 text-on-surface">Sifat Organisasi</h4>
                    <p className="text-on-surface-variant leading-relaxed">
                      MMI adalah organisasi profesi yang menghimpun para praktisi metrologi yang bersifat ketidakberpihakan, mandiri, nirlaba, dan non partisan (bukan organisasi partai), yang dijiwai secara mendalam dengan kode etik profesi.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Tujuan */}
            <motion.div 
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:col-span-7 glass-card p-10 md:p-14 rounded-[3rem] shadow-xl relative overflow-hidden"
            >
              <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>
              
              <h2 className="text-3xl md:text-4xl font-bold text-on-surface tracking-tight mb-8">Tujuan Kami</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 relative z-10">
                {purposes.map((purpose, idx) => (
                  <div key={idx} className="flex gap-4 items-start group">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-primary group-hover:text-white transition-colors text-primary font-bold text-sm">
                      {idx + 1}
                    </div>
                    <p className="text-on-surface-variant font-medium leading-relaxed group-hover:text-on-surface transition-colors">
                      {purpose}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Hubungi Kami Section */}
        <section className="py-24 px-6 md:px-12 relative z-10 bg-surface-container-low border-t border-surface-container-highest">
          <div className="max-w-5xl mx-auto text-center">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-16"
            >
              <h2 className="text-4xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">Hubungi Kami</h2>
              <p className="text-lg text-on-surface-variant max-w-2xl mx-auto">Untuk informasi lebih lanjut terkait pendaftaran, acara, atau kemitraan strategis.</p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="glass-card p-10 rounded-[2.5rem] flex flex-col items-center hover:-translate-y-2 transition-transform shadow-sm border-t-4 border-primary"
              >
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6 text-primary">
                  <Mail className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-on-surface">Email</h3>
                <p className="text-on-surface-variant text-center font-medium">Sekretariat.mmi.metrologi@gmail.com</p>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="glass-card p-10 rounded-[2.5rem] flex flex-col items-center hover:-translate-y-2 transition-transform shadow-sm border-t-4 border-gold-accent"
              >
                <div className="w-16 h-16 rounded-full bg-gold-accent/10 flex items-center justify-center mb-6 text-gold-accent">
                  <Phone className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-on-surface">Telepon</h3>
                <p className="text-on-surface-variant text-center font-medium">0882 2404 5267</p>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 }}
                className="glass-card p-10 rounded-[2.5rem] flex flex-col items-center hover:-translate-y-2 transition-transform shadow-sm border-t-4 border-primary"
              >
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6 text-primary">
                  <MapPin className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-on-surface">Alamat</h3>
                <p className="text-on-surface-variant text-center font-medium">Laboratorium Standar Nasional Satuan Ukuran BS Muncul Setu Kota Tangerang Selatan Banten</p>
              </motion.div>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    </PageTransition>
  );
}
