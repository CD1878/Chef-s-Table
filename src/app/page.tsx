export default function HomePage() {
  return (
    <main style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2rem', color: '#f59e0b', marginBottom: '1rem' }}>
        THE HOST — Reserveringssysteem 2.0
      </h1>
      <p style={{ color: '#a1a1aa', fontSize: '1.1rem', lineHeight: '1.6' }}>
        Fase 0 Fundament is actief. De deterministische engine is geladen met DB-level double-booking exclusion constraints en RLS multi-tenant isolatie.
      </p>
      <div style={{ marginTop: '2rem', padding: '1.5rem', background: '#18181b', borderRadius: '12px', border: '1px solid #27272a' }}>
        <h3 style={{ margin: '0 0 0.5rem 0', color: '#10b981' }}>Fase 0 Status: OK</h3>
        <ul style={{ margin: 0, paddingLeft: '1.2rem', color: '#d4d4d8' }}>
          <li>Deterministische Engine (100% test pass)</li>
          <li>Turnaround Buffer (buffer_min) verwerkt</li>
          <li>DB Exclusion Constraint & Row Locking (Postgres btree_gist)</li>
          <li>RLS Cross-Tenant Isolatie Test Groen</li>
          <li>Europe/Amsterdam Timezone & DST (Zomertijd/Wintertijd) Verwerkt</li>
        </ul>
      </div>
    </main>
  );
}
