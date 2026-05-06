<<<<<<< HEAD
import { ArrowRight, Shield, Globe, Crown, Lock, Eye, Database, ChevronRight, Check, X, Target, Compass, Flag } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import PageTransition from '../components/PageTransition';
import AuthTopNav from '../components/AuthTopNav';
import { useAuth } from '../context/AuthContext';
import event1 from '../assets/dokum1.png';
import event2 from '../assets/event2.png';
import event3 from '../assets/event3.png';
import mmiLogo from '../assets/mmi-logo.png';
import sertifikat from '../assets/sertifikat.png';
=======
import { ArrowRight, Shield, Globe, Crown, Lock, Eye, Database, ChevronRight, Check, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import PageTransition from '../components/PageTransition';
import AuthTopNav from '../components/AuthTopNav';
import { useAuth } from '../context/AuthContext';
>>>>>>> origin/main

export default function Landing() {
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (location.hash === '#membership') {
      const element = document.getElementById('membership');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location]);

<<<<<<< HEAD
  const [currentSlide, setCurrentSlide] = useState(0);
  
  const eventSlides = [
    {
      image: event1,
      title: 'Seminar Metrologi: World Metrology Day 2025',
      date: 'Seminar'
    },
    {
      image: event2,
      title: 'Bulan Mutu Nasional (BMN) 2024',
      date: 'Seminar'
    },
    {
      image: event3,
      title: 'Bulan Mutu Nasional (BMN) 2025',
      date: 'Seminar'
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % eventSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [eventSlides.length]);

  const stats = [
    { label: 'Member Aktif', value: '407' },
    { label: 'Acara', value: '50+' },
    { label: 'Sertifikasi', value: '3+' },
    { label: 'Kepuasan', value: '98%' },
  ];



=======
  const stats = [
    { label: 'Assets Secured', value: '$2.4B+' },
    { label: 'Global Vaults', value: '12' },
    { label: 'Elite Members', value: '500' },
    { label: 'Uptime', value: '99.99%' },
  ];

  const processSteps = [
    {
      icon: Lock,
      title: 'Secure Ingestion',
      description: 'Your physical and digital assets are cataloged using military-grade encryption protocols.'
    },
    {
      icon: Database,
      title: 'Immutable Storage',
      description: 'Data is distributed across our global network of redundant, climate-controlled vaults.'
    },
    {
      icon: Eye,
      title: 'Curated Access',
      description: 'View your portfolio through our immersive, high-fidelity digital gallery interface.'
    }
  ];

>>>>>>> origin/main
  return (
    <PageTransition>
      <div className="min-h-screen bg-surface relative overflow-hidden">
        {/* Natural Organic Background Blobs */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[5%] -left-[10%] w-[50%] h-[50%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob"></div>
          <div className="absolute top-[20%] -right-[15%] w-[60%] h-[60%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob" style={{animationDelay: '-5s'}}></div>
          <div className="absolute bottom-[10%] left-[20%] w-[40%] h-[40%] rounded-[100%] bg-primary-fixed/20 blur-[120px] organic-blob" style={{animationDelay: '-12s'}}></div>
        </div>

        <AuthTopNav />
        
        {/* Hero Section */}
        <section className="relative z-10 pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-12">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="flex-1 space-y-8"
          >
            <div className="inline-block px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-bold tracking-widest uppercase">
<<<<<<< HEAD
              Organisasi
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold text-on-surface tracking-tighter leading-[1.1]">
              Masyarakat Metrologi <br/>
              <span className="inline-block text-white signature-gradient px-6 py-2 mt-3 rounded-2xl">Indonesia.</span>
            </h1>
            <p className="text-lg text-on-surface-variant max-w-xl leading-relaxed">
              Terwujudnya profesionalisme praktisi metrologi untuk meningkatkan kualitas hidup masyarakat dan daya saing bangsa.
            </p>
            <div className="flex flex-wrap gap-4 pt-4">
              <Link to={isAuthenticated ? "/dashboard" : "/register"} className="px-8 py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center gap-2 group">
                {isAuthenticated ? 'Buka Dashboard' : 'Request Access'} <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/events" className="px-8 py-4 bg-surface-container-low text-on-surface font-bold rounded-xl hover:bg-surface-container-highest transition-all">
                Lihat Event
=======
              The Future of Curation
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold text-on-surface tracking-tighter leading-[1.1]">
              Preserve your <br/>
              <span className="text-transparent bg-clip-text signature-gradient">legacy.</span>
            </h1>
            <p className="text-lg text-on-surface-variant max-w-xl leading-relaxed">
              MMI provides an elite digital vault for your most valuable assets, memories, and architectural blueprints. Engineered for eternity.
            </p>
            <div className="flex flex-wrap gap-4 pt-4">
              <Link to={isAuthenticated ? "/dashboard" : "/register"} className="px-8 py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center gap-2 group">
                {isAuthenticated ? 'Open Dashboard' : 'Request Access'} <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/events" className="px-8 py-4 bg-surface-container-low text-on-surface font-bold rounded-xl hover:bg-surface-container-highest transition-all">
                View Exhibitions
>>>>>>> origin/main
              </Link>
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
            className="flex-1 relative w-full"
          >
            <div className="absolute inset-0 bg-primary/20 blur-[100px] rounded-full"></div>
            <div className="relative aspect-[4/3] md:aspect-auto md:h-[600px] rounded-3xl overflow-hidden shadow-2xl border border-surface-container-highest group">
              <img 
<<<<<<< HEAD
                src={event1}
=======
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCAB8m86llEZzpx_t47YpYLDEqgNDrZBcFQYAaEbtqtJEzMTgAEl0MBqcdd2-IkAh31Q5adG9suXvSyB4ghJL1ptvyxXxbx1a3NdRRyM74SlkHqNd0dEGK_qBE4cKOBXkRcNvr2fqVl2t-ilTQszkEBiH9AKO5MPlRsdohGnJ-c_2VhZ4jRs4q7uhv3nGg7Oh62t13fnxae4uAcpFuFdbcopAWO1wH2Xq9SnpwGIIjQlio6dGKBGwnpID9E5WS1DMBkiEmez0_ivSvl" 
>>>>>>> origin/main
                alt="Abstract Architecture" 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-8">
<<<<<<< HEAD
                <p className="text-white font-medium tracking-wide">Masyarakat Metrologi Indonesia</p>
=======
                <p className="text-white font-medium tracking-wide">The Emerald Vault, Geneva</p>
>>>>>>> origin/main
              </div>
            </div>
          </motion.div>
        </section>

        {/* Statistics Section */}
        <section className="relative z-10 py-12 border-y border-surface-container-highest bg-surface-container-low/30 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-6 md:px-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 divide-x divide-surface-container-highest/0 md:divide-surface-container-highest">
              {stats.map((stat, index) => (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  key={index} 
                  className="text-center md:px-4"
                >
                  <div className="text-4xl md:text-5xl font-extrabold text-primary mb-2">{stat.value}</div>
                  <div className="text-sm font-bold uppercase tracking-widest text-secondary">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

<<<<<<< HEAD

        {/* Profile Section */}
        <section className="relative z-10 py-24 px-6 md:px-12 max-w-7xl mx-auto">
          {/* Centered Top: Title & Logo */}
          <div className="flex flex-col items-center text-center mb-24 relative">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-full bg-primary/5 blur-[100px] rounded-[100%] z-0 pointer-events-none"></div>
            
            <motion.div 
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              className="relative z-10 max-w-3xl mb-12"
            >
              <h1 className="relative font-extrabold tracking-tighter leading-[1] mb-8">
                <span className="block text-gold-accent uppercase tracking-[0.2em] text-2xl md:text-4xl mb-4 drop-shadow-sm">Profile</span>
                <span className="block text-primary text-7xl md:text-9xl drop-shadow-2xl">MMI</span>
              </h1>
              
              <div className="flex flex-col items-center gap-6">
                <div className="flex gap-3 items-center">
                  <div className="h-[2px] w-16 bg-primary/20 rounded-full"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-gold-accent shadow-[0_0_10px_rgba(197,168,128,0.6)]"></div>
                  <div className="h-[2px] w-16 bg-primary/20 rounded-full"></div>
                </div>                
                           
              </div>
            </motion.div>

            <motion.div 
              initial={{ scale: 0.8, opacity: 0, rotate: -5 }}
              whileInView={{ scale: 1, opacity: 1, rotate: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 100, damping: 20 }}
              className="relative z-10 w-48 h-48 md:w-64 md:h-64 rounded-[3rem] bg-surface-container-low shadow-2xl p-8 transform hover:scale-105 hover:rotate-3 hover:shadow-primary/20 transition-all duration-500 border border-surface-container-highest cursor-pointer group"
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 to-transparent opacity-0 group-hover:opacity-100 rounded-[3rem] transition-opacity duration-500"></div>
              <img src={mmiLogo} alt="MMI Logo" className="w-full h-full object-contain relative z-10 drop-shadow-xl group-hover:scale-105 transition-transform duration-500" />
            </motion.div>
          </div>

          {/* Bottom: Visi, Misi, Tujuan Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
            {/* Visi */}
            <motion.div 
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={{ y: -8, scale: 1.01 }}
              transition={{ delay: 0.1, duration: 0.4 }}
              className="md:col-span-2 signature-gradient text-white p-10 md:p-14 rounded-[3rem] shadow-2xl relative overflow-hidden group cursor-pointer"
            >
              <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3 transition-transform duration-700 group-hover:scale-150 group-hover:bg-white/20"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-gold-accent/10 rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3"></div>
              
              <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-8 md:gap-12 text-center md:text-left">
                <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-white/10 flex items-center justify-center shrink-0 group-hover:rotate-12 transition-transform duration-500 backdrop-blur-md border border-white/20">
                  <Compass className="w-10 h-10 md:w-12 md:h-12 text-gold-accent" />
                </div>
                <div>
                  <h3 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">Visi</h3>
                  <p className="text-white/95 leading-relaxed font-medium text-xl md:text-2xl">
                    Terwujudnya profesionalisme praktisi metrologi untuk meningkatkan kualitas hidup masyarakat dan daya saing bangsa.
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Misi */}
            <motion.div 
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={{ y: -8 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="glass-card p-10 md:p-12 rounded-[3rem] hover:shadow-2xl transition-all duration-500 border-t-[8px] border-t-primary group cursor-pointer relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl transform translate-x-1/2 -translate-y-1/2 group-hover:bg-primary/10 transition-colors duration-500"></div>
              <div className="relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500">
                  <Target className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-3xl font-bold mb-6 text-on-surface tracking-tight group-hover:text-primary transition-colors">Misi</h3>
                <ul className="text-on-surface-variant leading-relaxed space-y-4 text-lg">
                  <li className="flex gap-4 group/item hover:text-on-surface transition-colors">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2.5 shrink-0 group-hover/item:scale-150 transition-transform" />
                    <span>Memfasilitasi para praktisi Metrologi dalam mengembangkan profesionalisme dan kompetensinya.</span>
                  </li>
                </ul>
              </div>
            </motion.div>

            {/* Tujuan */}
            <motion.div 
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={{ y: -8 }}
              transition={{ delay: 0.3, duration: 0.4 }}
              className="glass-card p-10 md:p-12 rounded-[3rem] hover:shadow-2xl transition-all duration-500 md:translate-y-12 border-t-[8px] border-t-gold-accent group cursor-pointer relative overflow-hidden"
            >
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-gold-accent/5 rounded-full blur-2xl transform translate-x-1/2 translate-y-1/2 group-hover:bg-gold-accent/10 transition-colors duration-500"></div>
              <div className="relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-gold-accent/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-500">
                  <Flag className="w-8 h-8 text-gold-accent" />
                </div>
                <h3 className="text-3xl font-bold mb-6 text-on-surface tracking-tight group-hover:text-gold-accent transition-colors">Tujuan</h3>
                <p className="text-on-surface-variant leading-relaxed text-lg group-hover:text-on-surface transition-colors">
                  Membina anggota dalam mengembangkan profesionalisme dan kompetensi kemetrologian. Menegakkan imparsialitas. Membangun jejaring yang terkait dengan kemetrologian. Menjadi mitra pemerintah dalam penyusunan kebijakan. Memberikan advokasi dan perlindungan terhadap anggota. Memberikan pengabdian kepada masyarakat
                </p>
              </div>
            </motion.div>
=======
        {/* Process Section */}
        <section className="relative z-10 py-24 px-6 md:px-12 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">The MMI Protocol</h2>
            <p className="text-on-surface-variant max-w-2xl mx-auto leading-relaxed">A meticulous approach to preserving what matters most to your legacy.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {processSteps.map((step, index) => (
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.2 }}
                key={index} 
                className={`group relative p-10 rounded-[2.5rem] glass-card transition-all hover:shadow-xl ${index === 1 ? 'md:mt-12' : ''}`}
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-150"></div>
                <div className="relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-surface-container-low flex items-center justify-center mb-6 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                    <step.icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-on-surface mb-3">{step.title}</h3>
                  <p className="text-on-surface-variant leading-relaxed">{step.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Features Bento Grid */}
        <section className="relative z-10 py-24 px-6 md:px-12">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">Uncompromising Standards</h2>
              <p className="text-on-surface-variant max-w-2xl mx-auto">Built on a foundation of absolute security and aesthetic perfection.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <motion.div 
                whileHover={{ y: -5 }}
                className="md:col-span-2 glass-card p-10 rounded-[2.5rem] shadow-sm"
              >
                <Shield className="w-12 h-12 text-gold-accent mb-6" />
                <h3 className="text-2xl font-bold mb-3">Military-Grade Encryption</h3>
                <p className="text-on-surface-variant leading-relaxed">Your archives are protected by state-of-the-art cryptographic protocols, ensuring that only you and your designated heirs can access your legacy.</p>
              </motion.div>
              <motion.div 
                whileHover={{ y: -5 }}
                className="glass-card p-10 rounded-[2.5rem] shadow-sm"
              >
                <Globe className="w-12 h-12 text-gold-accent mb-6" />
                <h3 className="text-2xl font-bold mb-3">Global Access</h3>
                <p className="text-on-surface-variant leading-relaxed">Retrieve your assets from any location, at any time, through our highly redundant global network.</p>
              </motion.div>
              <motion.div 
                whileHover={{ y: -5 }}
                className="glass-card p-10 rounded-[2.5rem] shadow-sm"
              >
                <Crown className="w-12 h-12 text-gold-accent mb-6" />
                <h3 className="text-2xl font-bold mb-3">Elite Concierge</h3>
                <p className="text-on-surface-variant leading-relaxed">24/7 dedicated support for our premium members.</p>
              </motion.div>
              <motion.div 
                whileHover={{ y: -5 }}
                className="md:col-span-2 glass-card p-10 rounded-[2.5rem] shadow-sm relative overflow-hidden group"
              >
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold mb-3 text-on-surface">Curated Exhibitions</h3>
                    <p className="text-on-surface-variant max-w-md">Gain exclusive access to private digital galleries and architectural showcases reserved only for MMI members.</p>
                    <Link to="/events" className="mt-6 inline-flex items-center gap-2 font-bold text-primary hover:text-gold-accent transition-colors group/link">
                      Explore Events <ChevronRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                  <div className="w-full md:w-64 h-40 rounded-xl overflow-hidden shadow-inner">
                    <img 
                      src="https://picsum.photos/seed/gallery/600/400" 
                      alt="Gallery Preview" 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
                <div className="absolute right-0 bottom-0 w-64 h-64 bg-primary/5 blur-[50px] rounded-full"></div>
              </motion.div>
            </div>
>>>>>>> origin/main
          </div>
        </section>

        {/* Membership / Pricing Section */}
        <section id="membership" className="relative z-10 py-24 px-6 md:px-12 max-w-7xl mx-auto">
          <div className="text-center mb-16">
<<<<<<< HEAD
            <h2 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">Keanggotaan MMI</h2>
            <p className="text-on-surface-variant max-w-2xl mx-auto">Daftar Keanggotaan MMI</p>
=======
            <h2 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">Membership Tiers</h2>
            <p className="text-on-surface-variant max-w-2xl mx-auto">Choose the level of access that suits your legacy preservation needs.</p>
>>>>>>> origin/main
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto items-center">
            {/* Non-Member / Free Tier */}
            <motion.div 
              whileHover={{ y: -8 }}
              className="glass-card p-10 md:p-12 rounded-[2.5rem] flex flex-col transition-all hover:shadow-xl"
            >
              <div className="mb-8">
                <h3 className="text-2xl font-bold text-on-surface mb-2">Non-Member</h3>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-4xl font-extrabold text-on-surface">IDR 0</span>
<<<<<<< HEAD
                  <span className="text-on-surface-variant font-medium">/ selamanya</span>
                </div>
                <p className="text-on-surface-variant">Akses umum.</p>
=======
                  <span className="text-on-surface-variant font-medium">/ forever</span>
                </div>
                <p className="text-on-surface-variant">Basic access to public exhibitions and limited digital gallery previews.</p>
>>>>>>> origin/main
              </div>
              
              <div className="flex-1 space-y-4 mb-8">
                <div className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
<<<<<<< HEAD
                  <span className="text-on-surface">Akses ke event MMI</span>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <span className="text-on-surface">Akses ke sertifikasi MMI</span>
                </div>
                <div className="flex items-start gap-3 opacity-50">
                  <X className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
                  <span className="text-on-surface-variant line-through">Potongan pembelian dokumen</span>
                </div>
                <div className="flex items-start gap-3 opacity-50">
                  <X className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
                  <span className="text-on-surface-variant line-through">Potongan harga pendaftaran event MMI</span>
=======
                  <span className="text-on-surface">Access to public exhibitions</span>
                </div>
                <div className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <span className="text-on-surface">Basic newsletter updates</span>
                </div>
                <div className="flex items-start gap-3 opacity-50">
                  <X className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
                  <span className="text-on-surface-variant line-through">Private vault storage</span>
                </div>
                <div className="flex items-start gap-3 opacity-50">
                  <X className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
                  <span className="text-on-surface-variant line-through">Exclusive gala invitations</span>
                </div>
                <div className="flex items-start gap-3 opacity-50">
                  <X className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
                  <span className="text-on-surface-variant line-through">24/7 Elite Concierge</span>
>>>>>>> origin/main
                </div>
              </div>

              <Link to="/register" className="w-full py-4 bg-surface border border-surface-container-highest text-on-surface font-bold rounded-xl hover:bg-surface-container-highest transition-all text-center block">
<<<<<<< HEAD
                Daftar sebagai Non-Member
=======
                Join as Non-Member
>>>>>>> origin/main
              </Link>
            </motion.div>

            {/* Elite Member Tier */}
            <motion.div 
              whileHover={{ y: -8 }}
              className="signature-gradient p-10 md:p-12 rounded-[2.5rem] shadow-2xl flex flex-col relative overflow-hidden transition-all text-white scale-[1.02] z-10"
            >
              <div className="absolute top-0 right-0 bg-primary-container text-gold-accent border-b border-l border-white/10 text-xs font-bold uppercase tracking-widest py-1.5 px-5 rounded-bl-2xl">
                Recommended
              </div>
              <div className="absolute -right-16 -top-16 w-64 h-64 bg-secondary/20 rounded-full blur-3xl pointer-events-none organic-blob"></div>
              
              <div className="mb-8 relative z-10">
                <h3 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
<<<<<<< HEAD
                  <Crown className="w-6 h-6 text-secondary" />Member
                </h3>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-4xl font-extrabold text-white">IDR 500.000</span>
                  <span className="text-white/70 font-medium">/ year</span>
                </div>
                <p className="text-white/80">Akses umum dan benefit tambahan.</p>
=======
                  <Crown className="w-6 h-6 text-secondary" /> Elite Member
                </h3>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-4xl font-extrabold text-white">IDR 15.000.000</span>
                  <span className="text-white/70 font-medium">/ year</span>
                </div>
                <p className="text-white/80">Full access to the MMI protocol, private vaults, and exclusive global events.</p>
>>>>>>> origin/main
              </div>
              
              <div className="flex-1 space-y-4 mb-10 relative z-10">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-secondary" />
                  </div>
<<<<<<< HEAD
                  <span className="text-white font-medium">Akses ke event MMI</span>
=======
                  <span className="text-white font-medium">Unlimited private vault storage</span>
>>>>>>> origin/main
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-secondary" />
                  </div>
<<<<<<< HEAD
                  <span className="text-white font-medium">Akses ke sertifikasi MMI</span>
=======
                  <span className="text-white font-medium">Military-grade encryption</span>
>>>>>>> origin/main
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-secondary" />
                  </div>
<<<<<<< HEAD
                  <span className="text-white font-medium">Potongan 60% untuk pembelian dokumen
                    standar melalui pesta.bsn.go.id</span>
=======
                  <span className="text-white font-medium">VIP access to all exhibitions</span>
>>>>>>> origin/main
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-secondary" />
                  </div>
<<<<<<< HEAD
                  <span className="text-white font-medium">Potongan 20% untuk keikutsertaan webinar/ pelatihan MMI</span>
=======
                  <span className="text-white font-medium">Exclusive gala & summit invites</span>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-secondary" />
                  </div>
                  <span className="text-white font-medium">24/7 Elite Concierge support</span>
>>>>>>> origin/main
                </div>
              </div>

              <Link to="/register" className="w-full py-4 bg-white text-primary font-bold rounded-xl hover:scale-[1.02] transition-transform text-center block relative z-10 shadow-lg">
                Apply for Elite
              </Link>
            </motion.div>
          </div>
        </section>
<<<<<<< HEAD

        {/* Past Events Slider Section */}
        <section className="relative z-10 py-16 w-full overflow-hidden bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-6 mb-12">
            <div>
              <h2 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight mb-2">Dokumentasi Event</h2>
            </div>
            <Link to="/events" className="px-6 py-3 signature-gradient text-white font-bold rounded-xl shadow-lg hover:shadow-primary/30 transition-all hover:-translate-y-1 flex items-center gap-2 group whitespace-nowrap">
              Lihat Semua Event <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="relative w-full h-[400px] md:h-[600px] shadow-2xl group overflow-hidden">
            <div 
              className="flex w-full h-full transition-transform duration-[1500ms] ease-[cubic-bezier(0.25,1,0.5,1)]"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {eventSlides.map((slide, index) => (
                <div 
                  key={index}
                  className="w-full h-full flex-shrink-0 relative"
                >
                  <img src={slide.image} alt={slide.title} className="w-full h-full object-cover transform scale-105 group-hover:scale-100 transition-transform duration-[10s]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-8 md:p-12 lg:px-24">
                    <div className="inline-block px-4 py-1.5 rounded-full bg-gold-accent text-white text-sm font-bold w-fit mb-3 shadow-md">
                      {slide.date}
                    </div>
                    <h3 className="text-3xl md:text-5xl font-extrabold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">{slide.title}</h3>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Slider Indicators */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-3 z-20 bg-black/20 px-4 py-2 rounded-full backdrop-blur-sm">
              {eventSlides.map((_, index) => (
                <button 
                  key={index} 
                  onClick={() => setCurrentSlide(index)}
                  className={`h-2 rounded-full transition-all duration-300 ${index === currentSlide ? 'w-8 bg-gold-accent' : 'w-2 bg-white/60 hover:bg-white'}`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Features Bento Grid (Sertifikasi) */}
        <section className="relative z-10 py-24 px-6 md:px-12">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">Sertifikasi Personel</h2>
              <p className="text-on-surface-variant max-w-2xl mx-auto">Memberikan pengakuan formal atas pengetahuan, pengalaman, dan keterampilan praktisi untuk memenuhi kebutuhan industri dan persyaratan akreditasi.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <motion.div 
                whileHover={{ y: -5 }}
                className="md:col-span-2 glass-card p-10 rounded-[2.5rem] shadow-sm"
              >
                <Shield className="w-12 h-12 text-gold-accent mb-6"/>
                <h3 className="text-2xl font-bold mb-3">Evaluasi Objektif & Independen</h3>
                <p className="text-on-surface-variant leading-relaxed">Setiap portofolio aplikasi dievaluasi secara ketat oleh Panel Peninjau teknis ahli, dan diputuskan oleh Komite Persetujuan independen untuk menjamin integritas dan imparsialitas proses sertifikasi.</p>
              </motion.div>
              
              <motion.div 
                whileHover={{ y: -5 }}
                className="md:row-span-2 glass-card p-6 rounded-[2.5rem] shadow-sm relative overflow-hidden group flex items-center justify-center bg-white/40 dark:bg-black/20"
              >
                <div className="w-full h-full rounded-2xl overflow-hidden relative flex items-center justify-center">
                  <div className="absolute inset-0 bg-gradient-to-tr from-gold-accent/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10 pointer-events-none"></div>
                  <img 
                    src={sertifikat}
                    alt="Sertifikat MMI" 
                    className="w-full h-full object-contain drop-shadow-xl group-hover:scale-[1.03] transition-transform duration-700 relative z-0"
                  />
                </div>
              </motion.div>

              <motion.div 
                whileHover={{ y: -5 }}
                className="glass-card p-10 rounded-[2.5rem] shadow-sm"
              >
                <Globe className="w-12 h-12 text-gold-accent mb-6" />
                <h3 className="text-2xl font-bold mb-3">Fokus pada Standar ISO</h3>
                <p className="text-on-surface-variant leading-relaxed">Memberikan bukti formal yang solid untuk memenuhi syarat kompetensi individu.</p>
              </motion.div>
              
              <motion.div 
                whileHover={{ y: -5 }}
                className="glass-card p-10 rounded-[2.5rem] shadow-sm"
              >
                <Crown className="w-12 h-12 text-gold-accent mb-6" />
                <h3 className="text-2xl font-bold mb-3">Validasi Kompetensi Berkelanjutan</h3>
                <p className="text-on-surface-variant leading-relaxed">Memastikan keterampilan anda selalu relevan dengan perkembangan teknologi metrologi termutakhir.</p>
              </motion.div>
              
              <motion.div 
                whileHover={{ y: -5 }}
                className="md:col-span-3 glass-card p-10 rounded-[2.5rem] shadow-sm relative overflow-hidden group"
              >
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold mb-3 text-on-surface">Buktikan Kualifikasi Anda</h3>
                    <p className="text-on-surface-variant max-w-2xl">Tingkatkan kredibilitas profesional Anda. Tunjukkan rekam jejak praktik terbaik Anda dengan menyusun portofolio dan mematuhi kode etik praktisi profesional.</p>
                    <Link to="/certification" className="mt-6 inline-flex items-center gap-2 font-bold text-primary hover:text-gold-accent transition-colors group/link">
                      Lihat Sertifikasi <ChevronRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
                <div className="absolute right-0 bottom-0 w-64 h-64 bg-primary/5 blur-[50px] rounded-full"></div>
              </motion.div>
            </div>
          </div>
        </section>
        
        {/* CTA Section */}
        <section className="relative z-10 py-24 px-6 md:px-12 max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-6">Siap Menjadi Bagian dari Profesional Metrologi Indonesia?</h2>
          <p className="text-xl text-on-surface-variant mb-10">Bergabunglah dengan jaringan eksklusif praktisi kalibrasi dan tingkatkan standar kompetensi Anda bersama MMI.</p>
          <Link to="/register" className="inline-flex px-10 py-5 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all items-center gap-3 text-lg">
            Daftar Member Sekarang <ArrowRight className="w-6 h-6" />
=======
        
        {/* CTA Section */}
        <section className="relative z-10 py-24 px-6 md:px-12 max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-6">Ready to secure your legacy?</h2>
          <p className="text-xl text-on-surface-variant mb-10">Join the exclusive network of visionaries preserving their heritage with MMI.</p>
          <Link to="/register" className="inline-flex px-10 py-5 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all items-center gap-3 text-lg">
            Apply for Membership <ArrowRight className="w-6 h-6" />
>>>>>>> origin/main
          </Link>
        </section>

        {/* Footer */}
        <footer className="relative z-10 py-12 text-center border-t border-surface-container-highest">
          <p className="text-on-surface-variant font-medium">© 2026 MMI. All rights reserved.</p>
        </footer>
      </div>
    </PageTransition>
  );
}
