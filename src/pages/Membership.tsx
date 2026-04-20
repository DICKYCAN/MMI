import React, { useState, useEffect } from 'react';
import { Search, Shield, User, Calendar, Crown, MoreVertical, CheckCircle2, XCircle, Clock, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';
import { apiRequest } from '../lib/api';

interface MemberData {
  id: string;
  name: string;
  email: string;
  registrationDate: string;
  expirationDate: string;
  status: 'Member' | 'Non-Member';
}

export default function Membership() {
  const [members, setMembers] = useState<MemberData[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        setIsLoading(true);
        const data = await apiRequest<{members: MemberData[]}>('/api/auth/all-memberships/');
        setMembers(data.members);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMembers();
  }, []);
  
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
                <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight mb-2">Membership Roster</h1>
                <p className="text-on-surface-variant font-medium">Manage and view all registered members and their current statuses.</p>
              </div>
            </header>

            {/* Search Bar */}
            <div className="mb-8">
              <div className="relative max-w-md">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                  <Search className="w-5 h-5" />
                </div>
                <input 
                  type="text" 
                  placeholder="Search by name, ID, or email..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                />
              </div>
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
                        <button className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest rounded-full transition-colors">
                          <MoreVertical className="w-5 h-5" />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                  {!isLoading && filteredMembers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-on-surface-variant">
                        No members found matching your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </motion.div>
          </div>
        </main>
      </div>
    </PageTransition>
  );
}
