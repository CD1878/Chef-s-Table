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
      text: 'Goedemorgen. Ik ben De Host assistente voor Flo\'s Deli. Hoe kan ik u helpen met de service van vandaag?',
      timestamp: '18:00',
    },
  ]);

  const [inputVal, setInputVal] = useState('');
  const [loading, setLoading] = useState(false);
  const [auditLog, setAuditLog] = useState<Array<{ id: string; description: string; time: string }>>([
    { id: 'aud-1', description: 'Tafel 1 toegewezen aan Jan de Boer (18:00)', time: '18:00' },
  ]);
  const [showAuditDrawer, setShowAuditDrawer] = useState(false);

  const presetSentences = [
    { label: 'Zin 1: Jansen op Tafel 3', text: 'Zet de vier van Jansen vanavond om 7 uur op tafel 3.' },
    { label: 'Zin 2: De Boer +45m verschuiven', text: 'Schuif de tafel van De Boer 45 minuten naar achteren.' },
    { label: 'Zin 3: Gaatjes zaterdag 2 pers', text: 'Zitten er op zaterdagavond nog gaatjes voor 2 personen?' },
    { label: 'Zin 4: Annuleer Visser + mail', text: 'Annuleer de reservering van Visser en stuur hem een mail dat het vol zit.' },
    { label: 'Zin 5: Blokkeer Tafel 4 verjaardag', text: 'Blokkeer tafel 4 voor de rest van de avond wegens een verjaardag.' },
    { label: 'Zin 6: Vaste gasten vanavond', text: 'Wie zijn onze vaste gasten die er vanavond zijn?' },
    { label: 'Zin 7: Maak ongedaan', text: 'Maak de laatste actie ongedaan.' },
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
    <div style={{ background: '#121215', color: '#F5F2EC', minHeight: '100vh', padding: '24px 16px', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", maxWidth: '440px', margin: '0 auto', display: 'flex', flexDirection: 'column' }}>
      
      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: '#1C1C21', padding: '16px 20px', borderRadius: '10px', border: '1px solid rgba(245, 242, 236, 0.08)' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '20px', fontWeight: 600, color: '#F5F2EC', margin: 0 }}>
            De Host • Assistente
          </h1>
          <p style={{ fontSize: '12px', color: '#9A9893', marginTop: '2px' }}>Flo's Deli Amsterdam</p>
        </div>
        <button
          onClick={() => setShowAuditDrawer(true)}
          style={{ background: 'transparent', border: '1px solid rgba(245, 242, 236, 0.15)', color: '#F5F2EC', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
        >
          Audit Log ({auditLog.length})
        </button>
      </header>

      {/* Preset Example Sentences Carousel */}
      <div style={{ marginBottom: '16px', overflowX: 'auto', display: 'flex', gap: '8px', paddingBottom: '6px' }}>
        {presetSentences.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(p.text)}
            style={{ whiteSpace: 'nowrap', background: '#1C1C21', border: '1px solid rgba(245, 242, 236, 0.1)', color: '#F5F2EC', borderRadius: '6px', padding: '8px 12px', fontSize: '12px', fontWeight: 500, cursor: 'pointer', minHeight: '44px' }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '20px' }}>
        {messages.map(m => (
          <div
            key={m.id}
            style={{
              alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '88%',
              background: m.sender === 'user' ? 'rgba(200, 162, 75, 0.15)' : '#1C1C21',
              border: m.sender === 'user' ? '1px solid rgba(200, 162, 75, 0.3)' : '1px solid rgba(245, 242, 236, 0.08)',
              borderRadius: '10px',
              padding: '14px 16px',
              fontSize: '14px',
              lineHeight: 1.55,
            }}
          >
            <div style={{ fontSize: '11px', color: '#9A9893', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {m.sender === 'user' ? 'Ondernemer' : 'De Host'} • {m.timestamp}
            </div>
            <div style={{ whiteSpace: 'pre-line' }}>{m.text}</div>

            {/* Confirmation Card (Orange Action) */}
            {m.confirmation_card && (
              <div style={{ marginTop: '14px', background: '#121215', border: '1px solid rgba(200, 162, 75, 0.4)', borderRadius: '8px', padding: '14px' }}>
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#C8A24B', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '6px' }}>
                  ORANJE ACTIE • BEVESTIGING VEREIST
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#F5F2EC', marginBottom: '10px' }}>
                  {m.confirmation_card.summary_human}
                </div>

                <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px', color: '#9A9893', marginBottom: '14px' }}>
                  {Object.entries(m.confirmation_card.details).map(([k, v]) => (
                    <div key={k}><span style={{ color: '#F5F2EC' }}>{k}:</span> {v}</div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => handleConfirmCard(m.confirmation_card)}
                    style={{ flex: 1, background: '#C8A24B', color: '#121215', border: 'none', borderRadius: '6px', padding: '12px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                  >
                    Bevestigen
                  </button>
                  <button
                    onClick={() => setMessages(prev => prev.filter(msg => msg.id !== m.id))}
                    style={{ flex: 1, background: 'transparent', border: '1px solid rgba(245, 242, 236, 0.15)', color: '#9A9893', borderRadius: '6px', padding: '12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
                  >
                    Annuleren
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: 'flex-start', color: '#9A9893', fontSize: '13px', fontStyle: 'italic' }}>
            De Host verwerkt het verzoek...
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
          placeholder="Vraag of instructie voor De Host..."
          style={{ flex: 1, background: '#1C1C21', border: '1px solid rgba(245, 242, 236, 0.12)', borderRadius: '8px', padding: '14px 16px', color: '#F5F2EC', fontSize: '14px', outline: 'none' }}
        />
        <button
          onClick={() => handleSendMessage(inputVal)}
          style={{ background: '#C8A24B', color: '#121215', border: 'none', borderRadius: '8px', padding: '0 20px', fontSize: '13px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}
        >
          Verstuur
        </button>
      </div>

      {/* Audit Log Drawer */}
      {showAuditDrawer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 99999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ background: '#1C1C21', borderLeft: '1px solid rgba(245, 242, 236, 0.12)', width: '100%', maxWidth: '380px', height: '100vh', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(245, 242, 236, 0.08)', paddingBottom: '16px' }}>
              <div>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '20px', fontWeight: 600, color: '#F5F2EC', margin: 0 }}>Audit Log</h2>
                <p style={{ fontSize: '12px', color: '#9A9893', marginTop: '2px' }}>Mensentaal logboek met undo per regel</p>
              </div>
              <button
                onClick={() => setShowAuditDrawer(false)}
                style={{ background: 'transparent', border: 'none', color: '#9A9893', fontSize: '20px', cursor: 'pointer', padding: '8px', minHeight: '44px', minWidth: '44px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {auditLog.map(item => (
                <div key={item.id} style={{ background: '#121215', border: '1px solid rgba(245, 242, 236, 0.08)', borderRadius: '8px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '13px', color: '#F5F2EC', fontWeight: 600 }}>{item.description}</div>
                    <div style={{ fontSize: '11px', color: '#9A9893', marginTop: '2px' }}>Tijdstip: {item.time}</div>
                  </div>
                  <button
                    onClick={() => handleUndoAudit(item.id, item.description)}
                    style={{ background: 'transparent', border: '1px solid rgba(200, 162, 75, 0.3)', color: '#C8A24B', borderRadius: '4px', padding: '6px 10px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                  >
                    Herstellen
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowAuditDrawer(false)}
              style={{ background: '#121215', border: '1px solid rgba(245, 242, 236, 0.12)', color: '#F5F2EC', borderRadius: '6px', padding: '14px', fontWeight: 700, fontSize: '13px', letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}
            >
              Sluiten
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
