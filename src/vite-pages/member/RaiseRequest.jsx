import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import PortalShell from '../../components/PortalShell';
import AudioRecorder from '../../components/AudioRecorder';
import { db, getEnv } from '../../firebase/firebase';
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
  const [inputMethod, setInputMethod] = useState('text'); // 'text' or 'voice'
  const [description, setDescription] = useState('');
  const [audioBlob, setAudioBlob] = useState(null);
  const [address, setAddress] = useState(userData?.address || '');
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (inputMethod === 'text' && !description.trim()) {
      toast.error('Please type a description');
      return;
    }
    if (inputMethod === 'voice' && !audioBlob) {
      toast.error('Please record a voice note (make sure to click Stop Recording before submitting)');
      return;
    }
    
    if (!address.trim()) {
      toast.error('Address is required');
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

      let voiceNoteUrl = null;
      let transcribedText = '';
      if (inputMethod === 'voice' && audioBlob) {
        const apiKey = getEnv('VITE_ELEVENLABS_API_KEY');
        if (!apiKey) {
          throw new Error('ElevenLabs API Key is missing. Please contact the administrator.');
        }

        toast.loading('Converting voice to text...', { id: 'transcribing' });

        try {
          const file = new File([audioBlob], `voicenote_${Date.now()}.webm`, { type: audioBlob.type || 'audio/webm' });
          const formData = new FormData();
          formData.append('file', file);
          formData.append('model_id', 'scribe_v2');

          const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
            method: 'POST',
            headers: {
              'xi-api-key': apiKey
            },
            body: formData
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errMsg = errorData.detail?.message || errorData.detail || `HTTP ${response.status}`;
            throw new Error(`Transcription failed: ${errMsg}`);
          }

          const responseData = await response.json();
          transcribedText = responseData.text || '';

          if (!transcribedText.trim()) {
            throw new Error('Could not convert recording to text. Please speak clearly or type description.');
          }

          toast.success('Speech-to-text conversion successful!', { id: 'transcribing' });
        } catch (err) {
          toast.dismiss('transcribing');
          throw err;
        }
      }

      const requestData = {
        memberId: currentUser.uid,
        memberName: userData?.name || 'Citizen',
        memberAddress: address,
        latitude: userData?.latitude || null,
        longitude: userData?.longitude || null,
        type,
        priority,
        description: inputMethod === 'text' ? description.trim() : transcribedText.trim(),
        voiceNoteUrl,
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
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Input Method</label>
          <div className="flex bg-slate-100 p-1 rounded-xl mb-4">
            <button
              type="button"
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${inputMethod === 'text' ? 'bg-white text-navy-deep shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              onClick={() => setInputMethod('text')}
            >
              Text Description
            </button>
            <button
              type="button"
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${inputMethod === 'voice' ? 'bg-white text-navy-deep shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              onClick={() => setInputMethod('voice')}
            >
              Voice Note
            </button>
          </div>

          {inputMethod === 'text' && (
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows="4"
              placeholder="Type your problem here..."
              className="w-full p-3 border border-slate-200 bg-slate-50/50 rounded-xl focus:ring-2 focus:ring-primary/35 focus:border-primary outline-none resize-none text-sm font-medium text-slate-800 transition"
            />
          )}

          {inputMethod === 'voice' && (
            <AudioRecorder
              onRecordingComplete={(blob) => setAudioBlob(blob)}
              onClear={() => setAudioBlob(null)}
            />
          )}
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
