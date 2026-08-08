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
    <div style={{ background: '#E8EAF1', color: '#1E2247', minHeight: '100vh', padding: '24px 16px', fontFamily: "'Poppins', system-ui, sans-serif", maxWidth: '440px', margin: '0 auto' }}>
      
      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: '#1E2247', color: '#FFFFFF', padding: '16px 20px', borderRadius: '12px', borderBottom: '2px solid #C8A24B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '32px', width: 'auto' }} />
          <div>
            <h1 style={{ fontSize: '17px', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
              Self-Check Controle
            </h1>
            <p style={{ fontSize: '11px', color: '#C8A24B', marginTop: '2px' }}>Nachtelijke Diagnose</p>
          </div>
        </div>
        <Link
          href="/manager"
          style={{ background: 'transparent', border: '1px solid #C8A24B', color: '#C8A24B', borderRadius: '6px', padding: '6px 12px', fontSize: '11px', fontWeight: 700, textDecoration: 'none', minHeight: '44px', display: 'flex', alignItems: 'center' }}
        >
          Manager →
        </Link>
      </header>

      {loading && (
        <div style={{ padding: '40px 0', textAlign: 'center', color: '#555555' }}>
          Nachtelijke controle uitvoeren...
        </div>
      )}

      {!loading && report && (
        <>
          {/* Overall Health Score Card */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '20px', textAlign: 'center', marginBottom: '24px' }}>
            <span style={{ fontSize: '10px', fontWeight: 700, color: report.overall_status === '100% GEZOND' ? '#10b981' : '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              SYSTEEM STATUS
            </span>
            <div style={{ fontSize: '32px', fontWeight: 700, color: '#1E2247', margin: '4px 0' }}>
              {report.overall_status}
            </div>
            <div style={{ fontSize: '13px', color: '#555555' }}>
              Health Score: <b>{report.health_score} / 100</b>
            </div>
          </div>

          {/* Diagnostic Checks List */}
          <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px', color: '#1E2247' }}>
            Diagnosticering (4 Categorieën)
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {report.diagnostics.map((item: any, idx: number) => (
              <div key={idx} style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '10px', padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    {item.category}
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: item.status === 'ok' ? '#10b981' : '#ef4444', textTransform: 'uppercase' }}>
                    {item.status === 'ok' ? '✓ OK' : '⚠️ AANDACHTSPUNT'}
                  </span>
                </div>
                <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#1E2247', margin: '0 0 4px 0' }}>{item.title}</h3>
                <p style={{ fontSize: '12px', color: '#555555', margin: 0, lineHeight: 1.5 }}>{item.detail_human}</p>
              </div>
            ))}
          </div>
        </>
      )}

    </div>
  );
}
