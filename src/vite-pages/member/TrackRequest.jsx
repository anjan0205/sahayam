import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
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
} from 'firebase/firestore';
import {
  FaArrowLeft,
  FaStar,
  FaPhoneAlt,
  FaCheckCircle,
  FaMotorcycle,
  FaBoxOpen,
} from 'react-icons/fa';
import toast from 'react-hot-toast';
import PortalShell from '../../components/PortalShell';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import PriorityBadge from '../../components/PriorityBadge';

export default function TrackRequest() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [requests, setRequests] = useState([]);
  const [volunteerPhones, setVolunteerPhones] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return undefined;

    const q = query(
      collection(db, 'requests'),
      where('memberId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        const reqs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

        setRequests(reqs);

        const phones = {};
        for (const req of reqs) {
          if (req.assignedVolunteerId && !phones[req.assignedVolunteerId]) {
            const userSnap = await getDoc(doc(db, 'users', req.assignedVolunteerId));
            if (userSnap.exists()) {
              phones[req.assignedVolunteerId] = userSnap.data().phone || '';
            }
          }
        }
        setVolunteerPhones(phones);
        setLoading(false);
      },
      (error) => {
        console.error(error);
        toast.error(`Failed to load requests: ${error.message}`);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [currentUser]);

  const handleRate = async (reqId, volunteerId, ratingValue) => {
    try {
      await updateDoc(doc(db, 'requests', reqId), { rating: ratingValue });

      if (volunteerId) {
        const volRef = doc(db, 'volunteers', volunteerId);
        const volSnap = await getDoc(volRef);
        if (volSnap.exists()) {
          const volData = volSnap.data();
          const oldTotal = volData.totalRatings || 0;
          const oldRating = volData.rating || 5;
          const newTotal = oldTotal + 1;
          const newRating = (oldRating * oldTotal + ratingValue) / newTotal;

          await updateDoc(volRef, {
            rating: newRating,
            totalRatings: newTotal,
          });
        }
      }
      toast.success('Thank you for rating!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to submit rating.');
    }
  };

  const getProgressWidth = (status) => {
    switch (status) {
      case 'pending':
        return '25%';
      case 'accepted':
        return '50%';
      case 'on_the_way':
        return '75%';
      case 'completed':
        return '100%';
      default:
        return '0%';
    }
  };

  return (
    <PortalShell className="pb-20 bg-slate-50 min-h-screen">
      <div className="flex items-center mb-6 pt-4 px-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mr-3 bg-navy-deep text-white rounded-xl active:scale-95 min-h-[40px] min-w-[40px] flex items-center justify-center shadow-md hover:bg-navy-dark transition"
        >
          <FaArrowLeft />
        </button>
        <h1 className="text-2xl font-black text-navy-deep tracking-tight">{t('my_requests')}</h1>
      </div>

      <div className="px-4">
        {loading ? (
          <LoadingSpinner />
        ) : requests.length === 0 ? (
          <EmptyState icon={FaBoxOpen} title="No requests" message={t('no_requests')} />
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100"
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className="inline-block px-3 py-1 bg-navy-deep text-blue-400 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
                      {req.type}
                    </span>
                    {req.description && (
                      <h3 className="font-bold text-base text-slate-800 leading-snug mb-2">{req.description}</h3>
                    )}
                    {req.voiceNoteUrl && (
                      <audio src={req.voiceNoteUrl} controls className="w-full h-10 mt-2" />
                    )}
                  </div>
                  <PriorityBadge priority={req.priority} />
                </div>

                <div className="mt-4 mb-2">
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        req.status === 'completed' ? 'bg-success' : 'bg-primary'
                      }`}
                      style={{ width: getProgressWidth(req.status) }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] uppercase font-bold mt-1.5 text-slate-400 tracking-wider">
                    <span>Pending</span>
                    <span>Accepted</span>
                    <span>On Way</span>
                    <span>Done</span>
                  </div>
                </div>

                {req.assignedVolunteerId && req.status !== 'pending' && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{t('assigned_volunteer')}</p>
                    <p className="font-bold text-slate-800 text-sm mt-0.5">{req.assignedVolunteerName}</p>
                    {volunteerPhones[req.assignedVolunteerId] && (
                      <a
                        href={`tel:${volunteerPhones[req.assignedVolunteerId]}`}
                        className="inline-flex items-center gap-2 mt-2 text-primary hover:text-blue-600 font-bold text-sm min-h-[40px]"
                      >
                        <FaPhoneAlt /> {volunteerPhones[req.assignedVolunteerId]}
                      </a>
                    )}
                  </div>
                )}

                {req.status === 'completed' && !req.rating && (
                  <div className="mt-4 pt-4 border-t border-slate-100 text-center">
                    <p className="text-sm font-bold text-slate-700 mb-2">{t('rate_volunteer')}</p>
                    <div className="flex justify-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() =>
                            handleRate(req.id, req.assignedVolunteerId, star)
                          }
                          className="text-3xl text-slate-300 hover:text-amber-400 active:scale-90 transition min-h-[48px] min-w-[48px]"
                        >
                          <FaStar />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {req.rating && (
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Your Rating:</span>
                    <div className="flex text-amber-500 text-sm">
                      {[...Array(req.rating)].map((_, i) => (
                        <FaStar key={i} />
                      ))}
                    </div>
                  </div>
                )}

                {req.status === 'on_the_way' && (
                  <p className="mt-3 text-primary font-bold flex items-center gap-2 text-sm">
                    <FaMotorcycle className="text-base" /> Volunteer is on the way
                  </p>
                )}
                {req.status === 'accepted' && (
                  <p className="mt-3 text-navy-deep font-bold flex items-center gap-2 text-sm">
                    <FaCheckCircle className="text-base text-success" /> Volunteer accepted your request
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
