import { useEffect, useState } from 'react';
import { Building2, KeyRound, Mail, MapPin, Phone, Shield, User } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import PageTransition from '../components/PageTransition';
import AppSidebar from '../components/AppSidebar';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../lib/api';

function splitName(fullName: string) {
  const trimmed = fullName.trim();
  if (!trimmed) {
    return { firstName: '', lastName: '' };
  }

  const parts = trimmed.split(/\s+/);
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' '),
  };
}

export default function AccountProfile() {
  const { updateProfile, user, refreshUser } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [institution, setInstitution] = useState('');
  const [address, setAddress] = useState('');
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    void refreshUser().catch(console.error);
  }, []);

  useEffect(() => {
    if (!user) {
      return;
    }

    const name = splitName(user.fullName || '');
    setFirstName(name.firstName);
    setLastName(name.lastName);
    setEmail(user.email || '');
    setPhoneNumber(user.phoneNumber || '');
    setInstitution(user.institution || '');
    setAddress(user.address || '');
  }, [user]);

  async function handleSave() {
    setIsSaving(true);
    setMessage('');

    try {
      const response = await updateProfile({
        fullName: `${firstName} ${lastName}`.trim(),
        email,
        phoneNumber,
        institution,
        address,
      });
      setMessage(response.message);
    } catch (error) {
      setMessage(getApiErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  const membershipEndDate = user?.membership?.expiryDate ? new Date(user.membership.expiryDate) : null;
  const isMembershipActive = Boolean(
    user?.membership?.status && (!membershipEndDate || membershipEndDate.getTime() > Date.now())
  );
  const membershipLabel = isMembershipActive ? user?.membership?.planName || 'Non-Member' : 'Non-Member';
  const membershipExpiry = membershipEndDate
    ? membershipEndDate.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '-';
  const membershipExpiryPrefix = isMembershipActive ? 'valid until' : membershipEndDate ? 'expired on' : 'valid until';

  return (
    <PageTransition>
      <div className="h-screen bg-surface flex relative overflow-hidden">
        <AppSidebar />

        <main className="flex-1 overflow-y-auto pt-16 md:pt-0">
          <div className="p-8 md:p-12 max-w-5xl mx-auto">
            <motion.header
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-10"
            >
              <h1 className="text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight mb-2">Profile Hub</h1>
              <p className="text-on-surface-variant font-medium">Kelola identitas akun, kontak, dan preferensi keamanan Anda.</p>
            </motion.header>

            <div className="space-y-8">
              <motion.section
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.05 }}
                className="bg-surface-container-low p-8 rounded-3xl border border-surface-container-highest flex flex-col md:flex-row items-center gap-8"
              >
                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-surface shadow-xl bg-surface-container-highest flex items-center justify-center">
                  <User className="w-16 h-16 text-secondary" />
                </div>
                <div className="flex-1 text-center md:text-left">
                  <h2 className="text-2xl font-bold text-on-surface mb-1">{user?.fullName || 'MMI Member'}</h2>
                  <p className="text-on-surface-variant">{user?.email}</p>
                  <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-bold">
                    <Shield className="w-4 h-4" />
                    {membershipLabel} - {membershipExpiryPrefix} {membershipExpiry}
                  </div>
                </div>
              </motion.section>

              <motion.section
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="bg-surface-container-low p-8 rounded-3xl border border-surface-container-highest"
              >
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-on-surface">Personal Information</h3>
                    <p className="text-sm text-on-surface-variant">Data ini akan dipakai di session aktif dan area member.</p>
                  </div>
                </div>

                {message ? (
                  <div className="rounded-2xl border border-primary/10 bg-primary/5 px-4 py-3 text-sm font-medium text-primary mb-6">
                    {message}
                  </div>
                ) : null}

                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-[0.05em] text-secondary">First Name</label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(event) => setFirstName(event.target.value)}
                        className="w-full px-4 py-3.5 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:border-primary/30"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-[0.05em] text-secondary">Last Name</label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(event) => setLastName(event.target.value)}
                        className="w-full px-4 py-3.5 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:border-primary/30"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-xs font-bold uppercase tracking-[0.05em] text-secondary flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={email}
                        readOnly
                        className="w-full px-4 py-3.5 bg-surface-container-highest border border-surface-container-highest rounded-xl text-on-surface-variant outline-none cursor-not-allowed opacity-70"
                        title="Alamat email tidak dapat diubah"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-[0.05em] text-secondary flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(event) => setPhoneNumber(event.target.value)}
                        className="w-full px-4 py-3.5 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:border-primary/30"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-[0.05em] text-secondary flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        Institution
                      </label>
                      <input
                        type="text"
                        value={institution}
                        onChange={(event) => setInstitution(event.target.value)}
                        className="w-full px-4 py-3.5 bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:border-primary/30"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-xs font-bold uppercase tracking-[0.05em] text-secondary flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        Address
                      </label>
                      <textarea
                        value={address}
                        onChange={(event) => setAddress(event.target.value)}
                        className="w-full px-4 py-3.5 min-h-[120px] bg-surface border border-surface-container-highest rounded-xl focus:ring-2 focus:ring-primary/20 transition-all text-on-surface outline-none hover:border-primary/30 resize-y"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving}
                      className="px-6 py-3 signature-gradient text-white font-bold rounded-xl ambient-shadow hover:brightness-110 transition-all active:scale-95 disabled:opacity-70"
                    >
                      {isSaving ? 'Menyimpan...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </motion.section>

              <motion.section
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.15 }}
                className="bg-surface-container-low p-8 rounded-3xl border border-surface-container-highest"
              >
                <h3 className="text-xl font-bold text-on-surface mb-6">Account Security</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-surface-container-highest">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                        <KeyRound className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-on-surface">Pemulihan akun</div>
                        <div className="text-sm text-on-surface-variant">Gunakan flow forgot account untuk membuat kode pemulihan 6 digit.</div>
                      </div>
                    </div>
                    <Link to="/forgot-account" className="px-4 py-2 bg-surface-container-highest text-on-surface text-sm font-bold rounded-lg hover:bg-surface-container-highest/80 transition-all">
                      Open
                    </Link>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-surface-container-highest">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-gold-accent/10 flex items-center justify-center text-gold-accent">
                        <Shield className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-on-surface">Session persistence</div>
                        <div className="text-sm text-on-surface-variant">Session bisa bertahan sampai 30 hari bila login dengan remember me aktif.</div>
                      </div>
                    </div>
                    <span className="px-4 py-2 bg-primary/10 text-primary text-sm font-bold rounded-lg">Enabled</span>
                  </div>
                </div>
              </motion.section>
            </div>
          </div>
        </main>
      </div>
    </PageTransition>
  );
}
