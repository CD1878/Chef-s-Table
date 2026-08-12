'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function MorningBriefingPage() {
  const [proposalAccepted, setProposalAccepted] = useState(false);
  const [proposalRejected, setProposalRejected] = useState(false);

  return (
    <div style={{ background: '#E8EAF1', color: '#1E2247', minHeight: '100vh', padding: '20px 24px', fontFamily: "'Poppins', system-ui, sans-serif", width: '100%', boxSizing: 'border-box' }}>
      <div style={{ width: '100%', maxWidth: '1360px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Executive Top Header & Navigation Bar */}
        <header style={{ background: '#1E2247', color: '#FFFFFF', padding: '14px 20px', borderRadius: '14px', borderBottom: '3px solid #C8A24B', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', boxShadow: '0 6px 20px rgba(30, 34, 71, 0.12)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '32px', width: 'auto' }} />
            <div>
              <h1 style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', margin: 0, letterSpacing: '-0.01em' }}>
                Ochtendbriefing • Flo's Deli
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                <span style={{ fontSize: '11px', color: '#C8A24B', fontWeight: 600 }}>Dinsdag 11 augustus 2026 • 09:00 uur</span>
                <span style={{ fontSize: '10px', background: 'rgba(16, 185, 129, 0.2)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '12px', padding: '1px 8px', fontWeight: 700 }}>● ONLINE</span>
              </div>
            </div>
          </div>

          {/* Compact Global Navigation Tabs */}
          <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
            <Link href="/manager" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              📋 Vandaag
            </Link>
            <Link href="/manager/host-chat" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              🤖 Host Chat
            </Link>
            <Link href="/manager/briefing" style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              📄 Briefing
            </Link>
            <Link href="/manager/onboarding" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              ⚙️ Onboarding
            </Link>
            <Link href="/manager/self-check" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              🩺 Self-Check
            </Link>
          </nav>

          <Link
            href="/manager"
            style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '6px', padding: '8px 14px', fontSize: '11px', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}
          >
            📋 Naar Tijdlijn →
          </Link>
        </header>

        {/* Executive Multi-Column Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '18px 20px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
            <div style={{ fontSize: '11px', color: '#555555', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Gasten Vandaag</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#1E2247', marginTop: '4px' }}>40</div>
            <div style={{ fontSize: '11px', color: '#555555', marginTop: '2px' }}>100% Volgeboekt</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '18px 20px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
            <div style={{ fontSize: '11px', color: '#555555', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Bezetting Avond</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#C8A24B', marginTop: '4px' }}>88%</div>
            <div style={{ fontSize: '11px', color: '#555555', marginTop: '2px' }}>Hoofdronde 18:00 - 20:30</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '18px 20px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
            <div style={{ fontSize: '11px', color: '#555555', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Aandachtspunten</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#3B82F6', marginTop: '4px' }}>2 VIPs</div>
            <div style={{ fontSize: '11px', color: '#555555', marginTop: '2px' }}>2 Allergielabels</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '18px 20px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
            <div style={{ fontSize: '11px', color: '#555555', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>No-Show Risico</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#10B981', marginTop: '4px' }}>1 Groep</div>
            <div style={{ fontSize: '11px', color: '#555555', marginTop: '2px' }}>SMS Herbevestiging klaar</div>
          </div>
        </div>

        {/* 2-Column Wide Main Body */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 420px) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
          
          {/* LEFT COLUMN: Actief Voorstel */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '14px', padding: '20px', boxShadow: '0 4px 14px rgba(30, 34, 71, 0.04)' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px', color: '#1E2247' }}>
              Actief Voorstel voor Vandaag (Max 1)
            </h2>

            {!proposalAccepted && !proposalRejected && (
              <div style={{ background: '#FFFFFF', border: '2px solid #C8A24B', borderRadius: '12px', padding: '18px', boxShadow: '0 4px 16px rgba(30, 34, 71, 0.08)' }}>
                <div style={{ background: '#FBF4E6', color: '#1E2247', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', padding: '4px 10px', borderRadius: '4px', display: 'inline-block', marginBottom: '10px' }}>
                  NO-SHOW PREVENTIE VOORSTEL
                </div>
                
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#1E2247', margin: '0 0 6px 0' }}>
                  Herbevestigingsverzoek voor Sanne Jansen (4 pers)
                </h3>
                <p style={{ fontSize: '13px', color: '#555555', lineHeight: 1.55, marginBottom: '16px' }}>
                  Sanne Jansen komt vanavond om 19:00 met 4 personen. Deze boeking is nog niet herbevestigd. Stuur nu een vriendelijke SMS om de tafel zeker te stellen.
                </p>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => setProposalAccepted(true)}
                    style={{ flex: 1, background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '12px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                  >
                    ✓ BEVESTIGEN
                  </button>
                  <button
                    onClick={() => setProposalRejected(true)}
                    style={{ flex: 1, background: 'transparent', border: '1px solid #E8EAF1', color: '#555555', borderRadius: '8px', padding: '12px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
                  >
                    ✕ AFWIJZEN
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

          {/* RIGHT COLUMN: Highlights & Particulars */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '14px', padding: '22px', boxShadow: '0 4px 14px rgba(30, 34, 71, 0.04)' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '14px' }}>
              AANDACHTSPUNTEN & AANWEZIGE VIP'S
            </div>
            <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '12px', color: '#1E2247' }}>
              <div style={{ padding: '14px 16px', background: '#F8F9FA', borderRadius: '10px', borderLeft: '4px solid #1E2247', border: '1px solid #E8EAF1' }}>
                <div style={{ fontWeight: 700, color: '#1E2247', fontSize: '15px' }}>Jan de Boer (18:00)</div>
                <div style={{ fontSize: '12px', color: '#555555', marginTop: '2px' }}>5e bezoek (VIP) • Notenallergie • Vraagt om raamtafel</div>
              </div>
              <div style={{ padding: '14px 16px', background: '#F8F9FA', borderRadius: '10px', borderLeft: '4px solid #C8A24B', border: '1px solid #E8EAF1' }}>
                <div style={{ fontWeight: 700, color: '#1E2247', fontSize: '15px' }}>Sanne Jansen (19:00)</div>
                <div style={{ fontSize: '12px', color: '#555555', marginTop: '2px' }}>3e bezoek (Vaste gast) • Glutenallergie • Viert verjaardag</div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
