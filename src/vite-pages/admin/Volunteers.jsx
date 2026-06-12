import React, { useEffect, useState } from 'react';
import app, { db } from '../../firebase/firebase';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import {
  collection,
  query,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import toast from 'react-hot-toast';
import { FaTrash, FaCheckCircle, FaTimesCircle, FaStar, FaPlus } from 'react-icons/fa';
import LoadingSpinner from '../../components/LoadingSpinner';

const emptyForm = {
  name: '',
  email: '',
  area: '',
  phone: '',
  password: '',
};

export default function Volunteers() {
  const [volunteers, setVolunteers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newVol, setNewVol] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'volunteers'));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        setVolunteers(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        setListLoading(false);
      },
      () => setListLoading(false)
    );
    return () => unsub();
  }, []);

  const toggleAvailability = async (id, currentStatus) => {
    try {
      await updateDoc(doc(db, 'volunteers', id), { isAvailable: !currentStatus });
      toast.success('Availability updated');
    } catch {
      toast.error('Failed to update');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this volunteer from Sahayam? Their login will remain in Firebase Auth until deleted in Console.')) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'volunteers', id));
      await deleteDoc(doc(db, 'users', id));
      toast.success('Volunteer removed');
    } catch {
      toast.error('Failed to remove');
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newVol.password || newVol.password.trim().length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }
    setLoading(true);
    try {
      // Initialize secondary app using primary app's configuration
      // so we can create the auth user without signing out the current admin
      const secondaryApp = initializeApp(app.options, 'secondary');
      const secondaryAuth = getAuth(secondaryApp);
      
      const userCredential = await createUserWithEmailAndPassword(
        secondaryAuth,
        newVol.email.trim(),
        newVol.password.trim()
      );
      
      const uid = userCredential.user.uid;
      await deleteApp(secondaryApp);

      await setDoc(doc(db, 'users', uid), {
        uid,
        name: newVol.name.trim(),
        email: newVol.email.trim(),
        phone: newVol.phone.trim(),
        role: 'volunteer',
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'volunteers', uid), {
        uid,
        name: newVol.name.trim(),
        area: newVol.area.trim(),
        isAvailable: true,
        rating: 5.0,
        totalRatings: 0,
        activeTaskId: null,
      });

      toast.success('Volunteer created successfully!');
      setShowModal(false);
      setNewVol(emptyForm);
    } catch (error) {
      console.error(error);
      toast.error(error?.message || 'Failed to add volunteer');
    }
    setLoading(false);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-black text-navy-deep tracking-tight">Volunteers</h1>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all duration-200 shadow-md hover:shadow-blue-500/20 active:scale-95 text-sm cursor-pointer"
        >
          <FaPlus /> Add Volunteer
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        {listLoading ? (
          <LoadingSpinner label="Loading volunteers..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 text-slate-400 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                  <th className="p-4 font-semibold">Name</th>
                  <th className="p-4 font-semibold">Area</th>
                  <th className="p-4 font-semibold">Rating</th>
                  <th className="p-4 font-semibold">Status</th>
                  <th className="p-4 font-semibold text-center">Active Task</th>
                  <th className="p-4 font-semibold text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {volunteers.map((vol) => (
                  <tr key={vol.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-bold text-navy-deep">{vol.name || 'Unnamed'}</td>
                    <td className="p-4 text-slate-600 font-semibold">{vol.area || 'N/A'}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1 font-bold text-slate-700">
                        {(vol.rating || 0).toFixed(1)} <FaStar className="text-amber-500" />
                      </div>
                    </td>
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => toggleAvailability(vol.id, vol.isAvailable)}
                        className={`flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold border transition duration-200 ${
                          vol.isAvailable
                            ? 'bg-green-50 text-green-700 border-green-100'
                            : 'bg-red-50 text-red-700 border-red-100'
                        }`}
                      >
                        {vol.isAvailable ? (
                          <>
                            <FaCheckCircle /> Available
                          </>
                        ) : (
                          <>
                            <FaTimesCircle /> Offline
                          </>
                        )}
                      </button>
                    </td>
                    <td className="p-4 text-center">
                      {vol.activeTaskId ? (
                        <span className="bg-amber-50 text-amber-700 border border-amber-100 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                          Assigned
                        </span>
                      ) : (
                        <span className="text-slate-400 font-semibold">None</span>
                      )}
                    </td>
                    <td className="p-4 text-right pr-6">
                      <button
                        type="button"
                        onClick={() => handleDelete(vol.id)}
                        className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition"
                        title="Remove Volunteer"
                      >
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                ))}
                {volunteers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-semibold">
                      No volunteers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-navy-deep/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto border border-slate-100 shadow-2xl space-y-4">
            <div>
              <h2 className="text-xl font-black text-navy-deep">Add New Volunteer</h2>
              <p className="text-xs font-semibold text-slate-400 mt-1">
                Add a new volunteer profile to the Sahayam network.
              </p>
            </div>
            
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Name</label>
                <input
                  required
                  type="text"
                  value={newVol.name}
                  onChange={(e) => setNewVol({ ...newVol, name: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 bg-slate-50/40 rounded-xl text-slate-800 outline-none transition text-sm font-medium"
                  placeholder="Enter name"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email</label>
                <input
                  required
                  type="email"
                  value={newVol.email}
                  onChange={(e) => setNewVol({ ...newVol, email: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 bg-slate-50/40 rounded-xl text-slate-800 outline-none transition text-sm font-medium"
                  placeholder="volunteer@sahayam.com"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phone</label>
                <input
                  required
                  type="tel"
                  value={newVol.phone}
                  onChange={(e) => setNewVol({ ...newVol, phone: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 bg-slate-50/40 rounded-xl text-slate-800 outline-none transition text-sm font-medium"
                  placeholder="e.g. +919876543210"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Area</label>
                <input
                  required
                  type="text"
                  value={newVol.area}
                  onChange={(e) => setNewVol({ ...newVol, area: e.target.value })}
                  placeholder="e.g. Downtown"
                  className="w-full px-4 py-3 border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 bg-slate-50/40 rounded-xl text-slate-800 outline-none transition text-sm font-medium"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Password</label>
                <input
                  required
                  type="password"
                  value={newVol.password || ''}
                  onChange={(e) => setNewVol({ ...newVol, password: e.target.value })}
                  placeholder="Enter password"
                  className="w-full px-4 py-3 border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10 bg-slate-50/40 rounded-xl text-slate-800 outline-none transition text-sm font-medium"
                />
              </div>
              
              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 border border-slate-200 text-slate-500 rounded-xl font-bold hover:bg-slate-50 transition-all text-sm active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 bg-primary text-white rounded-xl font-bold hover:bg-blue-700 transition-all text-sm active:scale-95 disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
