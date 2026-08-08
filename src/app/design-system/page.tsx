import React from 'react';

export default function DesignSystemPage() {
  return (
    <div style={{ background: '#121215', color: '#F5F2EC', minHeight: '100vh', padding: '40px 24px', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", maxWidth: '720px', margin: '0 auto' }}>
      
      <header style={{ borderBottom: '1px solid rgba(245, 242, 236, 0.1)', paddingBottom: '24px', marginBottom: '32px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>THE HOST — DESIGN SYSTEM V1.0</span>
        <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '32px', fontWeight: 600, marginTop: '8px', color: '#F5F2EC' }}>
          High-End Hospitality Design Tokens
        </h1>
        <p style={{ fontSize: '15px', color: '#9A9893', lineHeight: 1.6, marginTop: '8px' }}>
          Vaste ontwerpbasis voor Fase 3 en Fase 4. Gericht op verfijning, rust, en vakmanschap.
        </p>
      </header>

      {/* Colors Section */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: 600, marginBottom: '16px', color: '#F5F2EC' }}>
          1. Kleurenpalet
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
          <div style={{ background: '#121215', border: '1px solid rgba(245, 242, 236, 0.15)', borderRadius: '8px', padding: '16px' }}>
            <div style={{ width: '100%', height: '40px', background: '#121215', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)' }}></div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '10px' }}>Warm Dark</div>
            <div style={{ fontSize: '12px', color: '#9A9893' }}>#121215</div>
          </div>
          <div style={{ background: '#1C1C21', border: '1px solid rgba(245, 242, 236, 0.15)', borderRadius: '8px', padding: '16px' }}>
            <div style={{ width: '100%', height: '40px', background: '#1C1C21', borderRadius: '4px' }}></div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '10px' }}>Card Dark</div>
            <div style={{ fontSize: '12px', color: '#9A9893' }}>#1C1C21</div>
          </div>
          <div style={{ background: '#1C1C21', border: '1px solid rgba(245, 242, 236, 0.15)', borderRadius: '8px', padding: '16px' }}>
            <div style={{ width: '100%', height: '40px', background: '#C8A24B', borderRadius: '4px' }}></div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '10px' }}>Warm Gold Accent</div>
            <div style={{ fontSize: '12px', color: '#9A9893' }}>#C8A24B</div>
          </div>
          <div style={{ background: '#1C1C21', border: '1px solid rgba(245, 242, 236, 0.15)', borderRadius: '8px', padding: '16px' }}>
            <div style={{ width: '100%', height: '40px', background: '#F5F2EC', borderRadius: '4px' }}></div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '10px' }}>Warm Cream Text</div>
            <div style={{ fontSize: '12px', color: '#9A9893' }}>#F5F2EC</div>
          </div>
        </div>
      </section>

      {/* Typography Section */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: 600, marginBottom: '16px', color: '#F5F2EC' }}>
          2. Typografie & Hiërarchie
        </h2>
        <div style={{ background: '#1C1C21', border: '1px solid rgba(245, 242, 236, 0.08)', borderRadius: '10px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <div style={{ fontSize: '11px', color: '#9A9893', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Display Heading (Playfair Display)</div>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '24px', fontWeight: 600, marginTop: '4px' }}>Flo's Deli • Vandaag</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#9A9893', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Body & UI Text (Plus Jakarta Sans)</div>
            <div style={{ fontSize: '14px', lineHeight: 1.5, marginTop: '4px', color: '#F5F2EC' }}>
              Je reservering staat vast op zaterdag 8 augustus om 20:00 uur.
            </div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#9A9893', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Typografisch Label Badge (No Emoji)</div>
            <div style={{ display: 'inline-block', marginTop: '6px', background: '#121215', color: '#C8A24B', border: '1px solid rgba(200, 162, 75, 0.4)', fontSize: '10px', fontWeight: 700, padding: '4px 10px', borderRadius: '20px', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              VOLGENDE AANKOMST
            </div>
          </div>
        </div>
      </section>

      {/* Components Preview Section */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '22px', fontWeight: 600, marginBottom: '16px', color: '#F5F2EC' }}>
          3. Button & Status Stijlen
        </h2>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button style={{ background: '#C8A24B', color: '#121215', border: 'none', borderRadius: '6px', padding: '12px 20px', fontSize: '13px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}>
            Primaire Actie Knop
          </button>
          <button style={{ background: 'transparent', border: '1px solid rgba(245, 242, 236, 0.15)', color: '#F5F2EC', borderRadius: '6px', padding: '12px 20px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', minHeight: '48px' }}>
            Secundaire Knop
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
