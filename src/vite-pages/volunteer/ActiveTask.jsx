import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../firebase/firebase';
import { doc, updateDoc, onSnapshot, getDoc, serverTimestamp } from 'firebase/firestore';
import {
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaMotorcycle,
  FaCheckCircle,
  FaListUl,
  FaTasks,
  FaHistory,
  FaArrowLeft,
  FaCamera,
} from 'react-icons/fa';
import toast from 'react-hot-toast';
import PortalShell from '../../components/PortalShell';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function ActiveTask() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [task, setTask] = useState(null);
  const [memberPhone, setMemberPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!currentUser) return undefined;

    let unsubReq = () => {};

    const unsubVol = onSnapshot(doc(db, 'volunteers', currentUser.uid), async (docSnap) => {
      if (docSnap.exists() && docSnap.data().activeTaskId) {
        const taskId = docSnap.data().activeTaskId;

        unsubReq = onSnapshot(doc(db, 'requests', taskId), async (reqSnap) => {
          if (reqSnap.exists()) {
            const data = { id: reqSnap.id, ...reqSnap.data() };
            setTask(data);
            if (data.memberId) {
              const memberSnap = await getDoc(doc(db, 'users', data.memberId));
              if (memberSnap.exists()) {
                setMemberPhone(memberSnap.data().phone || '');
              }
            }
          } else {
            setTask(null);
          }
          setLoading(false);
        });
      } else {
        setTask(null);
        setLoading(false);
      }
    });

    return () => {
      unsubVol();
      unsubReq();
    };
  }, [currentUser]);

  const handleUpdateStatus = async (newStatus) => {
    if (!task) return;

    // Enforce required completion photo
    if (newStatus === 'completed' && !photo) {
      toast.error('Proof of completion is required! Please upload an image.');
      return;
    }

    setUpdating(true);
    try {
      let photoUrl = null;
      if (newStatus === 'completed' && photo) {
        photoUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(photo);
        });
      }

      const updateData = {
        status: newStatus,
        updatedAt: serverTimestamp(),
      };
      if (photoUrl) updateData.completionPhotoUrl = photoUrl;

      await updateDoc(doc(db, 'requests', task.id), updateData);

      if (newStatus === 'completed') {
        await updateDoc(doc(db, 'volunteers', currentUser.uid), {
          activeTaskId: null,
        });
        toast.success('Task completed successfully!');
        navigate('/volunteer/history');
      } else {
        toast.success(`Status updated to ${newStatus.replace('_', ' ')}`);
      }
    } catch (error) {
      console.error(error);
      toast.error(`Failed to update status: ${error.message}`);
    }
    setUpdating(false);
  };

  return (
    <PortalShell className="pb-24 bg-slate-50 min-h-screen">
      {/* Premium Header */}
      <header className="bg-navy-deep text-white border-b border-slate-800 px-6 py-4 flex items-center sticky top-0 z-50 shadow-md">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mr-3 bg-white/10 hover:bg-white/15 text-white rounded-xl active:scale-95 transition min-h-[40px] min-w-[40px] flex items-center justify-center border border-white/10"
        >
          <FaArrowLeft size={16} />
        </button>
        <div className="flex flex-col leading-none">
          <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Sahayam Portal</span>
          <h1 className="text-lg font-black tracking-tight text-white mt-0.5">{t('active')}</h1>
        </div>
      </header>

      <main className="p-4 md:p-6 max-w-md mx-auto">
        {loading ? (
          <div className="py-12 flex justify-center"><LoadingSpinner /></div>
        ) : !task ? (
          <EmptyState
            icon={FaTasks}
            title="No Active Task"
            message={t('no_active_task')}
          />
        ) : (
          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-md space-y-6">
            {/* Badges and Name */}
            <div className="border-b border-slate-100 pb-4">
              <div className="flex justify-between items-center">
                <span className="px-3 py-1 bg-navy-deep text-blue-400 rounded-xl text-[10px] font-extrabold uppercase tracking-wider border border-slate-800">
                  {task.type}
                </span>
                <span className="px-2.5 py-0.5 bg-yellow-50 text-yellow-700 rounded-lg text-[10px] font-bold capitalize border border-yellow-100/60">
                  {task.status.replace('_', ' ')}
                </span>
              </div>
              <h2 className="text-2xl font-black text-navy-deep mt-3">{task.memberName}</h2>
            </div>

            {/* Phone Card */}
            {memberPhone && (
              <a
                href={`tel:${memberPhone}`}
                className="flex items-center gap-4 bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-4 rounded-2xl border border-emerald-100/70 hover:shadow-md hover:shadow-emerald-500/5 transition duration-300 min-h-[48px] group"
              >
                <div className="bg-emerald-500 text-white p-3 rounded-xl shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition duration-300">
                  <FaPhoneAlt size={16} />
                </div>
                <div>
                  <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Member Contact</p>
                  <p className="font-extrabold text-base text-slate-800 mt-0.5">{memberPhone}</p>
                </div>
              </a>
            )}

            {/* Address Block */}
            <div className="flex items-start gap-4">
              <div className="bg-navy-deep text-blue-400 p-3.5 rounded-xl border border-slate-800 shrink-0">
                <FaMapMarkerAlt size={16} />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Delivery Address</p>
                <p className="font-semibold text-slate-700 leading-relaxed text-sm">{task.memberAddress}</p>
              </div>
            </div>

            {/* Description Block */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-inner">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Request Description</p>
              {task.description && (
                <p className="text-slate-700 font-semibold text-sm leading-relaxed mb-2">{task.description}</p>
              )}
              {task.voiceNoteUrl && (
                <div className="mb-2">
                  <audio src={task.voiceNoteUrl} controls className="w-full h-10" />
                </div>
              )}
              {task.photoUrl && (
                <div className="mt-4 rounded-xl overflow-hidden border border-slate-200/85 shadow-sm">
                  <img
                    src={task.photoUrl}
                    alt="Request"
                    className="w-full max-h-60 object-cover"
                  />
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              {task.status === 'accepted' && (
                <button
                  type="button"
                  onClick={() => handleUpdateStatus('on_the_way')}
                  disabled={updating}
                  className="w-full bg-primary hover:bg-blue-700 text-white py-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 min-h-[52px] shadow-lg shadow-blue-500/25 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none"
                >
                  <FaMotorcycle size={16} /> {t('mark_on_way')}
                </button>
              )}

              {(task.status === 'accepted' || task.status === 'on_the_way') && (
                <div className="space-y-4">
                  {/* Custom Styled Drag & Drop File Input */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Proof of Completion (Required)
                    </label>
                    <div className="relative border-2 border-dashed border-slate-200 hover:border-primary bg-slate-50/50 hover:bg-slate-50 rounded-2xl p-6 transition duration-200 cursor-pointer flex flex-col items-center justify-center gap-2 group">
                      <input
                        type="file"
                        accept="image/*"
                        required
                        onChange={(e) => setPhoto(e.target.files[0])}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div className="bg-primary/10 text-primary p-3 rounded-full group-hover:scale-110 transition duration-300">
                        <FaCamera size={20} />
                      </div>
                      <p className="text-sm font-bold text-slate-700 mt-1 text-center">
                        {photo ? photo.name : "Upload completion photo"}
                      </p>
                      <p className="text-xs text-slate-400 font-semibold">
                        {photo ? `${(photo.size / 1024 / 1024).toFixed(2)} MB` : "Tap to open camera or browse files"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUpdateStatus('completed')}
                    disabled={updating}
                    className="w-full bg-navy-deep hover:bg-navy-dark text-white py-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 min-h-[52px] shadow-lg active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none border border-slate-700"
                  >
                    <FaCheckCircle size={16} /> {t('mark_completed')}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {!loading && !task && (
          <button
            type="button"
            onClick={() => navigate('/volunteer')}
            className="w-full mt-6 bg-navy-deep text-white hover:bg-navy-dark px-6 py-3.5 rounded-2xl font-extrabold min-h-[48px] shadow-lg active:scale-[0.98] transition-all duration-200 border border-slate-700 flex items-center justify-center"
          >
            Browse Requests
          </button>
        )}
      </main>

      {/* Modern Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 mx-auto max-w-[480px] bg-white border-t border-slate-100 flex justify-around py-3 z-50 shadow-[0_-4px_15px_rgba(0,0,0,0.03)]">
        <button
          type="button"
          onClick={() => navigate('/volunteer')}
          className="flex flex-col items-center text-slate-400 min-h-[44px] justify-center"
        >
          <FaListUl className="text-xl" />
          <span className="text-[10px] font-bold tracking-tight mt-0.5">{t('feed')}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/volunteer/active')}
          className="flex flex-col items-center text-primary min-h-[44px] justify-center"
        >
          <FaTasks className="text-xl animate-pulse" />
          <span className="text-[10px] font-bold tracking-tight mt-0.5">{t('active')}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/volunteer/history')}
          className="flex flex-col items-center text-slate-400 min-h-[44px] justify-center"
        >
          <FaHistory className="text-xl" />
          <span className="text-[10px] font-bold tracking-tight mt-0.5">{t('history')}</span>
        </button>
      </nav>
    </PortalShell>
  );
}
