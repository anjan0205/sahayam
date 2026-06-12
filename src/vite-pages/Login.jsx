import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import sahayamLogo from '../assets/sahayam_logo.png';
import {
  FaMapMarkerAlt,
  FaUser,
  FaPhoneAlt,
  FaArrowRight,
  FaCheck,
  FaEnvelope,
  FaLock,
  FaCheckCircle,
  FaRegSmile,
  FaClock,
} from 'react-icons/fa';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/firebase';

export default function Login() {
  const { onboardUser, currentUser, userData, loginWithEmail, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();

  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState('member'); // 'member', 'volunteer', 'admin'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Geolocation and Address states
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [lat, setLat] = useState(null);
  const [lon, setLon] = useState(null);

  const [street, setStreet] = useState('');
  const [town, setTown] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');

  const [submitting, setSubmitting] = useState(false);

  // If already logged in, redirect directly to portal
  useEffect(() => {
    if (currentUser && userData) {
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else {
        if (userData.role === 'admin') navigate('/admin');
        else if (userData.role === 'volunteer') navigate('/volunteer');
        else navigate('/member');
      }
    }
  }, [currentUser, userData, navigate, location]);

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error('Email and password are required');
      return;
    }
    setSubmitting(true);
    try {
      const uid = await loginWithEmail(email.trim(), password.trim());
      
      // Fetch user document from Firestore to verify role
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (!userSnap.exists()) {
        await logout();
        toast.error('User profile not found in database.');
        return;
      }
      
      const roleData = userSnap.data().role;
      const expectedRole = role; // 'admin' or 'volunteer'
      
      if (roleData !== expectedRole) {
        await logout();
        toast.error(`Unauthorized: You are not registered as an ${expectedRole === 'admin' ? 'Admin' : 'Staff member'}.`);
        return;
      }

      toast.success('Successfully logged in!');
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStepOneSubmit = (e) => {
    e.preventDefault();
    if (!phoneNumber.trim()) {
      toast.error('Mobile Number is required');
      return;
    }
    setStep(2);
    triggerGeolocation();
  };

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

            const isLocalityOrVillage = (val) => {
              if (!val) return false;
              const lower = val.toLowerCase().trim();
              return localitySuffixes.some(suffix => lower.endsWith(suffix) || lower.includes(' ' + suffix));
            };

            const higherLevelArea = props.town || props.municipality || props.county || '';

            const candidates = {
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
            toast.success('Address auto-populated successfully!');
          } else {
            toast.error('Could not reverse geocode your coordinates. Please type manually.');
          }
        } catch (error) {
          console.error('Reverse geocoding error:', error);
          toast.error('Network error fetching address. Please enter manually.');
        } finally {
          setLoadingLocation(false);
        }
      },
      (error) => {
        console.warn('Geolocation error:', error);
        setLocationDenied(true);
        setLoadingLocation(false);
        if (error.code === error.PERMISSION_DENIED) {
          toast.error('Location permission denied. Please enter address manually.');
        } else {
          toast.error('Unable to retrieve location. Please enter address manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const handleCompleteOnboarding = async (e) => {
    e.preventDefault();
    if (!street.trim() || !town.trim() || !country.trim()) {
      toast.error('Please enter Street, Town, and Country');
      return;
    }

    setSubmitting(true);
    const fullAddressString = `${street.trim()}, ${town.trim()}, ${state.trim()} ${postalCode.trim()}, ${country.trim()}`.replace(/^[,\s]+|[,\s]+$/g, '');

    try {
      await onboardUser({
        name: name || 'Guest User',
        phoneNumber,
        role: 'member', // members are citizens
        address: fullAddressString,
        latitude: lat,
        longitude: lon,
      });
      toast.success('Onboarding complete!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to complete onboarding. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTabChange = (tab) => {
    if (tab === 'citizen') {
      setRole('member');
    } else if (tab === 'admin') {
      setRole('admin');
    } else {
      setRole('volunteer');
    }
    setStep(1);
  };

  // Localized landing titles
  const localT = {
    en: {
      services: 'Services',
      tracking: 'Tracking',
      about: 'About',
      resolutions: 'Requests Resolved',
      satisfaction: 'Satisfaction Rate',
      support: 'Support Available',
      resolvedNum: '1M+',
      satPercent: '95%',
      hours: '24/7',
      loginSub: 'Community Help Portal',
      citizenLogin: 'Citizen Login',
      staffLogin: 'Staff Login',
      adminLogin: 'Admin Login',
      continueBtn: 'Continue',
      emailLabel: 'Email Address',
      emailPlaceholder: 'Enter email (e.g. staff@sahayam.com)',
      adminEmailLabel: 'Admin Email Address',
      adminEmailPlaceholder: 'Enter admin email (e.g. admin@sahayam.com)',
      passLabel: 'Password',
      passPlaceholder: 'Enter password',
      signIn: 'Sign In',
      welcome: 'Welcome to Sahayam',
      onboardingTitle: 'Confirm Location',
      gpsDetecting: 'Detecting GPS coordinates...',
      manualFill: 'We couldn\'t detect your location coordinates automatically. Please input your address manually below to proceed.',
      osmSubtext: 'Auto-filling address using Photon Geocoder',
      gpsCoords: 'GPS Coordinates:',
      backBtn: 'Back',
      doneBtn: 'Done',
      fullNameLabel: 'Full Name (Optional)',
      fullNamePlaceholder: 'Enter your name',
      mobileLabel: 'Mobile Number (Required)',
      loginAs: 'I want to log in as:',
      onboardingMsg: 'No account setup required. We will use your location on the next step to automatically map volunteer services.'
    },
    te: {
      services: 'సేవలు',
      tracking: 'ట్రాకింగ్',
      about: 'గురించి',
      resolutions: 'అభ్యర్థనలు పరిష్కరించబడ్డాయి',
      satisfaction: 'సంతృప్తి రేటు',
      support: 'మద్దతు అందుబాటులో ఉంది',
      resolvedNum: '1M+',
      satPercent: '95%',
      hours: '24/7',
      loginSub: 'కమ్యూనిటీ సహాయ పోర్టల్',
      citizenLogin: 'పౌరుల లాగిన్',
      staffLogin: 'సిబ్బంది లాగిన్',
      adminLogin: 'అడ్మిన్ లాగిన్',
      continueBtn: 'కొనసాగించు',
      emailLabel: 'ఇమెయిల్ చిరునామా',
      emailPlaceholder: 'ఇమెయిల్ రాయండి (ఉదా: staff@sahayam.com)',
      adminEmailLabel: 'అడ్మిన్ ఇమెయిల్ చిరునామా',
      adminEmailPlaceholder: 'అడ్మిన్ ఇమెయిల్ రాయండి (ఉదా: admin@sahayam.com)',
      passLabel: 'పాస్‌వర్డ్',
      passPlaceholder: 'పాస్‌వర్డ్ రాయండి',
      signIn: 'సైన్ ఇన్',
      welcome: 'సహాయం కి స్వాగతం',
      onboardingTitle: 'స్థానాన్ని నిర్ధారించండి',
      gpsDetecting: 'GPS కోఆర్డినేట్లను గుర్తిస్తోంది...',
      manualFill: 'మేము మీ స్థాన వివరాలను స్వయంచాలకంగా గుర్తించలేకపోయాము. దయచేసి క్రింద మీ చిరునామాను మాన్యువల్‌గా నమోదు చేయండి.',
      osmSubtext: 'Photon Geocoder నుండి చిరునామా స్వయంచాలకంగా పూరించబడుతోంది',
      gpsCoords: 'GPS కోఆర్డినేట్లు:',
      backBtn: 'వెనుకకు',
      doneBtn: 'పూర్తయింది',
      fullNameLabel: 'పూర్తి పేరు (ఐచ్ఛికం)',
      fullNamePlaceholder: 'మీ పేరు వ్రాయండి',
      mobileLabel: 'మొబైల్ సంఖ్య (తప్పనిసరి)',
      loginAs: 'నేను ఇలా లాగిన్ అవ్వాలనుకుంటున్నాను:',
      onboardingMsg: 'ఎలాంటి అకౌంట్ సెటప్ అవసరం లేదు. తదుపరి దశలో మీ ప్రాంతంలోని వాలంటీర్లను గుర్తించడానికి మీ లొకేషన్ ఉపయోగించబడుతుంది.'
    }
  };

  const lang = i18n.language === 'te' ? 'te' : 'en';
  const lt = localT[lang];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col overflow-x-hidden">
      
      {/* Top Header Bar */}
      <header className="bg-navy-deep text-white border-b border-slate-800 sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 w-full flex justify-between items-center">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="relative w-12 h-12 flex items-center justify-center">
              <img 
                src={sahayamLogo?.src || sahayamLogo} 
                alt="Sahayam Community Help Portal Logo" 
                className="object-contain filter drop-shadow-[0_2px_8px_rgba(255,255,255,0.15)] h-12"
              />
            </div>
            <div className="flex flex-col justify-center">
              <span className="text-xl font-black tracking-tight text-white leading-tight">
                Sahayam
              </span>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-blue-400 leading-none mt-0.5">
                {lt.loginSub}
              </span>
            </div>
          </div>

          <div className="hidden md:flex items-center space-x-8 text-sm font-semibold">
            <span className="hover:text-blue-400 transition cursor-pointer">{lt.services}</span>
            <span className="hover:text-blue-400 transition cursor-pointer" onClick={() => navigate('/member/track')}>{lt.tracking}</span>
            <span className="hover:text-blue-400 transition cursor-pointer">{lt.about}</span>
            
            {/* Language Selector */}
            <select
              value={i18n.language}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
              className="bg-transparent border border-white/20 hover:border-blue-400 px-3.5 py-1.5 rounded-lg bg-white/5 transition hover:bg-white/10 select-none min-h-[40px] text-xs font-bold text-white outline-none cursor-pointer"
            >
              <option value="en" className="bg-navy-dark text-white">English</option>
              <option value="te" className="bg-navy-dark text-white">తెలుగు</option>
            </select>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-7xl mx-auto w-full items-center justify-center p-6 md:p-12 gap-12 lg:gap-16">
        
        {/* Left Column: Visuals & Stats (Desktop Only) */}
        <div className="flex-1 hidden lg:flex flex-col gap-8">
          <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm flex items-center justify-center">
            <img
              src="/assets/community_isometric.png"
              alt="Community Help Illustration"
              className="max-h-[360px] w-auto object-contain drop-shadow-[0_4px_20px_rgba(37,99,235,0.08)]"
            />
          </div>

          {/* Stats Bar */}
          <div className="flex justify-between items-center gap-4 w-full">
            <div className="flex-1 bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3 shadow-sm">
              <div className="bg-emerald-500/10 text-emerald-600 p-2.5 rounded-xl border border-emerald-500/20 flex items-center justify-center shrink-0">
                <FaCheckCircle className="text-lg" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-lg font-black text-navy-deep">{lt.resolvedNum}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{lt.resolutions}</span>
              </div>
            </div>

            <div className="flex-1 bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3 shadow-sm">
              <div className="bg-blue-500/10 text-blue-600 p-2.5 rounded-xl border border-blue-500/20 flex items-center justify-center shrink-0">
                <FaRegSmile className="text-lg" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-lg font-black text-navy-deep">{lt.satPercent}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{lt.satisfaction}</span>
              </div>
            </div>

            <div className="flex-1 bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3 shadow-sm">
              <div className="bg-amber-500/10 text-amber-600 p-2.5 rounded-xl border border-amber-500/20 flex items-center justify-center shrink-0">
                <FaClock className="text-lg" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-lg font-black text-navy-deep">{lt.hours}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{lt.support}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Tabbed Forms Card */}
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-[2.5rem] shadow-xl overflow-hidden flex flex-col p-6 md:p-8 gap-6">
          
          {/* Brand Header */}
          <div className="text-center flex flex-col items-center justify-center">
            <img src={sahayamLogo?.src || sahayamLogo} alt="Sahayam Community Help Portal Logo" className="h-16 w-auto object-contain mb-3 filter drop-shadow-[0_2px_8px_rgba(15,23,42,0.08)]" />
            <h1 className="text-3xl font-black tracking-tight text-navy-deep leading-none">Sahayam</h1>
            <p className="text-xs font-bold text-primary mt-1.5 uppercase tracking-wider leading-none">{lt.loginSub}</p>
          </div>

          {/* Form tab switcher */}
          {step === 1 && (
            <div className="flex bg-slate-50 rounded-2xl p-1 border border-slate-105 text-[10px] sm:text-xs font-black shadow-inner gap-1">
              <button
                type="button"
                onClick={() => handleTabChange('citizen')}
                className={`flex-1 py-2.5 rounded-xl transition-all duration-300 font-bold ${
                  role === 'member'
                    ? 'bg-navy-deep text-white shadow'
                    : 'text-slate-500 hover:text-navy-deep hover:bg-slate-100'
                }`}
              >
                {lt.citizenLogin}
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('staff')}
                className={`flex-1 py-2.5 rounded-xl transition-all duration-300 font-bold ${
                  role === 'volunteer'
                    ? 'bg-navy-deep text-white shadow'
                    : 'text-slate-500 hover:text-navy-deep hover:bg-slate-100'
                }`}
              >
                {lt.staffLogin}
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('admin')}
                className={`flex-1 py-2.5 rounded-xl transition-all duration-300 font-bold ${
                  role === 'admin'
                    ? 'bg-navy-deep text-white shadow'
                    : 'text-slate-500 hover:text-navy-deep hover:bg-slate-100'
                }`}
              >
                {lt.adminLogin}
              </button>
            </div>
          )}

          {/* Form Area */}
          <div className="flex-1">
            {step === 1 ? (
              <form onSubmit={role === 'member' ? handleStepOneSubmit : handleEmailLogin} className="space-y-5">
                
                {role === 'member' ? (
                  // Citizen Form fields
                  <>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider">{lt.fullNameLabel}</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                          <FaUser size={14} />
                        </span>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition placeholder:text-slate-400 text-sm font-semibold text-slate-800"
                          placeholder={lt.fullNamePlaceholder}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider">{lt.mobileLabel}</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                          <FaPhoneAlt size={14} />
                        </span>
                        <input
                          type="tel"
                          required
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition placeholder:text-slate-400 text-sm font-semibold text-slate-800"
                          placeholder="+919876543210"
                        />
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs text-slate-550 leading-relaxed flex gap-2 font-semibold">
                      <span className="text-sm">ℹ️</span>
                      <span className="font-semibold">{lt.onboardingMsg}</span>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-navy-deep hover:bg-navy-dark text-white py-3.5 rounded-2xl font-bold transition-all duration-200 flex items-center justify-center gap-2 group min-h-[48px] shadow-lg shadow-navy-deep/15"
                    >
                      {lt.continueBtn} <FaArrowRight className="group-hover:translate-x-1 transition-transform text-xs" />
                    </button>
                  </>
                ) : (
                  // Staff Email Login Form
                  <>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-655 uppercase tracking-wider">
                        {role === 'admin' ? lt.adminEmailLabel : lt.emailLabel}
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                          <FaEnvelope size={14} />
                        </span>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition placeholder:text-slate-400 text-sm font-semibold text-slate-800"
                          placeholder={role === 'admin' ? lt.adminEmailPlaceholder : lt.emailPlaceholder}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-655 uppercase tracking-wider">{lt.passLabel}</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                          <FaLock size={14} />
                        </span>
                        <input
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition placeholder:text-slate-400 text-sm font-semibold text-slate-800"
                          placeholder={lt.passPlaceholder}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-navy-deep hover:bg-navy-dark text-white py-3.5 rounded-2xl font-bold transition-all duration-200 flex items-center justify-center gap-2 group min-h-[48px] shadow-lg shadow-navy-deep/15 disabled:opacity-50"
                    >
                      {submitting ? 'Signing in...' : lt.signIn} <FaArrowRight className="group-hover:translate-x-1 transition-transform text-xs" />
                    </button>
                  </>
                )}
              </form>
            ) : (
              // Step 2: Location/Address Confirmation
              <form onSubmit={handleCompleteOnboarding} className="space-y-5">
                <div className="text-center mb-1">
                  <h2 className="text-xl font-black text-navy-deep">{lt.onboardingTitle}</h2>
                  <p className="text-xs text-slate-500 font-semibold mt-1">
                    {t('location_info')}
                  </p>
                </div>

                {loadingLocation && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center space-y-2 animate-pulse">
                    <div className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                    <p className="text-xs font-bold text-primary">{lt.gpsDetecting}</p>
                    <p className="text-[10px] font-semibold text-slate-400">{lt.osmSubtext}</p>
                  </div>
                )}

                {locationDenied && (
                  <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-655 leading-relaxed font-semibold">
                    ⚠️ {lt.manualFill}
                  </div>
                )}

                {/* Form fields */}
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('street_area')}</label>
                    <input
                      type="text"
                      required
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none transition text-xs font-semibold text-slate-800"
                      placeholder="Street address or area"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('town')}</label>
                      <input
                        type="text"
                        required
                        value={town}
                        onChange={(e) => setTown(e.target.value)}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none transition text-xs font-semibold text-slate-800"
                        placeholder="Town"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('state_region')}</label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none transition text-xs font-semibold text-slate-800"
                        placeholder="State"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('postal_code')}</label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none transition text-xs font-semibold text-slate-800"
                        placeholder="Postal Code"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('country')}</label>
                      <input
                        type="text"
                        required
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none transition text-xs font-semibold text-slate-800"
                        placeholder="Country"
                      />
                    </div>
                  </div>
                </div>

                {lat && lon && (
                  <div className="bg-emerald-50 border border-emerald-250 rounded-xl p-3 text-[10px] font-bold text-emerald-700 flex justify-between items-center">
                    <span className="flex items-center gap-1">📍 {lt.gpsCoords}</span>
                    <span className="font-mono">{lat.toFixed(6)}, {lon.toFixed(6)}</span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 py-3 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition min-h-[48px] text-xs active:scale-[0.98]"
                  >
                    {lt.backBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || loadingLocation}
                    className="flex-1 bg-primary hover:bg-blue-700 text-white py-3 rounded-xl font-bold transition disabled:opacity-50 flex items-center justify-center gap-1.5 min-h-[48px] text-xs active:scale-[0.98] shadow-lg shadow-blue-500/15"
                  >
                    {submitting ? 'Signing in...' : (
                      <>
                        <FaCheck /> {lt.doneBtn}
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

      </div>

      {/* Footer */}
      <footer className="mt-auto py-6 border-t border-white/10 flex flex-col sm:flex-row justify-between max-w-7xl mx-auto w-full px-6 text-xs font-semibold text-slate-400 gap-3">
        <span>© Copyright 2023 Sahayamu, Inc. All rights reserved.</span>
        <div className="flex gap-4">
          <a href="#privacy" className="hover:text-slate-200 transition-colors">Privacy Policy</a>
          <a href="#terms" className="hover:text-slate-200 transition-colors">Terms Policy</a>
        </div>
      </footer>

    </div>
  );
}
