'use client';

import React, { useState } from 'react';
import Link from 'next/link';

interface HostMessageItem {
  id: string;
  sender: 'user' | 'host';
  text: string;
  timestamp: string;
  confirmation_card?: {
    id: string;
    tool_name: string;
    action_class: 'orange';
    summary_human: string;
    details: Record<string, string>;
    payload: any;
  };
  audit_entry?: {
    id: string;
    description_human: string;
    timestamp: string;
  };
}

export default function HostChatPage() {
  const [messages, setMessages] = useState<HostMessageItem[]>([
    {
      id: 'm1',
      sender: 'host',
      text: 'Goedemorgen. Ik ben de Chef\'s Table Host assistente voor Flo\'s Deli. Hoe kan ik u helpen met het zaakbeheer van vandaag?',
      timestamp: '11:45',
    },
  ]);

  const [inputVal, setInputVal] = useState('');
  const [loading, setLoading] = useState(false);
  const [auditLog, setAuditLog] = useState<Array<{ id: string; description: string; time: string }>>([
    { id: 'aud-1', description: 'Pacinglimiet ingesteld op 40 gasten voor Zaterdagavond diner', time: '11:30' },
  ]);
  const [showAuditDrawer, setShowAuditDrawer] = useState(false);

  // THE 7 EXACT MASTERPLAN CHAPTER 5.2 SENTENCES
  const masterplanSentences = [
    { label: '1. Sluiting Kerst', text: 'Wij zijn 24 en 25 december dicht', desc: 'Stel feestdagen of vakantiesluiting in' },
    { label: '2. Maandag Lunch', text: 'Vanaf volgende week ook lunch op maandag', desc: 'Pas wekelijkse openingstijden aan' },
    { label: '3. Defect Tafel 7', text: 'Tafel 7 is deze week kapot', desc: 'Blokkeer tafels voor onderhoud' },
    { label: '4. Pacing Max 40', text: 'Niet meer dan 40 gasten tegelijk op zaterdagavond', desc: 'Begrens gelijktijdige keukendruk' },
    { label: '5. Prognose Vrijdag', text: 'Hoe druk wordt het vrijdag?', desc: 'Vraag bezetting & omzetprognose' },
    { label: '6. Berichtje Terras', text: 'Stuur de gasten van vanavond een berichtje dat het terras open is', desc: 'Stuur proactieve servicemeldings-emails' },
    { label: '7. Maak Ongedaan', text: 'Maak ongedaan', desc: 'Herstel de laatst uitgevoerde mutatie' },
  ];

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: HostMessageItem = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    setInputVal('');
    setLoading(true);

    try {
      const res = await fetch('/api/manager/host-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_input: textToSend }),
      });
      const data = await res.json();

      const hostMsg: HostMessageItem = {
        id: `hst-${Date.now()}`,
        sender: 'host',
        text: data.reply_text,
        timestamp: new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }),
        confirmation_card: data.confirmation_card,
      };

      setMessages(prev => [...prev, hostMsg]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'host',
          text: 'Fout bij het communiceren met De Host. Probeer het opnieuw.',
          timestamp: new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmCard = async (card: any) => {
    setLoading(true);
    try {
      const res = await fetch('/api/manager/host-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'confirm_card', confirmation_card: card }),
      });
      const data = await res.json();

      if (data.success) {
        setAuditLog(prev => [{ id: data.audit_entry.id, description: data.audit_entry.description_human, time: 'Nu' }, ...prev]);

        setMessages(prev => [
          ...prev,
          {
            id: `sys-${Date.now()}`,
            sender: 'host',
            text: `Actie bevestigd en uitgevoerd: ${card.summary_human}`,
            timestamp: new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch {
      alert('Fout bij uitvoeren van actie.');
    } finally {
      setLoading(false);
    }
  };

  const handleUndoAudit = (id: string, description: string) => {
    setAuditLog(prev => prev.filter(item => item.id !== id));
    handleSendMessage(`Maak actie ongedaan: ${description}`);
  };

  return (
    <div style={{ background: '#E8EAF1', color: '#1E2247', minHeight: '100vh', padding: '20px 24px', fontFamily: "'Poppins', system-ui, sans-serif", width: '100%', boxSizing: 'border-box' }}>
      <div style={{ width: '100%', maxWidth: '1360px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Executive Top Header & Navigation Bar */}
        <header style={{ background: '#1E2247', color: '#FFFFFF', padding: '14px 20px', borderRadius: '14px', borderBottom: '3px solid #C8A24B', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', boxShadow: '0 6px 20px rgba(30, 34, 71, 0.12)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '32px', width: 'auto' }} />
            <div>
              <h1 style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', margin: 0, letterSpacing: '-0.01em' }}>
                Chef's Table Host • AI Chat
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                <span style={{ fontSize: '11px', color: '#C8A24B', fontWeight: 600 }}>Flo's Deli Amsterdam</span>
                <span style={{ fontSize: '10px', background: 'rgba(16, 185, 129, 0.2)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '12px', padding: '1px 8px', fontWeight: 700 }}>● ONLINE</span>
              </div>
            </div>
          </div>

          {/* Compact Global Navigation Tabs */}
          <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
            <Link href="/manager" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              📋 Vandaag
            </Link>
            <Link href="/manager/host-chat" style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              🤖 Host Chat
            </Link>
            <Link href="/manager/briefing" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              📄 Briefing
            </Link>
            <Link href="/manager/onboarding" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              ⚙️ Onboarding
            </Link>
            <Link href="/manager/self-check" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              🩺 Self-Check
            </Link>
          </nav>

          <button
            onClick={() => setShowAuditDrawer(true)}
            style={{ background: 'transparent', border: '1px solid #C8A24B', color: '#C8A24B', borderRadius: '6px', padding: '8px 14px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '38px', whiteSpace: 'nowrap' }}
          >
            Audit Log ({auditLog.length})
          </button>
        </header>

        {/* Responsive Dashboard Main Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 380px) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
          
          {/* LEFT SIDEBAR: Presets & Live Status */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            {/* Live Metrics Card */}
            <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EAF1', padding: '18px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
              <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1E2247', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Zaak Status Vandaag</span>
                <span style={{ fontSize: '11px', color: '#C8A24B', fontWeight: 600 }}>Live Data</span>
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div style={{ background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '10px' }}>
                  <div style={{ fontSize: '11px', color: '#555555' }}>Bezetting</div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#10B981', marginTop: '2px' }}>85%</div>
                </div>
                <div style={{ background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '10px' }}>
                  <div style={{ fontSize: '11px', color: '#555555' }}>Totaal Gasten</div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#1E2247', marginTop: '2px' }}>40 / 40</div>
                </div>
                <div style={{ background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '10px' }}>
                  <div style={{ fontSize: '11px', color: '#555555' }}>Keukendruk</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#3B82F6', marginTop: '4px' }}>Optimaal</div>
                </div>
                <div style={{ background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '10px' }}>
                  <div style={{ fontSize: '11px', color: '#555555' }}>Overboekingen</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#10B981', marginTop: '4px' }}>0 Conflicts</div>
                </div>
              </div>
            </div>

            {/* Presets Card */}
            <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EAF1', padding: '18px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
              <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1E2247', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '12px' }}>
                Snelle Acties & Scenario's
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {masterplanSentences.map((p, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(p.text)}
                    style={{ textAlign: 'left', background: '#F8F9FA', border: '1px solid #E8EAF1', color: '#1E2247', borderRadius: '8px', padding: '10px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s ease', minHeight: '44px' }}
                  >
                    <div style={{ fontWeight: 700, color: '#1E2247' }}>{p.label}</div>
                    <div style={{ fontSize: '11px', color: '#555555', marginTop: '2px', fontWeight: 400 }}>{p.desc}</div>
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* RIGHT WORKSPACE: Main AI Chat Interface */}
          <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EAF1', padding: '20px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)', display: 'flex', flexDirection: 'column', minHeight: '620px' }}>
            
            <div style={{ borderBottom: '1px solid #E8EAF1', paddingBottom: '14px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#1E2247', margin: 0 }}>Conversatie met De Host</h2>
                <p style={{ fontSize: '12px', color: '#555555', marginTop: '2px' }}>Stel vragen of geef instructies in natuurlijke mensentaal</p>
              </div>
              <span style={{ fontSize: '11px', background: '#FBF4E6', color: '#C8A24B', border: '1px solid #C8A24B', padding: '4px 10px', borderRadius: '6px', fontWeight: 700 }}>
                Gemini 3.6 Flash (GA)
              </span>
            </div>

            {/* Chat Messages Stream */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '20px', paddingRight: '4px' }}>
              {messages.map(m => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: m.sender === 'user' ? '80%' : '90%',
                    background: m.sender === 'user' ? '#FBF4E6' : '#F8F9FA',
                    border: m.sender === 'user' ? '1px solid #C8A24B' : '1px solid #E8EAF1',
                    borderRadius: '12px',
                    padding: '16px',
                    fontSize: '14px',
                    lineHeight: 1.55,
                    color: '#1E2247',
                    boxShadow: '0 2px 8px rgba(30, 34, 71, 0.04)',
                  }}
                >
                  <div style={{ fontSize: '10px', color: '#555555', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
                    <span>{m.sender === 'user' ? 'Ondernemer' : 'De Host Assistent'}</span>
                    <span>{m.timestamp}</span>
                  </div>
                  <div style={{ whiteSpace: 'pre-line' }}>{m.text}</div>

                  {/* Confirmation Card (Orange Action) */}
                  {m.confirmation_card && (
                    <div style={{ marginTop: '16px', background: '#FFFFFF', border: '2px solid #C8A24B', borderRadius: '10px', padding: '16px', boxShadow: '0 4px 12px rgba(200, 162, 75, 0.15)' }}>
                      <div style={{ fontSize: '10px', fontWeight: 700, color: '#1E2247', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '8px', background: '#FBF4E6', padding: '4px 10px', borderRadius: '4px', display: 'inline-block' }}>
                        ORANJE ACTIE • BEVESTIGING VEREIST
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: '#1E2247', margin: '8px 0 12px 0' }}>
                        {m.confirmation_card.summary_human}
                      </div>

                      <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '6px', color: '#555555', marginBottom: '16px', background: '#F8F9FA', padding: '12px', borderRadius: '8px', border: '1px solid #E8EAF1' }}>
                        {Object.entries(m.confirmation_card.details).map(([k, v]) => (
                          <div key={k}><span style={{ fontWeight: 700, color: '#1E2247' }}>{k}:</span> {v}</div>
                        ))}
                      </div>

                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                          onClick={() => handleConfirmCard(m.confirmation_card)}
                          style={{ flex: 1, background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '14px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                        >
                          ✓ BEVESTIGEN
                        </button>
                        <button
                          onClick={() => setMessages(prev => prev.filter(msg => msg.id !== m.id))}
                          style={{ flex: 1, background: 'transparent', border: '1px solid #E8EAF1', color: '#555555', borderRadius: '8px', padding: '14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
                        >
                          ✕ ANNULEREN
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div style={{ alignSelf: 'flex-start', color: '#555555', fontSize: '13px', fontStyle: 'italic', background: '#F8F9FA', padding: '12px 16px', borderRadius: '8px' }}>
                  De Host verwerkt uw instructie...
                </div>
              )}
            </div>

            {/* Input Footer */}
            <div style={{ display: 'flex', gap: '10px', paddingTop: '10px', borderTop: '1px solid #E8EAF1' }}>
              <input
                type="text"
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendMessage(inputVal)}
                placeholder="Bijv. ja ik ben morgen 12 augustus dicht kan je alle tijdsloten dichtzetten..."
                style={{ flex: 1, background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '14px 16px', color: '#1E2247', fontSize: '14px', outline: 'none', fontFamily: "'Poppins', sans-serif" }}
              />
              <button
                onClick={() => handleSendMessage(inputVal)}
                style={{ background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '0 24px', fontSize: '13px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}
              >
                Verstuur
              </button>
            </div>

          </div>

        </div>

      </div>

      {/* Audit Log Drawer */}
      {showAuditDrawer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(30, 34, 71, 0.75)', zIndex: 99999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ background: '#FFFFFF', borderLeft: '1px solid #E8EAF1', width: '100%', maxWidth: '400px', height: '100vh', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', color: '#1E2247' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E8EAF1', paddingBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#1E2247', margin: 0 }}>Audit Logboek</h2>
                <p style={{ fontSize: '12px', color: '#555555', marginTop: '2px' }}>Mensentaal logboek met undo per regel</p>
              </div>
              <button
                onClick={() => setShowAuditDrawer(false)}
                style={{ background: 'transparent', border: 'none', color: '#555555', fontSize: '20px', cursor: 'pointer', padding: '8px', minHeight: '44px', minWidth: '44px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {auditLog.map(item => (
                <div key={item.id} style={{ background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '13px', color: '#1E2247', fontWeight: 600 }}>{item.description}</div>
                    <div style={{ fontSize: '11px', color: '#555555', marginTop: '2px' }}>Tijdstip: {item.time}</div>
                  </div>
                  <button
                    onClick={() => handleUndoAudit(item.id, item.description)}
                    style={{ background: '#FBF4E6', border: '1px solid #C8A24B', color: '#1E2247', borderRadius: '6px', padding: '6px 10px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                  >
                    Herstellen
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowAuditDrawer(false)}
              style={{ background: '#1E2247', border: 'none', color: '#FFFFFF', borderRadius: '8px', padding: '14px', fontWeight: 700, fontSize: '12px', letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}
            >
              Sluiten
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
