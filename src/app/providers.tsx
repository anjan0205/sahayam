'use client';

import React from 'react';
// @ts-ignore
import { AuthProvider } from '../context/AuthContext';
// @ts-ignore
import { RequestProvider } from '../context/RequestContext';
import '../i18n';
import { Toaster } from 'react-hot-toast';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <RequestProvider>
        <Toaster position="top-center" toastOptions={{ duration: 4000 }} />
        {children}
      </RequestProvider>
    </AuthProvider>
  );
}
