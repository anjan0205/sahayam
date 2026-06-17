import React, { useEffect, useState } from 'react';
import { db } from '../../firebase/firebase';
import { collection, query, onSnapshot, orderBy, doc, updateDoc, getDocs, where } from 'firebase/firestore';
import { FaTimesCircle, FaUserEdit, FaSearch } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function Requests() {
  const [requests, setRequests] = useState([]);
  const [filteredReqs, setFilteredReqs] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [fType, setFType] = useState('all');
  const [fStatus, setFStatus] = useState('all');
  const [fPriority, setFPriority] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  
  // Reassign Modal
  const [showModal, setShowModal] = useState(false);
  const [selectedReq, setSelectedReq] = useState(null);
  const [selectedVol, setSelectedVol] = useState('');

  useEffect(() => {
    // Listen to all requests
    const q = query(collection(db, 'requests'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const reqs = [];
      snapshot.forEach(d => reqs.push({ id: d.id, ...d.data() }));
      setRequests(reqs);
      setLoading(false);
    });

    // Fetch volunteers once for the reassignment dropdown
    const fetchVols = async () => {
      const vSnap = await getDocs(query(collection(db, 'volunteers'), where('isAvailable', '==', true)));
      const vData = [];
      vSnap.forEach(d => vData.push({ id: d.id, ...d.data() }));
      setVolunteers(vData);
    };
    fetchVols();

    return () => unsub();
  }, []);

  useEffect(() => {
    let result = requests;
    if (fType !== 'all') result = result.filter(r => r.type === fType);
    if (fStatus !== 'all') result = result.filter(r => r.status === fStatus);
    if (fPriority !== 'all') result = result.filter(r => r.priority === fPriority);
    if (dateFrom) {
      const from = new Date(dateFrom);
      result = result.filter((r) => {
        const d = r.createdAt?.toDate?.() || new Date(r.createdAt);
        return d >= from;
      });
    }
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      result = result.filter((r) => {
        const d = r.createdAt?.toDate?.() || new Date(r.createdAt);
        return d <= to;
      });
    }
    setFilteredReqs(result);
  }, [requests, fType, fStatus, fPriority, dateFrom, dateTo]);

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this request?')) return;
    try {
      await updateDoc(doc(db, 'requests', id), {
        status: 'cancelled',
        updatedAt: new Date()
      });
      // Need to clear volunteer's activeTask if it was assigned, handled in a robust backend. 
      // For MVP client side, we might have edge cases here.
      toast.success('Request cancelled');
    } catch (e) {
      toast.error('Failed to cancel');
    }
  };

  const handleReassignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedVol) return;
    
    try {
      const volInfo = volunteers.find(v => v.id === selectedVol);
      if (!volInfo) return;

      // 1. Free old volunteer if any
      if (selectedReq.assignedVolunteerId) {
        await updateDoc(doc(db, 'volunteers', selectedReq.assignedVolunteerId), { activeTaskId: null });
      }

      // 2. Assign new volunteer
      await updateDoc(doc(db, 'requests', selectedReq.id), {
        assignedVolunteerId: volInfo.id,
        assignedVolunteerName: volInfo.name || 'Volunteer',
        status: 'accepted',
        updatedAt: new Date()
      });

      // 3. Update new volunteer doc
      await updateDoc(doc(db, 'volunteers', volInfo.id), {
        activeTaskId: selectedReq.id
      });

      toast.success('Volunteer assigned successfully!');
      setShowModal(false);
      setSelectedReq(null);
      setSelectedVol('');
    } catch (e) {
      console.error(e);
      toast.error('Failed to reassign');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black text-navy-deep tracking-tight">Manage Requests</h1>

      {/* Filters */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 mr-2">
          <FaSearch className="text-slate-400 text-sm" />
          <span className="font-bold text-navy-deep text-sm">Filters:</span>
        </div>
        <select value={fType} onChange={e=>setFType(e.target.value)} className="p-2.5 bg-slate-50/50 hover:bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-600 transition">
          <option value="all">All Types</option>
          <option value="emergency">Emergency</option>
          <option value="medicine">Medicine</option>
          <option value="grocery">Grocery</option>
          <option value="complaint">Complaint</option>
          <option value="other">Other</option>
        </select>
        <select value={fStatus} onChange={e=>setFStatus(e.target.value)} className="p-2.5 bg-slate-50/50 hover:bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-600 transition">
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="on_the_way">On The Way</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={fPriority} onChange={e=>setFPriority(e.target.value)} className="p-2.5 bg-slate-50/50 hover:bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-600 transition">
          <option value="all">All Priorities</option>
          <option value="emergency">Emergency</option>
          <option value="urgent">Urgent</option>
          <option value="normal">Normal</option>
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="p-2.5 bg-slate-50/50 hover:bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-600 transition" aria-label="From date" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="p-2.5 bg-slate-50/50 hover:bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-600 transition" aria-label="To date" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50/50 text-slate-400 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                <th className="p-4 font-semibold">Date & Member</th>
                <th className="p-4 font-semibold">Details</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Volunteer</th>
                <th className="p-4 font-semibold text-right pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {loading ? (
                <tr><td colSpan="5" className="p-8 text-center text-slate-400 font-semibold">Loading...</td></tr>
              ) : filteredReqs.length === 0 ? (
                <tr><td colSpan="5" className="p-8 text-center text-slate-400 font-semibold">No requests match the filters.</td></tr>
              ) : (
                filteredReqs.map(req => (
                  <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-navy-deep">{req.memberName}</div>
                      <div className="text-[10px] text-slate-400 font-bold mt-0.5">
                        {req.createdAt ? format(req.createdAt.toDate(), 'MMM dd, HH:mm') : ''}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold border uppercase bg-blue-50 text-blue-700 border-blue-100">{req.type}</span>
                        {req.priority === 'emergency' && (
                          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold border uppercase bg-red-50 text-red-700 border-red-100">SOS</span>
                        )}
                      </div>
                      {req.description && (
                        <div className="text-slate-600 font-semibold line-clamp-1 max-w-xs mb-1" title={req.description}>{req.description}</div>
                      )}
                      {req.voiceNoteUrl && (
                        <audio src={req.voiceNoteUrl} controls className="w-48 h-8" />
                      )}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border capitalize ${
                        req.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 
                        req.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-100' : 
                        req.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-blue-50 text-blue-700 border-blue-100'
                      }`}>
                        {req.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-slate-600">
                      {req.assignedVolunteerName || <span className="text-slate-400 font-medium">Unassigned</span>}
                    </td>
                    <td className="p-4 text-right pr-6">
                      <div className="flex justify-end gap-2">
                        {req.status !== 'completed' && req.status !== 'cancelled' && (
                          <>
                            <button 
                              onClick={() => { setSelectedReq(req); setShowModal(true); }}
                              className="text-blue-600 hover:text-blue-800 hover:bg-blue-100 p-2.5 bg-blue-50/50 rounded-xl transition-all duration-200"
                              title="Assign/Reassign"
                            >
                              <FaUserEdit />
                            </button>
                            <button 
                              onClick={() => handleCancel(req.id)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-100 p-2.5 bg-red-50/50 rounded-xl transition-all duration-200"
                              title="Cancel Request"
                            >
                              <FaTimesCircle />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reassign Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-navy-deep/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-slate-100 space-y-4">
            <div>
              <h2 className="text-xl font-black text-navy-deep">Assign Volunteer</h2>
              <p className="text-xs font-semibold text-slate-400 mt-1">Select an available volunteer for {selectedReq?.memberName}'s request.</p>
            </div>
            
            <form onSubmit={handleReassignSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Available Volunteers</label>
                <select 
                  required
                  value={selectedVol} 
                  onChange={e => setSelectedVol(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 bg-slate-50/40 rounded-xl text-slate-800 outline-none transition text-sm font-medium"
                >
                  <option value="">-- Select a Volunteer --</option>
                  {volunteers.map(v => (
                    <option key={v.id} value={v.id} disabled={v.activeTaskId && v.activeTaskId !== selectedReq.id}>
                      {v.name} ({v.area}) {v.activeTaskId ? '- Busy' : ''} - ⭐{(v.rating||0).toFixed(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 border border-slate-200 text-slate-500 rounded-xl font-bold hover:bg-slate-50 transition text-sm active:scale-95">Cancel</button>
                <button type="submit" className="flex-1 py-3 bg-primary hover:bg-blue-700 text-white rounded-xl font-bold transition text-sm active:scale-95 shadow-md hover:shadow-blue-500/20">Assign</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
