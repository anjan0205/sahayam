import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { useVolunteer } from '../../hooks/useVolunteer';
import { db } from '../../firebase/firebase';
import {
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
  doc,
  updateDoc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  FaMapMarkerAlt,
  FaClock,
  FaCheck,
  FaTimes,
  FaListUl,
  FaTasks,
  FaHistory,
} from 'react-icons/fa';
import { FiLogOut } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import PortalShell from '../../components/PortalShell';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import PriorityBadge from '../../components/PriorityBadge';
import { FaInbox } from 'react-icons/fa';

const TABS = ['pending', 'emergency', 'active', 'completed'];

export default function Feed() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, userData, logout } = useAuth();
  const { volunteer } = useVolunteer();

  const [activeTab, setActiveTab] = useState('pending');
  const [allRequests, setAllRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState([]);

  useEffect(() => {
    if (!currentUser) return undefined;

    let q;
    const ref = collection(db, 'requests');

    if (activeTab === 'pending') {
      q = query(ref, where('status', '==', 'pending'), orderBy('createdAt', 'desc'));
    } else if (activeTab === 'emergency') {
      q = query(
        ref,
        where('status', '==', 'pending'),
        where('priority', '==', 'emergency'),
        orderBy('createdAt', 'desc')
      );
    } else if (activeTab === 'active') {
      q = query(
        ref,
        where('assignedVolunteerId', '==', currentUser.uid),
        orderBy('createdAt', 'desc')
      );
    } else {
      q = query(
        ref,
        where('assignedVolunteerId', '==', currentUser.uid),
        where('status', '==', 'completed'),
        orderBy('updatedAt', 'desc')
      );
    }

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        let data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (activeTab === 'active') {
          data = data.filter((r) => ['accepted', 'on_the_way'].includes(r.status));
        }

        setAllRequests(data);
        setLoading(false);
      },
      (error) => {
        console.error(error);
        toast.error(`Failed to load feed: ${error.message}`);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [currentUser, activeTab]);

  const requests = useMemo(() => {
    let list = [...allRequests];
    if (activeTab === 'pending') {
      list = list.filter((r) => !dismissed.includes(r.id));
      list.sort((a, b) => {
        if (a.priority === 'emergency' && b.priority !== 'emergency') return -1;
        if (b.priority === 'emergency' && a.priority !== 'emergency') return 1;
        return 0;
      });
    }
    return list;
  }, [allRequests, activeTab, dismissed]);

  const handleAccept = async (req) => {
    if (volunteer?.activeTaskId) {
      toast.error('You already have an active task!');
      navigate('/volunteer/active');
      return;
    }

    try {
      const reqRef = doc(db, 'requests', req.id);
      const reqSnap = await getDoc(reqRef);
      if (reqSnap.data()?.status !== 'pending') {
        toast.error('This request was already accepted.');
        return;
      }

      await updateDoc(reqRef, {
        status: 'accepted',
        assignedVolunteerId: currentUser.uid,
        assignedVolunteerName: userData?.name || 'Volunteer',
        updatedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'volunteers', currentUser.uid), {
        activeTaskId: req.id,
      });

      toast.success('Task accepted!');
      navigate('/volunteer/active');
    } catch (error) {
      console.error(error);
      toast.error('Failed to accept task.');
    }
  };

  const handleDecline = (reqId) => {
    setDismissed((prev) => [...prev, reqId]);
    toast('Request hidden from your feed', { icon: '👋' });
  };

  const getTimeAgo = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return formatDistanceToNow(date, { addSuffix: true });
  };

  const tabLabel = (tab) => {
    if (tab === 'pending') return t('pending');
    if (tab === 'emergency') return t('emergency');
    if (tab === 'active') return t('active');
    return t('completed');
  };

  return (
    <PortalShell className="pb-20 bg-slate-50 min-h-screen">
      <header className="bg-navy-deep text-white p-4 flex justify-between items-center border-b border-slate-800 shadow-md">
        <div>
          <h1 className="text-lg font-black tracking-tight text-white leading-none">Sahayam</h1>
          <p className="text-[10px] uppercase font-bold text-blue-400 tracking-wider mt-1">{userData?.name || 'Volunteer'}</p>
        </div>
        <button 
          type="button" 
          onClick={logout} 
          className="text-slate-300 hover:text-red-400 hover:bg-red-500/10 p-2.5 rounded-xl transition min-h-[40px] min-w-[40px] flex items-center justify-center"
        >
          <FiLogOut className="text-lg" />
        </button>
      </header>

      <div className="flex overflow-x-auto bg-white border-b border-slate-100 shadow-sm scrollbar-none">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`flex-1 min-w-[80px] py-3 text-xs font-bold uppercase tracking-wider min-h-[48px] border-b-2 transition-all duration-200 ${
              activeTab === tab
                ? tab === 'emergency'
                  ? 'text-red-600 border-red-600'
                  : 'text-primary border-primary'
                : 'text-slate-400 border-transparent hover:text-navy-deep'
            }`}
            onClick={() => {
              setActiveTab(tab);
              setLoading(true);
            }}
          >
            {tabLabel(tab)}
          </button>
        ))}
      </div>

      <main className="p-4 space-y-4">
        {loading ? (
          <LoadingSpinner label="Loading feed..." />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={FaInbox}
            title="No requests"
            message={
              activeTab === 'active'
                ? t('no_active_task')
                : 'Nothing to show in this tab right now.'
            }
          />
        ) : (
          requests.map((req) => (
            <div
              key={req.id}
              className={`bg-white p-5 rounded-[2rem] shadow-sm border transition-shadow duration-200 hover:shadow-md ${
                req.priority === 'emergency' ? 'border-2 border-red-500/30 shadow-red-500/5' : 'border-slate-100'
              }`}
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <PriorityBadge priority={req.priority} />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-navy-deep bg-navy-deep/5 px-2 py-0.5 rounded-md">
                    {req.type}
                  </span>
                </div>
                <div className="flex items-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  <FaClock className="mr-1" />
                  {getTimeAgo(req.createdAt)}
                </div>
              </div>

              <h3 className="text-base font-black text-navy-deep mb-1">{req.memberName}</h3>
              <div className="flex items-start text-xs font-medium text-slate-500 mb-3.5 leading-snug">
                <FaMapMarkerAlt className="mt-0.5 mr-1.5 flex-shrink-0 text-slate-400" />
                <p>{req.memberAddress}</p>
              </div>

              {req.description && (
                <p className="text-slate-700 mb-4 text-sm font-semibold bg-slate-50/50 p-3.5 rounded-2xl border border-slate-100 leading-relaxed">
                  {req.description}
                </p>
              )}

              {req.voiceNoteUrl && (
                <div className="mb-4">
                  <audio src={req.voiceNoteUrl} controls className="w-full h-10" />
                </div>
              )}

              {activeTab === 'pending' || activeTab === 'emergency' ? (
                <div className="flex gap-3 mt-4 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleAccept(req)}
                    className="flex-1 bg-navy-deep hover:bg-navy-dark text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 active:scale-95 border border-slate-200 shadow-md transition"
                  >
                    <FaCheck /> {t('accept')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecline(req.id)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 active:scale-95 transition"
                  >
                    <FaTimes /> {t('decline')}
                  </button>
                </div>
              ) : activeTab === 'active' ? (
                <button
                  type="button"
                  onClick={() => navigate('/volunteer/active')}
                  className="w-full bg-primary hover:bg-blue-700 text-white py-3.5 rounded-xl font-bold active:scale-95 transition shadow-md flex items-center justify-center"
                >
                  Open Active Task
                </button>
              ) : null}
            </div>
          ))
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 mx-auto max-w-[480px] bg-white border-t border-slate-100 flex justify-around py-3 z-50 shadow-[0_-4px_15px_rgba(0,0,0,0.03)]">
        <button
          type="button"
          onClick={() => navigate('/volunteer')}
          className="flex flex-col items-center text-primary min-h-[44px] justify-center"
        >
          <FaListUl className="text-xl" />
          <span className="text-[10px] font-bold tracking-tight mt-0.5">{t('feed')}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/volunteer/active')}
          className="flex flex-col items-center text-slate-400 relative min-h-[44px] justify-center"
        >
          <FaTasks className="text-xl" />
          {volunteer?.activeTaskId && (
            <span className="absolute top-1 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border border-white" />
          )}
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
