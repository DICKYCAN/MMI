import { Shield, Key, User } from 'lucide-react';
import { motion, Variants } from 'framer-motion';
import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';

export default function Profile() {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  return (
    <PageTransition>
      <div className="h-screen bg-surface flex relative overflow-hidden">
        <AppSidebar />
        
        <main className="flex-1 overflow-y-auto pt-16 md:pt-0">
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="p-8 md:p-12 max-w-4xl mx-auto"
          >
            <motion.header variants={itemVariants} className="mb-10">
              <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight mb-2">Profile Hub</h1>
              <p className="text-on-surface-variant font-medium">Manage your identity and security preferences.</p>
            </motion.header>

            <div className="space-y-8">
              {/* Profile Header */}
              <motion.section variants={itemVariants} className="bg-surface-container-low p-8 rounded-3xl border border-surface-container-highest flex flex-col md:flex-row items-center gap-8 hover:shadow-md transition-shadow">
                <div className="relative">
                  <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-surface shadow-xl bg-surface-container-highest flex items-center justify-center">
                    <User className="w-16 h-16 text-secondary" />
                  </div>
                </div>
                <div className="flex-1 text-center md:text-left">
                  <h2 className="text-2xl font-bold text-on-surface mb-1">Alexander Wright</h2>
                </div>
              </motion.section>

              {/* Personal Information */}
              <motion.section variants={itemVariants} className="bg-surface-container-low p-8 rounded-3xl border border-surface-container-highest hover:shadow-md transition-shadow">
                <h3 className="text-xl font-bold text-on-surface mb-6">Personal Information</h3>
                <form className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2 group">
                      <label className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">First Name</label>
                      <input 
                        type="text" 
                        defaultValue="Alexander"
                        className="w-full px-4 py-3.5 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:border-primary/30"
                      />
                    </div>
                    <div className="space-y-2 group">
                      <label className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">Last Name</label>
                      <input 
                        type="text" 
                        defaultValue="Wright"
                        className="w-full px-4 py-3.5 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:border-primary/30"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2 group">
                      <label className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">Email Address</label>
                      <input 
                        type="email" 
                        defaultValue="alexander.wright@heritage.com"
                        className="w-full px-4 py-3.5 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:border-primary/30"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button type="button" className="px-6 py-3 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all active:scale-95">
                      Save Changes
                    </button>
                  </div>
                </form>
              </motion.section>

              {/* Security */}
              <motion.section variants={itemVariants} className="bg-surface-container-low p-8 rounded-3xl border border-surface-container-highest hover:shadow-md transition-shadow">
                <h3 className="text-xl font-bold text-on-surface mb-6">Account Security</h3>
                <div className="space-y-4">
                  <motion.div whileHover={{ scale: 1.01 }} className="flex items-center justify-between p-4 bg-surface rounded-xl border border-surface-container-highest hover:border-primary/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                        <Key className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-on-surface">Password</div>
                        <div className="text-sm text-on-surface-variant">Last changed 3 months ago</div>
                      </div>
                    </div>
                    <button className="px-4 py-2 bg-surface-container-highest text-on-surface text-sm font-bold rounded-lg hover:bg-surface-container-highest/80 transition-all active:scale-95">
                      Update
                    </button>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.01 }} className="flex items-center justify-between p-4 bg-surface rounded-xl border border-surface-container-highest hover:border-gold-accent/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-gold-accent/10 flex items-center justify-center text-gold-accent">
                        <Shield className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-on-surface">Two-Factor Authentication</div>
                        <div className="text-sm text-on-surface-variant">Currently enabled</div>
                      </div>
                    </div>
                    <button className="px-4 py-2 bg-surface-container-highest text-on-surface text-sm font-bold rounded-lg hover:bg-surface-container-highest/80 transition-all active:scale-95">
                      Manage
                    </button>
                  </motion.div>
                </div>
              </motion.section>
            </div>
          </motion.div>
        </main>
      </div>
    </PageTransition>
  );
}