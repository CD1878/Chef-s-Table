'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ManagerLoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/manager/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        router.push('/manager');
        router.refresh();
      } else {
        setError(data.error || 'Ongeldig wachtwoord');
      }
    } catch (err) {
      setError('Er is een fout opgetreden bij het inloggen.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ background: '#E8EAF1', color: '#1E2247', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', fontFamily: 'Poppins, system-ui, sans-serif' }}>
      <div style={{ background: '#FFFFFF', border: '1px solid #E8EAF1', borderRadius: '16px', padding: '32px 24px', width: '100%', maxWidth: '380px', boxShadow: '0 4px 20px rgba(30, 34, 71, 0.08)' }}>
        
        {/* Header Logo */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <img src="/chef-digital-logo.png" alt="Chef Digital Logo" style={{ height: '36px', width: 'auto', marginBottom: '12px' }} />
          <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#1E2247', margin: 0 }}>
            Manager Inloggen
          </h1>
          <p style={{ fontSize: '12px', color: '#C8A24B', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
            Beveiligd Ondernemersportaal
          </p>
        </div>

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#1E2247', display: 'block', marginBottom: '6px' }}>
              Wachtwoord:
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Vul het manager wachtwoord in"
              required
              style={{ width: '100%', background: '#F8F9FA', border: '1px solid #E8EAF1', borderRadius: '8px', padding: '12px 14px', fontSize: '14px', outline: 'none', color: '#1E2247' }}
            />
          </div>

          {error && (
            <div style={{ background: '#FEE2E2', border: '1px solid #FCA5A5', color: '#991B1B', borderRadius: '8px', padding: '10px 12px', fontSize: '12px', marginBottom: '16px', textAlign: 'center' }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{ width: '100%', background: '#1E2247', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '14px', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', cursor: 'pointer', minHeight: '48px' }}
          >
            {loading ? 'Bezig met inloggen...' : 'Inloggen →'}
          </button>
        </form>

        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '11px', color: '#555555' }}>
          Standaard demo wachtwoord: <code style={{ background: '#F8F9FA', padding: '2px 6px', borderRadius: '4px', border: '1px solid #E8EAF1' }}>chef2026</code>
        </div>
      </div>
    </div>
  );
}
