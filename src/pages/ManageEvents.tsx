import React, { useState } from 'react';
import { Plus, Edit2, MapPin, Calendar, X, Save, Image as ImageIcon, CreditCard, LayoutDashboard, Tag, AlignLeft, Upload, Search, Trash2, AlertTriangle, Users, CheckCircle, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import PageTransition from '../components/PageTransition';
import Sidebar from '../components/AppSidebar';

interface EventData {
  id: number;
  title: string;
  date: string;
  location: string;
  image: string;
  category: string;
  status: 'Ongoing' | 'Upcoming' | 'Completed';
  price: {
    member: string;
    nonMember: string;
  };
  description: string;
}

interface ParticipantData {
  id: string;
  name: string;
  email: string;
  eventId: number;
  date: string;
  status: 'Terdaftar' | 'Hadir' | 'Tidak Hadir';
}

const initialParticipants: ParticipantData[] = [
  { id: '1', name: 'Alexander Wright', email: 'alex.w@example.com', eventId: 1, date: '2026-10-20', status: 'Terdaftar' },
  { id: '2', name: 'Sophia Sterling', email: 'sophia.s@example.com', eventId: 1, date: '2026-10-22', status: 'Terdaftar' },
  { id: '3', name: 'Marcus Chen', email: 'm.chen@example.com', eventId: 2, date: '2026-11-21', status: 'Hadir' },
  { id: '4', name: 'Elena Rostova', email: 'elena.r@example.com', eventId: 1, date: '2026-11-05', status: 'Hadir' },
  { id: '5', name: 'James Kensington', email: 'james.k@example.com', eventId: 2, date: '2026-11-22', status: 'Tidak Hadir' }
];

export default function ManageEvents() {
  const [events, setEvents] = useState<EventData[]>([
    {
      id: 1,
      title: 'The Modern Archivist Gala',
      date: 'Nov 12, 2026',
      location: 'New York City, NY',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCAB8m86llEZzpx_t47YpYLDEqgNDrZBcFQYAaEbtqtJEzMTgAEl0MBqcdd2-IkAh31Q5adG9suXvSyB4ghJL1ptvyxXxbx1a3NdRRyM74SlkHqNd0dEGK_qBE4cKOBXkRcNvr2fqVl2t-ilTQszkEBiH9AKO5MPlRsdohGnJ-c_2VhZ4jRs4q7uhv3nGg7Oh62t13fnxae4uAcpFuFdbcopAWO1wH2Xq9SnpwGIIjQlio6dGKBGwnpID9E5WS1DMBkiEmez0_ivSvl',
      category: 'Gala',
      status: 'Ongoing',
      price: {
        member: 'IDR 2.500.000',
        nonMember: 'IDR 5.000.000'
      },
      description: 'Join us for an exclusive evening celebrating the preservation of modern history. Network with elite members and witness the unveiling of our latest archival technologies.'
    },
    {
      id: 2,
      title: 'Digital Preservation Summit',
      date: 'Dec 05, 2026',
      location: 'London, UK',
      image: 'https://picsum.photos/seed/summit/800/600',
      category: 'Summit',
      status: 'Upcoming',
      price: {
        member: 'IDR 1.000.000',
        nonMember: 'IDR 2.500.000'
      },
      description: 'A comprehensive summit discussing the future of digital preservation, featuring keynote speakers from leading tech and heritage organizations.'
    }
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventData | null>(null);
  
  // Form State
  const [formData, setFormData] = useState<Partial<EventData>>({
    title: '', date: '', location: '', image: '', category: 'Exhibition', status: 'Upcoming',
    description: '',
    price: { member: '', nonMember: '' }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [eventToDelete, setEventToDelete] = useState<number | null>(null);

  // Participants State
  const [activeTab, setActiveTab] = useState<'events' | 'participants'>('events');
  const [participants, setParticipants] = useState<ParticipantData[]>(initialParticipants);
  const [searchParticipantQuery, setSearchParticipantQuery] = useState('');
  const [eventFilter, setEventFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const filteredEvents = events.filter(e => 
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    e.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredParticipants = participants.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchParticipantQuery.toLowerCase()) || 
                          p.email.toLowerCase().includes(searchParticipantQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    const matchesEvent = eventFilter === 'All' || p.eventId.toString() === eventFilter;
    return matchesSearch && matchesStatus && matchesEvent;
  });

  const handleParticipantStatusChange = (participantId: string, newStatus: string) => {
    setParticipants(participants.map(p => 
      p.id === participantId ? { ...p, status: newStatus as any } : p
    ));
  };

  const handleOpenModal = (event?: EventData) => {
    if (event) {
      setEditingEvent(event);
      setFormData(event);
    } else {
      setEditingEvent(null);
      setFormData({
        title: '', date: '', location: '', image: '', category: 'Exhibition', status: 'Upcoming',
        description: '',
        price: { member: '', nonMember: '' }
      });
    }
    setIsModalOpen(true);
  };

  const confirmDelete = () => {
    if (eventToDelete !== null) {
      setEvents(events.filter(e => e.id !== eventToDelete));
      setEventToDelete(null);
    }
  };

  const handleSave = () => {
    if (!formData.title || !formData.date) return; // Simple validation

    if (editingEvent) {
      setEvents(events.map(e => e.id === editingEvent.id ? { ...formData, id: e.id } as EventData : e));
    } else {
      const newEvent: EventData = {
        ...(formData as EventData),
        id: Date.now(),
      };
      setEvents([newEvent, ...events]);
    }
    setIsModalOpen(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, image: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <PageTransition>
      <div className="h-screen bg-surface flex relative overflow-hidden">
        <Sidebar />
        
        <main className="flex-1 overflow-y-auto w-full pt-16 md:pt-0">
          <div className="p-8 md:p-12 max-w-6xl mx-auto">
            <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between border-b border-surface-container-highest pb-6 gap-6">
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight mb-2">Event Management</h1>
                <p className="text-on-surface-variant font-medium">Manage and organize your exclusive gatherings and summits.</p>
              </div>
              
              {/* Tabs */}
              <div className="flex p-1 bg-surface-container-low rounded-xl border border-surface-container-highest w-full md:w-auto overflow-hidden shrink-0">
                <button
                  onClick={() => setActiveTab('events')}
                  className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${
                    activeTab === 'events' ? 'bg-primary text-white shadow-md' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest'
                  }`}
                >
                  <Calendar className="w-4 h-4" /> Events
                </button>
                <button
                  onClick={() => setActiveTab('participants')}
                  className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${
                    activeTab === 'participants' ? 'bg-primary text-white shadow-md' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest'
                  }`}
                >
                  <Users className="w-4 h-4" /> Participants
                </button>
              </div>
            </header>

            {activeTab === 'events' ? (
              <motion.div
                key="events-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex justify-between items-center mb-8 gap-4 flex-wrap">
                  {/* Search Bar */}
                  <div className="relative max-w-md flex-1 min-w-[200px]">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                      <Search className="w-5 h-5" />
                    </div>
                    <input 
                      type="text" 
                      placeholder="Search events by title or category..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                    />
                  </div>
                  <button 
                    onClick={() => handleOpenModal()}
                    className="px-6 py-3 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center gap-2 active:scale-95 shrink-0"
                  >
                    <Plus className="w-5 h-5" /> Create New Event
                  </button>
                </div>

                <motion.div 
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-1 lg:grid-cols-2 gap-6"
                >
                  {filteredEvents.map((event) => (
                    <motion.div 
                      key={event.id}
                      variants={itemVariants}
                      className="bg-surface-container-low rounded-3xl border border-surface-container-highest overflow-hidden hover:shadow-lg transition-all flex flex-col group"
                    >
                      <div className="relative h-48 sm:h-56">
                        <img src={event.image || 'https://picsum.photos/seed/placeholder/800/600'} alt={event.title} className="w-full h-full object-cover" />
                        <div className="absolute top-4 left-4 px-3 py-1 bg-black/60 backdrop-blur-md text-white border border-white/20 rounded-full text-xs font-bold tracking-widest uppercase">
                          {event.status}
                        </div>
                        <div className="absolute top-4 right-4 flex items-center gap-2">
                          <button 
                            onClick={() => handleOpenModal(event)}
                            className="p-2 bg-white/90 text-primary hover:bg-white rounded-full shadow-lg transition-all"
                            title="Edit Event"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => setEventToDelete(event.id)}
                            className="p-2 bg-white/90 text-red-600 hover:bg-white hover:text-red-700 rounded-full shadow-lg transition-all"
                            title="Delete Event"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="p-6 flex-1 flex flex-col">
                        <div className="text-secondary text-xs font-bold uppercase tracking-widest mb-2">{event.category}</div>
                        <h3 className="text-2xl font-bold text-on-surface mb-4">{event.title}</h3>
                        
                        <div className="space-y-3 mb-6">
                          <div className="flex items-center gap-3 text-on-surface-variant">
                            <Calendar className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium">{event.date}</span>
                          </div>
                          <div className="flex items-center gap-3 text-on-surface-variant">
                            <MapPin className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium">{event.location}</span>
                          </div>
                        </div>
                        
                        <p className="text-sm text-on-surface-variant line-clamp-2 mb-6 flex-1">{event.description}</p>
                        
                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-surface-container-highest">
                          <div>
                            <div className="text-xs text-on-surface-variant font-medium uppercase tracking-wider mb-1">Elite Member</div>
                            <div className="font-bold text-primary">{event.price.member}</div>
                          </div>
                          <div>
                            <div className="text-xs text-on-surface-variant font-medium uppercase tracking-wider mb-1">Non-Member</div>
                            <div className="font-bold text-on-surface">{event.price.nonMember}</div>
                          </div>
                        </div>
                        
                        <div className="mt-4 pt-4 border-t border-surface-container-highest">
                          <button 
                            onClick={() => {
                              setActiveTab('participants');
                              setEventFilter(event.id.toString());
                            }}
                            className="w-full py-2.5 bg-primary/10 text-primary hover:bg-primary/20 font-bold rounded-xl transition-colors flex justify-center items-center gap-2"
                          >
                            <Users className="w-4 h-4" /> View Participants
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key="participants-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {/* Participant Controls */}
                <div className="flex flex-col lg:flex-row gap-4 mb-8 justify-between">
                  <div className="relative max-w-sm flex-1">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                      <Search className="w-4 h-4" />
                    </div>
                    <input 
                      type="text" 
                      placeholder="Search participants..." 
                      value={searchParticipantQuery}
                      onChange={(e) => setSearchParticipantQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-surface border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="flex gap-4">
                    <div className="relative">
                      <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                      <select 
                        value={eventFilter}
                        onChange={(e) => setEventFilter(e.target.value)}
                        className="pl-9 pr-8 py-2.5 bg-surface border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer max-w-[200px] truncate"
                      >
                        <option value="All">All Events</option>
                        {events.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
                      </select>
                    </div>
                    <select 
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-4 py-2.5 bg-surface border border-surface-container-highest rounded-xl text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Terdaftar">Terdaftar</option>
                      <option value="Hadir">Hadir</option>
                      <option value="Tidak Hadir">Tidak Hadir</option>
                    </select>
                  </div>
                </div>

                {/* Participants Table */}
                <div className="bg-surface rounded-2xl border border-surface-container-highest overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-surface-container-low/50 border-b border-surface-container-highest text-sm text-on-surface-variant">
                          <th className="p-4 font-bold">Participant Name</th>
                          <th className="p-4 font-bold">Event</th>
                          <th className="p-4 font-bold">Registration Date</th>
                          <th className="p-4 font-bold">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredParticipants.length > 0 ? filteredParticipants.map(participant => {
                          const eventName = events.find(e => e.id === participant.eventId)?.title || participant.eventId;
                          return (
                            <tr key={participant.id} className="border-b border-surface-container-highest hover:bg-surface-container-low/30 transition-colors group">
                              <td className="p-4">
                                <p className="font-bold text-on-surface">{participant.name}</p>
                                <p className="text-xs text-on-surface-variant">{participant.email}</p>
                              </td>
                              <td className="p-4 text-sm font-medium text-on-surface-variant max-w-[200px] truncate">{eventName}</td>
                              <td className="p-4 text-sm text-on-surface-variant">{participant.date}</td>
                              <td className="p-4">
                                <select
                                  value={participant.status}
                                  onChange={(e) => handleParticipantStatusChange(participant.id, e.target.value)}
                                  className={`text-xs font-bold px-3 py-1.5 rounded-full border-none focus:ring-2 focus:ring-primary appearance-none cursor-pointer ${
                                    participant.status === 'Hadir' ? 'bg-green-100 text-green-700' :
                                    participant.status === 'Tidak Hadir' ? 'bg-red-100 text-red-700' :
                                    'bg-amber-100 text-amber-700'
                                  }`}
                                >
                                  <option value="Terdaftar">Terdaftar</option>
                                  <option value="Hadir">Hadir</option>
                                  <option value="Tidak Hadir">Tidak Hadir</option>
                                </select>
                              </td>
                            </tr>
                          );
                        }) : (
                          <tr>
                            <td colSpan={4} className="p-8 text-center text-on-surface-variant">
                              No participants found matching your criteria.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </main>

        <AnimatePresence>
          {isModalOpen && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-surface w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl border border-surface-container-highest flex flex-col max-h-[90vh]"
              >
                <div className="p-6 border-b border-surface-container-highest flex items-center justify-between bg-surface shrink-0">
                  <h2 className="text-2xl font-bold text-on-surface">{editingEvent ? 'Edit Event' : 'Create New Event'}</h2>
                  <button onClick={() => setIsModalOpen(false)} className="p-2 bg-surface-container-low hover:bg-surface-container-highest text-on-surface rounded-full transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 md:p-8 overflow-y-auto space-y-10">
                  {/* Basic Information */}
                  <section>
                    <div className="flex items-center gap-3 mb-6 border-b border-surface-container-highest pb-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                        <LayoutDashboard className="w-5 h-5"/>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-on-surface">Basic Information</h3>
                        <p className="text-xs text-on-surface-variant font-medium">Core details about the event</p>
                      </div>
                    </div>
                    
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Event Title</label>
                        <input 
                          type="text" 
                          value={formData.title} 
                          onChange={e => setFormData({...formData, title: e.target.value})}
                          className="w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                          placeholder="e.g. The Modern Archivist Gala"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Date</label>
                          <div className="relative">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary"><Calendar className="w-5 h-5"/></div>
                            <input 
                              type="text" 
                              value={formData.date} 
                              onChange={e => setFormData({...formData, date: e.target.value})}
                              className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                              placeholder="e.g. Nov 12, 2026"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Location</label>
                          <div className="relative">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary"><MapPin className="w-5 h-5"/></div>
                            <input 
                              type="text" 
                              value={formData.location} 
                              onChange={e => setFormData({...formData, location: e.target.value})}
                              className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                              placeholder="e.g. New York City, NY"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Category</label>
                          <div className="relative">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary"><Tag className="w-5 h-5"/></div>
                            <input 
                              type="text" 
                              value={formData.category} 
                              onChange={e => setFormData({...formData, category: e.target.value})}
                              className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                              placeholder="e.g. Exhibition"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Status</label>
                          <select 
                            value={formData.status}
                            onChange={e => setFormData({...formData, status: e.target.value as any})}
                            className="w-full px-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all cursor-pointer appearance-none"
                          >
                            <option value="Upcoming">Upcoming</option>
                            <option value="Ongoing">Ongoing</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Pricing Section */}
                  <section>
                    <div className="flex items-center gap-3 mb-6 border-b border-surface-container-highest pb-3">
                      <div className="w-10 h-10 rounded-xl bg-gold-accent/10 flex items-center justify-center text-gold-accent">
                        <CreditCard className="w-5 h-5"/>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-on-surface">Pricing & Access</h3>
                        <p className="text-xs text-on-surface-variant font-medium">Set member and non-member rates</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-surface-container-low rounded-2xl border border-surface-container-highest">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gold-accent uppercase tracking-wider">Elite Member Price</label>
                        <input 
                          type="text" 
                          value={formData.price?.member} 
                          onChange={e => setFormData({...formData, price: { ...formData.price!, member: e.target.value }})}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-gold-accent/30 focus:border-gold-accent/50 text-on-surface outline-none transition-all"
                          placeholder="e.g. IDR 2.500.000"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Non-Member Price</label>
                        <input 
                          type="text" 
                          value={formData.price?.nonMember} 
                          onChange={e => setFormData({...formData, price: { ...formData.price!, nonMember: e.target.value }})}
                          className="w-full px-4 py-3 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all"
                          placeholder="e.g. IDR 5.000.000"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Media & Details */}
                  <section>
                    <div className="flex items-center gap-3 mb-6 border-b border-surface-container-highest pb-3">
                      <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center text-secondary">
                        <ImageIcon className="w-5 h-5"/>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-on-surface">Media & Details</h3>
                        <p className="text-xs text-on-surface-variant font-medium">Visuals and full description</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Event Image</label>
                        <div className="flex items-center gap-4">
                          {formData.image && (
                            <div className="relative w-32 h-32 rounded-xl overflow-hidden shrink-0 border border-surface-container-highest bg-surface-container-low">
                              <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => setFormData({ ...formData, image: '' })}
                                className="absolute top-2 right-2 p-1.5 bg-black/60 backdrop-blur-sm text-white rounded-full hover:bg-black/80 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                          <div className="flex-1">
                            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-surface-container-highest rounded-xl cursor-pointer hover:bg-surface-container-low hover:border-primary/50 transition-all group">
                              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <Upload className="w-8 h-8 text-secondary mb-3 group-hover:text-primary transition-colors" />
                                <p className="text-sm text-on-surface-variant font-medium">
                                  <span className="text-primary font-bold">Click to upload</span> or drag and drop
                                </p>
                                <p className="text-xs text-on-surface-variant/70 mt-1">SVG, PNG, JPG or GIF (MAX. 800x400px)</p>
                              </div>
                              <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Description</label>
                        <div className="relative">
                          <div className="absolute left-4 top-4 text-secondary"><AlignLeft className="w-5 h-5"/></div>
                          <textarea 
                            value={formData.description} 
                            onChange={e => setFormData({...formData, description: e.target.value})}
                            className="w-full pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 text-on-surface outline-none transition-all min-h-[120px] resize-y"
                            placeholder="Event description..."
                          />
                        </div>
                      </div>
                    </div>
                  </section>
                </div>

                <div className="p-6 border-t border-surface-container-highest flex justify-end gap-4 bg-surface shrink-0">
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="px-6 py-3 font-bold text-on-surface hover:bg-surface-container-low border border-transparent hover:border-surface-container-highest rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSave}
                    className="px-8 py-3 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center gap-2 active:scale-95"
                  >
                    <Save className="w-5 h-5" /> Save Event
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {eventToDelete !== null && (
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
                <h2 className="text-2xl font-bold text-on-surface mb-2">Delete Event?</h2>
                <p className="text-on-surface-variant mb-8">Are you sure you want to delete this event? This action cannot be undone.</p>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setEventToDelete(null)}
                    className="flex-1 px-6 py-3 font-bold text-on-surface bg-surface-container-low hover:bg-surface-container-highest rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={confirmDelete}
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
    </PageTransition>
  );
}
