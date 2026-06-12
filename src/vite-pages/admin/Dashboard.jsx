import React, { useEffect, useState, useMemo } from 'react';
import { db } from '../../firebase/firebase';
import { collection, query, onSnapshot, orderBy, limit, where } from 'firebase/firestore';
import { FaExclamationCircle, FaCheckCircle, FaSpinner, FaClipboardList, FaBell } from 'react-icons/fa';
import { format, isToday } from 'date-fns';

export default function Dashboard() {
  const [stats, setStats] = useState({ today: 0, emergency: 0, pending: 0, completed: 0 });
  const [recentRequests, setRecentRequests] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [sortKey, setSortKey] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');

  const sortedRecent = useMemo(() => {
    const list = [...recentRequests];
    list.sort((a, b) => {
      let av;
      let bv;
      if (sortKey === 'createdAt') {
        av = a.createdAt?.toDate?.() || new Date(0);
        bv = b.createdAt?.toDate?.() || new Date(0);
      } else if (sortKey === 'priority') {
        const order = { emergency: 3, urgent: 2, normal: 1 };
        av = order[a.priority] || 0;
        bv = order[b.priority] || 0;
      } else {
        av = a.status || '';
        bv = b.status || '';
      }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [recentRequests, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  useEffect(() => {
    // 1. Live recent requests (last 20)
    const recentQ = query(collection(db, 'requests'), orderBy('createdAt', 'desc'), limit(20));
    const unsubRecent = onSnapshot(recentQ, (snapshot) => {
      const reqs = [];
      snapshot.forEach(d => reqs.push({ id: d.id, ...d.data() }));
      setRecentRequests(reqs);
      
      // Calculate basic stats from recent requests or a wider query if needed. 
      // For MVP, we can derive some stats from the recent snapshot or run aggregate queries.
      // Better approach for stats: listen to all active requests.
    });

    // 2. All requests for stats (simplified for MVP, ideally use Cloud Functions for aggregations)
    const allReqQ = query(collection(db, 'requests'));
    const unsubAll = onSnapshot(allReqQ, (snapshot) => {
      let tDay = 0, emerg = 0, pend = 0, comp = 0;
      const emAlerts = [];
      
      snapshot.forEach(d => {
        const data = d.data();
        if (data.createdAt) {
          const date = data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
          if (isToday(date)) tDay++;
        }
        if (data.status === 'pending') pend++;
        if (data.status === 'completed') comp++;
        
        if (data.priority === 'emergency' && data.status !== 'completed' && data.status !== 'cancelled') {
          emerg++;
          emAlerts.push({ id: d.id, ...data });
        }
      });
      
      setStats({ today: tDay, emergency: emerg, pending: pend, completed: comp });
      
      // Sort emergencies by newest
      emAlerts.sort((a, b) => {
        const ad = a.createdAt?.toDate?.() || new Date(0);
        const bd = b.createdAt?.toDate?.() || new Date(0);
        return bd - ad;
      });
      setEmergencies(emAlerts);
    });

    return () => {
      unsubRecent();
      unsubAll();
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-black text-navy-deep tracking-tight">Overview</h1>
      </div>
 
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow duration-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Requests Today</p>
            <p className="text-3xl font-black text-navy-deep">{stats.today}</p>
          </div>
          <div className="bg-navy-deep/5 p-4 rounded-2xl text-navy-deep">
            <FaClipboardList className="text-xl" />
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow duration-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Active Emergencies</p>
            <p className="text-3xl font-black text-red-600">{stats.emergency}</p>
          </div>
          <div className="bg-red-50 p-4 rounded-2xl text-red-600">
            <FaExclamationCircle className="text-xl" />
          </div>
        </div>
 
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow duration-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Pending</p>
            <p className="text-3xl font-black text-amber-500">{stats.pending}</p>
          </div>
          <div className="bg-amber-50 p-4 rounded-2xl text-amber-500">
            <FaSpinner className="text-xl animate-spin" />
          </div>
        </div>
 
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow duration-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Completed</p>
            <p className="text-3xl font-black text-emerald-600">{stats.completed}</p>
          </div>
          <div className="bg-emerald-50 p-4 rounded-2xl text-emerald-600">
            <FaCheckCircle className="text-xl" />
          </div>
        </div>
      </div>
 
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Requests Table */}
        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-base font-extrabold text-navy-deep">Recent Requests (Latest 20)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 text-slate-400 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                  <th className="p-4 font-semibold">Member</th>
                  <th className="p-4 font-semibold">Type</th>
                  <th className="p-4 font-semibold cursor-pointer select-none" onClick={() => toggleSort('priority')}>
                    Priority {sortKey === 'priority' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th className="p-4 font-semibold cursor-pointer select-none" onClick={() => toggleSort('status')}>
                    Status {sortKey === 'status' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th className="p-4 font-semibold cursor-pointer select-none text-right pr-6" onClick={() => toggleSort('createdAt')}>
                    Date {sortKey === 'createdAt' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {sortedRecent.map(req => (
                  <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-bold text-navy-deep">{req.memberName}</td>
                    <td className="p-4 capitalize font-semibold">{req.type}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        req.priority === 'emergency' 
                          ? 'bg-red-50 text-red-700 border-red-100' 
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}>
                        {req.priority.toUpperCase()}
                      </span>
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
                    <td className="p-4 text-right pr-6 text-slate-400 font-semibold">
                      {req.createdAt ? format(req.createdAt.toDate(), 'MMM dd, HH:mm') : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
 
        {/* Live Emergency Alerts */}
        <div className="bg-white rounded-3xl shadow-sm border border-red-500/20 overflow-hidden h-fit">
          <div className="p-4 bg-red-600 text-white flex items-center justify-between">
            <h2 className="text-base font-black flex items-center gap-2">
              <FaBell className="animate-pulse text-white" /> Live Emergencies
            </h2>
            <span className="bg-white text-red-600 px-2.5 py-0.5 rounded-full text-xs font-black shadow-sm">
              {emergencies.length}
            </span>
          </div>
          <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
            {emergencies.length === 0 ? (
              <p className="text-slate-400 text-center py-8 text-xs font-semibold">No active emergencies. Great!</p>
            ) : (
              emergencies.map(em => (
                <div key={em.id} className="border-l-4 border-red-500 bg-red-50/30 p-4 rounded-r-2xl shadow-sm border-t border-r border-b border-slate-100">
                  <div className="flex justify-between items-start mb-1">
                    <p className="font-bold text-navy-deep text-sm">{em.memberName}</p>
                    <p className="text-[10px] text-red-600 font-bold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                       {em.createdAt ? format(em.createdAt.toDate(), 'HH:mm') : ''}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 font-medium line-clamp-2 mb-2">{em.description}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status: <span className="text-red-500">{em.status}</span></p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
