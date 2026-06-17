import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { RequestProvider } from './context/RequestContext';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/ErrorBoundary';
import FcmBootstrap from './components/FcmBootstrap';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './vite-pages/Login';
import MemberHome from './vite-pages/member/Home';
import RaiseRequest from './vite-pages/member/RaiseRequest';
import TrackRequest from './vite-pages/member/TrackRequest';
import Profile from './vite-pages/member/Profile';
import VolunteerFeed from './vite-pages/volunteer/Feed';
import VolunteerActiveTask from './vite-pages/volunteer/ActiveTask';
import VolunteerHistory from './vite-pages/volunteer/History';
import AdminLayout from './vite-pages/admin/AdminLayout';
import AdminDashboard from './vite-pages/admin/Dashboard';
import AdminVolunteers from './vite-pages/admin/Volunteers';
import AdminRequests from './vite-pages/admin/Requests';
import AdminReports from './vite-pages/admin/Reports';

const HardRedirect = () => {
  React.useEffect(() => {
    window.location.href = '/';
  }, []);
  return null;
};

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <RequestProvider>
          <FcmBootstrap />
          <Router>
            <Toaster position="top-center" toastOptions={{ duration: 4000 }} />
            <Routes>
              <Route path="/login" element={<HardRedirect />} />

              <Route
                path="/member"
                element={
                  <ProtectedRoute allowedRoles={['member']}>
                    <MemberHome />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/member/request"
                element={
                  <ProtectedRoute allowedRoles={['member']}>
                    <RaiseRequest />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/member/track"
                element={
                  <ProtectedRoute allowedRoles={['member']}>
                    <TrackRequest />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/member/profile"
                element={
                  <ProtectedRoute allowedRoles={['member']}>
                    <Profile />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/volunteer"
                element={
                  <ProtectedRoute allowedRoles={['volunteer']}>
                    <VolunteerFeed />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/active"
                element={
                  <ProtectedRoute allowedRoles={['volunteer']}>
                    <VolunteerActiveTask />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/history"
                element={
                  <ProtectedRoute allowedRoles={['volunteer']}>
                    <VolunteerHistory />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="volunteers" element={<AdminVolunteers />} />
                <Route path="requests" element={<AdminRequests />} />
                <Route path="reports" element={<AdminReports />} />
              </Route>

              <Route path="/" element={<HardRedirect />} />
              <Route path="*" element={<HardRedirect />} />
            </Routes>
          </Router>
        </RequestProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
