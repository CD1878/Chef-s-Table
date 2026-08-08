# Go-Live Checklist — Chef's Table Pilotklant

Dit document beschrijft de exacte actiepunten die uitgevoerd moeten worden om het reserveringssysteem **Chef's Table** van deze publieke demo over te zetten naar een live pilotklant.

---

## 🌐 0. Live Productie Omgeving

- **Vercel Production App**: `https://chefs-table-app.vercel.app`
- **Klantsite Gastwidget**: `https://chefs-table-app.vercel.app/demo`
- **Ondernemersapp Dashboard**: `https://chefs-table-app.vercel.app/manager`
- **GitHub Repository**: `https://github.com/CD1878/Chef-s-Table.git`

---

## 🔑 1. API Keys & Environment Variables (Vercel)

Instellen in **Vercel Project Settings ➔ Environment Variables**:

| Variable | Omschrijving | Bron |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase cloud project URL | Supabase Dashboard ➔ Project Settings ➔ API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key (client-side read) | Supabase Dashboard ➔ Project Settings ➔ API |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role secret key (server-side ONLY) | Supabase Dashboard ➔ Project Settings ➔ API |
| `LLM_PROVIDER` | Standaard LLM provider (`google` of `anthropic`) | Standaard ingesteld op `google` |
| `GEMINI_MODEL` | Google Gemini modelnaam | Standaard ingesteld op `gemini-3.6-flash` (Actuele nieuwste Flash generatie uit de officiële Google AI Studio documentatie; gekozen vanwege de superieure snelheid, function-calling accuratesse en kostenefficiëntie) |
| `GEMINI_API_KEY` | Google AI Studio API sleutel (Standaard LLM) | **Google AI Studio** (`aistudio.google.com`) ➔ Create API Key |
| `ANTHROPIC_MODEL` | Anthropic Claude modelnaam (Provider optie) | Standaard ingesteld op `claude-sonnet-4-6` |
| `ANTHROPIC_API_KEY` | Anthropic Claude API sleutel (Provider optie) | Console.anthropic.com ➔ API Keys |
| `RESEND_API_KEY` | Resend e-mail API sleutel | Resend.com ➔ API Keys (Sender: `noreply@chefdigital.nl`) |
| `MANAGER_PASSWORD` | Beveiligingswachtwoord voor `/manager` | Sterk gegenereerd wachtwoord |
| `CRON_SECRET` | Secret token voor Vercel Cron verificatie | Willekeurige geheime string voor cron endpoints |

---

## 🖼️ 2. Huisstijl & Merk-Assets

- **Logo overschrijven**: Vervang `public/chef-digital-logo.png` en `public/chef-digital-logo.svg` door het definitieve logo-bestand van Chef Digital.
- Geen code-aanpassingen nodig: alle UI-componenten verwijzen direct naar `public/chef-digital-logo.png`.

---

## 🤖 3. LLM-Verificatietest (Chef's Table Host Live Modus)

Zodra `GEMINI_API_KEY` is toegevoegd op Vercel:
1. Open de live Manager App via `/manager/host-chat`.
2. Voer een complexe natuurlijke taal-instructie in (bijv. *"Sluit de zaak op Oudjaarsdag en stuur alle al geboekte gasten een annuleringsbericht"*).
3. **Verificatie**: Verifieer dat `gemini-3.6-flash` via Google AI Studio API de functies in het functieregister aanroept en dat Chef's Table Host de Oranje Bevestigingskaart toont voor akkoord.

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
