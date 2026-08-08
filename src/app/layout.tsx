import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'THE HOST — Reserveringssysteem 2.0',
  description: 'AI-gestuurd reserveringssysteem met deterministische engine',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nl">
      <body style={{ margin: 0, fontFamily: 'system-ui, -apple-system, sans-serif', background: '#09090b', color: '#f4f4f5' }}>
        {children}
      </body>
    </html>
  );
}
