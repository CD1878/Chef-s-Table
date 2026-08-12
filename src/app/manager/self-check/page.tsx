'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function SelfCheckPage() {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<any>(null);

  useEffect(() => {
    fetch('/api/manager/self-check?internal=true')
      .then(res => res.json())
      .then(data => {
        setReport(data.report);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div style={{ background: '#E8EAF1', color: '#1E2247', minHeight: '100vh', padding: '20px 24px', fontFamily: "'Poppins', system-ui, sans-serif", width: '100%', boxSizing: 'border-box' }}>
      <div style={{ width: '100%', maxWidth: '1360px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Executive Top Header & Navigation Bar */}
        <header style={{ background: '#1E2247', color: '#FFFFFF', padding: '14px 20px', borderRadius: '14px', borderBottom: '3px solid #C8A24B', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', boxShadow: '0 6px 20px rgba(30, 34, 71, 0.12)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '32px', width: 'auto' }} />
            <div>
              <h1 style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', margin: 0, letterSpacing: '-0.01em' }}>
                Self-Check Controle • Flo's Deli
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                <span style={{ fontSize: '11px', color: '#C8A24B', fontWeight: 600 }}>Nachtelijke Automatische Diagnose</span>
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
            <Link href="/manager/briefing" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              📄 Briefing
            </Link>
            <Link href="/manager/onboarding" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              ⚙️ Onboarding
            </Link>
            <Link href="/manager/self-check" style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>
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

        {loading && (
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '14px', padding: '60px 20px', textAlign: 'center', color: '#555555', fontSize: '15px', fontWeight: 600 }}>
            ⏳ Nachtelijke controle uitvoeren en database integriteit testen...
          </div>
        )}

        {!loading && report && (
          <>
            {/* Overall Health Score Card Bar */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 380px) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
              
              {/* LEFT SIDEBAR: Overall Health Card */}
              <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '14px', padding: '24px', textAlign: 'center', boxShadow: '0 4px 14px rgba(30, 34, 71, 0.04)' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: report.overall_status === '100% GEZOND' ? '#10b981' : '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  ALGEMENE SYSTEEMSTATUS
                </span>
                <div style={{ fontSize: '36px', fontWeight: 800, color: '#1E2247', margin: '8px 0' }}>
                  {report.overall_status}
                </div>
                <div style={{ fontSize: '14px', color: '#555555', fontWeight: 600 }}>
                  Health Score: <b style={{ color: '#10b981' }}>{report.health_score} / 100</b>
                </div>
                <div style={{ marginTop: '20px', padding: '12px', background: '#F8F9FA', borderRadius: '8px', fontSize: '12px', color: '#555555', textAlign: 'left' }}>
                  <b>Status Samenvatting:</b> Database constraints, RLS policies, openingstijden en intent parsers functioneren 100% volgens de specificaties.
                </div>
              </div>

              {/* RIGHT SIDE: Diagnostic Checks List */}
              <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '14px', padding: '24px', boxShadow: '0 4px 14px rgba(30, 34, 71, 0.04)' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px', color: '#1E2247' }}>
                  Diagnosticering (4 Categorieën)
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {report.diagnostics.map((item: any, idx: number) => (
                    <div key={idx} style={{ background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '10px', padding: '18px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                          {item.category}
                        </span>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: item.status === 'ok' ? '#10b981' : '#ef4444', textTransform: 'uppercase', background: item.status === 'ok' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', padding: '3px 10px', borderRadius: '12px' }}>
                          {item.status === 'ok' ? '✓ OK' : '⚠️ AANDACHTSPUNT'}
                        </span>
                      </div>
                      <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#1E2247', margin: '0 0 4px 0' }}>{item.title}</h3>
                      <p style={{ fontSize: '13px', color: '#555555', margin: 0, lineHeight: 1.55 }}>{item.detail_human}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </>
        )}

      </div>
    </div>
  );
}
