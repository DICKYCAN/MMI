import { ArrowRight, Shield, Globe, Crown, Lock, Eye, Database, ChevronRight, Check, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import PageTransition from '../components/PageTransition';
import AuthTopNav from '../components/AuthTopNav';
import { useAuth } from '../context/AuthContext';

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
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCAB8m86llEZzpx_t47YpYLDEqgNDrZBcFQYAaEbtqtJEzMTgAEl0MBqcdd2-IkAh31Q5adG9suXvSyB4ghJL1ptvyxXxbx1a3NdRRyM74SlkHqNd0dEGK_qBE4cKOBXkRcNvr2fqVl2t-ilTQszkEBiH9AKO5MPlRsdohGnJ-c_2VhZ4jRs4q7uhv3nGg7Oh62t13fnxae4uAcpFuFdbcopAWO1wH2Xq9SnpwGIIjQlio6dGKBGwnpID9E5WS1DMBkiEmez0_ivSvl" 
                alt="Abstract Architecture" 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-8">
                <p className="text-white font-medium tracking-wide">The Emerald Vault, Geneva</p>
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
          </div>
        </section>

        {/* Membership / Pricing Section */}
        <section id="membership" className="relative z-10 py-24 px-6 md:px-12 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight mb-4">Membership Tiers</h2>
            <p className="text-on-surface-variant max-w-2xl mx-auto">Choose the level of access that suits your legacy preservation needs.</p>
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
                  <span className="text-on-surface-variant font-medium">/ forever</span>
                </div>
                <p className="text-on-surface-variant">Basic access to public exhibitions and limited digital gallery previews.</p>
              </div>
              
              <div className="flex-1 space-y-4 mb-8">
                <div className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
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
                </div>
              </div>

              <Link to="/register" className="w-full py-4 bg-surface border border-surface-container-highest text-on-surface font-bold rounded-xl hover:bg-surface-container-highest transition-all text-center block">
                Join as Non-Member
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
                  <Crown className="w-6 h-6 text-secondary" /> Elite Member
                </h3>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-4xl font-extrabold text-white">IDR 15.000.000</span>
                  <span className="text-white/70 font-medium">/ year</span>
                </div>
                <p className="text-white/80">Full access to the MMI protocol, private vaults, and exclusive global events.</p>
              </div>
              
              <div className="flex-1 space-y-4 mb-10 relative z-10">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-secondary" />
                  </div>
                  <span className="text-white font-medium">Unlimited private vault storage</span>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-secondary" />
                  </div>
                  <span className="text-white font-medium">Military-grade encryption</span>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-secondary" />
                  </div>
                  <span className="text-white font-medium">VIP access to all exhibitions</span>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-secondary" />
                  </div>
                  <span className="text-white font-medium">Exclusive gala & summit invites</span>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-secondary" />
                  </div>
                  <span className="text-white font-medium">24/7 Elite Concierge support</span>
                </div>
              </div>

              <Link to="/register" className="w-full py-4 bg-white text-primary font-bold rounded-xl hover:scale-[1.02] transition-transform text-center block relative z-10 shadow-lg">
                Apply for Elite
              </Link>
            </motion.div>
          </div>
        </section>
        
        {/* CTA Section */}
        <section className="relative z-10 py-24 px-6 md:px-12 max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-6">Ready to secure your legacy?</h2>
          <p className="text-xl text-on-surface-variant mb-10">Join the exclusive network of visionaries preserving their heritage with MMI.</p>
          <Link to="/register" className="inline-flex px-10 py-5 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all items-center gap-3 text-lg">
            Apply for Membership <ArrowRight className="w-6 h-6" />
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
