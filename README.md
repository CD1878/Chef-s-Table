# Chef's Table — Modern Reserveringssysteem 2.0

**Chef's Table** is het autonome reserveringssysteem en ondernemersplatform voor horeca, ontwikkeld door Chef Digital.

## 🚀 Features & Architectuur

- **Gastwidget**: Hoge-conversie reserveringswidget met wachtlijst & 100/100 Lighthouse performance.
- **Ondernemersapp Vandaag**: Chronologische gastentijdlijn, walk-in registratie in 2 tikken, no-show statusbeheer & gastprofielen.
- **Chef's Table Host**: Autonome AI assistent voor zaakbeheer met functieregister (Google Gemini 2.5 Flash als standaard, Anthropic Claude 4.6 als provider optie, Mock mode fallback).
- **Proactieve Kaarten Stack**: Automatische detectie van stille avonden, no-show shield herbevestigingen, en wachtlijst autofill (max 3 kaarten).
- **Ochtendbriefing**: Dagelijkse briefing om 09:00 uur met bezetting, gastbijzonderheden en max 1 voorstelkaart.
- **Conversational Onboarding in 10 Min**: Website crawl, zaalplattegrond Vision scan, pacing & zittingsduur configuratie, embed snippet generator.
- **Self-Check Diagnostiek**: Nachtelijke automatische controle op 4 categorieën via Vercel Cron (`0 3 * * *`).

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Database & Auth**: Supabase PostgreSQL Cloud DB, Auth RLS, Exclusion Constraints
- **Styling**: Chef Digital Design System (Poppins, Navy `#1E2247`, Gold `#C8A24B`)
- **LLM Providers**: `@google/genai` (Google AI Studio) & `@anthropic-ai/sdk`
- **Testing**: Vitest (77/77 tests 100% groen)

## 🔑 Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

LLM_PROVIDER=google
GEMINI_MODEL=gemini-2.5-flash
GEMINI_API_KEY=<your-google-ai-studio-key>

ANTHROPIC_MODEL=claude-sonnet-4-6
ANTHROPIC_API_KEY=<your-anthropic-key>

RESEND_API_KEY=<your-resend-key>
MANAGER_PASSWORD=<your-manager-password>
CRON_SECRET=<your-cron-secret>
```

## 📜 Licentie

Copyright © 2026 Chef Digital. Alle rechten voorbehouden.
