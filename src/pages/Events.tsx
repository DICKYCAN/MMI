<<<<<<< HEAD
import { Calendar, MapPin, ArrowRight, Search, Filter, X, CreditCard, Crown, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
=======
import { Calendar, MapPin, ArrowRight, Search, Filter, X, CreditCard, Crown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState } from 'react';
>>>>>>> origin/main
import PageTransition from '../components/PageTransition';
import TopNav from '../components/AuthTopNav';

interface EventData {
  id: number;
  title: string;
  date: string;
<<<<<<< HEAD
  raw_date: string;
=======
>>>>>>> origin/main
  location: string;
  image: string;
  category: string;
  price: {
    member: string;
    nonMember: string;
  };
  description: string;
<<<<<<< HEAD
  is_registered: boolean;
}

export default function Events() {
  const [events, setEvents] = useState<EventData[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventData | null>(null);
  const navigate = useNavigate();

  const fetchEvents = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/events/", {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      const data = await res.json();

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
        price: {
          member: item.price?.member,
          nonMember: item.price?.nonMember,
        },
      }));

      setEvents(mapped);
    } catch (err) {
      console.error("Fetch error:", err);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    const handleFocus = () => fetchEvents();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, []);

  // ─── Logika otomatis berdasarkan tanggal ───
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingEvents = events
    .filter(e => new Date(e.raw_date) >= today)
    .sort((a, b) => new Date(a.raw_date).getTime() - new Date(b.raw_date).getTime());

  const pastEvents = events
    .filter(e => new Date(e.raw_date) < today)
    .sort((a, b) => new Date(b.raw_date).getTime() - new Date(a.raw_date).getTime());

  const featuredEvent = upcomingEvents[0];
  const otherUpcoming = upcomingEvents.slice(1);
  // ──────────────────────────────────────────
=======
}

export default function Events() {
  const [selectedEvent, setSelectedEvent] = useState<EventData | null>(null);

  const events: EventData[] = [
    {
      id: 1,
      title: 'The Modern Archivist Gala',
      date: 'Nov 12, 2026',
      location: 'New York City, NY',
      image: 'https://picsum.photos/seed/marble/800/600',
      category: 'Gala',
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
      image: 'https://picsum.photos/seed/navy/800/600',
      category: 'Summit',
      price: {
        member: 'IDR 1.000.000',
        nonMember: 'IDR 2.500.000'
      },
      description: 'A comprehensive summit discussing the future of digital preservation, featuring keynote speakers from leading tech and heritage organizations.'
    },
    {
      id: 3,
      title: 'Emerald Vault Unveiling',
      date: 'Jan 18, 2027',
      location: 'Geneva, Switzerland',
      image: 'https://picsum.photos/seed/ocean/800/600',
      category: 'Exhibition',
      price: {
        member: 'IDR 2.500.000',
        nonMember: 'IDR 7.500.000'
      },
      description: 'Be among the first to experience the Emerald Vault. This exclusive exhibition showcases our most secure and advanced physical storage facility to date.'
    }
  ];
>>>>>>> origin/main

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-surface relative overflow-hidden">
<<<<<<< HEAD
        {/* Background */}
=======
        {/* Natural Organic Background Blobs */}
>>>>>>> origin/main
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[10%] -left-[10%] w-[50%] h-[50%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob"></div>
          <div className="absolute top-[40%] -right-[15%] w-[60%] h-[60%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob" style={{animationDelay: '-5s'}}></div>
        </div>

        <TopNav />
<<<<<<< HEAD

        <main className="relative z-10 pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto">

          {/* HEADER */}
          <motion.header
=======
        
        <main className="relative z-10 pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto">
          <motion.header 
>>>>>>> origin/main
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" as const }}
            className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6"
          >
            <div>
<<<<<<< HEAD
              <h1 className="text-4xl md:text-6xl font-extrabold text-on-surface tracking-tighter mb-4">MMI Events</h1>
              <p className="text-lg text-on-surface-variant max-w-2xl">Bergabung dalam berbagai kegiatan eksklusif yang terbuka untuk semua.</p>
            </div>
          </motion.header>

          {/* FEATURED EVENT */}
          {featuredEvent && (
            <motion.section
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" as const }}
              className="mb-16"
            >
              <div
                className="relative rounded-3xl overflow-hidden border border-surface-container-highest shadow-2xl group cursor-pointer"
                onClick={() => setSelectedEvent(featuredEvent)}
              >
                <div className="absolute inset-0 bg-black/40 z-10 group-hover:bg-black/30 transition-colors duration-500"></div>

                <img
                  src={featuredEvent.image}
                  alt={featuredEvent.title}
                  className="w-full h-[500px] object-cover group-hover:scale-105 transition-transform duration-1000"
                />

                <div className="absolute bottom-0 left-0 p-8 md:p-12 z-20 w-full bg-gradient-to-t from-black/90 via-black/50 to-transparent">
                  <div className="inline-block px-3 py-1 bg-gold-accent/20 text-gold-accent border border-gold-accent/30 rounded-full text-xs font-bold tracking-widest uppercase mb-4 backdrop-blur-sm">
                    Featured Event
                  </div>

                  <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 group-hover:text-gold-accent transition-colors duration-300">
                    {featuredEvent.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-6 text-white/80 mb-6">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-primary" />
                      <span>{featuredEvent.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-primary" />
                      <span>{featuredEvent.location}</span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEvent(featuredEvent);
                    }}
                    className="px-8 py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center gap-2 group/btn"
                  >
                    Daftar Sekarang!
                  </button>
                </div>
              </div>
            </motion.section>
          )}

          {/* UPCOMING GRID */}
          {otherUpcoming.length > 0 && (
            <section className="mb-20">
              <motion.h3
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="text-2xl font-bold text-on-surface mb-8"
              >
                Upcoming Schedule
              </motion.h3>

              <motion.div
                variants={containerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              >
                {otherUpcoming.map((event) => (
                  <motion.div
                    variants={itemVariants}
                    whileHover={{ y: -8 }}
                    key={event.id}
                    className="glass-card rounded-3xl overflow-hidden hover:border-primary/30 transition-all duration-300 group cursor-pointer flex flex-col"
                    onClick={() => setSelectedEvent(event)}
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={event.image}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                      <div className="absolute top-4 left-4 px-3 py-1 bg-black/50 backdrop-blur-md text-white border border-white/10 rounded-full text-xs font-bold tracking-widest uppercase">
                        {event.category}
                      </div>
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                      <h4 className="text-xl font-bold text-on-surface mb-4 group-hover:text-primary transition-colors">
                        {event.title}
                      </h4>

                      <div className="space-y-3 mb-6 flex-1">
                        <div className="flex items-center gap-3 text-on-surface-variant text-sm">
                          <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                            <Calendar className="w-4 h-4 text-secondary" />
                          </div>
                          <span className="font-medium">{event.date}</span>
                        </div>

                        <div className="flex items-center gap-3 text-on-surface-variant text-sm">
                          <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                            <MapPin className="w-4 h-4 text-secondary" />
                          </div>
                          <span className="font-medium">{event.location}</span>
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEvent(event);
                        }}
                        className="w-full py-3 bg-white border border-surface-container-highest text-on-surface font-bold rounded-xl group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all duration-300 shadow-sm group-hover:shadow-lg"
                      >
                        Lihat Detail
                      </button>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </section>
          )}

          {/* PAST EVENTS */}
          {pastEvents.length > 0 && (
            <section>
              <motion.h3
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="text-2xl font-bold text-on-surface mb-2"
              >
                Past Events
              </motion.h3>
              <p className="text-on-surface-variant mb-8 text-sm">Kegiatan yang telah berlangsung.</p>

              <motion.div
                variants={containerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              >
                {pastEvents.map((event) => (
                  <motion.div
                    variants={itemVariants}
                    key={event.id}
                    className="rounded-3xl overflow-hidden border border-surface-container-highest transition-all duration-300 flex flex-col opacity-60 grayscale hover:opacity-80 hover:grayscale-0 cursor-pointer group"
                    onClick={() => setSelectedEvent(event)}
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={event.image}
                        alt={event.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-4 left-4 px-3 py-1 bg-black/50 backdrop-blur-md text-white border border-white/10 rounded-full text-xs font-bold tracking-widest uppercase flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Past Event
                      </div>
                    </div>

                    <div className="p-6 flex-1 flex flex-col bg-surface-container-low">
                      <h4 className="text-xl font-bold text-on-surface mb-3 group-hover:text-primary transition-colors">
                        {event.title}
                      </h4>
                      <div className="flex items-center gap-2 text-on-surface-variant text-sm">
                        <Calendar className="w-4 h-4" />
                        <span>{event.date}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </section>
          )}

        </main>

        {/* ── Event Details Modal ── */}
        <AnimatePresence>
          {selectedEvent && (
            <motion.div
=======
              <h1 className="text-4xl md:text-6xl font-extrabold text-on-surface tracking-tighter mb-4">Elite Heritage Events</h1>
              <p className="text-lg text-on-surface-variant max-w-2xl">Exclusive gatherings, exhibitions, and summits for MMI members.</p>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="relative group">
                <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-secondary group-focus-within:text-primary transition-colors" />
                <input 
                  type="text" 
                  placeholder="Search events..." 
                  className="pl-12 pr-4 py-3 bg-surface-container-low border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none w-full md:w-64"
                />
              </div>
              <button className="p-3 bg-surface-container-low border border-surface-container-highest rounded-xl text-on-surface hover:bg-surface-container-highest transition-colors hover:shadow-sm active:scale-95">
                <Filter className="w-5 h-5" />
              </button>
            </div>
          </motion.header>

          {/* Featured Event */}
          <motion.section 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" as const }}
            className="mb-16"
          >
            <div 
              className="relative rounded-3xl overflow-hidden border border-surface-container-highest shadow-2xl group cursor-pointer"
              onClick={() => setSelectedEvent(events[0])}
            >
              <div className="absolute inset-0 bg-black/40 z-10 group-hover:bg-black/30 transition-colors duration-500"></div>
              <img 
                src={events[0].image} 
                alt={events[0].title} 
                className="w-full h-[500px] object-cover group-hover:scale-105 transition-transform duration-1000"
                referrerPolicy="no-referrer"
              />
              <div className="absolute bottom-0 left-0 p-8 md:p-12 z-20 w-full bg-gradient-to-t from-black/90 via-black/50 to-transparent transform group-hover:translate-y-0 transition-transform duration-500">
                <div className="inline-block px-3 py-1 bg-gold-accent/20 text-gold-accent border border-gold-accent/30 rounded-full text-xs font-bold tracking-widest uppercase mb-4 backdrop-blur-sm">
                  Featured Event
                </div>
                <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 group-hover:text-gold-accent transition-colors duration-300">{events[0].title}</h2>
                <div className="flex flex-wrap items-center gap-6 text-white/80 mb-6">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary" />
                    <span>{events[0].date}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-primary" />
                    <span>{events[0].location}</span>
                  </div>
                </div>
                <button className="px-8 py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center gap-2 group/btn">
                  Reserve Spot <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </motion.section>

          {/* Event Grid */}
          <section>
            <motion.h3 
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="text-2xl font-bold text-on-surface mb-8"
            >
              Upcoming Schedule
            </motion.h3>
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {events.slice(1).map((event) => (
                <motion.div 
                  variants={itemVariants}
                  whileHover={{ y: -8 }}
                  key={event.id} 
                  className="glass-card rounded-3xl overflow-hidden hover:border-primary/30 transition-all duration-300 group cursor-pointer flex flex-col"
                  onClick={() => setSelectedEvent(event)}
                >
                  <div className="relative h-48 overflow-hidden">
                    <img 
                      src={event.image} 
                      alt={event.title} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-4 left-4 px-3 py-1 bg-black/50 backdrop-blur-md text-white border border-white/10 rounded-full text-xs font-bold tracking-widest uppercase">
                      {event.category}
                    </div>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <h4 className="text-xl font-bold text-on-surface mb-4 group-hover:text-primary transition-colors">{event.title}</h4>
                    <div className="space-y-3 mb-6 flex-1">
                      <div className="flex items-center gap-3 text-on-surface-variant text-sm">
                        <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                          <Calendar className="w-4 h-4 text-secondary" />
                        </div>
                        <span className="font-medium">{event.date}</span>
                      </div>
                      <div className="flex items-center gap-3 text-on-surface-variant text-sm">
                        <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                          <MapPin className="w-4 h-4 text-secondary" />
                        </div>
                        <span className="font-medium">{event.location}</span>
                      </div>
                    </div>
                    <button className="w-full py-3 bg-white border border-surface-container-highest text-on-surface font-bold rounded-xl group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all duration-300 shadow-sm group-hover:shadow-lg">
                      View Details
                    </button>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </section>
        </main>
        
        {/* Footer */}
        <footer className="py-12 text-center border-t border-surface-container-highest mt-12">
          <p className="text-on-surface-variant font-medium">© 2026 MMI. All rights reserved.</p>
        </footer>

        {/* Event Details Modal */}
        <AnimatePresence>
          {selectedEvent && (
            <motion.div 
>>>>>>> origin/main
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
              onClick={() => setSelectedEvent(null)}
            >
<<<<<<< HEAD
              <motion.div
=======
              <motion.div 
>>>>>>> origin/main
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
<<<<<<< HEAD
                className="bg-surface h-[80vh] aspect-[2/1] rounded-3xl overflow-hidden shadow-2xl border border-surface-container-highest flex"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Kiri — Poster 1:1 */}
                <div className="relative w-1/2 shrink-0 aspect-square hidden md:block">
                  <img
                    src={selectedEvent?.image}
                    alt={selectedEvent?.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-4 left-4 px-3 py-1 bg-primary/20 text-primary border border-primary/30 rounded-full text-xs font-bold tracking-widest uppercase backdrop-blur-md">
                    {selectedEvent?.category}
                  </div>
                </div>

                {/* Kanan — Detail */}
                <div className="flex flex-col flex-1 overflow-hidden">
                  {/* Tombol close */}
                  <div className="flex items-center justify-between p-6 pb-0 shrink-0">
                    <span className="px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full text-xs font-bold tracking-widest uppercase md:hidden">
                      {selectedEvent?.category}
                    </span>
                    <div className="ml-auto">
                      <button
                        onClick={() => setSelectedEvent(null)}
                        className="p-2 hover:bg-surface-container-low rounded-full transition-colors text-on-surface-variant"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Konten scrollable */}
                  <div className="flex-1 overflow-y-auto p-6 md:p-8 pt-4 flex flex-col gap-6">
                    <div>
                      <h2 className="text-2xl md:text-3xl font-extrabold text-on-surface mb-4">
                        {selectedEvent?.title}
                      </h2>

                      <div className="flex flex-col gap-3 mb-4">
                        <div className="flex items-center gap-2 text-on-surface-variant text-sm">
                          <Calendar className="w-4 h-4 text-secondary shrink-0" />
                          <span className="font-medium">{selectedEvent?.date}</span>
                        </div>
                        <div className="flex items-center gap-2 text-on-surface-variant text-sm">
                          <MapPin className="w-4 h-4 text-secondary shrink-0" />
                          <span className="font-medium">{selectedEvent?.location}</span>
                        </div>
                      </div>

                      <p className="text-on-surface-variant leading-relaxed text-sm">
                        {selectedEvent?.description}
                      </p>
                    </div>

                    {/* Tombol daftar atau sudah selesai */}
                    {new Date(selectedEvent.raw_date) >= today ? (
                      <div className="bg-surface-container-low p-5 rounded-2xl border border-surface-container-highest flex flex-col gap-4 mt-auto">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3 rounded-xl border border-surface-container-highest bg-surface">
                            <div className="text-xs font-bold uppercase tracking-widest text-secondary mb-1">
                              Non-Member
                            </div>
                            <div className="text-lg font-bold text-on-surface">
                              {selectedEvent?.price?.nonMember}
                            </div>
                          </div>

                          <div className="p-3 rounded-xl border border-primary/30 bg-primary/5">
                            <div className="text-xs font-bold uppercase tracking-widest text-gold-accent mb-1 flex items-center gap-1">
                              <Crown className="w-3 h-3" /> Member
                            </div>
                            <div className="text-lg font-extrabold text-on-surface">
                              {selectedEvent?.price?.member}
                            </div>
                          </div>
                        </div>

                        <button
                          className={`w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2
                            ${selectedEvent?.is_registered 
                              ? "bg-gray-400 cursor-not-allowed text-white" 
                              : "signature-gradient text-white hover:brightness-110"}
                          `}
                          onClick={() => {
                            if (selectedEvent?.is_registered) {
                              alert("Kamu sudah terdaftar di event ini!");
                              return;
                            }
                            const eventId = selectedEvent?.id;
                            if (!eventId) return;
                            setSelectedEvent(null);
                            navigate(`/events/register/${eventId}`);
                          }}
                        >
                          {selectedEvent?.is_registered ? "Sudah Terdaftar" : "Daftar Sekarang!"}
                        </button>
                      </div>
                    ) : (
                      <div className="bg-surface-container-low p-5 rounded-2xl border border-surface-container-highest text-center text-on-surface-variant font-medium mt-auto">
                        Event ini sudah selesai.
                      </div>
                    )}
=======
                className="bg-surface w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border border-surface-container-highest flex flex-col max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header Image */}
                <div className="relative h-64 shrink-0">
                  <img 
                    src={selectedEvent.image} 
                    alt={selectedEvent.title} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent"></div>
                  <button 
                    onClick={() => setSelectedEvent(null)}
                    className="absolute top-4 right-4 p-2 bg-black/40 hover:bg-black/60 backdrop-blur-md text-white rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-4 left-6 px-3 py-1 bg-primary/20 text-primary border border-primary/30 rounded-full text-xs font-bold tracking-widest uppercase backdrop-blur-md">
                    {selectedEvent.category}
                  </div>
                </div>

                {/* Modal Content */}
                <div className="p-6 md:p-8 overflow-y-auto">
                  <h2 className="text-3xl font-extrabold text-on-surface mb-4">{selectedEvent.title}</h2>
                  
                  <div className="flex flex-wrap gap-6 mb-6">
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <Calendar className="w-5 h-5 text-secondary" />
                      <span className="font-medium">{selectedEvent.date}</span>
                    </div>
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <MapPin className="w-5 h-5 text-secondary" />
                      <span className="font-medium">{selectedEvent.location}</span>
                    </div>
                  </div>

                  <div className="prose prose-invert max-w-none mb-8">
                    <p className="text-on-surface-variant leading-relaxed">
                      {selectedEvent.description}
                    </p>
                  </div>

                  {/* Payment Section */}
                  <div className="bg-surface-container-low p-6 rounded-2xl border border-surface-container-highest flex flex-col gap-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl border border-surface-container-highest bg-surface">
                        <div className="text-sm font-bold uppercase tracking-widest text-secondary mb-1">Non-Member</div>
                        <div className="text-xl font-bold text-on-surface">{selectedEvent.price.nonMember}</div>
                      </div>
                      <div className="p-4 rounded-xl border border-primary/30 bg-primary/5 relative overflow-hidden">
                        <div className="absolute top-0 right-0 bg-primary text-white text-[10px] font-bold uppercase tracking-widest py-1 px-3 rounded-bl-lg">Member</div>
                        <div className="text-sm font-bold uppercase tracking-widest text-gold-accent mb-1 flex items-center gap-1">
                          <Crown className="w-4 h-4" /> Elite Rate
                        </div>
                        <div className="text-2xl font-extrabold text-on-surface">{selectedEvent.price.member}</div>
                      </div>
                    </div>
                    <button 
                      className="w-full py-4 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all flex items-center justify-center gap-2 active:scale-95"
                      onClick={() => {
                        alert(`Proceeding to checkout for ${selectedEvent.title}...`);
                        setSelectedEvent(null);
                      }}
                    >
                      <CreditCard className="w-5 h-5" /> Proceed to Checkout
                    </button>
>>>>>>> origin/main
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
<<<<<<< HEAD

      </div>
    </PageTransition>
  );
}
=======
      </div>
    </PageTransition>
  );
}
>>>>>>> origin/main
