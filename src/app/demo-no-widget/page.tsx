export default function DemoNoWidgetPage() {
  return (
    <div style={{ background: '#09090b', color: '#f4f4f5', minHeight: '100vh', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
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

      <section style={{ maxWidth: '1000px', margin: '0 auto', padding: '4rem 2rem 2rem 2rem', textAlign: 'center' }}>
        <span style={{ background: 'rgba(217, 119, 6, 0.15)', color: '#f59e0b', padding: '6px 16px', borderRadius: '9999px', fontSize: '13px', fontWeight: 600, border: '1px solid rgba(217, 119, 6, 0.3)' }}>
          Flo's Deli (Zonder Widget Benchmark)
        </span>
        <h1 style={{ fontSize: '3rem', fontWeight: 800, marginTop: '1.5rem', marginBottom: '1rem', color: '#ffffff', lineHeight: '1.1' }}>
          Ambachtelijke Sandwiches & Diner in de Jordaan
        </h1>
        <p style={{ fontSize: '1.2rem', color: '#a1a1aa', maxWidth: '650px', margin: '0 auto 2rem auto', lineHeight: '1.6' }}>
          Gezellig tafelen op de Elandsgracht.
        </p>
      </section>
    </div>
  );
}
