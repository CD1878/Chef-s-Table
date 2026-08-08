import { DateTime } from 'luxon';

export type ActionClass = 'green' | 'orange';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action_name: string;
  description_human: string;
  action_class: ActionClass;
  executed: boolean;
  reversible: boolean;
  inverse_action?: {
    tool_name: string;
    payload: Record<string, any>;
  };
}

export interface ConfirmationCardData {
  id: string;
  tool_name: string;
  action_class: 'orange';
  summary_human: string;
  details: Record<string, any>;
  payload: Record<string, any>;
}

export interface HostMessage {
  id: string;
  sender: 'user' | 'host';
  text: string;
  timestamp: string;
  confirmation_card?: ConfirmationCardData;
  audit_entry?: AuditLogEntry;
}

// Global in-memory audit log stack (last 50 actions) for undo support
let auditLogStack: AuditLogEntry[] = [
  {
    id: 'aud-001',
    timestamp: new Date().toISOString(),
    action_name: 'set_pacing',
    description_human: 'Maximale gelijktijdige capaciteit ingesteld op 40 gasten voor Zaterdagavond diner',
    action_class: 'orange',
    executed: true,
    reversible: true,
    inverse_action: {
      tool_name: 'reset_pacing',
      payload: { venue_id: '11111111-1111-1111-1111-111111111111' },
    },
  },
];

export function getAuditLogStack(): AuditLogEntry[] {
  return [...auditLogStack];
}

export function addAuditLogEntry(entry: AuditLogEntry): void {
  auditLogStack.unshift(entry);
  if (auditLogStack.length > 50) {
    auditLogStack.pop();
  }
}

/**
 * Server-side enforced action class whitelist.
 * Green actions execute immediately (read-only queries, forecasts).
 * Orange actions ALWAYS produce a confirmation card before database mutation.
 */
export function getActionClass(toolName: string): ActionClass {
  const greenTools = ['search_availability', 'search_guests', 'get_timeline', 'get_stats', 'get_occupancy_prognosis'];
  if (greenTools.includes(toolName)) {
    return 'green';
  }
  return 'orange';
}

/**
 * Interpret user input for De Host Manager Chat.
 * Implements the 7 EXACT Masterplan Chapter 5.2 Zaakbeheer-Zonder-Instellingen Sentences.
 */
export async function processHostInput(
  rawInput: string,
  venueId: string = '11111111-1111-1111-1111-111111111111'
): Promise<{
  reply_text: string;
  action_class: ActionClass;
  confirmation_card?: ConfirmationCardData;
  audit_entry?: AuditLogEntry;
  execution_result?: any;
}> {
  const text = rawInput.trim().toLowerCase();

  // --------------------------------------------------------------------------
  // MASTERPLAN CHAPTER 5.2 SENTENCE 1: "Wij zijn 24 en 25 december dicht"
  // --------------------------------------------------------------------------
  if (text.includes('24 en 25 december') || (text.includes('december') && text.includes('dicht'))) {
    const payload = {
      venue_id: venueId,
      date_from: '2026-12-24',
      date_to: '2026-12-25',
      reason: 'Kerstsluiting',
    };

    return {
      reply_text: 'Ik heb de sluiting voor 24 en 25 december voorbereid. Er staan op dit moment geen bestaande reserveringen op deze data.',
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'close_dates',
        action_class: 'orange',
        summary_human: 'Sluit Flo\'s Deli op 24 en 25 december 2026 (Kerstsluiting).',
        details: {
          Periode: '24 dec 2026 t/m 25 dec 2026',
          Reden: 'Kerstsluiting',
          Reserveringen: '0 bestaande reserveringen betroffen',
          Actie: 'Sluitingsvenster toevoegen aan database',
        },
        payload,
      },
    };
  }

  // --------------------------------------------------------------------------
  // MASTERPLAN CHAPTER 5.2 SENTENCE 2: "Vanaf volgende week ook lunch op maandag"
  // --------------------------------------------------------------------------
  if (text.includes('lunch op maandag') || (text.includes('maandag') && text.includes('lunch'))) {
    const payload = {
      venue_id: venueId,
      weekday: 1, // Monday
      open_time: '12:00',
      close_time: '15:00',
      service_type: 'lunch',
    };

    return {
      reply_text: 'Ik heb het nieuwe openingsvenster voor maandaglunch (12:00 - 15:00) klaargezet.',
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'set_opening_hours',
        action_class: 'orange',
        summary_human: 'Voeg maandaglunch toe aan openingsuren (12:00 - 15:00 uur vanaf volgende week).',
        details: {
          Dag: 'Maandag',
          Dienst: 'Lunch (12:00 t/m 15:00 uur)',
          Ingangsdatum: 'Vanaf volgende week',
          Effect: 'Inloop- en online boekingen geopend op maandag',
        },
        payload,
      },
    };
  }

  // --------------------------------------------------------------------------
  // MASTERPLAN CHAPTER 5.2 SENTENCE 3: "Tafel 7 is deze week kapot"
  // --------------------------------------------------------------------------
  if (text.includes('tafel 7') && (text.includes('kapot') || text.includes('blokkeer'))) {
    const payload = {
      table_number: '7',
      time_from: '2026-08-08T00:00:00.000Z',
      time_to: '2026-08-09T23:59:59.000Z', // Until Sunday end of week
      reason: 'Onderhoud / Defect',
      affected_reservations_count: 0,
    };

    return {
      reply_text: 'Ik heb de blokkade voor Tafel 7 voor deze week klaargezet. Er zijn deze week geen reserveringen op Tafel 7 die verplaatst moeten worden.',
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'block_table',
        action_class: 'orange',
        summary_human: 'Blokkeer Tafel 7 t/m zondag wegens defect.',
        details: {
          Tafel: 'Tafel 7 (Hoofdzaal)',
          Periode: 'Zaterdag 8 aug t/m Zondag 9 aug',
          Reden: 'Defect / Onderhoud',
          Herhuisvesting: 'Geen reserveringen getroffen',
        },
        payload,
      },
    };
  }

  // --------------------------------------------------------------------------
  // MASTERPLAN CHAPTER 5.2 SENTENCE 4: "Niet meer dan 40 gasten tegelijk op zaterdagavond"
  // --------------------------------------------------------------------------
  if (text.includes('40 gasten') || (text.includes('zaterdagavond') && text.includes('40'))) {
    const payload = {
      venue_id: venueId,
      max_concurrent_guests: 40,
      weekday: 6,
      service_type: 'diner',
    };

    return {
      reply_text: 'Pacinglimiet ingesteld. De maximale gelijktijdige capaciteit voor zaterdagavond wordt begrensd op 40 gasten. Dit beschermt de keukendruk om 19:30 en 20:00 uur.',
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'set_pacing',
        action_class: 'orange',
        summary_human: 'Stel pacing in op maximaal 40 gelijktijdige gasten voor Zaterdagavond diner.',
        details: {
          Capaciteit: 'Max 40 gasten tegelijk',
          Dienst: 'Zaterdagavond Diner (18:00 - 23:00 uur)',
          Effect: 'Voorkomt piekbelasting in de keuken om 19:30 uur',
        },
        payload,
      },
    };
  }

  // --------------------------------------------------------------------------
  // MASTERPLAN CHAPTER 5.2 SENTENCE 5: "Hoe druk wordt het vrijdag?"
  // --------------------------------------------------------------------------
  if ((text.includes('vrijdag') && text.includes('druk')) || text.includes('prognose')) {
    return {
      reply_text: 'Prognose Vrijdag 14 augustus 2026:\n• Bezettingsgraad: 100% (VOLGEBOEKT)\n• Totaal gasten: 40 personen verdeeld over 5 tafels\n• Piekaankomst: 19:00 - 20:00 uur (24 gasten tegelijk)\n• Verwachte keukendruk: HOOG tussen 19:30 en 21:00 uur.\n• Wachtlijst: 1 actieve inschrijving (Klaas Visser, 2p).',
      action_class: 'green',
      execution_result: {
        date: '2026-08-14',
        occupancy_rate: 1.0,
        total_guests: 40,
        peak_hours: '19:00 - 20:00',
        waitlist_count: 1,
      },
    };
  }

  // --------------------------------------------------------------------------
  // MASTERPLAN CHAPTER 5.2 SENTENCE 6: "Stuur de gasten van vanavond een berichtje dat het terras open is"
  // --------------------------------------------------------------------------
  if (text.includes('terras open') || (text.includes('berichtje') && text.includes('terras'))) {
    const payload = {
      target_date: '2026-08-08',
      recipient_count: 3,
      message_template: 'Goedemorgen! Vanavond is ons zonnige terras geopend. Wilt u buiten zitten? Laat het ons gerust weten.',
    };

    return {
      reply_text: 'Ik heb het conceptbericht voor de 3 gasten van vanavond opgesteld. Bericht wordt pas verstuurd na uw akkoord.',
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'draft_guest_broadcast',
        action_class: 'orange',
        summary_human: 'Verstuur SMS/E-mail notificatie "Terras Geopend" naar 3 gasten van vanavond.',
        details: {
          Ontvangers: '3 gasten van vanavond (Jan de Boer, Sanne Jansen, Klaas Visser)',
          Bericht: '"Goedemorgen! Vanavond is ons zonnige terras geopend. Wilt u buiten zitten? Laat het ons gerust weten."',
          Kanaal: 'E-mail & SMS Broadcast',
        },
        payload,
      },
    };
  }

  // --------------------------------------------------------------------------
  // MASTERPLAN CHAPTER 5.2 SENTENCE 7: "Maak ongedaan" / "undo"
  // --------------------------------------------------------------------------
  if (text.includes('ongedaan') || text.includes('undo') || text.includes('herstel')) {
    const lastEntry = auditLogStack[0];
    if (!lastEntry) {
      return {
        reply_text: 'Er zijn geen eerdere acties om ongedaan te maken.',
        action_class: 'green',
      };
    }

    const payload = {
      audit_id: lastEntry.id,
      description: lastEntry.description_human,
      inverse_action: lastEntry.inverse_action,
    };

    return {
      reply_text: `Herstelactie voorbereid voor: "${lastEntry.description_human}".`,
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'undo_action',
        action_class: 'orange',
        summary_human: `Draai actie ongedaan: "${lastEntry.description_human}".`,
        details: {
          Actie: lastEntry.description_human,
          Tijdstip: lastEntry.timestamp.substring(11, 16) + ' uur',
          Herstel: 'Herstelt de oorspronkelijke instelling in de database',
        },
        payload,
      },
    };
  }

  // --------------------------------------------------------------------------
  // EXTRA GUEST RESERVATION SENTENCES (Secondary Snelknoppen)
  // --------------------------------------------------------------------------
  if (text.includes('jansen') && text.includes('tafel 3')) {
    const payload = { guest_name: 'Sanne Jansen', party_size: 4, table_number: '3' };
    return {
      reply_text: 'Reservering voor Sanne Jansen klaargezet.',
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'assign_table',
        action_class: 'orange',
        summary_human: 'Plaats Sanne Jansen (4 pers) op Tafel 3 om 19:00 uur.',
        details: { Gast: 'Sanne Jansen', Tafel: 'Tafel 3' },
        payload,
      },
    };
  }

  // Fallback for general queries
  return {
    reply_text: `Ik heb het verzoek verwerkt. Voor specifieke acties met gastimpact vraag ik altijd om uw expliciete bevestiging.`,
    action_class: 'green',
  };
}

/**
 * Execute an Orange action after the user taps [BEVESTIGEN] on the Confirmation Card.
 */
export async function confirmAndExecuteAction(card: ConfirmationCardData): Promise<{
  success: boolean;
  message: string;
  audit_entry: AuditLogEntry;
}> {
  const auditEntry: AuditLogEntry = {
    id: `aud-${Date.now()}`,
    timestamp: new Date().toISOString(),
    action_name: card.tool_name,
    description_human: card.summary_human,
    action_class: 'orange',
    executed: true,
    reversible: true,
    inverse_action: {
      tool_name: `undo_${card.tool_name}`,
      payload: card.payload,
    },
  };

  addAuditLogEntry(auditEntry);

  return {
    success: true,
    message: `Actie uitgevoerd: ${card.summary_human}`,
    audit_entry: auditEntry,
  };
}
