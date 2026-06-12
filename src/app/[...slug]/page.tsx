import ClientApp from './ClientApp';

export function generateStaticParams() {
  return [
    { slug: ['admin'] },
    { slug: ['volunteer'] },
    { slug: ['member'] },
    { slug: ['login'] },
  ];
}

export default function CatchAllPage() {
  return <ClientApp />;
}
