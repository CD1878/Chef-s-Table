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

  const embedSnippetText = '<script src="http://localhost:3000/w.js" data-client="flos-deli" async></script>';

  return (
    <div style={{ background: '#E8EAF1', color: '#1E2247', minHeight: '100vh', padding: '24px 16px', fontFamily: 'Poppins, system-ui, sans-serif', maxWidth: '440px', margin: '0 auto' }}>
      
      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: '#1E2247', color: '#FFFFFF', padding: '16px 20px', borderRadius: '12px', borderBottom: '2px solid #C8A24B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '32px', width: 'auto' }} />
          <div>
            <h1 style={{ fontSize: '17px', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
              Onboarding in 10 Min
            </h1>
            <p style={{ fontSize: '11px', color: '#C8A24B', marginTop: '2px' }}>Stap {step} van 5 • Gesprek & Vision</p>
          </div>
        </div>
        <Link
          href="/manager"
          style={{ background: 'transparent', border: '1px solid #C8A24B', color: '#C8A24B', borderRadius: '6px', padding: '6px 12px', fontSize: '11px', fontWeight: 700, textDecoration: 'none', minHeight: '44px', display: 'flex', alignItems: 'center' }}
        >
          Manager →
        </Link>
      </header>

      {/* STEP 1: WEBSITE CRAWL */}
      {step === 1 && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '20px' }}>
          <span style={{ fontSize: '10px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>STAP 1 • WEBSITE INLEZEN</span>
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '8px 0 12px 0' }}>Vul de website van de zaak in</h2>
          <p style={{ fontSize: '13px', color: '#555555', marginBottom: '16px' }}>Chef's Table Host leest automatisch de naam, keuken en adresgegevens uit.</p>

          <input
            type="url"
            value={websiteUrl}
            onChange={e => setWebsiteUrl(e.target.value)}
            style={{ width: '100%', background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '12px 14px', fontSize: '14px', marginBottom: '16px', outline: 'none' }}
          />

          {scrapedData && (
            <div style={{ fontSize: '12px', color: '#10b981', marginBottom: '12px' }}>
              ✓ Uitgelezen: {scrapedData.name} ({scrapedData.cuisine})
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

      {/* STEP 2: PLATTEGROND UIT FOTO (VISION) */}
      {step === 2 && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '20px' }}>
          <span style={{ fontSize: '10px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>STAP 2 • PLATTEGROND VISION</span>
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '8px 0 12px 0' }}>Scan de plattegrond uit een foto</h2>
          <p style={{ fontSize: '13px', color: '#555555', marginBottom: '16px' }}>Upload een schets of foto van de zaal. Vision herkent automatisch de tafels en zones.</p>

          <div style={{ background: '#F8F9FA', border: '1px dashed #C8A24B', borderRadius: '8px', padding: '16px', textAlign: 'center', marginBottom: '16px' }}>
            <img src="/demo-floorplan.png" alt="Demo Plattegrond" style={{ maxWidth: '100%', height: 'auto', borderRadius: '6px', marginBottom: '10px' }} />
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

      {/* STEP 3: ZITTINGSDUUR & PACING IN 1 VRAAG */}
      {step === 3 && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '20px' }}>
          <span style={{ fontSize: '10px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>STAP 3 • ZITTINGSDUUR & PACING</span>
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '8px 0 12px 0' }}>Pacing in één vraag</h2>
          <p style={{ fontSize: '13px', color: '#555555', marginBottom: '16px' }}>Hoe lang mag een tafel bezet blijven en hoeveel gasten mogen er maximaal per kwartier binnenkomen?</p>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#1E2247', display: 'block', marginBottom: '6px' }}>Gemiddelde Zittingsduur (minuten):</label>
            <select
              value={seatingDuration}
              onChange={e => setSeatingDuration(parseInt(e.target.value, 10))}
              style={{ width: '100%', background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '12px', fontSize: '14px', outline: 'none' }}
            >
              <option value={60}>60 minuten (Korte lunch)</option>
              <option value={90}>90 minuten (Standaard bistro)</option>
              <option value={120}>120 minuten (Uitgebreid diner)</option>
            </select>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#1E2247', display: 'block', marginBottom: '6px' }}>Max Gasten Per Kwartier (Pacing):</label>
            <input
              type="number"
              value={pacingLimit}
              onChange={e => setPacingLimit(parseInt(e.target.value, 10))}
              style={{ width: '100%', background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '12px', fontSize: '14px', outline: 'none' }}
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
        <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '20px' }}>
          <span style={{ fontSize: '10px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase' }}>STAP 4 • GROEPSGRENS</span>
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '8px 0 12px 0' }}>Maximale groepsgrootte online</h2>
          <p style={{ fontSize: '13px', color: '#555555', marginBottom: '16px' }}>Groepen boven deze grens moeten eerst een aanvraag doen.</p>

          <div style={{ marginBottom: '20px' }}>
            <input
              type="number"
              value={maxGroupSize}
              onChange={e => setMaxGroupSize(parseInt(e.target.value, 10))}
              style={{ width: '100%', background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '12px', fontSize: '14px', outline: 'none' }}
            />
            <div style={{ fontSize: '11px', color: '#555555', marginTop: '4px' }}>Standaard ingesteld op max 8 personen per boeking.</div>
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
      {step === 5 && completed && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '20px' }}>
          <span style={{ fontSize: '10px', fontWeight: 700, color: '#10b981', letterSpacing: '0.12em', textTransform: 'uppercase' }}>ONBOARDING VOLTOOID</span>
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '8px 0 12px 0' }}>Gefeliciteerd! Flo's Deli is ingesteld</h2>
          <p style={{ fontSize: '13px', color: '#555555', marginBottom: '16px' }}>Plak onderstaande embed-code op de website van de klant om de widget direct te activeren:</p>

          <div style={{ background: '#1E2247', color: '#C8A24B', padding: '14px', borderRadius: '8px', fontSize: '12px', fontFamily: 'monospace', wordBreak: 'break-all', marginBottom: '16px' }}>
            {embedSnippetText}
          </div>

          <button
            onClick={() => { alert('Embed code gekopieerd naar klembord!'); }}
            style={{ width: '100%', background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '8px', padding: '14px', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', cursor: 'pointer', minHeight: '48px', marginBottom: '10px' }}
          >
            Kopieer Embed Code
          </button>

          <Link
            href="/manager"
            style={{ display: 'block', textAlign: 'center', background: '#F8F9FA', color: '#1E2247', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '12px', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}
          >
            Naar Manager Dashboard →
          </Link>
        </div>
      )}

    </div>
  );
}
