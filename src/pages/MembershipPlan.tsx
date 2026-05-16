import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { Plus, Edit2, Save, X, CreditCard, CheckCircle2, Shield, Trash2, Loader2, Crown } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';
import { apiRequest } from '../lib/api';

interface Plan {
  id: string;
  name: string;
  price: string;
  duration: string;
}


export default function MembershipPlan() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [notification, setNotification] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);

  
  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editName, setEditName] = useState('');
  const [editDuration, setEditDuration] = useState('');
  
  // Adding state
  const [isAdding, setIsAdding] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanPrice, setNewPlanPrice] = useState('');
  const [newPlanDuration, setNewPlanDuration] = useState('');

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  const showNotification = (message: string) => {
    setNotification(message);
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  const fetchPlans = async () => {
    try {
      setIsLoading(true);
      const data = await apiRequest<{plans: Plan[]}>('/api/membership/plans/');
      setPlans(data.plans.map(p => ({
        ...p,
        price: String(p.price).startsWith('Rp') ? String(p.price) : `Rp${p.price}`,
      })));
    } catch (err) {
      console.error(err);
      showNotification('Failed to fetch membership plans');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const handleDeletePlan = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete the ${name} plan?`)) {
      try {
        await apiRequest('/api/membership/plans/', {
          method: 'DELETE',
          body: { id }
        });
        setPlans(plans.filter(p => p.id !== id));
        showNotification(`${name} plan has been successfully deleted.`);
      } catch (err) {
        showNotification('Failed to delete plan.');
      }
    }
  };

  const handleEditClick = (plan: Plan) => {
    setEditingId(plan.id);
    setEditName(plan.name);
    setEditPrice(plan.price);
    setEditDuration(plan.duration);
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    try {
      const data = await apiRequest<{plan: Plan}>('/api/membership/plans/', {
        method: 'PUT',
        body: { id: editingId, name: editName, price: editPrice, duration: editDuration }
      });
      setPlans(plans.map(p => p.id === editingId ? { ...p, name: data.plan.name, price: data.plan.price, duration: data.plan.duration } : p));
      setEditingId(null);
      showNotification('Plan updated successfully.');
    } catch (err) {
      showNotification('Failed to update plan.');
    }
  };

  const handleAddPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanName || !newPlanPrice) return;
    
    try {
      const data = await apiRequest<{plan: Plan}>('/api/membership/plans/', {
        method: 'POST',
        body: { name: newPlanName, price: newPlanPrice, duration: newPlanDuration || '12' }
      });
      
      setPlans([...plans, data.plan]);
      setIsAdding(false);
      setNewPlanName('');
      setNewPlanPrice('');
      setNewPlanDuration('');
      showNotification('Plan created successfully.');
    } catch (err) {
      showNotification('Failed to create plan.');
    }
  };

  const handleSubscribe = async (plan: Plan) => {
    if (payingPlanId) return;
    setPayingPlanId(plan.id);

    try {
      const baseUrl = window.location.origin;
      const data = await apiRequest<{ snap_token?: string; redirect_url?: string; order_id: string }>('/api/payment/membership/', {
        method: 'POST',
        body: {
          plan_id: plan.id,
          finish_url: `${baseUrl}/payment/finish`,
          unfinish_url: `${baseUrl}/payment/unfinish`,
          error_url: `${baseUrl}/payment/error`,
        },
      });

      if (data.snap_token) {
        window.snap.pay(data.snap_token, {
          onSuccess: () => {
            navigate(`/payment/finish?order_id=${data.order_id}&transaction_status=settlement`);
          },
          onPending: () => {
            navigate(`/payment/unfinish?order_id=${data.order_id}`);
          },
          onError: () => {
            navigate(`/payment/error?order_id=${data.order_id}`);
          },
          onClose: () => {
            navigate(`/payment/unfinish?order_id=${data.order_id}`);
          },
        });
        return;
      }

      if (data.redirect_url) {
        window.location.href = data.redirect_url;
        return;
      }

      throw new Error('Transaksi tidak memiliki Snap token yang bisa dilanjutkan.');
    } catch (err: any) {
      showNotification(err?.message || 'Gagal memulai pembayaran');
      setPayingPlanId(null);
    }
  };

  return (
    <PageTransition>
      <div className="h-screen bg-surface flex relative overflow-hidden">
        {/* Natural Organic Background Blobs */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[20%] -right-[10%] w-[50%] h-[60%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob" style={{animationDelay: '-2s'}}></div>
          <div className="absolute -bottom-[20%] -left-[10%] w-[40%] h-[50%] rounded-[100%] bg-secondary/10 blur-[100px] organic-blob"></div>
        </div>

        <div className="relative z-20 h-screen shrink-0">
          <AppSidebar />
        </div>
        
        <main className="flex-1 overflow-y-auto pt-16 md:pt-0 relative z-10 w-full">
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="p-8 md:p-12 max-w-6xl mx-auto"
          >
            <motion.header variants={itemVariants} className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight mb-2">Membership Plans</h1>
                <p className="text-on-surface-variant font-medium">Manage membership tiers, pricing, and benefits.</p>
              </div>
              <button 
                onClick={() => setIsAdding(true)}
                className="px-6 py-3 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add New Plan
              </button>
            </motion.header>

            <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {isLoading ? (
                <div className="col-span-1 lg:col-span-3 flex justify-center py-20">
                  <Loader2 className="w-10 h-10 text-primary animate-spin" />
                </div>
              ) : (
              <AnimatePresence>
                {plans.map((plan) => (
                  <motion.div 
                    key={plan.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="glass-card p-6 rounded-2xl border border-surface-container-highest flex flex-col relative group transition-all duration-300 hover:border-primary/30"
                  >
                      {editingId === plan.id ? (
                        <div className="space-y-4">
                          <div>
                            <label className="text-xs font-bold uppercase tracking-widest text-secondary mb-1 block">Tier Name</label>
                            <input 
                              type="text" 
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="w-full px-4 py-2 bg-surface-container-low border border-primary/30 rounded-lg focus:ring-2 focus:ring-primary/20 outline-none font-bold text-on-surface"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-bold uppercase tracking-widest text-secondary mb-1 block">Price</label>
                            <input 
                              type="text" 
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="w-full px-4 py-2 bg-surface-container-low border border-primary/30 rounded-lg focus:ring-2 focus:ring-primary/20 outline-none font-bold text-on-surface"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-bold uppercase tracking-widest text-secondary mb-1 block">Duration (Months)</label>
                            <input 
                              type="number" 
                              value={editDuration}
                              onChange={(e) => setEditDuration(e.target.value)}
                              placeholder="12"
                              className="w-full px-4 py-2 bg-surface-container-low border border-primary/30 rounded-lg focus:ring-2 focus:ring-primary/20 outline-none font-bold text-on-surface"
                            />
                          </div>
                          <div className="flex gap-2 mt-4 pt-2 border-t border-surface-container-highest">
                            <button onClick={handleSaveEdit} className="flex-1 py-2 bg-primary text-white rounded-lg font-bold text-sm hover:bg-primary/90 transition-colors flex justify-center items-center gap-2">
                              <Save className="w-4 h-4" /> Save
                            </button>
                            <button onClick={() => setEditingId(null)} className="flex-1 py-2 bg-surface border border-surface-container-highest text-on-surface rounded-lg font-bold text-sm hover:bg-surface-container-low transition-colors flex justify-center items-center gap-2">
                              <X className="w-4 h-4" /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col h-full items-center text-center justify-center py-4">
                          <h3 className="text-xl font-bold text-on-surface mb-2">{plan.name}</h3>
                          <div className="flex items-baseline gap-1 mb-6">
                            <span className="text-3xl font-extrabold text-primary tracking-tight">{plan.price}</span>
                            <span className="text-on-surface-variant font-medium">/ {plan.duration} {plan.duration === '1' ? 'month' : 'months'}</span>
                          </div>
                          
                          {/* Subscribe button */}
                          <button
                            onClick={() => handleSubscribe(plan)}
                            disabled={payingPlanId === plan.id}
                            className="w-full py-3 mb-3 signature-gradient text-white font-bold rounded-lg hover:brightness-110 transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {payingPlanId === plan.id ? (
                              <><Loader2 className="w-4 h-4 animate-spin" /> Memproses...</>
                            ) : (
                              <><Crown className="w-4 h-4" /> Subscribe</>
                            )}
                          </button>

                          <div className="flex gap-2 w-full mt-auto">
                            <button 
                              onClick={() => handleEditClick(plan)}
                              className="flex-1 py-2 bg-surface border border-surface-container-highest text-primary font-bold rounded-lg hover:bg-primary/5 hover:border-primary/30 transition-all flex items-center justify-center gap-2 text-sm"
                            >
                              <Edit2 className="w-4 h-4" /> Edit
                            </button>
                            <button 
                              onClick={() => handleDeletePlan(plan.id, plan.name)}
                              className="px-3 py-2 bg-red-50 border border-red-100 text-red-600 font-bold rounded-lg hover:bg-red-100 transition-all flex items-center justify-center"
                              title="Delete Plan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                  </motion.div>
                ))}
              </AnimatePresence>
              )}
            </motion.div>
          </motion.div>
        </main>
      </div>

      {/* Notification Toast */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] bg-surface border border-primary/20 text-on-surface shadow-2xl px-6 py-4 rounded-2xl flex items-center gap-3"
          >
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="font-bold text-sm">{notification}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add New Plan Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setIsAdding(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-surface border border-surface-container-highest rounded-3xl p-8 w-full max-w-md shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-on-surface flex items-center gap-2">
                  <CreditCard className="w-6 h-6 text-primary" />
                  Add Plan
                </h2>
                <button 
                  onClick={() => setIsAdding(false)} 
                  className="p-2 hover:bg-surface-container-low rounded-xl text-on-surface-variant transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleAddPlan} className="space-y-6">
                <div className="space-y-2 group">
                  <label className="text-xs font-bold uppercase tracking-widest text-secondary group-focus-within:text-primary transition-colors">Plan Name</label>
                  <input 
                    type="text" 
                    value={newPlanName}
                    onChange={(e) => setNewPlanName(e.target.value)}
                    placeholder="e.g. Platinum Access" 
                    className="w-full px-4 py-4 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:border-primary/30"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 group">
                    <label className="text-xs font-bold uppercase tracking-widest text-secondary group-focus-within:text-primary transition-colors">Pricing</label>
                    <input 
                      type="text" 
                      value={newPlanPrice}
                      onChange={(e) => setNewPlanPrice(e.target.value)}
                      placeholder="e.g. $15,000" 
                      className="w-full px-4 py-4 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:border-primary/30"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2 group">
                    <label className="text-xs font-bold uppercase tracking-widest text-secondary group-focus-within:text-primary transition-colors">Duration (Months)</label>
                    <input 
                      type="number" 
                      value={newPlanDuration}
                      onChange={(e) => setNewPlanDuration(e.target.value)}
                      placeholder="e.g. 12" 
                      className="w-full px-4 py-4 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface placeholder:text-on-surface-variant/50 outline-none hover:border-primary/30"
                      required
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="w-full py-4 mt-4 signature-gradient text-white font-bold rounded-xl ambient-shadow active:scale-[0.98] transition-transform hover:brightness-110 flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Create Plan
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
