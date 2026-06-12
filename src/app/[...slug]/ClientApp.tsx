'use client';

import dynamic from 'next/dynamic';

const AppSPA = dynamic(() => import('../../App'), {
  ssr: false,
});

export default function ClientApp() {
  return <AppSPA />;
}
