import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'THE HOST — Reserveringssysteem 2.0',
  description: 'AI-gestuurd reserveringssysteem voor high-end horeca',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", background: '#121215', color: '#F5F2EC' }}>
        {children}
      </body>
    </html>
  );
}
