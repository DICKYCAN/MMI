import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { CheckCircle, Upload, ChevronLeft, Award } from 'lucide-react';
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

export default function CertificationApply() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [cert, setCert] = useState<typeof certifications[0] | null>(null);

  useEffect(() => {
    const found = certifications.find(c => c.id === id);
    if (found) {
      setCert(found);
    } else {
      navigate('/certification');
    }
  }, [id, navigate]);

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    cvFile: null as File | null,
    idFile: null as File | null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'cvFile' | 'idFile') => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, [field]: e.target.files[0] });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate API call
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
    }, 1500);
  };

  if (!cert) return null;

  return (
    <PageTransition>
      <div className="min-h-screen bg-surface relative overflow-hidden pb-24">
        {/* Background Accents */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute top-[10%] -left-[10%] w-[40%] h-[40%] rounded-[100%] bg-primary/5 blur-[120px] organic-blob"></div>
          <div className="absolute bottom-[20%] -right-[10%] w-[50%] h-[50%] rounded-[100%] bg-secondary/10 blur-[120px] organic-blob" style={{ animationDelay: '-5s' }}></div>
        </div>

        <TopNav />
        
        <div className="relative z-10 pt-32 px-6 md:px-12 max-w-3xl mx-auto">
          <Link to="/certification" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors font-bold mb-8 group">
            <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" /> 
            Back to Certifications
          </Link>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-10 md:p-14 rounded-[2.5rem] shadow-sm border border-surface-container-highest bg-surface"
          >
            <div className="mb-8 border-b border-surface-container-highest pb-8">
              <span className="text-secondary text-sm uppercase tracking-widest font-bold mb-2 block">Enrollment Form</span>
              <h1 className="text-3xl md:text-4xl font-extrabold text-primary mb-3">{cert.title}</h1>
              <p className="text-on-surface-variant">Please fill out all the required information and upload the necessary documents to secure your place.</p>
            </div>

            {isSuccess ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12 flex flex-col items-center"
              >
                <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle className="w-12 h-12" />
                </div>
                <h3 className="text-2xl md:text-3xl font-bold text-on-surface mb-3">Application Submitted!</h3>
                <p className="text-on-surface-variant text-lg max-w-md mx-auto mb-10">
                  Thank you for applying to the <strong>{cert.title}</strong> program. Our admissions team will review your documents and contact you within 3-5 business days.
                </p>
                <Link 
                  to="/certification"
                  className="px-10 py-4 signature-gradient text-white font-bold rounded-xl hover:brightness-110 transition-all text-lg"
                >
                  Return to Certifications
                </Link>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <label className="text-sm font-bold text-on-surface">Full Name</label>
                    <input 
                      type="text" 
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                      className="w-full px-5 py-4 bg-surface-container-low border border-surface-container-highest rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-on-surface placeholder:text-on-surface-variant/50"
                      placeholder="John Doe"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-sm font-bold text-on-surface">Email Address</label>
                    <input 
                      type="email" 
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="w-full px-5 py-4 bg-surface-container-low border border-surface-container-highest rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-on-surface placeholder:text-on-surface-variant/50"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-bold text-on-surface">Phone Number</label>
                  <input 
                    type="tel" 
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full px-5 py-4 bg-surface-container-low border border-surface-container-highest rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-on-surface placeholder:text-on-surface-variant/50"
                    placeholder="+1 (555) 000-0000"
                  />
                </div>

                <div className="border-t border-surface-container-highest pt-8">
                  <h4 className="text-sm font-bold text-primary uppercase tracking-widest mb-6">Required Documents</h4>
                  
                  <div className="space-y-6">
                    {/* File Upload 1 */}
                    <div>
                      <label className="block text-sm font-bold text-on-surface mb-3">
                        Identification Document (Passport/ID) <span className="text-red-500">*</span>
                      </label>
                      <label className="flex items-center justify-center w-full min-h-[120px] border-2 border-dashed border-surface-container-highest rounded-2xl hover:bg-surface-container-low hover:border-primary/50 transition-all cursor-pointer overflow-hidden p-6 bg-surface-container-low/30">
                        <div className="text-center">
                          {formData.idFile ? (
                            <div className="flex flex-col items-center justify-center">
                              <CheckCircle className="w-10 h-10 text-secondary mb-3" />
                              <span className="text-base font-bold text-primary line-clamp-1">{formData.idFile.name}</span>
                            </div>
                          ) : (
                            <>
                              <Upload className="mx-auto h-10 w-10 text-on-surface-variant mb-3" />
                              <span className="text-base font-bold text-on-surface-variant">Click to upload valid ID</span>
                              <span className="text-sm text-on-surface-variant/70 block mt-2">PDF, JPG, PNG up to 5MB</span>
                            </>
                          )}
                        </div>
                        <input 
                          type="file" 
                          className="hidden" 
                          required={!formData.idFile} 
                          accept=".pdf,image/*"
                          onChange={(e) => handleFileChange(e, 'idFile')} 
                        />
                      </label>
                    </div>

                    {/* File Upload 2 */}
                    <div>
                      <label className="block text-sm font-bold text-on-surface mb-3">
                        Professional CV / Portfolio <span className="text-red-500">*</span>
                      </label>
                      <label className="flex items-center justify-center w-full min-h-[120px] border-2 border-dashed border-surface-container-highest rounded-2xl hover:bg-surface-container-low hover:border-primary/50 transition-all cursor-pointer overflow-hidden p-6 bg-surface-container-low/30">
                        <div className="text-center">
                          {formData.cvFile ? (
                            <div className="flex flex-col items-center justify-center">
                              <CheckCircle className="w-10 h-10 text-secondary mb-3" />
                              <span className="text-base font-bold text-primary line-clamp-1">{formData.cvFile.name}</span>
                            </div>
                          ) : (
                            <>
                              <Upload className="mx-auto h-10 w-10 text-on-surface-variant mb-3" />
                              <span className="text-base font-bold text-on-surface-variant">Click to upload CV</span>
                              <span className="text-sm text-on-surface-variant/70 block mt-2">PDF document up to 10MB</span>
                            </>
                          )}
                        </div>
                        <input 
                          type="file" 
                          className="hidden" 
                          required={!formData.cvFile} 
                          accept=".pdf"
                          onChange={(e) => handleFileChange(e, 'cvFile')} 
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-surface-container-highest mt-8">
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-5 signature-gradient text-white font-bold rounded-2xl hover:brightness-110 transition-all shadow-lg flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed text-lg"
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing Application...
                      </>
                    ) : (
                      'Submit Application'
                    )}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
}
