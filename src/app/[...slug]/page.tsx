import ClientApp from './ClientApp';

export function generateStaticParams() {
  return [
    { slug: ['login'] },
    { slug: ['member'] },
    { slug: ['member', 'request'] },
    { slug: ['member', 'track'] },
    { slug: ['member', 'profile'] },
    { slug: ['volunteer'] },
    { slug: ['volunteer', 'active'] },
    { slug: ['volunteer', 'history'] },
    { slug: ['admin'] },
    { slug: ['admin', 'volunteers'] },
    { slug: ['admin', 'requests'] },
    { slug: ['admin', 'reports'] },
  ];
}

export default function CatchAllPage() {
  return <ClientApp />;
}
