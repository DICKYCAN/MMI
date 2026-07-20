import { Calendar, MapPin, ArrowRight, X, Crown, Clock, Filter, ChevronRight, Tag, Users, Share2, Bookmark } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import TopNav from '../components/AuthTopNav';
import Footer from '../components/Footer';
import { apiRequest } from '../lib/api';

interface EventData {
  id: number;
  title: string;
  date: string;
  raw_date: string;
  location: string;
  image: string;
  category: string;
  price: { member: string; nonMember: string };
  description: string;
  is_registered: boolean;
}

type ModalTab = 'detail' | 'harga';

export default function Events() {
  const [events, setEvents] = useState<EventData[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventData | null>(null);
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [modalTab, setModalTab] = useState<ModalTab>('detail');
  const navigate = useNavigate();

  const fetchEvents = async () => {
    try {
      const data = await apiRequest<any[]>('/api/events/');
      const mapped = data.map((item: any) => ({
        id: item.id,
        title: item.title,
        date: item.date,
        raw_date: item.raw_date,
        location: item.location,
        image: item.image,
        category: item.category,
        description: item.description,
        is_registered: item.is_registered,
        price: { member: item.price?.member, nonMember: item.price?.nonMember },
      }));
      setEvents(mapped);
    } catch (err) {
      console.error('Fetch error:', err);
    }
  };

  useEffect(() => { fetchEvents(); }, []);
  useEffect(() => {
    const handleFocus = () => fetchEvents();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingEvents = events.filter(e => new Date(e.raw_date) >= today).sort((a, b) => new Date(a.raw_date).getTime() - new Date(b.raw_date).getTime());
  const pastEvents = events.filter(e => new Date(e.raw_date) < today).sort((a, b) => new Date(b.raw_date).getTime() - new Date(a.raw_date).getTime());

  const featuredEvent = upcomingEvents[0];
  const otherUpcoming = upcomingEvents.slice(1);

  // Collect all unique categories
  const categories = useMemo(() => {
    const cats = new Set(events.map(e => e.category).filter(Boolean));
    return ['Semua', ...Array.from(cats)];
  }, [events]);

  const filterByCategory = (evts: EventData[]) =>
    activeCategory === 'Semua' ? evts : evts.filter(e => e.category === activeCategory);

  const filteredOtherUpcoming = filterByCategory(otherUpcoming);
  const filteredPast = filterByCategory(pastEvents);

  const isFeaturedPast = featuredEvent ? new Date(featuredEvent.raw_date) < today : false;

  // Days remaining for featured event
  const daysRemaining = featuredEvent
    ? Math.ceil((new Date(featuredEvent.raw_date).getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' as const } },
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-surface relative overflow-hidden">
        {/* BG blobs */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[10%] -left-[10%] w-[50%] h-[50%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob" />
          <div className="absolute top-[40%] -right-[15%] w-[60%] h-[60%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob" style={{ animationDelay: '-5s' }} />
        </div>

        <TopNav />

        <main className="relative z-10 pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto">

          {/* ── HEADER ── */}
          <motion.header
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-10"
          >
            <p className="eyebrow mb-4">Kalender Kegiatan MMI</p>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h1 className="text-4xl md:text-6xl font-extrabold text-on-surface tracking-tighter mb-3">MMI Events</h1>
                <p className="text-lg text-on-surface-variant max-w-2xl">Bergabunglah dalam berbagai kegiatan eksklusif yang memperkuat profesionalisme di bidang metrologi.</p>
              </div>
              {events.length > 0 && (
                <div className="shrink-0 px-4 py-2 bg-surface-container-low border border-surface-container-highest rounded-full text-sm font-bold text-on-surface-variant">
                  {events.length} event tersedia
                </div>
              )}
            </div>
          </motion.header>

          {/* ── CATEGORY FILTER ── */}
          {categories.length > 1 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex items-center gap-3 mb-10 overflow-x-auto pb-2 scrollbar-hide"
            >
              <Filter className="w-4 h-4 text-on-surface-variant shrink-0" />
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`filter-pill ${activeCategory === cat ? 'active' : ''}`}
                >
                  {cat}
                </button>
              ))}
            </motion.div>
          )}

          {/* ── FEATURED EVENT ── */}
          {featuredEvent && activeCategory === 'Semua' && (
            <motion.section
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.15 }}
              className="mb-16"
            >
              <div
                className="relative rounded-3xl overflow-hidden border border-surface-container-highest shadow-2xl group cursor-pointer"
                onClick={() => { setSelectedEvent(featuredEvent); setModalTab('detail'); }}
              >
                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-transparent z-10" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent z-10" />

                <img
                  src={featuredEvent.image}
                  alt={featuredEvent.title}
                  className="w-full h-[560px] object-cover group-hover:scale-105 transition-transform duration-[1200ms]"
                />

                {/* Gold ribbon */}
                <div className="absolute top-0 right-0 z-20">
                  <div className="bg-gold-accent text-white text-[10px] font-extrabold uppercase tracking-[0.2em] px-6 py-2 shadow-lg" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 12px 50%)' }}>
                    ✦ Featured Event
                  </div>
                </div>

                {/* Content */}
                <div className="absolute bottom-0 left-0 p-8 md:p-12 z-20 max-w-2xl">
                  {/* Days remaining chip */}
                  {daysRemaining > 0 && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/15 backdrop-blur-md border border-white/20 rounded-full text-white text-xs font-bold mb-4">
                      <Clock className="w-3 h-3 text-gold-accent" />
                      {daysRemaining === 1 ? 'Besok!' : `${daysRemaining} hari lagi`}
                    </div>
                  )}

                  <div className="inline-block px-3 py-1 bg-gold-accent/20 text-gold-accent border border-gold-accent/30 rounded-full text-xs font-bold tracking-widest uppercase mb-4 backdrop-blur-sm">
                    {featuredEvent.category}
                  </div>

                  <h2 className="text-3xl md:text-5xl font-bold text-white mb-5 group-hover:text-secondary transition-colors duration-300 leading-tight">
                    {featuredEvent.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-5 text-white/80 mb-7">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-secondary" />
                      <span className="text-sm font-medium">{featuredEvent.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-secondary" />
                      <span className="text-sm font-medium">{featuredEvent.location}</span>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedEvent(featuredEvent); setModalTab('detail'); }}
                      className="px-8 py-3.5 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center gap-2 group/btn"
                    >
                      Daftar Sekarang <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedEvent(featuredEvent); setModalTab('harga'); }}
                      className="px-6 py-3.5 bg-white/10 border border-white/20 text-white font-bold rounded-xl hover:bg-white/20 transition-all backdrop-blur-sm flex items-center gap-2"
                    >
                      <Tag className="w-4 h-4" /> Harga
                    </button>
                  </div>
                </div>
              </div>
            </motion.section>
          )}

          {/* ── UPCOMING GRID ── */}
          {filteredOtherUpcoming.length > 0 && (
            <section className="mb-20">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <p className="eyebrow mb-2">Akan Datang</p>
                  <h3 className="text-2xl font-bold text-on-surface">Upcoming Schedule</h3>
                </div>
                <span className="text-sm text-on-surface-variant font-medium">{filteredOtherUpcoming.length} event</span>
              </div>

              <motion.div
                variants={containerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
              >
                {filteredOtherUpcoming.map((event) => (
                  <EventCard key={event.id} event={event} variants={itemVariants} today={today}
                    onClick={() => { setSelectedEvent(event); setModalTab('detail'); }} />
                ))}
              </motion.div>
            </section>
          )}

          {/* ── PAST EVENTS ── */}
          {filteredPast.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <p className="eyebrow mb-2">Selesai</p>
                  <h3 className="text-2xl font-bold text-on-surface">Past Events</h3>
                </div>
                <span className="text-sm text-on-surface-variant font-medium">{filteredPast.length} event</span>
              </div>

              <motion.div
                variants={containerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
              >
                {filteredPast.map((event) => (
                  <motion.div
                    key={event.id}
                    variants={itemVariants}
                    className="rounded-3xl overflow-hidden border border-surface-container-highest transition-all duration-300 flex flex-col cursor-pointer group hover:shadow-lg hover:border-primary/20"
                    onClick={() => { setSelectedEvent(event); setModalTab('detail'); }}
                  >
                    <div className="relative h-52 overflow-hidden bg-surface-container-low">
                      <img
                        src={event.image}
                        alt={event.title}
                        className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity duration-500 group-hover:scale-105 transition-transform duration-700"
                      />
                      {/* Past ribbon */}
                      <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1 bg-black/60 backdrop-blur-md text-white/80 border border-white/10 rounded-full text-xs font-bold uppercase tracking-wider">
                        <Clock className="w-3 h-3" /> Selesai
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    </div>
                    <div className="p-6 flex-1 flex flex-col bg-surface-container-low group-hover:bg-surface transition-colors">
                      <span className="text-xs font-bold uppercase tracking-widest text-secondary mb-2">{event.category}</span>
                      <h4 className="text-lg font-bold text-on-surface mb-3 group-hover:text-primary transition-colors line-clamp-2">{event.title}</h4>
                      <div className="flex items-center gap-2 text-on-surface-variant text-sm mt-auto">
                        <Calendar className="w-4 h-4 shrink-0" />
                        <span>{event.date}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </section>
          )}

          {/* Empty state */}
          {events.length === 0 && (
            <div className="flex flex-col items-center justify-center py-32 gap-4 text-center">
              <div className="w-20 h-20 rounded-3xl bg-surface-container-highest flex items-center justify-center mb-2">
                <Calendar className="w-10 h-10 text-on-surface-variant/40" />
              </div>
              <p className="text-xl font-bold text-on-surface">Belum Ada Event</p>
              <p className="text-on-surface-variant max-w-sm">Program kegiatan MMI akan segera tersedia. Pantau terus halaman ini.</p>
            </div>
          )}
        </main>

        {/* ── EVENT DETAIL MODAL ── */}
        <AnimatePresence>
          {selectedEvent && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
              onClick={() => setSelectedEvent(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 24 }}
                transition={{ type: 'spring', damping: 26, stiffness: 300 }}
                className="bg-surface w-full max-w-4xl max-h-[92vh] rounded-3xl overflow-hidden shadow-2xl border border-surface-container-highest flex flex-col md:flex-row"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Left column: Full size poster image — self-stretch fills full modal height */}
                <div className="w-full md:w-[42%] self-stretch bg-surface-container-low shrink-0 border-b md:border-b-0 md:border-r border-surface-container-highest relative flex flex-col" style={{ minHeight: '260px' }}>
                  {/* Absolute-fill so image is never cropped and always fills the panel */}
                  <div className="absolute inset-0 flex items-center justify-center p-3">
                    <img 
                      src={selectedEvent.image} 
                      alt={selectedEvent.title} 
                      className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl" 
                      style={{ display: 'block' }}
                    />
                  </div>
                  {/* Category badge overlay */}
                  <div className="absolute top-4 left-4 z-10">
                    <span className="px-3 py-1 bg-black/55 backdrop-blur-md text-white border border-white/20 rounded-full text-xs font-bold uppercase tracking-widest shadow">
                      {selectedEvent.category}
                    </span>
                  </div>
                </div>

                {/* Right column: Details, Tabs, Content */}
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Header Row */}
                  <div className="p-6 pb-4 border-b border-surface-container-highest flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-1.5">{selectedEvent.category}</p>
                      <h2 className="text-xl md:text-2xl font-extrabold text-on-surface leading-tight">{selectedEvent.title}</h2>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors">
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setSelectedEvent(null)}
                        className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Tab bar */}
                  <div className="flex border-b border-surface-container-highest shrink-0 px-6">
                    {(['detail', 'harga'] as ModalTab[]).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setModalTab(tab)}
                        className={`flex-1 py-3 text-sm font-bold capitalize transition-colors ${
                          modalTab === tab
                            ? 'text-primary border-b-2 border-primary'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        {tab === 'detail' ? 'Detail Event' : 'Harga & Daftar'}
                      </button>
                    ))}
                  </div>

                  {/* Scrollable content */}
                  <div className="flex-1 overflow-y-auto">
                  {modalTab === 'detail' && (
                    <div className="p-6 md:p-8 space-y-5 slide-in-right">
                      {/* Meta */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-2 p-3 bg-surface-container-low rounded-xl border border-surface-container-highest">
                          <Calendar className="w-4 h-4 text-secondary shrink-0" />
                          <span className="text-sm font-medium text-on-surface">{selectedEvent.date}</span>
                        </div>
                        <div className="flex items-center gap-2 p-3 bg-surface-container-low rounded-xl border border-surface-container-highest">
                          <MapPin className="w-4 h-4 text-secondary shrink-0" />
                          <span className="text-sm font-medium text-on-surface truncate">{selectedEvent.location}</span>
                        </div>
                      </div>

                      {/* Description */}
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-2">Tentang Event</p>
                        <p className="text-on-surface-variant leading-relaxed text-sm whitespace-pre-wrap">{selectedEvent.description}</p>
                      </div>

                      {/* Quick register CTA */}
                      {new Date(selectedEvent.raw_date) >= today && (
                        <button
                          className="w-full py-3.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2 signature-gradient text-white hover:brightness-110 mt-4"
                          onClick={() => {
                            if (selectedEvent.is_registered) { alert('Kamu sudah terdaftar di event ini!'); return; }
                            const eventId = selectedEvent.id;
                            setSelectedEvent(null);
                            navigate(`/events/register/${eventId}`);
                          }}
                        >
                          {selectedEvent.is_registered ? 'Sudah Terdaftar' : 'Lihat Harga & Daftar →'}
                        </button>
                      )}
                    </div>
                  )}

                  {modalTab === 'harga' && (
                    <div className="p-6 md:p-8 slide-in-right">
                      {new Date(selectedEvent.raw_date) >= today ? (
                        <div className="space-y-5">
                          <p className="text-xs font-bold uppercase tracking-widest text-secondary mb-1">Harga Tiket</p>

                          {/* Pricing comparison */}
                          <div className="grid grid-cols-2 gap-4">
                            <div className="p-5 rounded-2xl border-2 border-surface-container-highest bg-surface text-center">
                              <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Non-Member</p>
                              <p className="text-2xl font-extrabold text-on-surface">{selectedEvent.price?.nonMember || 'Gratis'}</p>
                              <p className="text-xs text-on-surface-variant mt-1">Harga standar</p>
                            </div>
                            <div className="p-5 rounded-2xl border-2 border-primary/30 bg-primary/5 text-center relative overflow-hidden">
                              <div className="absolute top-0 right-0 bg-gold-accent text-white text-[9px] font-extrabold px-2 py-0.5 rounded-bl-lg uppercase">Hemat!</div>
                              <div className="flex items-center justify-center gap-1 mb-2">
                                <Crown className="w-3 h-3 text-gold-accent" />
                                <p className="text-xs font-bold uppercase tracking-widest text-gold-accent">Member</p>
                              </div>
                              <p className="text-2xl font-extrabold text-on-surface">{selectedEvent.price?.member || 'Gratis'}</p>
                              <p className="text-xs text-primary mt-1 font-semibold">Harga eksklusif</p>
                            </div>
                          </div>

                          {/* Savings note */}
                          <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-700 text-xs font-medium">
                            <Users className="w-3.5 h-3.5 shrink-0" />
                            <span>Member MMI mendapat harga lebih hemat. <Link2 to="/register" className="underline font-bold">Daftar member</Link2></span>
                          </div>

                          <button
                            className={`w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 text-base
                              ${selectedEvent.is_registered
                                ? 'bg-surface-container-highest text-on-surface-variant cursor-not-allowed'
                                : 'signature-gradient text-white hover:brightness-110'}`}
                            onClick={() => {
                              if (selectedEvent.is_registered) { alert('Kamu sudah terdaftar di event ini!'); return; }
                              const eventId = selectedEvent.id;
                              setSelectedEvent(null);
                              navigate(`/events/register/${eventId}`);
                            }}
                          >
                            {selectedEvent.is_registered
                              ? <><Clock className="w-5 h-5" /> Sudah Terdaftar</>
                              : <>Daftar Sekarang! <ArrowRight className="w-5 h-5" /></>
                            }
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
                          <div className="w-16 h-16 rounded-full bg-surface-container-highest flex items-center justify-center">
                            <Clock className="w-8 h-8 text-on-surface-variant/50" />
                          </div>
                          <p className="font-bold text-on-surface">Event ini telah selesai.</p>
                          <p className="text-sm text-on-surface-variant">Pendaftaran tidak lagi tersedia.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        <Footer />
      </div>
    </PageTransition>
  );
}

/* ─── Event Card Sub-component ─── */
function EventCard({ event, variants, today, onClick }: {
  event: EventData;
  variants: any;
  today: Date;
  onClick: () => void;
}) {
  const isUpcoming = new Date(event.raw_date) >= today;
  const daysLeft = Math.ceil((new Date(event.raw_date).getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  return (
    <motion.div
      variants={variants}
      whileHover={{ y: -8 }}
      className="glass-card rounded-3xl overflow-hidden hover:border-primary/30 transition-all duration-300 group cursor-pointer flex flex-col"
      onClick={onClick}
    >
      {/* Image */}
      <div className="relative h-52 overflow-hidden">
        <img
          src={event.image}
          alt={event.title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
        />
        {/* Price tag chip */}
        <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md text-white border border-white/15 rounded-xl px-3 py-1.5 text-xs font-bold">
          <div className="flex items-center gap-1">
            <Tag className="w-3 h-3 text-secondary" />
            {event.price?.member || 'Gratis'}
          </div>
        </div>
        {/* Days remaining */}
        {isUpcoming && daysLeft <= 7 && daysLeft > 0 && (
          <div className="absolute top-4 left-4 bg-red-500 text-white rounded-full px-3 py-1 text-xs font-extrabold uppercase">
            {daysLeft === 1 ? 'Besok!' : `${daysLeft} hari`}
          </div>
        )}
        {/* Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        {/* Category badge */}
        <div className="absolute bottom-4 left-4 px-3 py-1 bg-black/50 backdrop-blur-md text-white border border-white/10 rounded-full text-xs font-bold tracking-widest uppercase">
          {event.category}
        </div>

        {/* Hover quick register */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="px-6 py-3 bg-white/95 text-primary font-bold rounded-xl shadow-xl text-sm flex items-center gap-2 translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
            Lihat Detail <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 flex-1 flex flex-col">
        <h4 className="text-lg font-bold text-on-surface mb-4 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
          {event.title}
        </h4>

        <div className="space-y-2.5 mb-6 flex-1">
          <div className="flex items-center gap-3 text-on-surface-variant text-sm">
            <div className="w-7 h-7 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
              <Calendar className="w-3.5 h-3.5 text-secondary" />
            </div>
            <span className="font-medium">{event.date}</span>
          </div>
          <div className="flex items-center gap-3 text-on-surface-variant text-sm">
            <div className="w-7 h-7 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
              <MapPin className="w-3.5 h-3.5 text-secondary" />
            </div>
            <span className="font-medium truncate">{event.location}</span>
          </div>
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); onClick(); }}
          className="w-full py-2.5 bg-surface border border-surface-container-highest text-on-surface font-bold rounded-xl group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all duration-300 text-sm"
        >
          Lihat Detail
        </button>
      </div>
    </motion.div>
  );
}

/* Inline Link to avoid import conflict */
function Link2({ to, children, className }: { to: string; children: React.ReactNode; className?: string }) {
  return <a href={to} className={className}>{children}</a>;
}
