export interface ProactiveCard {
  id: string;
  type: 'stille_avond' | 'noshow_shield' | 'waitlist_autofill';
  title: string;
  subtitle: string;
  description: string;
  badge_label: string;
  details: Record<string, string>;
  action_label: string;
  created_at: string;
  expires_at: string;
  payload: Record<string, any>;
}

/**
 * Generate active proactive cards based on current venue state.
 * Enforces max 3 cards limit.
 */
export function generateProactiveCards(venueState: {
  occupancy_rate: number;
  quiet_date_human?: string;
  high_risk_reservation?: { guest_name: string; party_size: number; start_time: string };
  cancelled_reservation?: { date_human: string; party_size: number; table_name: string };
  waitlist_top_guest?: { guest_name: string; party_size: number; phone: string };
}): ProactiveCard[] {
  const cards: ProactiveCard[] = [];

  // Card 1: Stille Avond Vullen (Occupancy < 30%)
  if (venueState.occupancy_rate < 0.30) {
    const dateStr = venueState.quiet_date_human || 'Woensdag 12 augustus';
    cards.push({
      id: `card-stille-${Date.now()}`,
      type: 'stille_avond',
      title: 'Stille Avond Vullen',
      subtitle: `${dateStr} is momenteel slechts 20% bezet`,
      description: 'Stuur een gerichte uitnodigingsmail naar 25 vaste gasten die de afgelopen 60 dagen niet zijn geweest.',
      badge_label: 'PROACTIEF ADVIES',
      details: {
        Datum: dateStr,
        Bezetting: '20% (slechts 4 tafels gereserveerd)',
        Doelgroep: '25 vaste gasten (laatste bezoek > 60 dagen)',
        'Concept Mail': '"Goedemorgen! Zin in een gezellige avond bij Flo\'s Deli? We hebben woensdag nog een mooie tafel voor u klaarzitten."',
      },
      action_label: 'CONCEPTMAIL VERSTUREN',
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      payload: {
        date: dateStr,
        recipient_count: 25,
        action_type: 'send_quiet_night_campaign',
      },
    });
  }

  // Card 2: No-Show Shield (High Risk Reservation)
  if (venueState.high_risk_reservation) {
    const r = venueState.high_risk_reservation;
    cards.push({
      id: `card-noshow-${Date.now()}`,
      type: 'noshow_shield',
      title: 'No-Show Shield Geactiveerd',
      subtitle: `Risicoboeking: ${r.guest_name} (${r.party_size} pers om ${r.start_time})`,
      description: 'Grote groep nog niet herbevestigd. Stuur een automatische herbevestigings-SMS om no-show te voorkomen.',
      badge_label: 'RISICO PREVENTIE',
      details: {
        Gast: r.guest_name,
        Aantal: `${r.party_size} personen`,
        Tijdstip: `${r.start_time} uur`,
        Risicofactor: 'Grote groep zonder eerdere herbevestiging',
        Voorstel: 'Stuur SMS: "Klopt uw reservering vanavond om 19:30 nog? Antwoord JA om te bevestigen."',
      },
      action_label: 'HERBEVESTIGINGS-SMS STUREN',
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 43200000).toISOString(),
      payload: {
        guest_name: r.guest_name,
        party_size: r.party_size,
        action_type: 'send_noshow_shield_sms',
      },
    });
  }

  // Card 3: Wachtlijst Autofill bij Annulering
  if (venueState.cancelled_reservation && venueState.waitlist_top_guest) {
    const c = venueState.cancelled_reservation;
    const w = venueState.waitlist_top_guest;

    cards.push({
      id: `card-autofill-${Date.now()}`,
      type: 'waitlist_autofill',
      title: 'Wachtlijst Autofill Beschikbaar',
      subtitle: `Tafel vrijgekomen op ${c.date_human} (${c.table_name})`,
      description: `Er staat een geschikte gast op de wachtlijst: ${w.guest_name} (${w.party_size} pers). Direct uitnodigen per SMS?`,
      badge_label: 'DIRECTE OPVULLING',
      details: {
        'Vrijgekomen Tafel': `${c.table_name} (${c.date_human})`,
        Wachtlijstgast: `${w.guest_name} (${w.party_size} pers)`,
        Telefoon: w.phone,
        Voorstel: 'Nodig direct uit per SMS met 15 minuten responstijd',
      },
      action_label: 'WACHTLIJSTGAST UITNODIGEN',
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 21600000).toISOString(),
      payload: {
        guest_name: w.guest_name,
        phone: w.phone,
        party_size: w.party_size,
        action_type: 'invite_waitlist_guest',
      },
    });
  }

  // Enforce Max 3 Cards Rule
  return cards.slice(0, 3);
}
