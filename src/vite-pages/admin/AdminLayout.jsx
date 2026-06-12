import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import sahayamLogo from '../../assets/sahayam_logo.png';
import { FaTachometerAlt, FaUsers, FaListAlt, FaChartBar, FaSignOutAlt } from 'react-icons/fa';

export default function AdminLayout() {
  const { logout, userData } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/admin', icon: <FaTachometerAlt />, end: true },
    { name: 'Volunteers', path: '/admin/volunteers', icon: <FaUsers />, end: false },
    { name: 'Requests', path: '/admin/requests', icon: <FaListAlt />, end: false },
    { name: 'Reports', path: '/admin/reports', icon: <FaChartBar />, end: false },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-navy-deep text-white flex flex-col hidden md:flex fixed h-full z-10 border-r border-slate-800">
        <div className="p-6 text-center border-b border-white/10 flex flex-col items-center justify-center bg-navy-dark/40">
          <img src={sahayamLogo?.src || sahayamLogo} alt="Sahayam Community Help Portal Logo" className="h-14 w-auto object-contain mb-2 filter drop-shadow-[0_2px_8px_rgba(255,255,255,0.15)]" />
          <h1 className="text-3xl font-black tracking-tight leading-none text-white">Sahayam</h1>
          <p className="text-[10px] font-bold text-blue-400 uppercase tracking-wider mt-1.5 leading-none">Admin Portal</p>
        </div>
        
        <nav className="flex-1 mt-6">
          <ul className="space-y-2 px-4">
            {navItems.map(item => (
              <li key={item.name}>
                <NavLink 
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) => 
                    `flex items-center p-3 rounded-xl transition-all duration-200 ${
                      isActive 
                        ? 'bg-white/10 text-blue-400 border-r-4 border-primary font-bold shadow-sm' 
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <span className="mr-3 text-lg">{item.icon}</span>
                  {item.name}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-4 border-t border-white/10 bg-navy-dark/20">
          <div className="flex items-center mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-primary text-white font-black flex items-center justify-center mr-3 shadow-md">
              {userData?.name?.charAt(0) || 'A'}
            </div>
            <div>
              <p className="font-bold text-sm text-white leading-tight">{userData?.name || 'Admin'}</p>
              <p className="text-[10px] text-slate-400 font-medium">Administrator</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center w-full p-3 text-slate-300 hover:bg-red-500/10 hover:text-red-400 rounded-xl transition-all duration-200"
          >
            <FaSignOutAlt className="mr-3" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 bg-slate-50 min-h-screen">
        {/* Mobile Header */}
        <header className="md:hidden bg-navy-deep text-white p-4 flex justify-between items-center border-b border-slate-800 shadow-md sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <img src={sahayamLogo?.src || sahayamLogo} alt="Sahayam Community Help Portal Logo" className="h-9 w-auto object-contain filter drop-shadow-[0_2px_4px_rgba(255,255,255,0.1)]" />
            <div className="flex flex-col">
              <span className="text-lg font-black tracking-tight text-white leading-none">Sahayam</span>
              <span className="text-[9px] uppercase tracking-wider font-bold text-blue-400 mt-0.5">Admin Portal</span>
            </div>
          </div>
          <button 
            onClick={handleLogout} 
            className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-white transition"
          >
            <FaSignOutAlt className="text-lg" />
          </button>
        </header>

        {/* Mobile Nav */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-100 flex justify-around p-3.5 z-20 shadow-[0_-4px_15px_rgba(0,0,0,0.03)]">
           {navItems.map(item => (
              <NavLink 
                key={item.name}
                to={item.path}
                end={item.end}
                className={({ isActive }) => 
                  `flex flex-col items-center px-3 py-1 rounded-xl transition ${isActive ? 'text-primary font-bold' : 'text-slate-400'}`
                }
              >
                <span className="text-lg">{item.icon}</span>
                <span className="text-[9px] mt-1 font-bold tracking-tight">{item.name}</span>
              </NavLink>
            ))}
        </nav>

        {/* Page Content */}
        <div className="p-4 md:p-8 pb-24 md:pb-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
