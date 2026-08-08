import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'THE HOST — Reserveringssysteem 2.0 | Chef Digital',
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
        <link href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap" rel="stylesheet" />
      </head>
      <body style={{ margin: 0, fontFamily: "'Poppins', system-ui, sans-serif", background: '#E8EAF1', color: '#1E2247' }}>
        {children}
      </body>
    </html>
  );
}
