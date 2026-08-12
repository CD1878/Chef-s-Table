'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function ConversationalOnboardingPage() {
  const [step, setStep] = useState(1);

  // Form State
  const [websiteUrl, setWebsiteUrl] = useState('https://flosdeli.nl');
  const [scrapedData, setScrapedData] = useState<any>(null);
  const [visionDetected, setVisionDetected] = useState(false);
  const [tablesDetectedCount, setTablesDetectedCount] = useState(0);
  const [seatingDuration, setSeatingDuration] = useState(90);
  const [pacingLimit, setPacingLimit] = useState(6);
  const [maxGroupSize, setMaxGroupSize] = useState(8);
  const [completed, setCompleted] = useState(false);

  const handleScrapeWebsite = () => {
    setScrapedData({
      name: "Flo's Deli",
      cuisine: 'Artisanal Deli & Bistro',
      address: 'Jorritstraat 42, Amsterdam',
    });
    setStep(2);
  };

  const handleScanFloorplan = () => {
    setVisionDetected(true);
    setTablesDetectedCount(6);
    setTimeout(() => setStep(3), 600);
  };

  const handleFinishOnboarding = () => {
    setCompleted(true);
  };

  const embedSnippetText = '<script src="https://chefs-table-app.vercel.app/w.js" data-client="flos-deli" async></script>';

  return (
    <div style={{ background: '#E8EAF1', color: '#1E2247', minHeight: '100vh', padding: '20px 24px', fontFamily: "'Poppins', system-ui, sans-serif", width: '100%', boxSizing: 'border-box' }}>
      <div style={{ width: '100%', maxWidth: '1360px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Executive Top Header & Navigation Bar */}
        <header style={{ background: '#1E2247', color: '#FFFFFF', padding: '14px 20px', borderRadius: '14px', borderBottom: '3px solid #C8A24B', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', boxShadow: '0 6px 20px rgba(30, 34, 71, 0.12)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '32px', width: 'auto' }} />
            <div>
              <h1 style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', margin: 0, letterSpacing: '-0.01em' }}>
                Onboarding in 10 Min • Flo's Deli
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                <span style={{ fontSize: '11px', color: '#C8A24B', fontWeight: 600 }}>Stap {step} van 5 • AI Vision & Configuratiewizard</span>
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
            <Link href="/manager/onboarding" style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>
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

        {/* Multi-Column Layout */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 380px) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
          
          {/* LEFT SIDEBAR: Steps Timeline Progress */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '14px', padding: '20px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1E2247', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '16px' }}>
              Onboarding Stappen
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { s: 1, title: '1. Website Inlezen', desc: 'Automatische scrapetool' },
                { s: 2, title: '2. Plattegrond Vision', desc: 'Foto & zone herkenning' },
                { s: 3, title: '3. Zittingsduur & Pacing', desc: 'Tijdsloten & limieten' },
                { s: 4, title: '4. Groepsgrens Online', desc: 'Max personen per boeking' },
                { s: 5, title: '5. Widget Embed Code', desc: 'Directe html snippet' }
              ].map(item => (
                <div
                  key={item.s}
                  onClick={() => setStep(item.s)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: step === item.s ? '#1E2247' : '#F8F9FA',
                    color: step === item.s ? '#FFFFFF' : '#1E2247',
                    border: step === item.s ? '1px solid #1E2247' : '1px solid #E8EAF1',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '13px', color: step === item.s ? '#C8A24B' : '#1E2247' }}>{item.title}</div>
                  <div style={{ fontSize: '11px', color: step === item.s ? '#A5A9C0' : '#555555', marginTop: '2px' }}>{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT SIDE: Active Step Form */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '14px', padding: '24px', boxShadow: '0 4px 14px rgba(30, 34, 71, 0.04)' }}>
            
            {/* STEP 1: WEBSITE CRAWL */}
            {step === 1 && (
              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>STAP 1 • WEBSITE INLEZEN</span>
                <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '8px 0 12px 0', color: '#1E2247' }}>Vul de website van de zaak in</h2>
                <p style={{ fontSize: '13px', color: '#555555', marginBottom: '20px' }}>Chef's Table Host leest automatisch de naam, keuken en adresgegevens uit.</p>

                <input
                  type="url"
                  value={websiteUrl}
                  onChange={e => setWebsiteUrl(e.target.value)}
                  style={{ width: '100%', background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '14px 16px', fontSize: '14px', marginBottom: '18px', outline: 'none' }}
                />

                {scrapedData && (
                  <div style={{ fontSize: '13px', color: '#10b981', marginBottom: '16px', fontWeight: 600 }}>
                    ✓ Uitgelezen: {scrapedData.name} ({scrapedData.cuisine}) — {scrapedData.address}
                  </div>
                )}

                <button
                  onClick={handleScrapeWebsite}
                  style={{ width: '100%', background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '14px', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', cursor: 'pointer', minHeight: '48px' }}
                >
                  Lees Website Uit →
                </button>
              </div>
            )}

            {/* STEP 2: PLATTEGROND VISION */}
            {step === 2 && (
              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>STAP 2 • PLATTEGROND VISION</span>
                <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '8px 0 12px 0', color: '#1E2247' }}>Scan de plattegrond uit een foto</h2>
                <p style={{ fontSize: '13px', color: '#555555', marginBottom: '20px' }}>Upload een schets of foto van de zaal. Vision herkent automatisch de tafels en zones.</p>

                <div style={{ background: '#F8F9FA', border: '1px dashed #C8A24B', borderRadius: '10px', padding: '20px', textAlign: 'center', marginBottom: '20px' }}>
                  <img src="/demo-floorplan.png" alt="Demo Plattegrond" style={{ maxWidth: '360px', height: 'auto', borderRadius: '8px', marginBottom: '12px' }} />
                  <div style={{ fontSize: '12px', color: '#555555' }}>Demofoto: Plattegrond Flo's Deli (Hoofdzaal & Terras)</div>
                </div>

                <button
                  onClick={handleScanFloorplan}
                  style={{ width: '100%', background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '14px', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', cursor: 'pointer', minHeight: '48px' }}
                >
                  {visionDetected ? `✓ ${tablesDetectedCount} Tafels Herkend! Naar Stap 3...` : 'Scan Foto Met Vision →'}
                </button>
              </div>
            )}

            {/* STEP 3: ZITTINGSDUUR & PACING */}
            {step === 3 && (
              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>STAP 3 • ZITTINGSDUUR & PACING</span>
                <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '8px 0 12px 0', color: '#1E2247' }}>Pacing in één vraag</h2>
                <p style={{ fontSize: '13px', color: '#555555', marginBottom: '20px' }}>Hoe lang mag een tafel bezet blijven en hoeveel gasten mogen er maximaal per kwartier binnenkomen?</p>

                <div style={{ marginBottom: '20px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#1E2247', display: 'block', marginBottom: '8px' }}>Gemiddelde Zittingsduur (minuten):</label>
                  <select
                    value={seatingDuration}
                    onChange={e => setSeatingDuration(parseInt(e.target.value, 10))}
                    style={{ width: '100%', background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '14px', fontSize: '14px', outline: 'none' }}
                  >
                    <option value={60}>60 minuten (Korte lunch)</option>
                    <option value={90}>90 minuten (Standaard bistro)</option>
                    <option value={120}>120 minuten (Uitgebreid diner)</option>
                  </select>
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#1E2247', display: 'block', marginBottom: '8px' }}>Max Gasten Per Kwartier (Pacing):</label>
                  <input
                    type="number"
                    value={pacingLimit}
                    onChange={e => setPacingLimit(parseInt(e.target.value, 10))}
                    style={{ width: '100%', background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '14px', fontSize: '14px', outline: 'none' }}
                  />
                </div>

                <button
                  onClick={() => setStep(4)}
                  style={{ width: '100%', background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '14px', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', cursor: 'pointer', minHeight: '48px' }}
                >
                  Volgende Stap →
                </button>
              </div>
            )}

            {/* STEP 4: GROEPSGRENS */}
            {step === 4 && (
              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>STAP 4 • GROEPSGRENS</span>
                <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '8px 0 12px 0', color: '#1E2247' }}>Maximale groepsgrootte online</h2>
                <p style={{ fontSize: '13px', color: '#555555', marginBottom: '20px' }}>Groepen boven deze grens moeten eerst een aanvraag doen.</p>

                <div style={{ marginBottom: '24px' }}>
                  <input
                    type="number"
                    value={maxGroupSize}
                    onChange={e => setMaxGroupSize(parseInt(e.target.value, 10))}
                    style={{ width: '100%', background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '14px', fontSize: '14px', outline: 'none' }}
                  />
                  <div style={{ fontSize: '12px', color: '#555555', marginTop: '6px' }}>Standaard ingesteld op max 8 personen per boeking.</div>
                </div>

                <button
                  onClick={() => { setStep(5); handleFinishOnboarding(); }}
                  style={{ width: '100%', background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '14px', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', cursor: 'pointer', minHeight: '48px' }}
                >
                  Genereer Widget Embed Code →
                </button>
              </div>
            )}

            {/* STEP 5: EMBED GENERATOR */}
            {step === 5 && (
              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, color: '#10b981', letterSpacing: '0.12em', textTransform: 'uppercase' }}>ONBOARDING VOLTOOID</span>
                <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '8px 0 12px 0', color: '#1E2247' }}>Gefeliciteerd! Flo's Deli is ingesteld</h2>
                <p style={{ fontSize: '13px', color: '#555555', marginBottom: '20px' }}>Plak onderstaande embed-code op de website van de klant om de widget direct te activeren:</p>

                <div style={{ background: '#1E2247', color: '#C8A24B', padding: '18px', borderRadius: '10px', fontSize: '13px', fontFamily: 'monospace', wordBreak: 'break-all', marginBottom: '20px' }}>
                  {embedSnippetText}
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <button
                    onClick={() => { alert('Embed code gekopieerd naar klembord!'); }}
                    style={{ flex: 1, background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '8px', padding: '14px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', cursor: 'pointer', minHeight: '48px' }}
                  >
                    Kopieer Embed Code
                  </button>

                  <Link
                    href="/manager"
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8F9FA', color: '#1E2247', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '14px', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}
                  >
                    Naar Dashboard →
                  </Link>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}
