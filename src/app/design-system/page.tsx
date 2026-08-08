import React from 'react';

export default function DesignSystemPage() {
  return (
    <div style={{ background: '#E8EAF1', color: '#1E2247', minHeight: '100vh', padding: '40px 24px', fontFamily: "'Poppins', system-ui, sans-serif", maxWidth: '720px', margin: '0 auto' }}>
      
      <header style={{ borderBottom: '2px solid #1E2247', paddingBottom: '24px', marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>CHEF'S TABLE — DESIGN SYSTEM V2.0</span>
          <h1 style={{ fontSize: '28px', fontWeight: 700, marginTop: '8px', color: '#1E2247' }}>
            Chef Digital Huisstijl & Tokens
          </h1>
          <p style={{ fontSize: '14px', color: '#555555', lineHeight: 1.6, marginTop: '6px' }}>
            Vaste ontwerpbasis voor Fase 3 en Fase 4. Poppins typografie, Navy #1E2247 en Goud #C8A24B.
          </p>
        </div>
        <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '48px', width: 'auto' }} />
      </header>

      {/* Colors Section */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px', color: '#1E2247' }}>
          1. Kleurenpalet (Chef Digital Huisstijl)
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '16px' }}>
            <div style={{ width: '100%', height: '40px', background: '#1E2247', borderRadius: '4px' }}></div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '10px' }}>Navy</div>
            <div style={{ fontSize: '12px', color: '#555555' }}>#1E2247</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '16px' }}>
            <div style={{ width: '100%', height: '40px', background: '#E8EAF1', borderRadius: '4px', border: '1px solid #ccc' }}></div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '10px' }}>Licht Navy</div>
            <div style={{ fontSize: '12px', color: '#555555' }}>#E8EAF1</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '16px' }}>
            <div style={{ width: '100%', height: '40px', background: '#C8A24B', borderRadius: '4px' }}></div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '10px' }}>Goud Accent</div>
            <div style={{ fontSize: '12px', color: '#555555' }}>#C8A24B</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '16px' }}>
            <div style={{ width: '100%', height: '40px', background: '#FBF4E6', borderRadius: '4px', border: '1px solid #C8A24B' }}></div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '10px' }}>Licht Goud</div>
            <div style={{ fontSize: '12px', color: '#555555' }}>#FBF4E6</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '16px' }}>
            <div style={{ width: '100%', height: '40px', background: '#555555', borderRadius: '4px' }}></div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '10px' }}>Grijs</div>
            <div style={{ fontSize: '12px', color: '#555555' }}>#555555</div>
          </div>
        </div>
      </section>

      {/* Typography Section */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px', color: '#1E2247' }}>
          2. Typografie (Poppins)
        </h2>
        <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '10px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <div style={{ fontSize: '11px', color: '#555555', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Koptekst (Poppins Bold)</div>
            <div style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px', color: '#1E2247' }}>Flo's Deli • Vandaag</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#555555', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Broodtekst & UI (Poppins Regular/Medium)</div>
            <div style={{ fontSize: '14px', lineHeight: 1.5, marginTop: '4px', color: '#1E2247' }}>
              Je reservering staat vast voor zaterdag 8 augustus om 20:00 uur.
            </div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#555555', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Typografisch Label Badge (No Emoji)</div>
            <div style={{ display: 'inline-block', marginTop: '6px', background: '#FBF4E6', color: '#1E2247', border: '1px solid #C8A24B', fontSize: '10px', fontWeight: 700, padding: '4px 10px', borderRadius: '20px', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              VOLGENDE AANKOMST
            </div>
          </div>
        </div>
      </section>

      {/* Components Preview Section */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px', color: '#1E2247' }}>
          3. Buttons & Thema Standen
        </h2>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button style={{ background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '6px', padding: '12px 20px', fontSize: '13px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}>
            Primaire Knop (Navy)
          </button>
          <button style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '6px', padding: '12px 20px', fontSize: '13px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}>
            Accent Knop (Goud)
          </button>
          <div style={{ fontSize: '12px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }}></span>
            Aangekomen om 18:00
          </div>
        </div>
      </section>

    </div>
  );
}
