'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { sortReservationsChronologically, ReservationItem } from '@/lib/manager/managerUtils';

export default function ManagerDashboard() {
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

  // Strict chronological sorting
  const sortedReservations = sortReservationsChronologically(reservations);

  // Find next upcoming confirmed reservation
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

  return (
    <div style={{ background: '#121215', color: '#F5F2EC', minHeight: '100vh', padding: '24px 16px', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", maxWidth: '440px', margin: '0 auto' }}>
      
      {/* Top Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', background: '#1C1C21', padding: '18px 20px', borderRadius: '10px', border: '1px solid rgba(245, 242, 236, 0.08)' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '20px', fontWeight: 600, color: '#F5F2EC', letterSpacing: '-0.01em', margin: 0 }}>
            Flo's Deli • Vandaag
          </h1>
          <p style={{ fontSize: '12px', color: '#9A9893', marginTop: '3px', letterSpacing: '0.02em' }}>Zaterdag 8 augustus 2026</p>
        </div>
        <button
          id="open-walkin-btn"
          onClick={() => setShowWalkInModal(true)}
          style={{ background: '#C8A24B', color: '#121215', border: 'none', borderRadius: '6px', padding: '10px 16px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
        >
          + Walk-In
        </button>
      </header>

      {/* Navigation Link to De Host Assistente Chat */}
      <div style={{ marginBottom: '20px' }}>
        <Link
          href="/manager/host-chat"
          id="open-host-chat-btn"
          style={{ display: 'block', textDecoration: 'none', background: 'rgba(200, 162, 75, 0.12)', border: '1px solid rgba(200, 162, 75, 0.3)', color: '#C8A24B', borderRadius: '8px', padding: '12px 16px', textAlign: 'center', fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}
        >
          De Host Assistente Chat (7 Niveaus) →
        </Link>
      </div>

      {/* Live Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '28px' }}>
        <div style={{ background: '#1C1C21', border: '1px solid rgba(245, 242, 236, 0.08)', borderRadius: '8px', padding: '14px 10px', textAlign: 'center' }}>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#10b981', fontFamily: "'Playfair Display', serif" }}>{countArrived}</div>
          <div style={{ fontSize: '10px', color: '#9A9893', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: '4px' }}>Aangekomen</div>
        </div>
        <div style={{ background: '#1C1C21', border: '1px solid rgba(245, 242, 236, 0.08)', borderRadius: '8px', padding: '14px 10px', textAlign: 'center' }}>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#C8A24B', fontFamily: "'Playfair Display', serif" }}>{countExpected}</div>
          <div style={{ fontSize: '10px', color: '#9A9893', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: '4px' }}>Verwacht</div>
        </div>
        <div style={{ background: '#1C1C21', border: '1px solid rgba(245, 242, 236, 0.08)', borderRadius: '8px', padding: '14px 10px', textAlign: 'center' }}>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#ef4444', fontFamily: "'Playfair Display', serif" }}>{countNoShow}</div>
          <div style={{ fontSize: '10px', color: '#9A9893', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: '4px' }}>No-Shows</div>
        </div>
      </div>

      {/* Chronological Timeline */}
      <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '18px', fontWeight: 600, marginBottom: '16px', color: '#F5F2EC' }}>
        Tijdlijn Vandaag
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {sortedReservations.map(res => {
          const timeStr = res.start_time.substring(11, 16);
          const isNextArrival = res.id === nextArrivalId;

          return (
            <div
              key={res.id}
              style={{
                background: '#1C1C21',
                border: isNextArrival ? '1px solid rgba(200, 162, 75, 0.5)' : '1px solid rgba(245, 242, 236, 0.08)',
                borderRadius: '10px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                position: 'relative',
              }}
            >
              {isNextArrival && (
                <div style={{ position: 'absolute', top: '-10px', right: '14px', background: '#121215', color: '#C8A24B', border: '1px solid rgba(200, 162, 75, 0.4)', fontSize: '9px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  Volgende Aankomst
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '18px', fontWeight: 700, color: '#C8A24B', fontFamily: "'Playfair Display', serif" }}>{timeStr}</span>
                  <div>
                    <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#F5F2EC', margin: 0 }}>{res.guest_name}</h3>
                    <span style={{ fontSize: '12px', color: '#9A9893', marginTop: '2px', display: 'block' }}>{res.party_size} pers • Tafel {res.table_numbers.join(', ')} ({res.area_name})</span>
                  </div>
                </div>

                <button
                  id={`profile-btn-${res.id}`}
                  onClick={() => setSelectedGuest(res)}
                  style={{ background: 'transparent', border: '1px solid rgba(245, 242, 236, 0.15)', color: '#F5F2EC', borderRadius: '6px', padding: '8px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
                >
                  Profiel
                </button>
              </div>

              {res.notes_guest && (
                <div style={{ fontSize: '12px', color: '#C8A24B', background: 'rgba(200, 162, 75, 0.08)', padding: '8px 12px', borderRadius: '6px', borderLeft: '2px solid #C8A24B' }}>
                  Opmerking: {res.notes_guest}
                </div>
              )}

              {/* Status Actions */}
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                {res.status === 'confirmed' && (
                  <>
                    <button
                      onClick={() => handleUpdateStatus(res.id, 'arrived')}
                      style={{ flex: 1, background: 'rgba(16, 185, 129, 0.12)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '6px', padding: '12px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
                    >
                      Aangekomen
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(res.id, 'no_show')}
                      style={{ flex: 1, background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '6px', padding: '12px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '44px' }}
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
        <div id="walkin-modal" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 99999 }}>
          <div style={{ background: '#1C1C21', border: '1px solid rgba(245, 242, 236, 0.12)', borderRadius: '12px', padding: '24px', width: '100%', maxWidth: '360px' }}>
            <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '20px', fontWeight: 600, marginBottom: '6px' }}>
              Walk-In Toevoegen
            </h2>
            <p style={{ fontSize: '13px', color: '#9A9893', marginBottom: '20px' }}>Selecteer aantal personen (direct ingeboekt):</p>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
              <button
                onClick={() => setWalkInArea('Binnen')}
                style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid rgba(245, 242, 236, 0.12)', background: walkInArea === 'Binnen' ? '#C8A24B' : '#121215', color: walkInArea === 'Binnen' ? '#121215' : '#F5F2EC', fontWeight: 700, fontSize: '13px', minHeight: '44px' }}
              >
                Binnen
              </button>
              <button
                onClick={() => setWalkInArea('Terras')}
                style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid rgba(245, 242, 236, 0.12)', background: walkInArea === 'Terras' ? '#C8A24B' : '#121215', color: walkInArea === 'Terras' ? '#121215' : '#F5F2EC', fontWeight: 700, fontSize: '13px', minHeight: '44px' }}
              >
                Terras
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '10px', marginBottom: '24px' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                <button
                  key={num}
                  onClick={() => handleCreateWalkIn(num)}
                  style={{ background: '#121215', border: '1px solid rgba(245, 242, 236, 0.12)', color: '#F5F2EC', borderRadius: '8px', padding: '14px 0', fontSize: '17px', fontWeight: 700, fontFamily: "'Playfair Display', serif", cursor: 'pointer', minHeight: '52px' }}
                >
                  {num}p
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowWalkInModal(false)}
              style={{ width: '100%', background: 'transparent', border: '1px solid rgba(245, 242, 236, 0.12)', color: '#9A9893', borderRadius: '6px', padding: '12px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
            >
              Annuleren
            </button>
          </div>
        </div>
      )}

      {/* Guest Profile Slide-Over Drawer */}
      {selectedGuest && (
        <div id="guest-drawer" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 99999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ background: '#1C1C21', borderLeft: '1px solid rgba(245, 242, 236, 0.12)', width: '100%', maxWidth: '380px', height: '100vh', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(245, 242, 236, 0.08)', paddingBottom: '16px' }}>
              <div>
                <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '20px', fontWeight: 600, color: '#F5F2EC', margin: 0 }}>{selectedGuest.guest_name}</h2>
                <p style={{ fontSize: '12px', color: '#9A9893', marginTop: '2px' }}>Gastprofiel • {selectedGuest.visit_count || 1}e bezoek</p>
              </div>
              <button
                onClick={() => setSelectedGuest(null)}
                style={{ background: 'transparent', border: 'none', color: '#9A9893', fontSize: '20px', cursor: 'pointer', padding: '8px', minHeight: '44px', minWidth: '44px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '12px', color: '#F5F2EC' }}>
              <div><span style={{ color: '#9A9893' }}>Telefoon:</span> {selectedGuest.phone}</div>
              <div><span style={{ color: '#9A9893' }}>E-mail:</span> {selectedGuest.email}</div>
              <div><span style={{ color: '#9A9893' }}>Geboekt:</span> {selectedGuest.start_time.substring(11, 16)} uur ({selectedGuest.party_size} pers, {selectedGuest.area_name})</div>
            </div>

            {selectedGuest.allergies && selectedGuest.allergies.length > 0 && (
              <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', padding: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#ef4444', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '4px' }}>Allergieën & Dieet</div>
                <div style={{ fontSize: '13px', color: '#F5F2EC' }}>{selectedGuest.allergies.join(', ')}</div>
              </div>
            )}

            {selectedGuest.tags && selectedGuest.tags.length > 0 && (
              <div>
                <div style={{ fontSize: '11px', color: '#9A9893', marginBottom: '8px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Gast Labels</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {selectedGuest.tags.map(tag => (
                    <span key={tag} style={{ background: 'rgba(200, 162, 75, 0.15)', color: '#C8A24B', border: '1px solid rgba(200, 162, 75, 0.3)', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 600 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedGuest.notes_guest && (
              <div>
                <div style={{ fontSize: '11px', color: '#9A9893', marginBottom: '6px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Opmerking Gast</div>
                <div style={{ background: '#121215', border: '1px solid rgba(245, 242, 236, 0.08)', padding: '12px', borderRadius: '6px', fontSize: '13px', color: '#C8A24B' }}>
                  {selectedGuest.notes_guest}
                </div>
              </div>
            )}

            <button
              onClick={() => setSelectedGuest(null)}
              style={{ marginTop: 'auto', background: '#121215', border: '1px solid rgba(245, 242, 236, 0.12)', color: '#F5F2EC', borderRadius: '6px', padding: '14px', fontWeight: 700, fontSize: '13px', letterSpacing: '0.04em', textTransform: 'uppercase', cursor: 'pointer', minHeight: '48px' }}
            >
              Sluiten
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
