import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import sahayamLogo from '../../assets/sahayam_logo.png';
import { db } from '../../firebase/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import {
  FaAmbulance,
  FaPills,
  FaShoppingCart,
  FaExclamationTriangle,
  FaListAlt,
  FaCheckCircle,
} from 'react-icons/fa';
import { FiHome, FiUser, FiClock, FiSettings, FiLogOut } from 'react-icons/fi';

export default function Home() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const { logout, userData, currentUser } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);

  // Local translations dictionary to support mockup details
  const localT = {
    en: {
      emergencySub: 'Emergency Services',
      emergencyBtn: 'Request Now',
      medicineSub: 'Medicine Delivery',
      medicineBtn: 'Get Medicines',
      grocerySub: 'Grocery Essentials',
      groceryBtn: 'Order Groceries',
      complaintSub: 'Report an Issue',
      complaintBtn: 'File Complaint',
      namaste: 'Namaste',
      onboardingComplete: 'Onboarding complete!',
      viewDetails: 'View Details',
      noRequests: 'No requests found.',
      myRequests: 'My Requests',
      copyright: '© Copyright 2023 Sahayamu, Inc. All rights reserved.',
      privacyPolicy: 'Privacy Policy',
      termsPolicy: 'Terms Policy',
      home: 'Home',
      profile: 'Profile',
      history: 'History',
      settings: 'Settings',
      emergencyTitle: 'Emergency',
      medicineTitle: 'Medicine Help',
      groceryTitle: 'Grocery Help',
      complaintTitle: 'Complaint'
    },
    te: {
      emergencySub: 'అత్యవసర సేవలు',
      emergencyBtn: 'ఇప్పుడే అభ్యర్థించండి',
      medicineSub: 'మందుల పంపిణీ',
      medicineBtn: 'మందులు పొందండి',
      grocerySub: 'కిరాణా సరుకులు',
      groceryBtn: 'కిరాణా ఆర్డర్ చేయండి',
      complaintSub: 'సమస్యను నివేదించండి',
      complaintBtn: 'ఫిర్యాదు చేయండి',
      namaste: 'నమస్తే',
      onboardingComplete: 'ఆన్‌బోర్డింగ్ పూర్తయింది!',
      viewDetails: 'వివరాలు చూడండి',
      noRequests: 'అభ్యర్థనలు ఏవీ లేవు.',
      myRequests: 'నా అభ్యర్థనలు',
      copyright: '© కాపీరైట్ 2023 సహాయము, ఇంక్. సర్వ హక్కులు ప్రత్యేకించబడినవి.',
      privacyPolicy: 'గోప్యతా విధానం',
      termsPolicy: 'నిబంధనల విధానం',
      home: 'హోమ్',
      profile: 'ప్రొఫైల్',
      history: 'చరిత్ర',
      settings: 'సెట్టింగ్లు',
      emergencyTitle: 'అత్యవసరం',
      medicineTitle: 'మందుల సహాయం',
      groceryTitle: 'కిరాణా సహాయం',
      complaintTitle: 'ఫిర్యాదు'
    }
  };

  const lang = i18n.language === 'te' ? 'te' : 'en';
  const t = localT[lang];

  // Fetch top 3 active requests for the logged-in member
  useEffect(() => {
    if (!currentUser) return undefined;

    const q = query(
      collection(db, 'requests'),
      where('memberId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const reqs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

        setRequests(reqs.slice(0, 3)); // Display top 3
        setLoadingRequests(false);
      },
      (error) => {
        console.error("Failed to load requests on Home page:", error);
        toast.error(`Failed to load requests: ${error.message}`);
        setLoadingRequests(false);
      }
    );

    return () => unsubscribe();
  }, [currentUser]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const navToRequest = (type) => {
    navigate('/member/request', { state: { type } });
  };

  const getIconConfig = (type) => {
    switch (type) {
      case 'emergency':
        return { Icon: FaAmbulance, bg: 'bg-rose-50 text-rose-500 border border-rose-100' };
      case 'medicine':
        return { Icon: FaPills, bg: 'bg-blue-50 text-blue-500 border border-blue-100' };
      case 'grocery':
        return { Icon: FaShoppingCart, bg: 'bg-green-50 text-green-500 border border-green-100' };
      case 'complaint':
        return { Icon: FaExclamationTriangle, bg: 'bg-amber-50 text-amber-500 border border-amber-100' };
      default:
        return { Icon: FaListAlt, bg: 'bg-slate-50 text-slate-500 border border-slate-100' };
    }
  };

  const getStatusConfig = (status) => {
    switch (status) {
      case 'pending':
        return { dotColor: 'bg-amber-500', label: 'Pending' };
      case 'accepted':
        return { dotColor: 'bg-blue-500', label: 'Assigned' };
      case 'on_the_way':
        return { dotColor: 'bg-purple-500', label: 'In Progress' };
      case 'completed':
        return { dotColor: 'bg-green-500', label: 'Completed' };
      default:
        return { dotColor: 'bg-slate-400', label: 'Unknown' };
    }
  };

  const currentPath = window.location.pathname;
  const isHomeActive = currentPath === '/member';
  const isProfileActive = currentPath === '/member/profile';
  const isHistoryActive = currentPath === '/member/track';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 font-sans">
      
      {/* Top Header Bar */}
      <header className="bg-navy-deep text-white border-b border-slate-800 sticky top-0 z-40 px-6 py-3.5 flex justify-between items-center shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <img src={sahayamLogo?.src || sahayamLogo} alt="Sahayam Community Help Portal Logo" className="h-10 w-auto object-contain filter drop-shadow-[0_2px_8px_rgba(255,255,255,0.15)]" />
            <span className="text-xl font-black tracking-tight text-white">Sahayam</span>
          </div>
          <div className="h-6 w-[1px] bg-white/25 hidden sm:block"></div>
          <div className="hidden sm:flex flex-col justify-center leading-none">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-blue-400 leading-none mt-0.5">Community Help Portal</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Language Selector */}
          <div className="flex bg-white/10 rounded-xl p-0.5 border border-white/10 text-xs font-bold shadow-inner">
            <button
              onClick={() => i18n.changeLanguage('en')}
              className={`px-3.5 py-1.5 rounded-lg transition-all duration-300 ${
                i18n.language === 'en'
                  ? 'bg-primary text-white shadow scale-105 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              onClick={() => i18n.changeLanguage('te')}
              className={`px-3.5 py-1.5 rounded-lg transition-all duration-300 ${
                i18n.language === 'te'
                  ? 'bg-primary text-white shadow scale-105 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              TE
            </button>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center justify-center p-2 rounded-xl text-slate-300 hover:text-red-400 hover:bg-red-500/10 transition-all duration-300"
            aria-label="Logout"
          >
            <FiLogOut className="text-xl" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 relative w-full">
        
        {/* Left Sidebar Menu (Desktop) */}
        <aside className="w-56 bg-navy-deep text-white p-5 hidden md:flex flex-col gap-2 shrink-0 border-r border-slate-805">
          <button
            onClick={() => navigate('/member')}
            className={`flex items-center gap-3.5 px-4.5 py-3 rounded-2xl transition-all duration-300 text-sm font-bold ${
              isHomeActive 
                ? 'bg-white/10 text-blue-400 border-r-4 border-primary shadow-sm' 
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <FiHome className="text-lg" />
            <span>{t.home}</span>
          </button>
          <button
            onClick={() => navigate('/member/profile')}
            className={`flex items-center gap-3.5 px-4.5 py-3 rounded-2xl transition-all duration-300 text-sm font-semibold ${
              isProfileActive 
                ? 'bg-white/10 text-blue-400 border-r-4 border-primary shadow-sm' 
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <FiUser className="text-lg" />
            <span>{t.profile}</span>
          </button>
          <button
            onClick={() => navigate('/member/track')}
            className={`flex items-center gap-3.5 px-4.5 py-3 rounded-2xl transition-all duration-300 text-sm font-semibold ${
              isHistoryActive 
                ? 'bg-white/10 text-blue-400 border-r-4 border-primary shadow-sm' 
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <FiClock className="text-lg" />
            <span>{t.history}</span>
          </button>
          <button
            onClick={() => navigate('/member/profile')}
            className="flex items-center gap-3.5 px-4.5 py-3 rounded-2xl transition-all duration-300 text-sm font-semibold text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <FiSettings className="text-lg" />
            <span>{t.settings}</span>
          </button>
        </aside>

        {/* Main Dashboard Panel */}
        <main className="flex-1 p-6 md:p-8 flex flex-col gap-6 overflow-y-auto pb-24 md:pb-8 max-w-7xl mx-auto w-full">
          
          {/* Welcome Text */}
          <div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-navy-deep">
              {t.namaste}, {userData?.name || 'User'}
            </h2>
          </div>

          {/* Onboarding Alert Banner */}
          <div className="relative overflow-hidden bg-white rounded-[2rem] p-5 flex items-center gap-4 border border-slate-100 shadow-sm">
            {/* Blurred Abstract Decoration */}
            <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-primary/10 blur-2xl pointer-events-none"></div>
            <div className="absolute right-12 -top-12 w-24 h-24 rounded-full bg-primary/5 blur-xl pointer-events-none"></div>

            <div className="bg-emerald-50 text-emerald-500 p-2 rounded-2xl border border-emerald-100 flex items-center justify-center shrink-0">
              <FaCheckCircle className="text-xl" />
            </div>
            <span className="text-sm font-bold text-slate-600 relative z-10">
              {t.onboardingComplete}
            </span>
          </div>

          {/* 4-Card Help Category Grid */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Emergency Card */}
            <div className="bg-gradient-to-b from-red-600 via-red-600 to-red-700 rounded-[2rem] p-5 flex flex-col items-center justify-between text-white text-center shadow-lg shadow-red-500/10 min-h-[310px] group transition-all duration-300 hover:-translate-y-1 border border-red-500/20">
              <span className="text-lg font-bold tracking-wide">{t.emergencyTitle}</span>
              <img src="/assets/ambulance_3d.png" alt="Emergency" className="h-28 object-contain my-3 drop-shadow-md group-hover:scale-105 transition-transform duration-300" />
              <div className="w-full flex flex-col gap-3">
                <span className="text-xs text-white/80 font-medium">{t.emergencySub}</span>
                <button
                  onClick={() => navToRequest('emergency')}
                  className="bg-white text-slate-900 hover:bg-slate-100 active:scale-95 text-xs font-black py-2.5 px-6 rounded-2xl w-full transition-all duration-200 shadow-sm"
                >
                  {t.emergencyBtn}
                </button>
              </div>
            </div>

            {/* Medicine Help Card */}
            <div className="bg-gradient-to-b from-blue-600 via-blue-600 to-indigo-600 rounded-[2rem] p-5 flex flex-col items-center justify-between text-white text-center shadow-lg shadow-blue-500/10 min-h-[310px] group transition-all duration-300 hover:-translate-y-1 border border-blue-500/20">
              <span className="text-lg font-bold tracking-wide">{t.medicineTitle}</span>
              <img src="/assets/medicine_3d.png" alt="Medicine" className="h-28 object-contain my-3 drop-shadow-md group-hover:scale-105 transition-transform duration-300" />
              <div className="w-full flex flex-col gap-3">
                <span className="text-xs text-white/80 font-medium">{t.medicineSub}</span>
                <button
                  onClick={() => navToRequest('medicine')}
                  className="bg-white text-slate-900 hover:bg-slate-100 active:scale-95 text-xs font-black py-2.5 px-6 rounded-2xl w-full transition-all duration-200 shadow-sm"
                >
                  {t.medicineBtn}
                </button>
              </div>
            </div>

            {/* Grocery Help Card */}
            <div className="bg-gradient-to-b from-emerald-600 to-green-700 rounded-[2rem] p-5 flex flex-col items-center justify-between text-white text-center shadow-lg shadow-emerald-800/10 min-h-[310px] group transition-all duration-300 hover:-translate-y-1 border border-emerald-500/20">
              <span className="text-lg font-bold tracking-wide">{t.groceryTitle}</span>
              <img src="/assets/grocery_3d.png" alt="Grocery" className="h-28 object-contain my-3 drop-shadow-md group-hover:scale-105 transition-transform duration-300" />
              <div className="w-full flex flex-col gap-3">
                <span className="text-xs text-white/80 font-medium">{t.grocerySub}</span>
                <button
                  onClick={() => navToRequest('grocery')}
                  className="bg-white text-slate-900 hover:bg-slate-100 active:scale-95 text-xs font-black py-2.5 px-6 rounded-2xl w-full transition-all duration-200 shadow-sm"
                >
                  {t.groceryBtn}
                </button>
              </div>
            </div>

            {/* Complaint Card */}
            <div className="bg-gradient-to-b from-amber-600 to-amber-700 rounded-[2rem] p-5 flex flex-col items-center justify-between text-white text-center shadow-lg shadow-amber-700/10 min-h-[310px] group transition-all duration-300 hover:-translate-y-1 border border-amber-500/20">
              <span className="text-lg font-bold tracking-wide">{t.complaintTitle}</span>
              <img src="/assets/complaint_3d.png" alt="Complaint" className="h-28 object-contain my-3 drop-shadow-md group-hover:scale-105 transition-transform duration-300" />
              <div className="w-full flex flex-col gap-3">
                <span className="text-xs text-white/80 font-medium">{t.complaintSub}</span>
                <button
                  onClick={() => navToRequest('complaint')}
                  className="bg-white text-slate-900 hover:bg-slate-100 active:scale-95 text-xs font-black py-2.5 px-6 rounded-2xl w-full transition-all duration-200 shadow-sm"
                >
                  {t.complaintBtn}
                </button>
              </div>
            </div>

          </section>

          {/* My Requests Section */}
          <section className="bg-white border border-slate-100 rounded-[2rem] p-6 shadow-sm flex flex-col gap-4">
            <h3 className="text-lg font-black text-navy-deep tracking-tight">{t.myRequests}</h3>
            
            {loadingRequests ? (
              <div className="flex justify-center py-6">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : requests.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-6 font-semibold">{t.noRequests}</p>
            ) : (
              <div className="flex flex-col gap-3">
                {requests.map((req) => {
                  const iconConfig = getIconConfig(req.type);
                  const statusConfig = getStatusConfig(req.status);
                  const ReqIcon = iconConfig.Icon;

                  return (
                    <div
                      key={req.id}
                      className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-slate-50/50 rounded-2xl border border-slate-100 hover:bg-slate-50 transition-colors duration-200 gap-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className={`p-3 rounded-2xl shrink-0 ${iconConfig.bg}`}>
                          <ReqIcon className="text-xl" />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-400">
                            Ticket #{req.id.substring(0, 4).toUpperCase()}
                          </span>
                          <h4 className="text-sm font-bold text-slate-800 leading-snug">
                            {req.description || `${req.type.charAt(0).toUpperCase() + req.type.slice(1)} Request`}
                          </h4>
                        </div>
                      </div>

                      <div className="flex items-center justify-between w-full sm:w-auto gap-4">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${statusConfig.dotColor}`}></span>
                          <span className="text-xs font-bold text-slate-600">{statusConfig.label}</span>
                        </div>

                        <button
                          onClick={() => navigate('/member/track')}
                          className="px-4 py-2 border border-slate-200 hover:border-slate-300 hover:bg-slate-100 text-slate-600 text-xs font-bold rounded-xl transition-all duration-200"
                        >
                          {t.viewDetails}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Footer inside content area */}
          <footer className="mt-auto pt-8 border-t border-slate-200/50 flex flex-col sm:flex-row justify-between text-xs font-semibold text-slate-400 gap-3">
            <span>{t.copyright}</span>
            <div className="flex gap-4">
              <a href="#privacy" className="hover:text-slate-600 transition-colors">{t.privacyPolicy}</a>
              <a href="#terms" className="hover:text-slate-600 transition-colors">{t.termsPolicy}</a>
            </div>
          </footer>

        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-100 flex justify-around py-3 z-50 shadow-[0_-4px_15px_rgba(0,0,0,0.03)]">
        <button
          onClick={() => navigate('/member')}
          className={`flex flex-col items-center font-bold transition-transform duration-200 hover:scale-105 min-h-[44px] justify-center ${isHomeActive ? 'text-primary' : 'text-slate-400'}`}
        >
          <FiHome className="text-xl" />
          <span className="text-[10px] mt-0.5 font-bold tracking-tight">{t.home}</span>
        </button>
        <button
          onClick={() => navigate('/member/profile')}
          className={`flex flex-col items-center font-bold transition-transform duration-200 hover:scale-105 min-h-[44px] justify-center ${isProfileActive ? 'text-primary' : 'text-slate-400'}`}
        >
          <FiUser className="text-xl" />
          <span className="text-[10px] mt-0.5 font-bold tracking-tight">{t.profile}</span>
        </button>
        <button
          onClick={() => navigate('/member/track')}
          className={`flex flex-col items-center font-bold transition-transform duration-200 hover:scale-105 min-h-[44px] justify-center ${isHistoryActive ? 'text-primary' : 'text-slate-400'}`}
        >
          <FiClock className="text-xl" />
          <span className="text-[10px] mt-0.5 font-bold tracking-tight">{t.history}</span>
        </button>
      </nav>

    </div>
  );
}

