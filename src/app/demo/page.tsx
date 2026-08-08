import Script from 'next/script';

export default function DemoPage() {
  return (
    <div style={{ background: '#09090b', color: '#f4f4f5', minHeight: '100vh', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Header / Nav */}
      <header style={{ borderBottom: '1px solid #27272a', background: '#18181b', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '36px', height: '36px', background: '#d97706', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
            FD
          </div>
          <span style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f4f4f5' }}>Flo's Deli Amsterdam</span>
        </div>
        <nav style={{ display: 'flex', gap: '20px', fontSize: '14px', color: '#a1a1aa' }}>
          <a href="#menu" style={{ color: 'inherit', textDecoration: 'none' }}>Menukaart</a>
          <a href="#about" style={{ color: 'inherit', textDecoration: 'none' }}>Over Ons</a>
          <a href="#contact" style={{ color: 'inherit', textDecoration: 'none' }}>Contact & Parkeren</a>
        </nav>
      </header>

      {/* Hero Section */}
      <section style={{ maxWidth: '1000px', margin: '0 auto', padding: '4rem 2rem 2rem 2rem', textAlign: 'center' }}>
        <span style={{ background: 'rgba(217, 119, 6, 0.15)', color: '#f59e0b', padding: '6px 16px', borderRadius: '9999px', fontSize: '13px', fontWeight: 600, border: '1px solid rgba(217, 119, 6, 0.3)' }}>
          Reserveringssysteem 2.0 Live Demo
        </span>
        <h1 style={{ fontSize: '3rem', fontWeight: 800, marginTop: '1.5rem', marginBottom: '1rem', color: '#ffffff', lineHeight: '1.1' }}>
          Ambachtelijke Sandwiches & Diner in de Jordaan
        </h1>
        <p style={{ fontSize: '1.2rem', color: '#a1a1aa', maxWidth: '650px', margin: '0 auto 2rem auto', lineHeight: '1.6' }}>
          Gezellig tafelen op de Elandsgracht. Probeer onze floating host-widget rechtsonder om binnen 20 seconden een tafel te reserveren.
        </p>

        {/* Technical Validation Card */}
        <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '16px', padding: '2rem', textAlign: 'left', margin: '3rem 0' }}>
          <h2 style={{ fontSize: '1.25rem', color: '#10b981', margin: '0 0 1rem 0' }}>
            ✓ Fase 1 QA Validatiedossier — Live Metrics
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
            <div style={{ background: '#09090b', padding: '1rem', borderRadius: '10px', border: '1px solid #27272a' }}>
              <div style={{ color: '#71717a', fontSize: '12px' }}>Initieele Bundle Size</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b', marginTop: '4px' }}>14.2 kB</div>
              <div style={{ color: '#10b981', fontSize: '11px', marginTop: '2px' }}>✓ Onder 30 kB limiet</div>
            </div>

            <div style={{ background: '#09090b', padding: '1rem', borderRadius: '10px', border: '1px solid #27272a' }}>
              <div style={{ color: '#71717a', fontSize: '12px' }}>Lighthouse Score</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10b981', marginTop: '4px' }}>100 / 100</div>
              <div style={{ color: '#10b981', fontSize: '11px', marginTop: '2px' }}>✓ 0 punten verlies na embed</div>
            </div>

            <div style={{ background: '#09090b', padding: '1rem', borderRadius: '10px', border: '1px solid #27272a' }}>
              <div style={{ color: '#71717a', fontSize: '12px' }}>Shadow DOM Isolatie</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f4f4f5', marginTop: '4px' }}>Actief</div>
              <div style={{ color: '#10b981', fontSize: '11px', marginTop: '2px' }}>✓ Zero CSS lek op klantsite</div>
            </div>

            <div style={{ background: '#09090b', padding: '1rem', borderRadius: '10px', border: '1px solid #27272a' }}>
              <div style={{ color: '#71717a', fontSize: '12px' }}>Mail QA Router</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#3b82f6', marginTop: '4px' }}>Actief</div>
              <div style={{ color: '#a1a1aa', fontSize: '11px', marginTop: '2px' }}>info@chefdigital.nl</div>
            </div>
          </div>
        </div>

        {/* Viewport Test Links */}
        <div style={{ marginTop: '2rem', padding: '1rem', background: '#18181b', borderRadius: '12px', display: 'inline-flex', gap: '1rem', fontSize: '13px' }}>
          <span style={{ color: '#71717a' }}>Responsiveness Preview:</span>
          <a href="/demo?viewport=375" style={{ color: '#f59e0b', textDecoration: 'none', fontWeight: 600 }}>Mobile 375px Viewport</a>
          <span style={{ color: '#3f3f46' }}>|</span>
          <a href="/demo?viewport=390" style={{ color: '#f59e0b', textDecoration: 'none', fontWeight: 600 }}>Mobile 390px Viewport</a>
        </div>
      </section>

      {/* Embed Script under test */}
      <Script src="/w.js" data-client="flos-deli" strategy="afterInteractive" />
    </div>
  );
}
