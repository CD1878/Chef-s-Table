# Go-Live Checklist — Chef's Table Pilotklant

Dit document beschrijft de exacte actiepunten die uitgevoerd moeten worden om het reserveringssysteem **Chef's Table** van deze publieke demo over te zetten naar een live pilotklant.

---

## 🌐 0. Live Productie Omgeving

- **Vercel Production App**: `https://chefs-table-app.vercel.app`
- **Klantsite Gastwidget**: `https://chefs-table-app.vercel.app/demo`
- **Ondernemersapp Dashboard**: `https://chefs-table-app.vercel.app/manager`
- **GitHub Repository**: `https://github.com/CD1878/chefs-table.git`

---

## 📋 1. Overgebleven Actiepunten (Ondernemers Checklist)

| # | Actiepunt | Omschrijving / Instructie |
|---|---|---|
| 1 | `GEMINI_API_KEY` | Key aanmaken via **Google AI Studio** (`aistudio.google.com`) en toevoegen in Vercel Project Settings (`GEMINI_MODEL=gemini-3.6-flash`). |
| 2 | `RESEND_API_KEY` | Key aanmaken via **Resend.com** en toevoegen in Vercel Project Settings (Sender: `noreply@chefdigital.nl`). |
| 3 | Logo Plaatsen | Vervang `public/chef-digital-logo.png` en `public/chef-digital-logo.svg` door het definitieve logo-bestand van Chef Digital. |
| 4 | LLM-Verificatietest | Voer een natuurlijke taalinstructie in op `/manager/host-chat` (bijv. *"Sluit de zaak op Oudjaarsdag"*) om de live tool calling van `gemini-3.6-flash` te verifiëren. |

---

## 🔑 2. Environment Variables Overzicht (Vercel)

Instellen in **Vercel Project Settings ➔ Environment Variables**:

| Variable | Omschrijving | Bron / Status |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase cloud project URL | Ingesteld op Vercel |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key (client-side read) | Ingesteld op Vercel |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role secret key (server-side ONLY) | Ingesteld op Vercel |
| `LLM_PROVIDER` | Standaard LLM provider (`google` of `anthropic`) | Ingesteld op `google` |
| `GEMINI_MODEL` | Google Gemini modelnaam | Ingesteld op `gemini-3.6-flash` |
| `GEMINI_API_KEY` | Google AI Studio API sleutel | **Wacht op plaatsing door ondernemer** |
| `ANTHROPIC_MODEL` | Anthropic Claude modelnaam (Provider optie) | Ingesteld op `claude-sonnet-4-6` |
| `ANTHROPIC_API_KEY` | Anthropic Claude API sleutel (Provider optie) | Optioneel |
| `RESEND_API_KEY` | Resend e-mail API sleutel | **Wacht op plaatsing door ondernemer** |
| `MANAGER_PASSWORD` | Beveiligingswachtwoord voor `/manager` | Ingesteld op Vercel |
| `CRON_SECRET` | Secret token voor Vercel Cron verificatie | Geroteerd & ingesteld op Vercel |

---

## 🖼️ 3. Huisstijl & Merk-Assets

- **Logo overschrijven**: Vervang `public/chef-digital-logo.png` en `public/chef-digital-logo.svg` door het definitieve logo-bestand van Chef Digital.
- Geen code-aanpassingen nodig: alle UI-componenten verwijzen direct naar `public/chef-digital-logo.png`.

---

## ⏰ 4. Nachtelijke Self-Check Monitoring (Vercel Cron)

- Taak `/api/manager/self-check` geconfigureerd in `vercel.json` om dagelijks om 03:00 uur UTC te draaien.
- Controleert automatisch:
  1. Widget bereikbaarheid & embed integriteit.
  2. E-mail service status.
  3. Reserverings- & tafeltoewijzingsintegriteit.
  4. Openingstijden conflicten.

---

## 🔒 5. Beveiliging & RLS Integrity

- `SUPABASE_SERVICE_ROLE_KEY` staat uitsluitend in Vercel Environment Variables.
- Zod schema-validatie actief op alle Next.js API-routes.
- Toegang tot `/manager/*` afgeschermd achter `chef_manager_session` cookie.
