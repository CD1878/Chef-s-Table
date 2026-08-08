'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function MorningBriefingPage() {
  const [proposalAccepted, setProposalAccepted] = useState(false);
  const [proposalRejected, setProposalRejected] = useState(false);

  return (
    <div style={{ background: '#E8EAF1', color: '#1E2247', minHeight: '100vh', padding: '24px 16px', fontFamily: "'Poppins', system-ui, sans-serif", maxWidth: '440px', margin: '0 auto' }}>
      
      {/* Header - Chef Digital Brand */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: '#1E2247', color: '#FFFFFF', padding: '16px 20px', borderRadius: '12px', borderBottom: '2px solid #C8A24B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '32px', width: 'auto' }} />
          <div>
            <h1 style={{ fontSize: '17px', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
              Ochtendbriefing
            </h1>
            <p style={{ fontSize: '11px', color: '#C8A24B', marginTop: '2px' }}>Zaterdag 8 augustus 2026 • 09:00 uur</p>
          </div>
        </div>
        <Link
          href="/manager"
          style={{ background: 'transparent', border: '1px solid #C8A24B', color: '#C8A24B', borderRadius: '6px', padding: '6px 12px', fontSize: '11px', fontWeight: 700, textDecoration: 'none', minHeight: '44px', display: 'flex', alignItems: 'center' }}
        >
          Tijdlijn →
        </Link>
      </header>

      {/* Briefing Key Metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '26px', fontWeight: 700, color: '#1E2247' }}>8</div>
          <div style={{ fontSize: '11px', color: '#555555', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginTop: '4px' }}>Gasten Vandaag</div>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '26px', fontWeight: 700, color: '#C8A24B' }}>88%</div>
          <div style={{ fontSize: '11px', color: '#555555', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginTop: '4px' }}>Bezetting Avond</div>
        </div>
      </div>

      {/* Highlights & Particulars */}
      <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '10px', padding: '20px', marginBottom: '24px' }}>
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '8px' }}>
          AANDACHTSPUNTEN & AANWEZIGE VIP'S
        </div>
        <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '10px', color: '#1E2247' }}>
          <div style={{ padding: '8px 12px', background: '#F8F9FA', borderRadius: '6px', borderLeft: '3px solid #1E2247' }}>
            <span style={{ fontWeight: 700 }}>Jan de Boer (18:00):</span> 5e bezoek (VIP),Notenallergie, vraagt om raamtafel.
          </div>
          <div style={{ padding: '8px 12px', background: '#F8F9FA', borderRadius: '6px', borderLeft: '3px solid #1E2247' }}>
            <span style={{ fontWeight: 700 }}>Sanne Jansen (19:00):</span> 3e bezoek (Vaste gast), Glutenallergie, viert verjaardag.
          </div>
        </div>
      </div>

      {/* MAXIMAAL EEN ACTIEVE VOORSTEL-KAART (Chapter 8 Rule) */}
      <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px', color: '#1E2247' }}>
        Actief Voorstel voor Vandaag (Max 1)
      </h2>

      {!proposalAccepted && !proposalRejected && (
        <div style={{ background: '#FFFFFF', border: '2px solid #C8A24B', borderRadius: '12px', padding: '20px', boxShadow: '0 4px 16px rgba(30, 34, 71, 0.08)' }}>
          <div style={{ background: '#FBF4E6', color: '#1E2247', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', padding: '4px 10px', borderRadius: '4px', display: 'inline-block', marginBottom: '10px' }}>
            NO-SHOW PREVENTIE VOORSTEL
          </div>
          
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#1E2247', margin: '0 0 6px 0' }}>
            Herbevestigingsverzoek voor Sanne Jansen (4 pers)
          </h3>
          <p style={{ fontSize: '13px', color: '#555555', lineHeight: 1.5, marginBottom: '16px' }}>
            Sanne Jansen komt vanavond om 19:00 met 4 personen. Deze boeking is nog niet herbevestigd. Stuur nu een vriendelijke SMS om de tafel zeker te stellen.
          </p>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => setProposalAccepted(true)}
              style={{ flex: 1, background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '6px', padding: '12px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
            >
              BEVESTIGEN
            </button>
            <button
              onClick={() => setProposalRejected(true)}
              style={{ flex: 1, background: 'transparent', border: '1px solid #E8EAF1', color: '#555555', borderRadius: '6px', padding: '12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
            >
              AFWIJZEN
            </button>
          </div>
        </div>
      )}

      {proposalAccepted && (
        <div style={{ background: '#F8F9FA', border: '1px solid #10b981', borderRadius: '10px', padding: '16px', color: '#10b981', fontSize: '13px', fontWeight: 600 }}>
          ✓ Voorstel geaccepteerd: Herbevestigings-SMS verstuurd naar Sanne Jansen.
        </div>
      )}

      {proposalRejected && (
        <div style={{ background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '10px', padding: '16px', color: '#555555', fontSize: '13px' }}>
          Voorstel afgewezen. Geen verdere actie ondernomen.
        </div>
      )}

    </div>
  );
}
