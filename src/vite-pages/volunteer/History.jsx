import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../firebase/firebase';
import { collection, query, where, onSnapshot, orderBy, doc, getDoc } from 'firebase/firestore';
import { FaListUl, FaTasks, FaHistory, FaStar, FaMapMarkerAlt, FaCalendarCheck } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import PortalShell from '../../components/PortalShell';

export default function History() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalCompleted: 0, averageRating: 0 });

  useEffect(() => {
    if (!currentUser) return;
    
    // Fetch Volunteer Stats
    const fetchStats = async () => {
      try {
        const volSnap = await getDoc(doc(db, 'volunteers', currentUser.uid));
        if (volSnap.exists()) {
          setStats({
            totalCompleted: volSnap.data().totalRatings || 0, // Approx for MVP
            averageRating: volSnap.data().rating || 0
          });
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchStats();

    // Listen to completed requests
    const q = query(
      collection(db, 'requests'), 
      where('assignedVolunteerId', '==', currentUser.uid),
      where('status', '==', 'completed'),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reqsData = [];
      snapshot.forEach(d => reqsData.push({ id: d.id, ...d.data() }));

      setRequests(reqsData);
      setLoading(false);
    }, (error) => {
      console.error(error);
      toast.error(`Failed to load history: ${error.message}`);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  return (
    <PortalShell className="pb-20 bg-slate-50 min-h-screen">
      <header className="bg-navy-deep text-white p-4 border-b border-slate-800 shadow-md">
        <h1 className="text-lg font-black tracking-tight text-white leading-none">Sahayam</h1>
        <p className="text-[10px] uppercase font-bold text-blue-400 tracking-wider mt-1">My History</p>
      </header>

      <main className="p-4 max-w-2xl mx-auto">
        
        {/* Stats Card */}
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex justify-around items-center mb-6">
          <div className="text-center">
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Tasks Completed</p>
            <p className="text-3xl font-black text-navy-deep">{requests.length}</p>
          </div>
          <div className="w-px h-12 bg-slate-100"></div>
          <div className="text-center">
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Average Rating</p>
            <div className="flex items-center justify-center text-amber-500 text-3xl font-black">
              {stats.averageRating ? stats.averageRating.toFixed(1) : '-'} <FaStar className="ml-2 text-xl" />
            </div>
          </div>
        </div>

        <h2 className="text-lg font-black text-navy-deep mb-4">Completed Tasks</h2>

        {loading ? (
          <p className="text-center text-slate-400 py-10 font-bold text-sm">Loading history...</p>
        ) : requests.length === 0 ? (
          <p className="text-center text-slate-400 py-10 font-semibold text-sm">You haven't completed any tasks yet.</p>
        ) : (
          <div className="space-y-4">
            {requests.map(req => (
              <div key={req.id} className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100">
                <div className="flex justify-between items-start mb-2">
                  <span className="px-3 py-1 bg-navy-deep text-blue-400 rounded-full text-xs font-bold uppercase tracking-wider">
                    {req.type}
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center">
                    <FaCalendarCheck className="mr-1" />
                    {req.updatedAt ? format(req.updatedAt.toDate(), 'MMM dd, yyyy') : ''}
                  </span>
                </div>
                
                <h3 className="font-bold text-slate-800 mb-2 text-base">{req.memberName}</h3>
                <div className="flex items-start text-xs font-medium text-slate-500 mb-4 leading-snug">
                  <FaMapMarkerAlt className="mt-0.5 mr-1.5 flex-shrink-0 text-slate-400" />
                  <p>{req.memberAddress}</p>
                </div>

                {req.description && (
                  <p className="text-slate-700 font-semibold text-sm leading-relaxed mb-4">{req.description}</p>
                )}

                {req.voiceNoteUrl && (
                  <div className="mb-4">
                    <audio src={req.voiceNoteUrl} controls className="w-full h-10" />
                  </div>
                )}

                {req.rating ? (
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Rating Received:</span>
                    <div className="flex text-amber-500 text-base">
                      {[...Array(req.rating)].map((_, i) => <FaStar key={i} />)}
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <span className="text-xs text-slate-400 font-bold italic uppercase tracking-wider">No rating yet</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 mx-auto max-w-[480px] bg-white border-t border-slate-100 flex justify-around py-3 z-50 shadow-[0_-4px_15px_rgba(0,0,0,0.03)]">
        <button
          onClick={() => navigate('/volunteer')}
          className="flex flex-col items-center text-slate-400 min-h-[44px] justify-center"
        >
          <FaListUl className="text-xl" />
          <span className="text-[10px] font-bold tracking-tight mt-0.5">Feed</span>
        </button>
        <button
          onClick={() => navigate('/volunteer/active')}
          className="flex flex-col items-center text-slate-400 min-h-[44px] justify-center"
        >
          <FaTasks className="text-xl" />
          <span className="text-[10px] font-bold tracking-tight mt-0.5">Active</span>
        </button>
        <button
          onClick={() => navigate('/volunteer/history')}
          className="flex flex-col items-center text-primary min-h-[44px] justify-center"
        >
          <FaHistory className="text-xl" />
          <span className="text-[10px] font-bold tracking-tight mt-0.5">History</span>
        </button>
      </nav>
    </PortalShell>
  );
}
