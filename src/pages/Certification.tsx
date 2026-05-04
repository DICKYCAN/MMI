import { motion } from 'motion/react';
import { Award, CheckCircle, FileText, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import TopNav from '../components/AuthTopNav';

const certifications = [
  {
    id: 'cgc',
    title: 'Certified Global Curator (CGC)',
    level: 'Advanced',
    description: 'The pinnacle of asset curation certification, recognized globally by premier institutions and private wealth managers. Focuses on high-value asset provenance, secure digital ingestion, and preservation.',
    requirements: ['5+ years experience', 'Relevant Master\'s Degree', 'Portfolio review'],
    image: 'https://images.unsplash.com/photo-1541888009-84725afbc2f4?q=80&w=1200&auto=format&fit=crop',
    span: 'md:col-span-2'
  },
  {
    id: 'wps',
    title: 'Wealth Preservation Specialist (WPS)',
    level: 'Intermediate',
    description: 'Equips professionals with the methodologies to secure and catalog multi-generational wealth, including physical and digital estate planning integrations.',
    requirements: ['2+ years experience', 'Bachelor\'s Degree', 'Background check'],
    image: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?q=80&w=800&auto=format&fit=crop',
    span: 'md:col-span-1'
  },
  {
    id: 'dva',
    title: 'Digital Vault Architect (DVA)',
    level: 'Professional',
    description: 'A technical certification focusing on military-grade encryption, immutable ledger technologies, and building redundant, climate-controlled digital environments.',
    requirements: ['Technical background', 'Cloud storage certification', 'Security clearance'],
    image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=1200&auto=format&fit=crop',
    span: 'md:col-span-3'
  }
];

export default function Certification() {
  return (
    <PageTransition>
      <div className="min-h-screen bg-surface relative overflow-hidden pb-24">
        {/* Background Accents */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[10%] -left-[10%] w-[40%] h-[40%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob"></div>
          <div className="absolute bottom-[20%] -right-[10%] w-[50%] h-[50%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob" style={{ animationDelay: '-5s' }}></div>
        </div>

        <TopNav />
        
        <div className="relative z-10 pt-32 px-6 md:px-12 max-w-7xl mx-auto">
          {/* Header */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto mb-20"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-bold tracking-widest uppercase mb-6">
              <Award className="w-4 h-4" /> Professional Development
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold text-on-surface tracking-tighter leading-[1.1] mb-6">
              Official <span className="text-transparent bg-clip-text signature-gradient">Certifications.</span>
            </h1>
            <p className="text-lg text-on-surface-variant leading-relaxed">
              Elevate your expertise and join an elite cadre of professionals with MMI's globally recognized certification programs.
            </p>
          </motion.div>

          {/* Certifications List */}
          <div className="flex flex-col gap-12 max-w-4xl mx-auto">
            {certifications.map((cert, idx) => (
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.15 }}
                key={cert.id}
                className="glass-card flex flex-col rounded-[2.5rem] overflow-hidden border border-surface-container-highest shadow-sm hover:shadow-xl transition-all group"
              >
                {/* Card Image Cover */}
                <div className="relative h-72 overflow-hidden bg-surface-container-low shrink-0">
                  <div className="absolute inset-0 bg-primary/20 group-hover:bg-transparent transition-colors z-10" />
                  <img 
                    src={cert.image} 
                    alt={cert.title} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="p-8 md:p-12 flex flex-col flex-grow">
                  <div className="w-16 h-16 rounded-2xl bg-surface flex items-center justify-center text-secondary border border-surface-container-highest group-hover:bg-primary group-hover:text-white transition-colors duration-500 mb-6 shrink-0 z-20 -mt-16 md:-mt-20 shadow-md">
                    <FileText className="w-8 h-8" />
                  </div>
                  
                  <h3 className="text-3xl md:text-4xl font-bold text-on-surface mb-4 tracking-tight">{cert.title}</h3>
                  <p className="text-lg text-on-surface-variant leading-relaxed flex-grow mb-10 whitespace-pre-line">
                    {cert.description}
                  </p>

                  <Link 
                    to={`/certification/apply/${cert.id}`}
                    className="w-full py-5 rounded-2xl flex items-center justify-center gap-3 font-bold text-lg text-white signature-gradient shadow-lg hover:brightness-110 md:w-auto md:px-12 md:ml-auto transition-all mt-auto active:scale-[0.98]"
                  >
                    Enroll in Certification <ChevronRight className="w-6 h-6" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
