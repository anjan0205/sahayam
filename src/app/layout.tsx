import React from 'react';
import { Providers } from './providers';
import './globals.css';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sahayam - Community Help Portal',
  description: 'Official community help and citizen assistance network.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-800 antialiased">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
