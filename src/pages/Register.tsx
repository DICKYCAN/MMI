import { Castle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import PageTransition from '../components/PageTransition';

export default function Register() {
  return (
    <PageTransition>
      <main className="min-h-screen flex items-center justify-center p-8 bg-surface relative overflow-hidden">
        {/* Background Decoration */}
        <div className="fixed top-[-10%] left-[-10%] -z-10 w-96 h-96 bg-primary/10 blur-[120px] rounded-full"></div>
        <div className="fixed bottom-[-10%] right-[-10%] -z-10 w-96 h-96 bg-gold-accent/10 blur-[120px] rounded-full"></div>

        <motion.div 
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-md bg-surface/50 backdrop-blur-xl p-10 rounded-3xl border border-surface-container-highest shadow-2xl"
        >
          {/* Header */}
          <header className="mb-10 text-center flex flex-col items-center">
            <h2 className="text-3xl font-bold text-on-surface tracking-tight mb-2">Make Account</h2>
            <p className="text-on-surface-variant font-medium text-sm">Create an account to join the elite heritage</p>
          </header>

          {/* Register Form */}
          <form className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 group">
                <label htmlFor="firstName" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">First Name</label>
                <input 
                  type="text" 
                  id="firstName" 
                  placeholder="John" 
                  className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                />
              </div>
              <div className="space-y-2 group">
                <label htmlFor="lastName" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">Last Name</label>
                <input 
                  type="text" 
                  id="lastName" 
                  placeholder="Doe" 
                  className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
                />
              </div>
            </div>

            <div className="space-y-2 group">
              <label htmlFor="institution" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">Institution</label>
              <input 
                type="text" 
                id="institution" 
                placeholder="Heritage Museum" 
                className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
              />
            </div>

            <div className="space-y-2 group">
              <label htmlFor="address" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">Address</label>
              <input 
                type="text" 
                id="address" 
                placeholder="123 Archive Street" 
                className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
              />
            </div>

            <div className="space-y-2 group">
              <label htmlFor="email" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">Email Address</label>
              <input 
                type="email" 
                id="email" 
                placeholder="name@heritage.com" 
                className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
              />
            </div>

            <div className="space-y-2 group">
              <label htmlFor="password" className="text-xs font-bold uppercase tracking-[0.05em] text-secondary group-focus-within:text-primary transition-colors">Password</label>
              <input 
                type="password" 
                id="password" 
                placeholder="••••••••" 
                className="w-full px-4 py-3.5 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:bg-surface-container-highest/50"
              />
            </div>

            <button 
              type="submit" 
              className="w-full py-4 mt-4 signature-gradient text-white font-bold rounded-xl ambient-shadow active:scale-[0.98] transition-transform hover:brightness-110"
            >
              Submit Application
            </button>
          </form>

          {/* Footer */}
          <footer className="mt-8 text-center">
            <p className="text-on-surface-variant text-sm">
              Already a member?{' '}
              <Link to="/login" className="text-secondary font-bold hover:text-gold-accent transition-colors">
                Sign In
              </Link>
            </p>
          </footer>
        </motion.div>
      </main>
    </PageTransition>
  );
}
