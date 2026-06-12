import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import PortalShell from '../../components/PortalShell';
import VoiceInput from '../../components/VoiceInput';
import { db } from '../../firebase/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { autoAssignVolunteer } from '../../firebase/helpers';
import toast from 'react-hot-toast';
import { FaArrowLeft } from 'react-icons/fa';

export default function RaiseRequest() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { userData, currentUser } = useAuth();
  
  const typeFromState = location.state?.type || 'other';
  
  const [type, setType] = useState(typeFromState);
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState(userData?.address || '');
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description.trim() || !address.trim()) {
      toast.error('Description and address are required');
      return;
    }
    
    setLoading(true);
    try {
      let photoUrl = null;
      if (photo) {
        photoUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(photo);
        });
      }

      const priority = type === 'emergency' ? 'emergency' : 'normal';

      const requestData = {
        memberId: currentUser.uid,
        memberName: userData?.name || 'Citizen',
        memberAddress: address,
        latitude: userData?.latitude || null,
        longitude: userData?.longitude || null,
        type,
        priority,
        description,
        photoUrl,
        status: 'pending',
        assignedVolunteerId: null,
        assignedVolunteerName: null,
        rating: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'requests'), requestData);
      
      // Attempt auto-assign
      const assigned = await autoAssignVolunteer(docRef.id, address);
      
      if (assigned) {
        toast.success('Request raised and a volunteer has been assigned!');
      } else {
        toast.success('Request raised! We will assign a volunteer shortly.');
      }
      
      navigate('/member/track');
    } catch (error) {
      console.error(error);
      toast.error(`Failed to raise request: ${error.message}`);
    }
    setLoading(false);
  };

  return (
    <PortalShell className="p-4 pb-8 bg-slate-50 min-h-screen">
      <div className="flex items-center mb-6 pt-2">
        <button 
          type="button" 
          onClick={() => navigate(-1)} 
          className="mr-3 bg-navy-deep text-white rounded-xl active:scale-95 min-h-[40px] min-w-[40px] flex items-center justify-center shadow-md hover:bg-navy-dark transition"
        >
          <FaArrowLeft />
        </button>
        <h1 className="text-2xl font-black text-navy-deep tracking-tight">{t('raise_request')}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Help Type</label>
          <select 
            value={type} 
            onChange={(e) => setType(e.target.value)}
            className="w-full p-3 border border-slate-200 bg-slate-50/50 rounded-xl focus:ring-2 focus:ring-primary/35 focus:border-primary outline-none text-sm font-semibold text-slate-700 transition"
          >
            <option value="emergency">Emergency</option>
            <option value="medicine">Medicine Help</option>
            <option value="grocery">Grocery Help</option>
            <option value="complaint">Complaint</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Description / వివరాలు</label>
          <div className="space-y-2">
            <VoiceInput
              currentValue={description}
              onTranscriptChange={setDescription}
              onClear={() => setDescription('')}
            />
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows="4"
              placeholder="మీ సమస్యను టైప్ చేయండి లేదా మైక్ బటన్ నొక్కి తెలుగులో మాట్లాడండి"
              className="w-full p-3 border border-slate-200 bg-slate-50/50 rounded-xl focus:ring-2 focus:ring-primary/35 focus:border-primary outline-none resize-none text-sm font-medium text-slate-800 transition"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Address</label>
          <textarea 
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows="2"
            placeholder="Your full address..."
            className="w-full p-3 border border-slate-200 bg-slate-50/50 rounded-xl focus:ring-2 focus:ring-primary/35 focus:border-primary outline-none resize-none text-sm font-medium text-slate-800 transition"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Photo (Optional)</label>
          <input 
            type="file" 
            accept="image/*"
            onChange={(e) => setPhoto(e.target.files[0])}
            className="w-full p-2 border border-slate-200 bg-slate-50/50 rounded-xl file:mr-4 file:py-1.5 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-navy-deep file:text-white hover:file:bg-navy-dark transition text-xs font-semibold text-slate-500"
          />
        </div>

        <button 
          type="submit" 
          disabled={loading}
          className="w-full bg-primary hover:bg-blue-700 text-white py-4 rounded-xl text-lg font-bold transition disabled:opacity-50 mt-4 active:scale-95 shadow-md flex items-center justify-center"
        >
          {loading ? 'Submitting...' : t('submit')}
        </button>
      </form>
    </PortalShell>
  );
}
