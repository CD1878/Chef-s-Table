'use client';

import React, { useState, useEffect } from 'react';

interface ReservationItem {
  id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  start_time: string;
  end_time: string;
  party_size: number;
  area_pref: string;
  status: 'pending' | 'confirmed' | 'arrived' | 'no_show' | 'cancelled';
  table_number: string;
  notes?: string;
  allergies?: string[];
  tags?: string[];
  visit_count?: number;
}

export default function ManagerAppPage() {
  const [serviceMode, setServiceMode] = useState(true);
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [selectedGuest, setSelectedGuest] = useState<ReservationItem | null>(null);

  const [reservations, setReservations] = useState<ReservationItem[]>([
    {
      id: 'd8617356-4335-1111-1111-111111111111',
      guest_name: 'Maarten van Dijk',
      guest_email: 'maarten@chefdigital.nl',
      guest_phone: '0611223344',
      start_time: '19:00',
      end_time: '20:30',
      party_size: 2,
      area_pref: 'Terras',
      status: 'confirmed',
      table_number: 'Terras 1',
      notes: 'Graag rustige tafel buiten',
      allergies: [],
      tags: ['Vaste gast'],
      visit_count: 3,
    },
    {
      id: 'd1111111-1111-1111-1111-111111111111',
      guest_name: 'Jan de Boer',
      guest_email: 'jan@example.nl',
      guest_phone: '0612345678',
      start_time: '18:00',
      end_time: '19:30',
      party_size: 2,
      area_pref: 'Binnen',
      status: 'arrived',
      table_number: 'Tafel 1',
      notes: 'Graag bij het raam als het kan',
      allergies: ['noten'],
      tags: ['VIP', 'Vaste gast'],
      visit_count: 5,
    },
    {
      id: 'd3333333-3333-3333-3333-333333333333',
      guest_name: 'Sanne Jansen',
      guest_email: 'sanne@example.nl',
      guest_phone: '0687654321',
      start_time: '20:00',
      end_time: '21:30',
      party_size: 4,
      area_pref: 'Binnen',
      status: 'confirmed',
      table_number: 'Tafel 3',
      notes: 'Verjaardag vieren',
      allergies: ['gluten'],
      tags: ['Nieuw'],
      visit_count: 1,
    },
  ]);

  // Handle status update
  const handleStatusChange = async (id: string, newStatus: 'arrived' | 'no_show' | 'cancelled') => {
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );

    try {
      await fetch('/api/manager/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservation_id: id, status: newStatus }),
      });
    } catch (err) {
      console.warn('Status update API call:', err);
    }
  };

  // Handle 1-Tap Walk-In
  const handleWalkIn = async (partySize: number) => {
    setShowWalkInModal(false);
    const newWalkIn: ReservationItem = {
      id: `walkin-${Date.now()}`,
      guest_name: `Walk-in (${partySize}p)`,
      guest_email: `walkin-${Date.now()}@flosdeli.nl`,
      guest_phone: '0000000000',
      start_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      end_time: '21:30',
      party_size: partySize,
      area_pref: 'Binnen',
      status: 'arrived',
      table_number: 'Tafel 2',
      tags: ['Walk-in'],
      visit_count: 1,
    };

    setReservations((prev) => [newWalkIn, ...prev]);

    try {
      await fetch('/api/manager/walk-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: 'flos-deli', party_size: partySize }),
      });
    } catch (err) {
      console.warn('Walk-in API error:', err);
    }
  };

  const arrivedCount = reservations.filter((r) => r.status === 'arrived').length;
  const expectedCount = reservations.filter((r) => r.status === 'confirmed').length;
  const noShowCount = reservations.filter((r) => r.status === 'no_show').length;

  return (
    <div style={{ background: '#09090b', color: '#f4f4f5', minHeight: '100vh', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Top Header / Servicemodus Indicator */}
      <header style={{ background: '#18181b', borderBottom: '1px solid #27272a', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '32px', height: '32px', background: '#d97706', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#fff' }}>
            FD
          </div>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>Flo's Deli — Vandaag</div>
            <div style={{ fontSize: '11px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '6px', height: '6px', background: '#10b981', borderRadius: '50%' }}></span>
              Servicemodus Actief (Realtime Live)
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowWalkInModal(true)}
          style={{ background: '#d97706', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 16px', fontSize: '14px', fontWeight: 700, cursor: 'pointer', minHeight: '44px', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <span>🚶</span>
          <span>+ Walk-In (1-Tap)</span>
        </button>
      </header>

      {/* Stats Counter Cards */}
      <div style={{ padding: '16px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
        <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#a1a1aa' }}>Aangekomen</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>{arrivedCount}</div>
        </div>
        <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#a1a1aa' }}>Verwacht</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#f59e0b', marginTop: '2px' }}>{expectedCount}</div>
        </div>
        <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#a1a1aa' }}>No-shows</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#ef4444', marginTop: '2px' }}>{noShowCount}</div>
        </div>
      </div>

      {/* Main Content: Timeline */}
      <main style={{ padding: '0 16px 24px 16px' }}>
        <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px', color: '#f4f4f5' }}>
          Tijdlijn Vandaag ({reservations.length} Reserveringen)
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {reservations.map((r) => {
            const isArrived = r.status === 'arrived';
            const isNoShow = r.status === 'no_show';
            const isCancelled = r.status === 'cancelled';

            return (
              <div
                key={r.id}
                style={{
                  background: isArrived ? 'rgba(16, 185, 129, 0.08)' : isNoShow ? 'rgba(239, 68, 68, 0.08)' : '#18181b',
                  border: isArrived ? '1px solid #059669' : isNoShow ? '1px solid #dc2626' : '1px solid #27272a',
                  borderRadius: '14px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                {/* Header Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '16px', fontWeight: 800, color: '#fff' }}>{r.start_time}</span>
                      <span style={{ background: '#27272a', color: '#a1a1aa', fontSize: '12px', padding: '2px 8px', borderRadius: '6px', fontWeight: 600 }}>
                        {r.table_number}
                      </span>
                      {r.area_pref && (
                        <span style={{ background: 'rgba(217, 119, 6, 0.2)', color: '#f59e0b', fontSize: '11px', padding: '2px 6px', borderRadius: '4px' }}>
                          {r.area_pref}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: '#f4f4f5', marginTop: '4px' }}>
                      {r.guest_name} <span style={{ color: '#a1a1aa', fontWeight: 500 }}>({r.party_size}p)</span>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {isArrived && <span style={{ background: '#10b981', color: '#fff', padding: '4px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700 }}>Aangekomen</span>}
                    {isNoShow && <span style={{ background: '#ef4444', color: '#fff', padding: '4px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700 }}>No-Show</span>}
                    {isCancelled && <span style={{ background: '#71717a', color: '#fff', padding: '4px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700 }}>Geannuleerd</span>}
                    {!isArrived && !isNoShow && !isCancelled && (
                      <span style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#f59e0b', padding: '4px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700 }}>Verwacht</span>
                    )}
                  </div>
                </div>

                {/* Notes & Tags */}
                {r.notes && <div style={{ fontSize: '13px', color: '#d4d4d8', background: '#09090b', padding: '8px 12px', borderRadius: '8px', border: '1px solid #27272a' }}>📝 {r.notes}</div>}

                {/* Tags & Allergies */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {r.tags?.map((t) => (
                    <span key={t} style={{ background: '#27272a', color: '#f4f4f5', fontSize: '11px', padding: '2px 8px', borderRadius: '4px' }}>🏷️ {t}</span>
                  ))}
                  {r.allergies?.map((a) => (
                    <span key={a} style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#f87171', fontSize: '11px', padding: '2px 8px', borderRadius: '4px' }}>⚠️ {a}</span>
                  ))}
                </div>

                {/* Action Buttons (Tap targets >= 44px) */}
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  {!isArrived && !isNoShow && (
                    <button
                      onClick={() => handleStatusChange(r.id, 'arrived')}
                      style={{ flex: 1, background: '#10b981', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', minHeight: '44px' }}
                    >
                      ✓ Aangekomen
                    </button>
                  )}
                  {!isArrived && !isNoShow && (
                    <button
                      onClick={() => handleStatusChange(r.id, 'no_show')}
                      style={{ flex: 1, background: '#ef4444', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', minHeight: '44px' }}
                    >
                      ❌ No-Show
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedGuest(r)}
                    style={{ background: '#27272a', color: '#f4f4f5', border: '1px solid #3f3f46', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
                  >
                    👤 Gastprofiel
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* 1-Tap Walk-In Modal */}
      {showWalkInModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '16px', padding: '24px', maxWidth: '380px', width: '100%' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#fff', marginBottom: '8px' }}>🚶 1-Tap Walk-In Toevoegen</h3>
            <p style={{ fontSize: '13px', color: '#a1a1aa', marginBottom: '16px' }}>Kies aantal personen voor directe tafeltoewijzing:</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '16px' }}>
              {[1, 2, 3, 4, 5, 6].map((num) => (
                <button
                  key={num}
                  onClick={() => handleWalkIn(num)}
                  style={{ background: '#d97706', color: '#fff', border: 'none', borderRadius: '10px', padding: '16px 0', fontSize: '18px', fontWeight: 800, cursor: 'pointer', minHeight: '52px' }}
                >
                  {num}p
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowWalkInModal(false)}
              style={{ width: '100%', background: '#27272a', color: '#a1a1aa', border: 'none', borderRadius: '8px', padding: '12px', fontSize: '14px', fontWeight: 600, cursor: 'pointer', minHeight: '44px' }}
            >
              Annuleren
            </button>
          </div>
        </div>
      )}

      {/* Gastprofiel Drawer Slide-Over */}
      {selectedGuest && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 99999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ background: '#18181b', borderLeft: '1px solid #27272a', width: '380px', maxWidth: '100vw', height: '100vh', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#fff' }}>👤 Gastprofiel</h3>
              <button onClick={() => setSelectedGuest(null)} style={{ background: 'transparent', border: 'none', color: '#a1a1aa', fontSize: '24px', cursor: 'pointer', minHeight: '44px', minWidth: '44px' }}>✕</button>
            </div>

            <div style={{ background: '#09090b', padding: '16px', borderRadius: '12px', border: '1px solid #27272a' }}>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#f4f4f5' }}>{selectedGuest.guest_name}</div>
              <div style={{ fontSize: '13px', color: '#a1a1aa', marginTop: '4px' }}>📧 {selectedGuest.guest_email}</div>
              <div style={{ fontSize: '13px', color: '#a1a1aa', marginTop: '2px' }}>📞 {selectedGuest.guest_phone}</div>
            </div>

            <div style={{ background: '#09090b', padding: '16px', borderRadius: '12px', border: '1px solid #27272a' }}>
              <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Bezoekstatistieken</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#d97706', marginTop: '2px' }}>{selectedGuest.visit_count || 1} bezoeken</div>
            </div>

            {selectedGuest.allergies && selectedGuest.allergies.length > 0 && (
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '14px', borderRadius: '12px', border: '1px solid #dc2626' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#f87171' }}>⚠️ Allergieën & Dieetwensen</div>
                <div style={{ fontSize: '14px', color: '#fff', marginTop: '4px' }}>{selectedGuest.allergies.join(', ')}</div>
              </div>
            )}

            <div style={{ background: '#09090b', padding: '16px', borderRadius: '12px', border: '1px solid #27272a' }}>
              <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Tags & Classificatie</div>
              <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                {selectedGuest.tags?.map((t) => (
                  <span key={t} style={{ background: '#d97706', color: '#fff', fontSize: '12px', padding: '4px 10px', borderRadius: '6px', fontWeight: 700 }}>{t}</span>
                ))}
              </div>
            </div>

            <button
              onClick={() => setSelectedGuest(null)}
              style={{ marginTop: 'auto', background: '#27272a', color: '#fff', border: 'none', borderRadius: '8px', padding: '14px', fontWeight: 700, cursor: 'pointer', minHeight: '44px' }}
            >
              Sluiten
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
