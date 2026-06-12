'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
// @ts-ignore
import { useAuth } from '../context/AuthContext';
import sahayamLogo from '../assets/sahayam_logo.png';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { 
  Shield, Globe, Users, CheckCircle, Smile, Clock, 
  ChevronDown, Phone, Mail, Lock, ArrowRight, MapPin, Check, 
  Activity, BookOpen, Sprout, HeartPulse, User, PhoneCall
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/firebase';

export default function LandingPage() {
  const { onboardUser, currentUser, userData, loginWithEmail, logout } = useAuth();
  const router = useRouter();
  const { t, i18n } = useTranslation();

  // Navigation redirect if already logged in
  useEffect(() => {
    if (currentUser && userData) {
      if (userData.role === 'admin') router.push('/admin');
      else if (userData.role === 'volunteer') router.push('/volunteer');
      else router.push('/member');
    }
  }, [currentUser, userData, router]);

  // General States
  const [activeTab, setActiveTab] = useState<'citizen' | 'staff' | 'admin'>('citizen');
  const [langDropdown, setLangDropdown] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Citizen States
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [street, setStreet] = useState('');
  const [town, setTown] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');

  // Staff States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLanguageToggle = (lang: 'en' | 'te') => {
    i18n.changeLanguage(lang);
    setLangDropdown(false);
  };

  // Citizen Onboarding - Step 1 Submit
  const handleCitizenStepOne = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber.trim()) {
      toast.error(i18n.language === 'en' ? 'Mobile number is required' : 'మొబైల్ సంఖ్య తప్పనిసరి');
      return;
    }
    setStep(2);
    triggerGeolocation();
  };

  // Geolocation trigger
  const triggerGeolocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      setLocationDenied(true);
      return;
    }

    setLoadingLocation(true);
    setLocationDenied(false);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        setLat(latitude);
        setLon(longitude);

        try {
          const response = await fetch(
            `https://photon.komoot.io/reverse?lon=${longitude}&lat=${latitude}`
          );
          const data = await response.json();

          if (data && data.features && data.features.length > 0) {
            const feature = data.features[0];
            const props = feature.properties || {};
            
            // Reconstruct a detailed, accurate street address from Photon properties
            const streetParts = [];
            
            // Name: building, shop, landmark name
            if (props.name) {
              streetParts.push(props.name);
            }
            
            // Street: street name, with housenumber if present
            if (props.street && props.street !== props.name) {
              if (props.housenumber) {
                streetParts.push(`${props.housenumber} ${props.street}`);
              } else {
                streetParts.push(props.street);
              }
            } else if (props.housenumber && !props.street) {
              streetParts.push(props.housenumber);
            }
            
            // Locality / Suburb
            if (props.locality && props.locality !== props.name && props.locality !== props.street) {
              streetParts.push(props.locality);
            }
            
            // District / Neighborhood
            if (props.district && props.district !== props.name && props.district !== props.street && props.district !== props.locality) {
              streetParts.push(props.district);
            }
            
            const streetVal = streetParts.join(', ');

            // Log the complete reverse geocoding response data for debugging
            console.log('Complete reverse geocoding response data:', JSON.stringify(data, null, 2));

            // Suffixes indicating a tiny locality, hamlet, village, or neighborhood
            const localitySuffixes = [
              'palem', 'palemu', 'peta', 'palli', 'pally', 'gudem', 'nagar', 'colony', 
              'village', 'hamlet', 'suburb', 'locality', 'ward', 'sector', 'junction'
            ];

            const isLocalityOrVillage = (val: string) => {
              if (!val) return false;
              const lower = val.toLowerCase().trim();
              return localitySuffixes.some(suffix => lower.endsWith(suffix) || lower.includes(' ' + suffix));
            };

            const higherLevelArea = props.town || props.municipality || props.county || '';

            const candidates: Record<string, string> = {
              town: props.town || '',
              municipality: props.municipality || '',
              city: props.city || '',
              city_district: props.city_district || '',
              county: props.county || '',
              village: props.village || ''
            };

            const priorityKeys = ['town', 'municipality', 'city', 'city_district', 'county', 'village'];
            let detectedTown = '';

            for (const key of priorityKeys) {
              const value = candidates[key];
              if (value && value.trim()) {
                // Skip city, city_district, or village if it looks like a tiny locality and we have a higher-level area
                if (['city', 'city_district', 'village'].includes(key) && isLocalityOrVillage(value) && higherLevelArea) {
                  continue;
                }
                detectedTown = value.trim();
                break;
              }
            }

            if (!detectedTown) {
              detectedTown = props.suburb 
                || props.district 
                || props.locality 
                || props.hamlet 
                || props.state 
                || props.country 
                || 'Unknown';
            }

            setStreet(streetVal);
            setTown(detectedTown);
            setState(props.state || '');
            setPostalCode(props.postcode || '');
            setCountry(props.country || '');
            toast.success(i18n.language === 'en' ? 'Location auto-populated!' : 'చిరునామా ఆటోమేటిక్‌గా పూరించబడింది!');
          }
        } catch (error) {
          console.error(error);
        } finally {
          setLoadingLocation(false);
        }
      },
      (error) => {
        console.warn(error);
        setLocationDenied(true);
        setLoadingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  // Citizen Onboarding - Step 2 Submit
  const handleCitizenComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!street.trim() || !town.trim() || !country.trim()) {
      toast.error(i18n.language === 'en' ? 'Address fields are required' : 'చిరునామా వివరాలు తప్పనిసరి');
      return;
    }

    setSubmitting(true);
    const fullAddress = `${street.trim()}, ${town.trim()}, ${state.trim()} ${postalCode.trim()}, ${country.trim()}`.replace(/^[,\s]+|[,\s]+$/g, '');

    try {
      await onboardUser({
        name: name || 'Guest User',
        phoneNumber,
        role: 'member',
        address: fullAddress,
        latitude: lat,
        longitude: lon,
      });
      toast.success(i18n.language === 'en' ? 'Onboarding complete!' : 'నమోదు పూర్తయింది!');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Onboarding failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Staff Login Submit
  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error(i18n.language === 'en' ? 'Email and Password are required' : 'ఇమెయిల్ మరియు పాస్‌వర్డ్ తప్పనిసరి');
      return;
    }

    setSubmitting(true);
    try {
      const uid = await loginWithEmail(email.trim(), password.trim());
      
      // Fetch user document from Firestore to verify role
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (!userSnap.exists()) {
        await logout();
        toast.error(i18n.language === 'en' ? 'User profile not found in database.' : 'డేటాబేస్‌లో వినియోగదారు ప్రొఫైల్ కనుగొనబడలేదు.');
        return;
      }
      
      const roleData = userSnap.data().role;
      const expectedRole = activeTab === 'admin' ? 'admin' : 'volunteer';
      
      if (roleData !== expectedRole) {
        await logout();
        toast.error(
          i18n.language === 'en'
            ? `Unauthorized: You are not registered as an ${expectedRole === 'admin' ? 'Admin' : 'Staff member'}.`
            : `అనధికారిక: మీరు ${expectedRole === 'admin' ? 'అడ్మిన్' : 'సిబ్బంది'}గా నమోదు కాలేదు.`
        );
        return;
      }
      
      toast.success(i18n.language === 'en' ? 'Successfully logged in!' : 'లాగిన్ విజయవంతమైంది!');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Login failed. Check credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden">
      
      {/* 1. Header (Dark Navy Government Header) */}
      <header className="bg-navy-deep text-white border-b border-slate-850 sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex justify-between items-center">
          
          {/* Logo & Branding */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => router.push('/')}>
            <div className="relative w-12 h-12 flex items-center justify-center">
              <Image 
                src={sahayamLogo} 
                alt="Sahayam Community Help Portal Logo" 
                fill 
                className="object-contain filter drop-shadow-[0_2px_8px_rgba(255,255,255,0.15)]"
                priority
              />
            </div>
            <div className="flex flex-col justify-center">
              <span className="text-xl font-black tracking-tight text-white leading-tight">
                Sahayam
              </span>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-blue-400 leading-none mt-0.5">
                {i18n.language === 'en' ? 'Community Help Portal' : 'కమ్యూనిటీ సహాయ పోర్టల్'}
              </span>
            </div>
          </div>

          {/* Links & Translation Dropdown */}
          <div className="hidden md:flex items-center space-x-8 text-sm font-semibold">
            <span
              className="hover:text-blue-400 transition cursor-pointer"
              onClick={() => document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' })}
            >
              {i18n.language === 'en' ? 'Services' : 'సేవలు'}
            </span>
            <span className="hover:text-blue-400 transition cursor-pointer">{i18n.language === 'en' ? 'About' : 'గురించి'}</span>
            
            {/* Language Selector Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setLangDropdown(!langDropdown)}
                className="flex items-center space-x-1 border border-white/20 hover:border-blue-400 px-3.5 py-1.5 rounded-lg bg-white/5 transition hover:bg-white/10 select-none min-h-[40px] text-xs font-bold"
              >
                <span>{i18n.language === 'en' ? 'English' : 'తెలుగు'}</span>
                <ChevronDown size={14} />
              </button>
              <AnimatePresence>
                {langDropdown && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 mt-2 w-32 bg-navy-dark border border-blue-500/30 rounded-lg shadow-xl overflow-hidden py-1 z-50 text-white"
                  >
                    <button 
                      onClick={() => handleLanguageToggle('en')}
                      className={`w-full px-4 py-2 text-left text-xs hover:bg-white/10 font-medium ${i18n.language === 'en' ? 'text-blue-400 font-bold' : ''}`}
                    >
                      English
                    </button>
                    <button 
                      onClick={() => handleLanguageToggle('te')}
                      className={`w-full px-4 py-2 text-left text-xs hover:bg-white/10 font-medium ${i18n.language === 'te' ? 'text-blue-400 font-bold' : ''}`}
                    >
                      తెలుగు
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Hero Section (Combined Reference 1 & 2) */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 flex flex-col lg:flex-row gap-12 items-center">
        
        {/* Left Side: SaaS Headline, AP Map, statistics cards */}
        <div className="flex-1 space-y-8">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-100 text-primary rounded-full text-xs font-bold uppercase tracking-wider">
              <Shield size={14} /> Official AP Community Help Network
            </span>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight text-navy-deep leading-tight">
              {i18n.language === 'en' ? (
                <>Empowering Citizens, <span className="text-primary bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Together.</span><br />Get Help. Give Help.</>
              ) : (
                <>పౌరుల సాధికారత, <span className="text-primary bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">కలిసికట్టుగా.</span><br />సహాయం పొందండి. సహాయం చేయండి.</>
              )}
            </h1>
            <p className="text-lg text-slate-600 font-medium max-w-xl">
              {i18n.language === 'en' 
                ? 'The official community help network connecting elderly citizens with nearby verified volunteers for emergency support, medical supplies, and grocery runs.'
                : 'వృద్ధులను అత్యవసర మద్దతు, మందుల సరఫరా మరియు కిరాణా సామాగ్రి కోసం సమీపంలోని ధృవీకరించబడిన స్వయంసేవకులతో అనుసంధానించే అధికారిక సహాయ నెట్‌వర్క్.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setActiveTab('citizen');
                document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-8 py-4 bg-gradient-to-r from-primary to-indigo-600 text-white rounded-xl text-lg font-bold shadow-lg hover:shadow-primary/30 transition-all flex items-center gap-2 group cursor-pointer animate-pulse-glow"
            >
              {i18n.language === 'en' ? 'Raise Help Request' : 'సహాయం కోసం అడగండి'} 
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </motion.button>
          </div>

          {/* Floating Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            <motion.div 
              whileHover={{ y: -5 }}
              className="bg-white border-l-4 border-primary p-4 rounded-xl shadow-sm flex items-center space-x-3"
            >
              <div className="p-3 bg-blue-50 text-primary rounded-xl">
                <CheckCircle size={24} className="text-blue-600" />
              </div>
              <div>
                <p className="text-xl font-black text-navy-deep">1M+</p>
                <p className="text-xs text-slate-500 font-semibold uppercase">{i18n.language === 'en' ? 'Requests Resolved' : 'పరిష్కరించిన అభ్యర్థనలు'}</p>
              </div>
            </motion.div>

            <motion.div 
              whileHover={{ y: -5 }}
              className="bg-white border-l-4 border-primary p-4 rounded-xl shadow-sm flex items-center space-x-3"
            >
              <div className="p-3 bg-green-50 text-success rounded-xl">
                <Smile size={24} className="text-success" />
              </div>
              <div>
                <p className="text-xl font-black text-navy-deep">95%</p>
                <p className="text-xs text-slate-500 font-semibold uppercase">{i18n.language === 'en' ? 'Satisfaction Rate' : 'సంతృప్తి శాతం'}</p>
              </div>
            </motion.div>

            <motion.div 
              whileHover={{ y: -5 }}
              className="bg-white border-l-4 border-primary p-4 rounded-xl shadow-sm flex items-center space-x-3"
            >
              <div className="p-3 bg-amber-50 text-warning rounded-xl">
                <Clock size={24} className="text-warning" />
              </div>
              <div>
                <p className="text-xl font-black text-navy-deep">24/7</p>
                <p className="text-xs text-slate-500 font-semibold uppercase">{i18n.language === 'en' ? 'Support Available' : 'నిరంతర సహాయం'}</p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Right Side: Redesigned Login Card (Reference 1) */}
        <div id="login-card" className="w-full lg:max-w-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full bg-white border border-slate-200 rounded-3xl shadow-xl overflow-hidden"
          >
            
            {/* Login Card Header */}
            <div className="p-8 text-center border-b border-slate-100 bg-slate-50/50 relative flex flex-col items-center justify-center">
              <div className="w-16 h-16 relative mb-3">
                <Image 
                  src={sahayamLogo} 
                  alt="Sahayam Community Help Portal Logo" 
                  fill 
                  className="object-contain filter drop-shadow-[0_2px_8px_rgba(15,23,42,0.08)]"
                />
              </div>
              <h2 className="text-3xl font-black tracking-tight text-navy-deep mb-1">Sahayam</h2>
              <p className="text-xs text-primary font-bold uppercase tracking-wider">{i18n.language === 'en' ? 'Community Help Portal' : 'కమ్యూనిటీ సహాయ పోర్టల్'}</p>
            </div>

            {/* Custom Glassmorphic Tabs */}
            <div className="p-4 bg-slate-50/30 flex border-b border-slate-100 gap-2 text-[11px] sm:text-xs">
              <button
                type="button"
                onClick={() => { setActiveTab('citizen'); setStep(1); }}
                className={`flex-1 py-2.5 rounded-xl font-bold transition-all duration-200 ${
                  activeTab === 'citizen'
                    ? 'bg-navy-deep text-white shadow-md'
                    : 'text-slate-500 hover:text-navy-deep hover:bg-slate-100'
                }`}
              >
                {i18n.language === 'en' ? 'Citizen Login' : 'పౌరుల లాగిన్'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('staff')}
                className={`flex-1 py-2.5 rounded-xl font-bold transition-all duration-200 ${
                  activeTab === 'staff'
                    ? 'bg-navy-deep text-white shadow-md'
                    : 'text-slate-500 hover:text-navy-deep hover:bg-slate-100'
                }`}
              >
                {i18n.language === 'en' ? 'Staff Login' : 'సిబ్బంది లాగిన్'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`flex-1 py-2.5 rounded-xl font-bold transition-all duration-200 ${
                  activeTab === 'admin'
                    ? 'bg-navy-deep text-white shadow-md'
                    : 'text-slate-500 hover:text-navy-deep hover:bg-slate-100'
                }`}
              >
                {i18n.language === 'en' ? 'Admin Login' : 'అడ్మిన్ లాగిన్'}
              </button>
            </div>

            {/* Forms Section */}
            <div className="p-8">
              <AnimatePresence mode="wait">
                {activeTab === 'citizen' ? (
                  /* Citizen Forms (Step 1 & 2 Onboarding) */
                  <motion.div
                    key="citizen-forms"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                  >
                    {step === 1 ? (
                      <form onSubmit={handleCitizenStepOne} className="space-y-5">
                        <div className="space-y-1.5">
                          <label className="block text-xs uppercase tracking-wider font-bold text-slate-600">{i18n.language === 'en' ? 'Full Name (Optional)' : 'పూర్తి పేరు (ఐచ్ఛికం)'}</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                              <User size={16} />
                            </span>
                            <input
                              type="text"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-850 outline-none focus:ring-2 focus:ring-primary focus:border-primary transition placeholder:text-slate-400 text-sm font-semibold"
                              placeholder={i18n.language === 'en' ? 'Enter name' : 'మీ పేరు వ్రాయండి'}
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs uppercase tracking-wider font-bold text-slate-600">{i18n.language === 'en' ? 'Mobile Number (Required)' : 'మొబైల్ సంఖ్య (తప్పనిసరి)'}</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 text-sm font-bold border-r border-slate-200 pr-2">
                              +91
                            </span>
                            <input
                              type="tel"
                              required
                              value={phoneNumber}
                              onChange={(e) => setPhoneNumber(e.target.value)}
                              className="w-full pl-14 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-850 outline-none focus:ring-2 focus:ring-primary focus:border-primary transition placeholder:text-slate-400 text-sm font-semibold"
                              placeholder="9876543210"
                            />
                          </div>
                        </div>

                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-xs text-slate-550 leading-relaxed flex gap-2 font-medium">
                          <span>ℹ️</span>
                          <span>
                            {t('onboarding_info')}
                          </span>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-4 bg-navy-deep hover:bg-navy-dark text-white rounded-xl font-bold shadow-lg shadow-navy-deep/20 hover:shadow-navy-deep/30 active:scale-95 transition-all select-none min-h-[52px] text-base flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {i18n.language === 'en' ? 'Continue' : 'కొనసాగించు'} 
                          <ArrowRight size={16} />
                        </button>
                      </form>
                    ) : (
                      /* Citizen Onboarding Step 2 */
                      <form onSubmit={handleCitizenComplete} className="space-y-4">
                        <div className="text-center pb-2">
                          <p className="text-xs text-slate-500 font-semibold">{i18n.language === 'en' ? 'Confirm GPS & Address' : 'GPS మరియు చిరునామా నిర్ధారణ'}</p>
                        </div>

                        {loadingLocation && (
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center space-y-2 animate-pulse">
                            <div className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                            <p className="text-xs text-primary font-semibold">{i18n.language === 'en' ? 'Detecting coordinates...' : 'స్థానాన్ని గుర్తిస్తున్నాము...'}</p>
                          </div>
                        )}

                        {locationDenied && (
                          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-650 leading-relaxed">
                            ⚠️ GPS detection failed. Please input address manually.
                          </div>
                        )}

                        <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                          <div className="space-y-1">
                            <label className="block text-[10px] uppercase font-bold text-slate-500">{t('street_area')}</label>
                            <input
                              type="text"
                              required
                              value={street}
                              onChange={(e) => setStreet(e.target.value)}
                              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs outline-none focus:ring-1 focus:ring-primary font-semibold"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <label className="block text-[10px] uppercase font-bold text-slate-500">{t('town')}</label>
                              <input
                                type="text"
                                required
                                value={town}
                                onChange={(e) => setTown(e.target.value)}
                                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs outline-none focus:ring-1 focus:ring-primary font-semibold"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="block text-[10px] uppercase font-bold text-slate-500">{t('state_region')}</label>
                              <input
                                type="text"
                                value={state}
                                onChange={(e) => setState(e.target.value)}
                                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs outline-none focus:ring-1 focus:ring-primary font-semibold"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <label className="block text-[10px] uppercase font-bold text-slate-500">{t('postal_code')}</label>
                              <input
                                type="text"
                                value={postalCode}
                                onChange={(e) => setPostalCode(e.target.value)}
                                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs outline-none focus:ring-1 focus:ring-primary font-semibold"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="block text-[10px] uppercase font-bold text-slate-500">{t('country')}</label>
                              <input
                                type="text"
                                required
                                value={country}
                                onChange={(e) => setCountry(e.target.value)}
                                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs outline-none focus:ring-1 focus:ring-primary font-semibold"
                              />
                            </div>
                          </div>
                        </div>

                        {lat && lon && (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-2.5 text-[10px] text-green-700 flex justify-between items-center font-bold">
                            <span className="font-semibold flex items-center gap-1"><MapPin size={10} /> GPS Active</span>
                            <span>{lat.toFixed(4)}, {lon.toFixed(4)}</span>
                          </div>
                        )}

                        <div className="flex gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="flex-1 py-3 border border-slate-200 rounded-xl text-slate-650 hover:bg-slate-50 font-semibold text-sm transition-all"
                          >
                            {t('back')}
                          </button>
                          <button
                            type="submit"
                            disabled={submitting}
                            className="flex-1 py-3 bg-primary hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition-all shadow-md"
                          >
                            {submitting ? '...' : t('done')}
                          </button>
                        </div>
                      </form>
                    )}
                  </motion.div>
                ) : (
                  /* Staff / Admin Login Form */
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                  >
                    <form onSubmit={handleStaffLogin} className="space-y-5">
                      <div className="space-y-1.5">
                        <label className="block text-xs uppercase tracking-wider font-bold text-slate-600">
                          {activeTab === 'admin'
                            ? (i18n.language === 'en' ? 'Admin Email Address' : 'అడ్మిన్ ఇమెయిల్ చిరునామా')
                            : (i18n.language === 'en' ? 'Staff Email Address' : 'సిబ్బంది ఇమెయిల్ చిరునామా')}
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                            <Mail size={16} />
                          </span>
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-850 outline-none focus:ring-2 focus:ring-primary focus:border-primary transition placeholder:text-slate-400 text-sm font-semibold"
                            placeholder={activeTab === 'admin' ? 'admin@sahayam.com' : 'volunteer@sahayam.com'}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs uppercase tracking-wider font-bold text-slate-600">{i18n.language === 'en' ? 'Password' : 'పాస్‌వర్డ్'}</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                            <Lock size={16} />
                          </span>
                          <input
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-850 outline-none focus:ring-2 focus:ring-primary focus:border-primary transition placeholder:text-slate-400 text-sm font-semibold"
                            placeholder="••••••••"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-4 bg-navy-deep hover:bg-navy-dark text-white rounded-xl font-bold shadow-lg shadow-navy-deep/20 hover:shadow-navy-deep/30 active:scale-95 transition-all select-none min-h-[52px] text-base flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {submitting ? (i18n.language === 'en' ? 'Signing in...' : 'లాగిన్ అవుతోంది...') : (i18n.language === 'en' ? 'Sign In' : 'సైన్ ఇన్')} 
                        <ArrowRight size={16} />
                      </button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

      </section>

      {/* 3. Section 2: Visual Illustrations (AP Map Dashboard & Community Grid) */}
      <section className="bg-white border-t border-b border-slate-100 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2 className="text-3xl font-black text-navy-deep">
              {i18n.language === 'en' ? 'Connected Communities, Real-Time Response' : 'అనుసంధానించబడిన ప్రాంతాలు, నిజ-సమయ స్పందన'}
            </h2>
            <p className="text-slate-500 font-medium text-sm">
              {i18n.language === 'en' 
                ? 'Our dashboard helps emergency responders and administrators coordinate volunteer activities across all 26 districts of Andhra Pradesh.'
                : 'ఆంధ్రప్రదేశ్‌లోని మొత్తం 26 జిల్లాలలో స్వయంసేవకుల కార్యకలాపాలను సమన్వయం చేయడానికి మా డాష్‌బోర్డ్ సహాయపడుతుంది.'}
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8 items-center">
            {/* Map Dashboard Box */}
            <div className="flex-1 w-full bg-slate-50 rounded-3xl p-6 border border-slate-200/60 shadow-sm flex flex-col justify-between">
              <span className="text-xs uppercase font-bold text-primary mb-3 block">📍 Live Help Desk Map</span>
              <div className="relative w-full h-[320px] rounded-2xl overflow-hidden shadow-inner bg-navy-deep flex items-center justify-center animate-map-ripple">
                <Image 
                  src="/assets/ap_map_dashboard.png" 
                  alt="Andhra Pradesh Map Dashboard" 
                  fill 
                  className="object-contain p-4"
                />
              </div>
            </div>

            {/* Smart City Illustration Box - Stitch Generated */}
            <div className="flex-1 w-full bg-white rounded-3xl p-6 border border-slate-200/60 shadow-sm flex flex-col justify-between">
              <span className="text-xs uppercase font-bold text-primary mb-3 block">🏙️ AP Smart City Vision 2035</span>
              <div className="relative w-full h-[340px] rounded-2xl overflow-hidden bg-white flex items-center justify-center">
                <Image 
                  src="/assets/stitch_city_map.png" 
                  alt="Andhra Pradesh Smart City 2035 - Vizag Isometric Illustration with 5G, IoT, Godavari, Krishna rivers" 
                  fill 
                  className="object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Section 3: Floating Service Cards (Reference 2) */}
      <section id="services-section" className="bg-slate-50 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2 className="text-3xl font-black text-navy-deep">
              {i18n.language === 'en' ? 'Our Dedicated Services' : 'మా అంకితమైన సేవలు'}
            </h2>
            <p className="text-slate-500 font-medium text-sm">
              {i18n.language === 'en'
                ? 'We target vital areas of citizen support to ensure help is always within reach for those in need.'
                : 'అవసరంలో ఉన్న వారికి ఎల్లప్పుడూ సహాయం అందుబాటులో ఉండేలా పౌర మద్దతు యొక్క ముఖ్యమైన రంగాలపై మేము దృష్టి పెడతాము.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Service 1: Health */}
            <motion.div 
              whileHover={{ y: -8 }}
              className="bg-white rounded-3xl p-8 shadow-sm hover:shadow-xl border border-slate-200/60 transition-all flex flex-col items-center text-center space-y-5"
            >
              <div className="relative w-28 h-28">
                <Image src="/assets/health_icon.png" alt="Health Services 3D Icon" fill className="object-contain" />
              </div>
              <h3 className="text-xl font-bold text-navy-deep">{i18n.language === 'en' ? 'Health Services' : 'ఆరోగ్య సేవలు'}</h3>
              <p className="text-sm text-slate-500 leading-relaxed font-medium">
                {i18n.language === 'en'
                  ? 'Get emergency medicines, medical supply transport, or hospital companion visits for elderly community members.'
                  : 'వృద్ధుల కోసం అత్యవసర మందులు, వైద్య సహాయం లేదా ఆసుపత్రి సహాయక సందర్శనలను పొందండి.'}
              </p>
            </motion.div>

            {/* Service 2: Education */}
            <motion.div 
              whileHover={{ y: -8 }}
              className="bg-white rounded-3xl p-8 shadow-sm hover:shadow-xl border border-slate-200/60 transition-all flex flex-col items-center text-center space-y-5"
            >
              <div className="relative w-28 h-28">
                <Image src="/assets/education_icon.png" alt="Education Support 3D Icon" fill className="object-contain" />
              </div>
              <h3 className="text-xl font-bold text-navy-deep">{i18n.language === 'en' ? 'Education Support' : 'విద్యా మద్దతు'}</h3>
              <p className="text-sm text-slate-500 leading-relaxed font-medium">
                {i18n.language === 'en'
                  ? 'Volunteer-led study circles, exam preparation help, and educational material delivery for underprivileged youth.'
                  : 'పేద విద్యార్థుల కోసం స్వయంసేవకుల అధ్యయన కేంద్రాలు, పరీక్షల తయారీ మరియు పుస్తకాల పంపిణీ.'}
              </p>
            </motion.div>

            {/* Service 3: Agriculture */}
            <motion.div 
              whileHover={{ y: -8 }}
              className="bg-white rounded-3xl p-8 shadow-sm hover:shadow-xl border border-slate-200/60 transition-all flex flex-col items-center text-center space-y-5"
            >
              <div className="relative w-28 h-28">
                <Image src="/assets/agriculture_icon.png" alt="Agriculture Assistance 3D Icon" fill className="object-contain" />
              </div>
              <h3 className="text-xl font-bold text-navy-deep">{i18n.language === 'en' ? 'Agriculture Assistance' : 'వ్యవసాయ సహాయం'}</h3>
              <p className="text-sm text-slate-500 leading-relaxed font-medium">
                {i18n.language === 'en'
                  ? 'Connect farmers with local tractor tools, weather advisory guidance, and manual aid during harvesting season.'
                  : 'రైతులను స్థానిక ట్రాక్టర్ పరికరాలు, వాతావరణ సలహాలు మరియు కోత కాలంలో సహాయక కార్మికులతో అనుసంధానించండి.'}
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 5. Footer (Copyright AP Govt) */}
      <footer className="bg-navy-deep text-white border-t border-slate-800 py-8 text-center text-xs mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex justify-center space-x-6 text-white/60 font-semibold mb-2">
            <span className="hover:text-blue-400 transition cursor-pointer">Home</span>
            <span className="hover:text-blue-400 transition cursor-pointer">Services</span>
            <span className="hover:text-blue-400 transition cursor-pointer">Dashboard</span>
            <span className="hover:text-blue-400 transition cursor-pointer">About</span>
            <span className="hover:text-blue-400 transition cursor-pointer">Contact</span>
          </div>
          <p className="text-white/40">
            &copy; 2026 Government of Andhra Pradesh. All rights reserved. Sahayam is a community initiative for rural citizen welfare.
          </p>
        </div>
      </footer>

    </div>
  );
}
