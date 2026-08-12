'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { sortReservationsChronologically, ReservationItem } from '@/lib/manager/managerUtils';
import { generateProactiveCards, ProactiveCard } from '@/lib/manager/proactiveCards';

export default function ManagerDashboard() {
  const [serviceMode, setServiceMode] = useState(false);
  const [reservations, setReservations] = useState<ReservationItem[]>([
    {
      id: 'd1111111-1111-1111-1111-111111111101',
      guest_name: 'Jan de Boer',
      phone: '0612345678',
      email: 'jan@example.nl',
      start_time: '2026-08-08T18:00:00.000+02:00',
      party_size: 2,
      area_name: 'Binnen',
      table_numbers: ['1'],
      status: 'arrived',
      notes_guest: 'Liefst bij het raam',
      tags: ['VIP', 'Vaste gast'],
      allergies: ['noten'],
      visit_count: 5,
    },
    {
      id: 'd1111111-1111-1111-1111-111111111102',
      guest_name: 'Sanne Jansen',
      phone: '0687654321',
      email: 'sanne@example.nl',
      start_time: '2026-08-08T19:00:00.000+02:00',
      party_size: 4,
      area_name: 'Binnen',
      table_numbers: ['3'],
      status: 'confirmed',
      notes_guest: 'Verjaardag',
      tags: ['Vaste gast'],
      allergies: ['gluten'],
      visit_count: 3,
    },
    {
      id: 'd1111111-1111-1111-1111-111111111103',
      guest_name: 'Klaas Visser',
      phone: '0655443322',
      email: 'klaas@example.nl',
      start_time: '2026-08-08T20:00:00.000+02:00',
      party_size: 2,
      area_name: 'Terras',
      table_numbers: ['T1'],
      status: 'confirmed',
      tags: [],
      allergies: [],
      visit_count: 1,
    },
  ]);

  const [selectedGuest, setSelectedGuest] = useState<ReservationItem | null>(null);
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInArea, setWalkInArea] = useState<'Binnen' | 'Terras'>('Binnen');
  const [statusFilter, setStatusFilter] = useState<'all' | 'expected' | 'arrived' | 'noshow'>('all');
  const [, setLoading] = useState(false);

  // Proactive Cards state
  const [activeCards, setActiveCards] = useState<ProactiveCard[]>(() =>
    generateProactiveCards({
      occupancy_rate: 0.25, // Triggers Stille Avond card
      high_risk_reservation: { guest_name: 'Sanne Jansen', party_size: 4, start_time: '19:00' },
      cancelled_reservation: { date_human: 'Vanavond', party_size: 2, table_name: 'Terras T1' },
      waitlist_top_guest: { guest_name: 'Klaas Visser', party_size: 2, phone: '0655443322' },
    })
  );

  const handleExecuteCard = (cardId: string) => {
    setActiveCards(prev => prev.filter(c => c.id !== cardId));
    alert('Actie van proactieve kaart succesvol uitgevoerd!');
  };

  const handleDismissCard = (cardId: string) => {
    setActiveCards(prev => prev.filter(c => c.id !== cardId));
  };

  // Strict chronological sorting
  const sortedReservations = sortReservationsChronologically(reservations);
  const nextArrivalId = sortedReservations.find(r => r.status === 'confirmed')?.id;

  const countArrived = reservations.filter(r => r.status === 'arrived').length;
  const countExpected = reservations.filter(r => r.status === 'confirmed').length;
  const countNoShow = reservations.filter(r => r.status === 'no_show').length;

  const handleUpdateStatus = async (id: string, newStatus: 'arrived' | 'no_show') => {
    setLoading(true);
    try {
      await fetch('/api/manager/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservation_id: id, status: newStatus }),
      });
      setReservations(prev => prev.map(r => r.id === id ? { ...r, status: newStatus } : r));
    } catch {
      alert('Fout bij bijwerken status');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWalkIn = async (partySize: number) => {
    setLoading(true);
    try {
      const res = await fetch('/api/manager/walk-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          venue_id: '11111111-1111-1111-1111-111111111111',
          party_size: partySize,
          area_name: walkInArea,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const newRes: ReservationItem = {
          id: data.reservation_id,
          guest_name: `Inloopgast (${partySize}p)`,
          phone: '-',
          email: '-',
          start_time: data.start_time,
          party_size: partySize,
          area_name: walkInArea,
          table_numbers: data.assigned_tables || ['Walk-In'],
          status: 'arrived',
          tags: ['Walk-In'],
          allergies: [],
          visit_count: 1,
        };
        setReservations(prev => sortReservationsChronologically([...prev, newRes]));
        setShowWalkInModal(false);
      }
    } catch {
      alert('Fout bij walk-in toevoegen');
    } finally {
      setLoading(false);
    }
  };

  // Theme colors
  const bgMain = serviceMode ? '#1E2247' : '#E8EAF1';
  const cardBg = serviceMode ? '#151833' : '#FFFFFF';
  const textMain = serviceMode ? '#FFFFFF' : '#1E2247';
  const textMuted = serviceMode ? '#A5A9C0' : '#555555';
  const borderColor = serviceMode ? 'rgba(255, 255, 255, 0.1)' : '#E8EAF1';

  return (
    <div style={{ background: bgMain, color: textMain, minHeight: '100vh', padding: '20px 24px', fontFamily: "'Poppins', system-ui, sans-serif", width: '100%', boxSizing: 'border-box' }}>
      <div style={{ width: '100%', maxWidth: '1360px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Executive Top Header & Navigation Bar */}
        <header style={{ background: serviceMode ? '#151833' : '#1E2247', color: '#FFFFFF', padding: '14px 20px', borderRadius: '14px', borderBottom: '3px solid #C8A24B', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', boxShadow: '0 6px 20px rgba(30, 34, 71, 0.12)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '32px', width: 'auto' }} />
            <div>
              <h1 style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', margin: 0, letterSpacing: '-0.01em' }}>
                Flo's Deli • Dashboard
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                <span style={{ fontSize: '11px', color: '#C8A24B', fontWeight: 600 }}>Dinsdag 11 augustus 2026</span>
                <span style={{ fontSize: '10px', background: 'rgba(16, 185, 129, 0.2)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '12px', padding: '1px 8px', fontWeight: 700 }}>● ONLINE</span>
              </div>
            </div>
          </div>

          {/* Compact Global Navigation Tabs */}
          <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
            <Link href="/manager" style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>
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
            <Link href="/manager/self-check" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              🩺 Self-Check
            </Link>
          </nav>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setServiceMode(!serviceMode)}
              style={{ background: serviceMode ? '#C8A24B' : 'rgba(255, 255, 255, 0.12)', color: serviceMode ? '#1E2247' : '#FFFFFF', border: 'none', borderRadius: '6px', padding: '8px 12px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', minHeight: '38px', whiteSpace: 'nowrap' }}
            >
              {serviceMode ? '☀️ Licht' : '🌙 Servicemodus'}
            </button>
            <button
              id="open-walkin-btn"
              onClick={() => setShowWalkInModal(true)}
              style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '6px', padding: '8px 14px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '38px', whiteSpace: 'nowrap' }}
            >
              + Walk-In
            </button>
          </div>
        </header>

        {/* Top Metric Cards Bar across full width */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
          <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: '12px', padding: '18px 20px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
            <div style={{ fontSize: '12px', color: textMuted, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Bezetting Vandaag</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#10b981', marginTop: '4px' }}>85%</div>
            <div style={{ fontSize: '11px', color: textMuted, marginTop: '2px' }}>40 van 40 stoelen gereserveerd</div>
          </div>
          <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: '12px', padding: '18px 20px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
            <div style={{ fontSize: '12px', color: textMuted, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Aangekomen</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#10b981', marginTop: '4px' }}>{countArrived} gasten</div>
            <div style={{ fontSize: '11px', color: textMuted, marginTop: '2px' }}>Tafel 1 (Jan de Boer) in huis</div>
          </div>
          <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: '12px', padding: '18px 20px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
            <div style={{ fontSize: '12px', color: textMuted, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Verwacht Diner</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#C8A24B', marginTop: '4px' }}>{countExpected} gasten</div>
            <div style={{ fontSize: '11px', color: textMuted, marginTop: '2px' }}>Eerstvolgende aankomst om 19:00</div>
          </div>
          <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: '12px', padding: '18px 20px', boxShadow: '0 4px 12px rgba(30, 34, 71, 0.04)' }}>
            <div style={{ fontSize: '12px', color: textMuted, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>No-Shows / Conflicts</div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: countNoShow > 0 ? '#ef4444' : '#10b981', marginTop: '4px' }}>{countNoShow}</div>
            <div style={{ fontSize: '11px', color: textMuted, marginTop: '2px' }}>0 Dubbele boekingen</div>
          </div>
        </div>

        {/* Executive Multi-Column Grid (Wide Dashboard Layout) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 400px) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
          
          {/* LEFT COLUMN: Proactive Cards & Quick Tools */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* PROACTIEVE KAARTEN STACK */}
            {activeCards.length > 0 && (
              <div style={{ background: cardBg, borderRadius: '14px', border: `1px solid ${borderColor}`, padding: '20px', boxShadow: '0 4px 14px rgba(30, 34, 71, 0.04)' }}>
                <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px', color: textMain, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Proactieve Advieskaarten</span>
                  <span style={{ fontSize: '11px', color: textMuted, fontWeight: 500 }}>({activeCards.length} van max 3)</span>
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {activeCards.map(card => (
                    <div
                      key={card.id}
                      style={{
                        background: cardBg,
                        border: '2px solid #C8A24B',
                        borderRadius: '12px',
                        padding: '18px',
                        boxShadow: serviceMode ? 'none' : '0 4px 14px rgba(30, 34, 71, 0.06)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ background: '#FBF4E6', color: '#1E2247', fontSize: '10px', fontWeight: 700, padding: '4px 10px', borderRadius: '4px', letterSpacing: '0.08em' }}>
                          {card.badge_label}
                        </span>
                        <span style={{ fontSize: '11px', color: textMuted }}>Verloopt over 12u</span>
                      </div>

                      <h3 style={{ fontSize: '16px', fontWeight: 700, color: textMain, margin: '0 0 4px 0' }}>{card.title}</h3>
                      <p style={{ fontSize: '13px', fontWeight: 600, color: '#C8A24B', margin: '0 0 8px 0' }}>{card.subtitle}</p>
                      <p style={{ fontSize: '12px', color: textMuted, margin: '0 0 14px 0', lineHeight: 1.55 }}>{card.description}</p>

                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                          onClick={() => handleExecuteCard(card.id)}
                          style={{ flex: 1, background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '12px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                        >
                          ✓ BEVESTIGEN
                        </button>
                        <button
                          onClick={() => handleDismissCard(card.id)}
                          style={{ flex: 1, background: 'transparent', border: `1px solid ${borderColor}`, color: textMuted, borderRadius: '8px', padding: '12px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
                        >
                          ✕ AFWIJZEN
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick AI Assist Card */}
            <div style={{ background: cardBg, borderRadius: '14px', border: `1px solid ${borderColor}`, padding: '20px', boxShadow: '0 4px 14px rgba(30, 34, 71, 0.04)' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: textMain, marginBottom: '6px' }}>Chef's Table Host AI Assist</h3>
              <p style={{ fontSize: '12px', color: textMuted, marginBottom: '14px' }}>Stel vragen in mensentaal of stel direct sluitingsdagen en keukendruk in.</p>
              <Link
                href="/manager/host-chat"
                style={{ display: 'block', textAlign: 'center', background: '#1E2247', color: '#FFFFFF', padding: '12px', borderRadius: '8px', fontWeight: 700, fontSize: '12px', textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '0.04em' }}
              >
                🤖 Open Host AI Chat Workspace
              </Link>
            </div>

          </div>

          {/* RIGHT COLUMN: Chronological Timeline Vandaag */}
          <div style={{ background: cardBg, borderRadius: '14px', border: `1px solid ${borderColor}`, padding: '22px', boxShadow: '0 4px 14px rgba(30, 34, 71, 0.04)' }}>
            
            {/* Header & Walk-In Button */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: `1px solid ${borderColor}`, paddingBottom: '12px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: textMain, margin: 0 }}>
                  Reserveringen Tijdlijn Vandaag
                </h2>
                <p style={{ fontSize: '12px', color: textMuted, marginTop: '2px' }}>Chronologisch gesorteerd op aankomsttijdstip</p>
              </div>
              <button
                id="open-walkin-btn-timeline"
                onClick={() => setShowWalkInModal(true)}
                style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '6px', padding: '8px 14px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
              >
                + Walk-In Registreren
              </button>
            </div>

            {/* Live Host Status Banner (Proactieve Samenvatting) */}
            <div style={{ background: serviceMode ? 'rgba(200, 162, 75, 0.15)' : '#FBF4E6', border: '1px solid #C8A24B', borderRadius: '10px', padding: '10px 14px', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '16px' }}>💡</span>
              <div style={{ fontSize: '12px', color: textMain, fontWeight: 500, lineHeight: 1.4 }}>
                <b>Live Host Insight:</b> Jan de Boer (2p) is in huis. Volgende verwachte aankomst is <b>Sanne Jansen (4p)</b> om 19:00 uur op Tafel 3.
              </div>
            </div>

            {/* Quick Filter Tabs for Timeline */}
            <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setStatusFilter('all')}
                style={{ background: statusFilter === 'all' ? '#1E2247' : (serviceMode ? '#151833' : '#F8F9FA'), color: statusFilter === 'all' ? '#FFFFFF' : textMain, border: `1px solid ${borderColor}`, padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
              >
                📋 Alles ({sortedReservations.length})
              </button>
              <button
                onClick={() => setStatusFilter('expected')}
                style={{ background: statusFilter === 'expected' ? '#C8A24B' : (serviceMode ? '#151833' : '#F8F9FA'), color: statusFilter === 'expected' ? '#1E2247' : textMuted, border: `1px solid ${borderColor}`, padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
              >
                ⏳ Verwacht ({sortedReservations.filter(r => r.status === 'confirmed').length})
              </button>
              <button
                onClick={() => setStatusFilter('arrived')}
                style={{ background: statusFilter === 'arrived' ? '#10B981' : (serviceMode ? '#151833' : '#F8F9FA'), color: statusFilter === 'arrived' ? '#FFFFFF' : textMuted, border: `1px solid ${borderColor}`, padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
              >
                🟢 In Huis ({sortedReservations.filter(r => r.status === 'arrived').length})
              </button>
              <button
                onClick={() => setStatusFilter('noshow')}
                style={{ background: statusFilter === 'noshow' ? '#EF4444' : (serviceMode ? '#151833' : '#F8F9FA'), color: statusFilter === 'noshow' ? '#FFFFFF' : textMuted, border: `1px solid ${borderColor}`, padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
              >
                🚫 No-Shows ({sortedReservations.filter(r => r.status === 'no_show').length})
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {sortedReservations
                .filter(r => {
                  if (statusFilter === 'expected') return r.status === 'confirmed';
                  if (statusFilter === 'arrived') return r.status === 'arrived';
                  if (statusFilter === 'noshow') return r.status === 'no_show';
                  return true;
                })
                .map(res => {
                  const timeStr = res.start_time.substring(11, 16);
                const isNextArrival = res.id === nextArrivalId;

                return (
                  <div
                    key={res.id}
                    style={{
                      background: serviceMode ? '#1E2247' : '#F8F9FA',
                      border: isNextArrival ? '2px solid #C8A24B' : `1px solid ${borderColor}`,
                      borderRadius: '12px',
                      padding: '18px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      position: 'relative',
                    }}
                  >
                    {isNextArrival && (
                      <div style={{ position: 'absolute', top: '-10px', right: '16px', background: '#FBF4E6', color: '#1E2247', border: '1px solid #C8A24B', fontSize: '9px', fontWeight: 700, padding: '4px 12px', borderRadius: '20px', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                        VOLGENDE AANKOMST
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ fontSize: '22px', fontWeight: 800, color: '#C8A24B', background: cardBg, padding: '8px 14px', borderRadius: '10px', border: `1px solid ${borderColor}` }}>
                          {timeStr}
                        </div>
                        <div>
                          <h3 style={{ fontSize: '16px', fontWeight: 700, color: textMain, margin: 0 }}>{res.guest_name}</h3>
                          <div style={{ fontSize: '13px', color: textMuted, marginTop: '2px', fontWeight: 500 }}>
                            {res.party_size} personen • Tafel {res.table_numbers.join(', ')} ({res.area_name})
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        {(res.tags || []).map((t, idx) => (
                          <span key={idx} style={{ background: '#FBF4E6', color: '#1E2247', fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px' }}>
                            {t}
                          </span>
                        ))}
                        {(res.allergies || []).length > 0 && (
                          <span style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px' }}>
                            ⚠️ {(res.allergies || []).join(', ')}
                          </span>
                        )}
                        <button
                          id={`profile-btn-${res.id}`}
                          onClick={() => setSelectedGuest(res)}
                          style={{ background: cardBg, border: `1px solid ${borderColor}`, color: textMain, borderRadius: '6px', padding: '6px 12px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', minHeight: '36px' }}
                        >
                          Profiel
                        </button>
                      </div>
                    </div>

                    {res.notes_guest && (
                      <div style={{ fontSize: '12px', color: '#1E2247', background: '#FBF4E6', padding: '10px 14px', borderRadius: '8px', borderLeft: '4px solid #C8A24B' }}>
                        <span style={{ fontWeight: 700 }}>Opmerking Gast:</span> {res.notes_guest}
                      </div>
                    )}

                    {/* Status Actions */}
                    <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                      {res.status === 'confirmed' && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(res.id, 'arrived')}
                            style={{ flex: 1, background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '8px', padding: '12px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                          >
                            ✓ Aangekomen
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(res.id, 'no_show')}
                            style={{ flex: 1, background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '8px', padding: '12px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                          >
                            ✕ No-Show
                          </button>
                        </>
                      )}
                      {res.status === 'arrived' && (
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#10b981', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.1)', padding: '12px 16px', borderRadius: '8px', width: '100%' }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }}></span>
                          Aangekomen om {timeStr} • In Huis
                        </div>
                      )}
                      {res.status === 'no_show' && (
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(239, 68, 68, 0.1)', padding: '12px 16px', borderRadius: '8px', width: '100%' }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }}></span>
                          No-Show • Tafel Direct Vrijgegeven
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </div>

      {/* 1-Tap Walk-In Modal */}
      {showWalkInModal && (
        <div id="walkin-modal" style={{ position: 'fixed', inset: 0, background: 'rgba(30, 34, 71, 0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 99999 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '400px', color: '#1E2247', boxShadow: '0 20px 40px rgba(30, 34, 71, 0.3)' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '6px', color: '#1E2247' }}>
              Walk-In Toevoegen
            </h2>
            <p style={{ fontSize: '13px', color: '#555555', marginBottom: '20px' }}>Selecteer aantal personen (direct ingeboekt & tafel toegewezen):</p>

            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <button
                onClick={() => setWalkInArea('Binnen')}
                style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #E8EAF1', background: walkInArea === 'Binnen' ? '#1E2247' : '#FFFFFF', color: walkInArea === 'Binnen' ? '#FFFFFF' : '#1E2247', fontWeight: 700, fontSize: '13px', minHeight: '44px' }}
              >
                Binnen
              </button>
              <button
                onClick={() => setWalkInArea('Terras')}
                style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #E8EAF1', background: walkInArea === 'Terras' ? '#1E2247' : '#FFFFFF', color: walkInArea === 'Terras' ? '#FFFFFF' : '#1E2247', fontWeight: 700, fontSize: '13px', minHeight: '44px' }}
              >
                Terras
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
              {[2, 3, 4, 6].map(num => (
                <button
                  key={num}
                  id={`walkin-btn-${num}`}
                  onClick={() => handleCreateWalkIn(num)}
                  style={{ background: '#F8F9FA', border: '2px solid #C8A24B', color: '#1E2247', borderRadius: '10px', padding: '16px', fontSize: '16px', fontWeight: 700, cursor: 'pointer', minHeight: '56px' }}
                >
                  {num} Personen
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowWalkInModal(false)}
              style={{ width: '100%', background: 'transparent', border: '1px solid #E8EAF1', color: '#555555', borderRadius: '8px', padding: '14px', fontWeight: 600, fontSize: '13px', cursor: 'pointer', minHeight: '48px' }}
            >
              Annuleren
            </button>
          </div>
        </div>
      )}

      {/* Guest Profile Modal */}
      {selectedGuest && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(30, 34, 71, 0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 99999 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '440px', color: '#1E2247', display: 'flex', flexDirection: 'column', gap: '16px', boxShadow: '0 20px 40px rgba(30, 34, 71, 0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E8EAF1', paddingBottom: '14px' }}>
              <div>
                <h2 style={{ fontSize: '19px', fontWeight: 700, color: '#1E2247', margin: 0 }}>{selectedGuest.guest_name}</h2>
                <p style={{ fontSize: '12px', color: '#555555', marginTop: '2px' }}>{selectedGuest.visit_count}e bezoek aan Flo's Deli</p>
              </div>
              <button
                onClick={() => setSelectedGuest(null)}
                style={{ background: 'transparent', border: 'none', color: '#555555', fontSize: '20px', cursor: 'pointer', padding: '8px', minHeight: '44px', minWidth: '44px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: '#555555' }}>
              <div><span style={{ fontWeight: 700, color: '#1E2247' }}>Telefoon:</span> {selectedGuest.phone}</div>
              <div><span style={{ fontWeight: 700, color: '#1E2247' }}>E-mail:</span> {selectedGuest.email}</div>
              <div><span style={{ fontWeight: 700, color: '#1E2247' }}>Aankomst:</span> {selectedGuest.start_time.substring(11, 16)} uur</div>
              <div><span style={{ fontWeight: 700, color: '#1E2247' }}>Tafel & Zone:</span> Tafel {selectedGuest.table_numbers.join(', ')} ({selectedGuest.area_name})</div>
            </div>

            {(selectedGuest.allergies || []).length > 0 && (
              <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '12px', borderRadius: '8px', fontSize: '13px', color: '#ef4444', fontWeight: 600 }}>
                ⚠️ Allergieën / Dieetwensen: {(selectedGuest.allergies || []).join(', ')}
              </div>
            )}

            {(selectedGuest.tags || []).length > 0 && (
              <div>
                <div style={{ fontSize: '11px', color: '#555555', marginBottom: '6px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Labels & Status</div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(selectedGuest.tags || []).map((tag, idx) => (
                    <span key={idx} style={{ background: '#FBF4E6', color: '#1E2247', fontSize: '11px', fontWeight: 700, padding: '4px 10px', borderRadius: '4px' }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedGuest.notes_guest && (
              <div>
                <div style={{ fontSize: '11px', color: '#555555', marginBottom: '6px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Opmerking Gast</div>
                <div style={{ background: '#FBF4E6', border: '1px solid #C8A24B', padding: '12px', borderRadius: '8px', fontSize: '13px', color: '#1E2247' }}>
                  {selectedGuest.notes_guest}
                </div>
              </div>
            )}

            <button
              onClick={() => setSelectedGuest(null)}
              style={{ marginTop: '10px', background: '#1E2247', border: 'none', color: '#FFFFFF', borderRadius: '8px', padding: '14px', fontWeight: 700, fontSize: '13px', letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}
            >
              Sluiten
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
