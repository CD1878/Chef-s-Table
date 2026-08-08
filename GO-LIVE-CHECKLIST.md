# Go-Live Checklist — Chef Digital & De Host Pilotklant

Dit document beschrijft de exacte actiepunten die uitgevoerd moeten worden om het reserveringssysteem van deze publieke demo over te zetten naar een live pilotklant.

---

## 🔑 1. API Keys & Environment Variables (Vercel)

Instellen in **Vercel Project Settings ➔ Environment Variables**:

| Variable | Omschrijving | Bron |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase cloud project URL | Supabase Dashboard ➔ Project Settings ➔ API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key (client-side read) | Supabase Dashboard ➔ Project Settings ➔ API |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role secret key (server-side ONLY) | Supabase Dashboard ➔ Project Settings ➔ API |
| `RESEND_API_KEY` | Resend e-mail API sleutel | Resend.com ➔ API Keys (Sender: `noreply@chefdigital.nl`) |
| `ANTHROPIC_API_KEY` | Anthropic Claude LLM API sleutel | Console.anthropic.com ➔ API Keys |
| `ANTHROPIC_MODEL` | Claude modelnaam | Standaard ingesteld op `claude-sonnet-4-6` |
| `MANAGER_PASSWORD` | Beveiligingswachtwoord voor `/manager` | Eigen ingesteld sterk wachtwoord (demo: `chef2026`) |
| `CRON_SECRET` | Secret token voor Vercel Cron verificatie | Willekeurige geheime string voor cron endpoints |

---

## 🖼️ 2. Huisstijl & Merk-Assets

- **Logo overschrijven**: Vervang `public/chef-digital-logo.png` en `public/chef-digital-logo.svg` door het definitieve logo-bestand van Chef Digital.
- Geen code-aanpassingen nodig: alle UI-componenten verwijzen direct naar `public/chef-digital-logo.png`.

---

## 🤖 3. LLM-Verificatietest (De Host Live Modus)

Zodra `ANTHROPIC_API_KEY` is toegevoegd op Vercel:
1. Open de live Manager App via `/manager/host-chat`.
2. Voer een complexe natuurlijke taal-instructie in (bijv. *"Sluit de zaak op Oudjaarsdag en stuur alle al geboeckte gasten een annuleringsbericht"*).
3. **Verificatie**: Verifieer dat `claude-sonnet-4-6` via Anthropic SDK de functies in het functieregister aanroept en dat De Host de Oranje Bevestigingskaart toont voor akkoord.

---

## ⏰ 4. Nachtelijke Self-Check Monitoring (Vercel Cron)

- Verifieer onder **Vercel Dashboard ➔ Crons** dat de taak `/api/manager/self-check` dagelijks om 03:00 uur UTC draait.
- De self-check controleert automatisch:
  1. Widget bereikbaarheid & embed integriteit.
  2. E-mail service status.
  3. Reserverings- & tafeltoewijzingsintegriteit.
  4. Openingstijden conflicten.

---

## 🔒 5. Beveiliging & RLS Integrity

- `SUPABASE_SERVICE_ROLE_KEY` mag **NOOIT** client-side lekken (staat uitsluitend in Vercel Environment Variables).
- Zod schema-validatie actief op alle Next.js API-routes (`/api/widget/*`, `/api/manager/*`).
- Toegang tot `/manager/*` afgeschermd achter `chef_manager_session` cookie.
