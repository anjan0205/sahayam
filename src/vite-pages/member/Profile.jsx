import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import PortalShell from '../../components/PortalShell';
import { db } from '../../firebase/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { FaArrowLeft } from 'react-icons/fa';
import toast from 'react-hot-toast';

export default function Profile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, userData } = useAuth();
  
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userData) {
      setName(userData.name || '');
      setAge(userData.age || '');
      setAddress(userData.address || '');
    }
  }, [userData]);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        name,
        age: age ? parseInt(age) : null,
        address
      });
      toast.success('Profile updated successfully!');
      // Assuming context updates or just rely on local state/reload
    } catch (error) {
      console.error(error);
      toast.error('Failed to update profile.');
    }
    setLoading(false);
  };

  return (
    <PortalShell className="p-4 pb-8 bg-slate-50 min-h-screen">
      <div className="flex items-center mb-6 pt-2">
        <button 
          onClick={() => navigate(-1)} 
          className="mr-3 bg-navy-deep text-white rounded-xl active:scale-95 min-h-[40px] min-w-[40px] flex items-center justify-center shadow-md hover:bg-navy-dark transition"
        >
          <FaArrowLeft />
        </button>
        <h1 className="text-2xl font-black text-navy-deep tracking-tight">Profile</h1>
      </div>

      <form onSubmit={handleSave} className="space-y-4 bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Phone Number</label>
          <input 
            type="text" 
            value={currentUser?.phoneNumber || userData?.phone || ''}
            disabled
            className="w-full p-3 border border-slate-100 bg-slate-100/50 rounded-xl text-slate-400 text-sm font-bold cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Full Name</label>
          <input 
            type="text" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-3 border border-slate-200 bg-slate-50/50 rounded-xl focus:ring-2 focus:ring-primary/35 focus:border-primary outline-none text-sm font-semibold text-slate-700 transition"
            placeholder="John Doe"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Age</label>
          <input 
            type="number" 
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="w-full p-3 border border-slate-200 bg-slate-50/50 rounded-xl focus:ring-2 focus:ring-primary/35 focus:border-primary outline-none text-sm font-semibold text-slate-700 transition"
            placeholder="65"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Address</label>
          <textarea 
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows="3"
            className="w-full p-3 border border-slate-200 bg-slate-50/50 rounded-xl focus:ring-2 focus:ring-primary/35 focus:border-primary outline-none resize-none text-sm font-semibold text-slate-700 transition"
            placeholder="House No, Street, Area..."
            required
          />
        </div>

        <button 
          type="submit" 
          disabled={loading}
          className="w-full bg-primary hover:bg-blue-700 text-white py-3.5 rounded-xl text-base font-bold transition disabled:opacity-50 mt-4 active:scale-95 shadow-md flex items-center justify-center"
        >
          {loading ? 'Saving...' : t('save_profile')}
        </button>
      </form>
    </PortalShell>
  );
}
