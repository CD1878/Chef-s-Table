'use client';

import React, { useState } from 'react';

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
    { label: '1. Sluiting Kerst', text: 'Wij zijn 24 en 25 december dicht' },
    { label: '2. Maandag Lunch', text: 'Vanaf volgende week ook lunch op maandag' },
    { label: '3. Defect Tafel 7', text: 'Tafel 7 is deze week kapot' },
    { label: '4. Pacing Max 40', text: 'Niet meer dan 40 gasten tegelijk op zaterdagavond' },
    { label: '5. Prognose Vrijdag', text: 'Hoe druk wordt het vrijdag?' },
    { label: '6. Berichtje Terras', text: 'Stuur de gasten van vanavond een berichtje dat het terras open is' },
    { label: '7. Maak Ongedaan', text: 'Maak ongedaan' },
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
    <div style={{ background: '#E8EAF1', color: '#1E2247', minHeight: '100vh', padding: '24px 16px', fontFamily: "'Poppins', system-ui, sans-serif", maxWidth: '440px', margin: '0 auto', display: 'flex', flexDirection: 'column' }}>
      
      {/* Header - Chef Digital Brand */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', background: '#1E2247', color: '#FFFFFF', padding: '16px 20px', borderRadius: '12px', borderBottom: '2px solid #C8A24B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '32px', width: 'auto' }} />
          <div>
            <h1 style={{ fontSize: '17px', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
              Chef's Table Host • Assistente
            </h1>
            <p style={{ fontSize: '11px', color: '#C8A24B', marginTop: '2px' }}>Flo's Deli Amsterdam</p>
          </div>
        </div>
        <button
          onClick={() => setShowAuditDrawer(true)}
          style={{ background: 'transparent', border: '1px solid #C8A24B', color: '#C8A24B', borderRadius: '6px', padding: '6px 10px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
        >
          Audit Log ({auditLog.length})
        </button>
      </header>

      {/* Masterplan 5.2 Preset Buttons Bar */}
      <div style={{ marginBottom: '16px', overflowX: 'auto', display: 'flex', gap: '8px', paddingBottom: '6px' }}>
        {masterplanSentences.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(p.text)}
            style={{ whiteSpace: 'nowrap', background: '#FFFFFF', border: '1px solid #E8EAF1', color: '#1E2247', borderRadius: '6px', padding: '8px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', minHeight: '44px', boxShadow: '0 2px 6px rgba(30, 34, 71, 0.05)' }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
        {messages.map(m => (
          <div
            key={m.id}
            style={{
              alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '88%',
              background: m.sender === 'user' ? '#FBF4E6' : '#FFFFFF',
              border: m.sender === 'user' ? '1px solid #C8A24B' : '1px solid #E8EAF1',
              borderRadius: '10px',
              padding: '14px 16px',
              fontSize: '14px',
              lineHeight: 1.55,
              color: '#1E2247',
              boxShadow: '0 2px 8px rgba(30, 34, 71, 0.04)',
            }}
          >
            <div style={{ fontSize: '10px', color: '#555555', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
              {m.sender === 'user' ? 'Ondernemer' : 'De Host'} • {m.timestamp}
            </div>
            <div style={{ whiteSpace: 'pre-line' }}>{m.text}</div>

            {/* Confirmation Card (Orange Action) */}
            {m.confirmation_card && (
              <div style={{ marginTop: '14px', background: '#FFFFFF', border: '2px solid #C8A24B', borderRadius: '8px', padding: '14px' }}>
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#1E2247', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '6px', background: '#FBF4E6', padding: '3px 8px', borderRadius: '4px', display: 'inline-block' }}>
                  ORANJE ACTIE • BEVESTIGING VEREIST
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#1E2247', margin: '8px 0 10px 0' }}>
                  {m.confirmation_card.summary_human}
                </div>

                <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px', color: '#555555', marginBottom: '14px', background: '#F8F9FA', padding: '10px', borderRadius: '6px' }}>
                  {Object.entries(m.confirmation_card.details).map(([k, v]) => (
                    <div key={k}><span style={{ fontWeight: 600, color: '#1E2247' }}>{k}:</span> {v}</div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => handleConfirmCard(m.confirmation_card)}
                    style={{ flex: 1, background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '6px', padding: '12px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                  >
                    BEVESTIGEN
                  </button>
                  <button
                    onClick={() => setMessages(prev => prev.filter(msg => msg.id !== m.id))}
                    style={{ flex: 1, background: 'transparent', border: '1px solid #E8EAF1', color: '#555555', borderRadius: '6px', padding: '12px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
                  >
                    ANNULEREN
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: 'flex-start', color: '#555555', fontSize: '13px', fontStyle: 'italic' }}>
            De Host verwerkt de instructie...
          </div>
        )}
      </div>

      {/* Input Footer */}
      <div style={{ display: 'flex', gap: '10px' }}>
        <input
          type="text"
          value={inputVal}
          onChange={e => setInputVal(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSendMessage(inputVal)}
          placeholder="Instructie voor De Host..."
          style={{ flex: 1, background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '14px 16px', color: '#1E2247', fontSize: '14px', outline: 'none', fontFamily: "'Poppins', sans-serif" }}
        />
        <button
          onClick={() => handleSendMessage(inputVal)}
          style={{ background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '0 18px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}
        >
          Verstuur
        </button>
      </div>

      {/* Audit Log Drawer */}
      {showAuditDrawer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(30, 34, 71, 0.75)', zIndex: 99999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ background: '#FFFFFF', borderLeft: '1px solid #E8EAF1', width: '100%', maxWidth: '380px', height: '100vh', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', color: '#1E2247' }}>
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
                    style={{ background: '#FBF4E6', border: '1px solid #C8A24B', color: '#1E2247', borderRadius: '4px', padding: '6px 10px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                  >
                    Herstellen
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowAuditDrawer(false)}
              style={{ background: '#1E2247', border: 'none', color: '#FFFFFF', borderRadius: '6px', padding: '14px', fontWeight: 700, fontSize: '12px', letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}
            >
              Sluiten
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
