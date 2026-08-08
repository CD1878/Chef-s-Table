'use client';

import React, { useState } from 'react';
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
    <div style={{ background: '#09090b', color: '#f4f4f5', minHeight: '100vh', padding: '16px', fontFamily: 'system-ui, -apple-system, sans-serif', maxWidth: '480px', margin: '0 auto' }}>
      
      {/* Top Bar - Clean formatting without em-dashes */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', background: '#18181b', padding: '14px 16px', borderRadius: '12px', border: '1px solid #27272a' }}>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: 700, color: '#ffffff' }}>Flo's Deli • Vandaag</h1>
          <p style={{ fontSize: '12px', color: '#a1a1aa', marginTop: '2px' }}>Zaterdag 8 augustus 2026</p>
        </div>
        <button
          id="open-walkin-btn"
          onClick={() => setShowWalkInModal(true)}
          style={{ background: '#d97706', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', minHeight: '44px' }}
        >
          + Walk-In
        </button>
      </header>

      {/* Live Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '20px' }}>
        <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#10b981' }}>{countArrived}</div>
          <div style={{ fontSize: '11px', color: '#a1a1aa', fontWeight: 600 }}>AANGEKOMEN</div>
        </div>
        <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#f59e0b' }}>{countExpected}</div>
          <div style={{ fontSize: '11px', color: '#a1a1aa', fontWeight: 600 }}>VERWACHT</div>
        </div>
        <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#ef4444' }}>{countNoShow}</div>
          <div style={{ fontSize: '11px', color: '#a1a1aa', fontWeight: 600 }}>NO-SHOWS</div>
        </div>
      </div>

      {/* Chronological Timeline */}
      <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '12px', color: '#f4f4f5' }}>Tijdlijn Vandaag</h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {sortedReservations.map(res => {
          const timeStr = res.start_time.substring(11, 16);
          const isNextArrival = res.id === nextArrivalId;

          return (
            <div
              key={res.id}
              style={{
                background: '#18181b',
                border: isNextArrival ? '2px solid #d97706' : '1px solid #27272a',
                borderRadius: '12px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                position: 'relative',
              }}
            >
              {isNextArrival && (
                <div style={{ position: 'absolute', top: '-10px', right: '12px', background: '#d97706', color: '#fff', fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
                  ⚡ Volgende Aankomst
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '18px', fontWeight: 800, color: '#d97706' }}>{timeStr}</span>
                  <div>
                    <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#ffffff' }}>{res.guest_name}</h3>
                    <span style={{ fontSize: '12px', color: '#a1a1aa' }}>{res.party_size} pers • Tafel {res.table_numbers.join(', ')} ({res.area_name})</span>
                  </div>
                </div>

                <button
                  id={`profile-btn-${res.id}`}
                  onClick={() => setSelectedGuest(res)}
                  style={{ background: '#27272a', border: '1px solid #3f3f46', color: '#f4f4f5', borderRadius: '6px', padding: '6px 10px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
                >
                  👤 Profiel
                </button>
              </div>

              {res.notes_guest && (
                <div style={{ fontSize: '12px', color: '#f59e0b', background: 'rgba(245, 158, 11, 0.1)', padding: '6px 10px', borderRadius: '6px', borderLeft: '3px solid #f59e0b' }}>
                  💬 {res.notes_guest}
                </div>
              )}

              {/* Status Action Buttons */}
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                {res.status === 'confirmed' && (
                  <>
                    <button
                      onClick={() => handleUpdateStatus(res.id, 'arrived')}
                      style={{ flex: 1, background: '#10b981', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', minHeight: '44px' }}
                    >
                      ✓ Aangekomen
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(res.id, 'no_show')}
                      style={{ flex: 1, background: '#ef4444', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', minHeight: '44px' }}
                    >
                      ❌ No-Show
                    </button>
                  </>
                )}
                {res.status === 'arrived' && (
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#10b981', background: 'rgba(16, 185, 129, 0.15)', padding: '8px 12px', borderRadius: '6px', width: '100%', textAlign: 'center' }}>
                    ✓ Aangekomen om {timeStr}
                  </div>
                )}
                {res.status === 'no_show' && (
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#ef4444', background: 'rgba(239, 68, 68, 0.15)', padding: '8px 12px', borderRadius: '6px', width: '100%', textAlign: 'center' }}>
                    ❌ No-Show (Tafel Vrijgegeven)
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 1-Tap Walk-In Modal */}
      {showWalkInModal && (
        <div id="walkin-modal" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 99999 }}>
          <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '16px', padding: '20px', width: '100%', maxWidth: '360px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>+ Walk-In Toevoegen</h2>
            <p style={{ fontSize: '13px', color: '#a1a1aa', marginBottom: '16px' }}>Kies aantal personen (1-tap direct ingeboekt):</p>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <button
                onClick={() => setWalkInArea('Binnen')}
                style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #3f3f46', background: walkInArea === 'Binnen' ? '#d97706' : '#09090b', color: '#fff', fontWeight: 600, minHeight: '44px' }}
              >
                Binnen
              </button>
              <button
                onClick={() => setWalkInArea('Terras')}
                style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #3f3f46', background: walkInArea === 'Terras' ? '#d97706' : '#09090b', color: '#fff', fontWeight: 600, minHeight: '44px' }}
              >
                Terras
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '10px', marginBottom: '20px' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                <button
                  key={num}
                  onClick={() => handleCreateWalkIn(num)}
                  style={{ background: '#27272a', border: '1px solid #3f3f46', color: '#ffffff', borderRadius: '10px', padding: '16px 0', fontSize: '18px', fontWeight: 800, cursor: 'pointer', minHeight: '52px' }}
                >
                  {num}p
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowWalkInModal(false)}
              style={{ width: '100%', background: 'transparent', border: '1px solid #3f3f46', color: '#a1a1aa', borderRadius: '8px', padding: '10px', fontSize: '13px', cursor: 'pointer', minHeight: '44px' }}
            >
              Annuleren
            </button>
          </div>
        </div>
      )}

      {/* Guest Profile Slide-Over Drawer */}
      {selectedGuest && (
        <div id="guest-drawer" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 99999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ background: '#18181b', borderLeft: '1px solid #27272a', width: '100%', maxWidth: '380px', height: '100vh', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #27272a', paddingBottom: '12px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#fff' }}>{selectedGuest.guest_name}</h2>
                <p style={{ fontSize: '12px', color: '#a1a1aa' }}>Gastprofiel • {selectedGuest.visit_count || 1}e bezoek</p>
              </div>
              <button
                onClick={() => setSelectedGuest(null)}
                style={{ background: 'transparent', border: 'none', color: '#a1a1aa', fontSize: '24px', cursor: 'pointer', minHeight: '44px', minWidth: '44px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div><b>📞 Telefoon:</b> {selectedGuest.phone}</div>
              <div><b>✉️ E-mail:</b> {selectedGuest.email}</div>
              <div><b>📍 Geboekt:</b> {selectedGuest.start_time.substring(11, 16)} uur ({selectedGuest.party_size} pers, {selectedGuest.area_name})</div>
            </div>

            {selectedGuest.allergies && selectedGuest.allergies.length > 0 && (
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', padding: '10px' }}>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#ef4444', marginBottom: '4px' }}>⚠️ ALLERGIEËN & DIEET</div>
                <div style={{ fontSize: '13px', color: '#fff' }}>{selectedGuest.allergies.join(', ')}</div>
              </div>
            )}

            {selectedGuest.tags && selectedGuest.tags.length > 0 && (
              <div>
                <div style={{ fontSize: '12px', color: '#a1a1aa', marginBottom: '6px', fontWeight: 600 }}>GAST TAGS</div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {selectedGuest.tags.map(tag => (
                    <span key={tag} style={{ background: '#d97706', color: '#fff', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 700 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedGuest.notes_guest && (
              <div>
                <div style={{ fontSize: '12px', color: '#a1a1aa', marginBottom: '4px', fontWeight: 600 }}>OPMERKING GAST</div>
                <div style={{ background: '#09090b', border: '1px solid #27272a', padding: '10px', borderRadius: '8px', fontSize: '13px', color: '#f59e0b' }}>
                  {selectedGuest.notes_guest}
                </div>
              </div>
            )}

            <button
              onClick={() => setSelectedGuest(null)}
              style={{ marginTop: 'auto', background: '#27272a', border: '1px solid #3f3f46', color: '#fff', borderRadius: '8px', padding: '12px', fontWeight: 700, cursor: 'pointer', minHeight: '44px' }}
            >
              Sluiten
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
