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
    <div style={{ background: bgMain, color: textMain, minHeight: '100vh', padding: '24px 16px', fontFamily: "'Poppins', system-ui, sans-serif" }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Executive Top Header & Navigation Bar */}
        <header style={{ background: serviceMode ? '#151833' : '#1E2247', color: '#FFFFFF', padding: '16px 24px', borderRadius: '14px', borderBottom: '3px solid #C8A24B', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px', boxShadow: '0 8px 24px rgba(30, 34, 71, 0.15)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '36px', width: 'auto' }} />
            <div>
              <h1 style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', margin: 0, letterSpacing: '-0.01em' }}>
                Flo's Deli • Vandaag
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px' }}>
                <span style={{ fontSize: '11px', color: '#C8A24B', fontWeight: 600 }}>Dinsdag 11 augustus 2026</span>
                <span style={{ fontSize: '10px', background: 'rgba(16, 185, 129, 0.2)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '12px', padding: '1px 8px', fontWeight: 700 }}>● ONLINE</span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <Link href="/manager" style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}>
              📋 Vandaag Tijdlijn
            </Link>
            <Link href="/manager/host-chat" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}>
              🤖 Host AI Chat
            </Link>
            <Link href="/manager/briefing" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}>
              📄 Briefing
            </Link>
            <Link href="/manager/onboarding" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}>
              ⚙️ Onboarding
            </Link>
            <Link href="/manager/self-check" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}>
              🩺 Self-Check
            </Link>
          </nav>

          <button
            id="open-walkin-btn"
            onClick={() => setShowWalkInModal(true)}
            style={{ background: '#C8A24B', color: '#1E2247', border: 'none', borderRadius: '8px', padding: '10px 18px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '40px' }}
          >
            + Walk-In Registreren
          </button>
        </header>

      {/* Servicemodus Toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: cardBg, padding: '10px 16px', borderRadius: '8px', border: `1px solid ${borderColor}` }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: textMain }}>
          {serviceMode ? 'Servicemodus (Donker)' : 'Standaard Thema (Licht)'}
        </span>
        <button
          onClick={() => setServiceMode(!serviceMode)}
          style={{ background: serviceMode ? '#C8A24B' : '#1E2247', color: serviceMode ? '#1E2247' : '#FFFFFF', border: 'none', borderRadius: '20px', padding: '6px 14px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', minHeight: '36px' }}
        >
          {serviceMode ? 'Wissel naar Licht' : 'Wissel naar Servicemodus'}
        </button>
      </div>

      {/* PROACTIEVE KAARTEN STACK (CHAPTER 7 - MAX 3 CARDS) */}
      {activeCards.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '12px', color: textMain, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
                  padding: '16px',
                  boxShadow: serviceMode ? 'none' : '0 4px 14px rgba(30, 34, 71, 0.06)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ background: '#FBF4E6', color: '#1E2247', fontSize: '9px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px', letterSpacing: '0.1em' }}>
                    {card.badge_label}
                  </span>
                  <span style={{ fontSize: '10px', color: textMuted }}>Verloopt over 12u</span>
                </div>

                <h3 style={{ fontSize: '15px', fontWeight: 700, color: textMain, margin: '0 0 4px 0' }}>{card.title}</h3>
                <p style={{ fontSize: '12px', fontWeight: 600, color: '#C8A24B', margin: '0 0 8px 0' }}>{card.subtitle}</p>
                <p style={{ fontSize: '12px', color: textMuted, margin: '0 0 12px 0', lineHeight: 1.5 }}>{card.description}</p>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => handleExecuteCard(card.id)}
                    style={{ flex: 1, background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '6px', padding: '10px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                  >
                    BEVESTIGEN
                  </button>
                  <button
                    onClick={() => handleDismissCard(card.id)}
                    style={{ flex: 1, background: 'transparent', border: `1px solid ${borderColor}`, color: textMuted, borderRadius: '6px', padding: '10px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
                  >
                    AFWIJZEN
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '24px' }}>
        <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: '8px', padding: '14px 10px', textAlign: 'center' }}>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#10b981' }}>{countArrived}</div>
          <div style={{ fontSize: '10px', color: textMuted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: '4px' }}>Aangekomen</div>
        </div>
        <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: '8px', padding: '14px 10px', textAlign: 'center' }}>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#C8A24B' }}>{countExpected}</div>
          <div style={{ fontSize: '10px', color: textMuted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: '4px' }}>Verwacht</div>
        </div>
        <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: '8px', padding: '14px 10px', textAlign: 'center' }}>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#ef4444' }}>{countNoShow}</div>
          <div style={{ fontSize: '10px', color: textMuted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: '4px' }}>No-Shows</div>
        </div>
      </div>

      {/* Chronological Timeline */}
      <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px', color: textMain }}>
        Tijdlijn Vandaag
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {sortedReservations.map(res => {
          const timeStr = res.start_time.substring(11, 16);
          const isNextArrival = res.id === nextArrivalId;

          return (
            <div
              key={res.id}
              style={{
                background: cardBg,
                border: isNextArrival ? '2px solid #C8A24B' : `1px solid ${borderColor}`,
                borderRadius: '10px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                position: 'relative',
              }}
            >
              {isNextArrival && (
                <div style={{ position: 'absolute', top: '-10px', right: '14px', background: '#FBF4E6', color: '#1E2247', border: '1px solid #C8A24B', fontSize: '9px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  VOLGENDE AANKOMST
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '18px', fontWeight: 700, color: '#C8A24B' }}>{timeStr}</span>
                  <div>
                    <h3 style={{ fontSize: '15px', fontWeight: 700, color: textMain, margin: 0 }}>{res.guest_name}</h3>
                    <span style={{ fontSize: '12px', color: textMuted, marginTop: '2px', display: 'block' }}>{res.party_size} pers • Tafel {res.table_numbers.join(', ')} ({res.area_name})</span>
                  </div>
                </div>

                <button
                  id={`profile-btn-${res.id}`}
                  onClick={() => setSelectedGuest(res)}
                  style={{ background: 'transparent', border: `1px solid ${borderColor}`, color: textMain, borderRadius: '6px', padding: '8px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
                >
                  Profiel
                </button>
              </div>

              {res.notes_guest && (
                <div style={{ fontSize: '12px', color: '#1E2247', background: '#FBF4E6', padding: '8px 12px', borderRadius: '6px', borderLeft: '3px solid #C8A24B' }}>
                  Opmerking: {res.notes_guest}
                </div>
              )}

              {/* Status Actions */}
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                {res.status === 'confirmed' && (
                  <>
                    <button
                      onClick={() => handleUpdateStatus(res.id, 'arrived')}
                      style={{ flex: 1, background: 'rgba(16, 185, 129, 0.12)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '6px', padding: '12px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                    >
                      Aangekomen
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(res.id, 'no_show')}
                      style={{ flex: 1, background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '6px', padding: '12px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                    >
                      No-Show
                    </button>
                  </>
                )}
                {res.status === 'arrived' && (
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(16, 185, 129, 0.08)', padding: '10px 14px', borderRadius: '6px', width: '100%' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }}></span>
                    Aangekomen om {timeStr}
                  </div>
                )}
                {res.status === 'no_show' && (
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#ef4444', display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(239, 68, 68, 0.08)', padding: '10px 14px', borderRadius: '6px', width: '100%' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444' }}></span>
                    No-Show (Tafel vrijgegeven)
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 1-Tap Walk-In Modal */}
      {showWalkInModal && (
        <div id="walkin-modal" style={{ position: 'fixed', inset: 0, background: 'rgba(30, 34, 71, 0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 99999 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '12px', padding: '24px', width: '100%', maxWidth: '360px', color: '#1E2247' }}>
            <h2 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '6px', color: '#1E2247' }}>
              Walk-In Toevoegen
            </h2>
            <p style={{ fontSize: '13px', color: '#555555', marginBottom: '20px' }}>Selecteer aantal personen (direct ingeboekt):</p>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
              <button
                onClick={() => setWalkInArea('Binnen')}
                style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #E8EAF1', background: walkInArea === 'Binnen' ? '#1E2247' : '#FFFFFF', color: walkInArea === 'Binnen' ? '#FFFFFF' : '#1E2247', fontWeight: 700, fontSize: '13px', minHeight: '44px' }}
              >
                Binnen
              </button>
              <button
                onClick={() => setWalkInArea('Terras')}
                style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #E8EAF1', background: walkInArea === 'Terras' ? '#1E2247' : '#FFFFFF', color: walkInArea === 'Terras' ? '#FFFFFF' : '#1E2247', fontWeight: 700, fontSize: '13px', minHeight: '44px' }}
              >
                Terras
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '10px', marginBottom: '24px' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                <button
                  key={num}
                  onClick={() => handleCreateWalkIn(num)}
                  style={{ background: '#F8F9FA', border: '1px solid #E8EAF1', color: '#1E2247', borderRadius: '8px', padding: '14px 0', fontSize: '17px', fontWeight: 700, cursor: 'pointer', minHeight: '52px' }}
                >
                  {num}p
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowWalkInModal(false)}
              style={{ width: '100%', background: 'transparent', border: '1px solid #E8EAF1', color: '#555555', borderRadius: '6px', padding: '12px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
            >
              Annuleren
            </button>
          </div>
        </div>
      )}

      {/* Guest Profile Slide-Over Drawer */}
      {selectedGuest && (
        <div id="guest-drawer" style={{ position: 'fixed', inset: 0, background: 'rgba(30, 34, 71, 0.75)', zIndex: 99999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ background: '#FFFFFF', borderLeft: '1px solid #E8EAF1', width: '100%', maxWidth: '380px', height: '100vh', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px', color: '#1E2247' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E8EAF1', paddingBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '19px', fontWeight: 700, color: '#1E2247', margin: 0 }}>{selectedGuest.guest_name}</h2>
                <p style={{ fontSize: '12px', color: '#555555', marginTop: '2px' }}>Gastprofiel • {selectedGuest.visit_count || 1}e bezoek</p>
              </div>
              <button
                onClick={() => setSelectedGuest(null)}
                style={{ background: 'transparent', border: 'none', color: '#555555', fontSize: '20px', cursor: 'pointer', padding: '8px', minHeight: '44px', minWidth: '44px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div><span style={{ color: '#555555' }}>Telefoon:</span> {selectedGuest.phone}</div>
              <div><span style={{ color: '#555555' }}>E-mail:</span> {selectedGuest.email}</div>
              <div><span style={{ color: '#555555' }}>Geboekt:</span> {selectedGuest.start_time.substring(11, 16)} uur ({selectedGuest.party_size} pers, {selectedGuest.area_name})</div>
            </div>

            {selectedGuest.allergies && selectedGuest.allergies.length > 0 && (
              <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', padding: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#ef4444', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '4px' }}>Allergieën & Dieet</div>
                <div style={{ fontSize: '13px', color: '#1E2247' }}>{selectedGuest.allergies.join(', ')}</div>
              </div>
            )}

            {selectedGuest.tags && selectedGuest.tags.length > 0 && (
              <div>
                <div style={{ fontSize: '11px', color: '#555555', marginBottom: '8px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Gast Labels</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {selectedGuest.tags.map(tag => (
                    <span key={tag} style={{ background: '#FBF4E6', color: '#1E2247', border: '1px solid #C8A24B', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 600 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedGuest.notes_guest && (
              <div>
                <div style={{ fontSize: '11px', color: '#555555', marginBottom: '6px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Opmerking Gast</div>
                <div style={{ background: '#FBF4E6', border: '1px solid #C8A24B', padding: '12px', borderRadius: '6px', fontSize: '13px', color: '#1E2247' }}>
                  {selectedGuest.notes_guest}
                </div>
              </div>
            )}

            <button
              onClick={() => setSelectedGuest(null)}
              style={{ marginTop: 'auto', background: '#1E2247', border: 'none', color: '#FFFFFF', borderRadius: '6px', padding: '14px', fontWeight: 700, fontSize: '13px', letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}
            >
              Sluiten
            </button>
          </div>
        </div>
      )}

    </div>
    </div>
  );
}
