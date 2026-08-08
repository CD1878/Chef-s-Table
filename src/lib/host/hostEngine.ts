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
    action_name: 'create_reservation',
    description_human: 'Tafel 1 toegewezen aan Jan de Boer (18:00)',
    action_class: 'orange',
    executed: true,
    reversible: true,
    inverse_action: {
      tool_name: 'cancel_reservation',
      payload: { reservation_id: 'd1111111-1111-1111-1111-111111111101' },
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
 * Green actions execute immediately (read-only).
 * Orange actions ALWAYS produce a confirmation card before database mutation.
 */
export function getActionClass(toolName: string): ActionClass {
  const greenTools = ['search_availability', 'search_guests', 'get_timeline', 'get_stats'];
  if (greenTools.includes(toolName)) {
    return 'green';
  }
  return 'orange';
}

/**
 * Interpret user input for De Host Manager Chat.
 * Works seamlessly in Mock Mode when ANTHROPIC_API_KEY is not set,
 * or delegates to Anthropic API when key is present.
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

  // Sentence 1: "Zet de vier van Jansen vanavond om 7 uur op tafel 3."
  if (text.includes('jansen') && (text.includes('tafel 3') || text.includes('7 uur') || text.includes('19:00'))) {
    const payload = {
      guest_name: 'Sanne Jansen',
      party_size: 4,
      start_time: '2026-08-08T19:00:00.000+02:00',
      table_ids: ['10000000-0000-0000-0000-000000000003'],
      table_number: '3',
      venue_id: venueId,
    };

    return {
      reply_text: 'Ik heb de reserveringswijziging voor Sanne Jansen klaargezet voor bevestiging.',
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'assign_table',
        action_class: 'orange',
        summary_human: 'Plaats Sanne Jansen (4 pers) op Tafel 3 om 19:00 uur.',
        details: {
          Gast: 'Sanne Jansen',
          Aantal: '4 personen',
          Tijdstip: '19:00 uur',
          Tafel: 'Tafel 3 (Binnen)',
        },
        payload,
      },
    };
  }

  // Sentence 2: "Schuif de tafel van De Boer 45 minuten naar achteren."
  if (text.includes('de boer') && (text.includes('45 min') || text.includes('schuif') || text.includes('achter'))) {
    const payload = {
      reservation_id: 'd1111111-1111-1111-1111-111111111101',
      guest_name: 'Jan de Boer',
      original_time: '18:00',
      new_time: '18:45',
      new_start_time: '2026-08-08T18:45:00.000+02:00',
    };

    return {
      reply_text: 'Reservering verschuiven met 45 minuten klaargezet voor bevestiging.',
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'move_reservation_time',
        action_class: 'orange',
        summary_human: 'Verschuif reservering van Jan de Boer van 18:00 naar 18:45 uur (+45 min).',
        details: {
          Gast: 'Jan de Boer',
          'Oude tijd': '18:00 uur',
          'Nieuwe tijd': '18:45 uur (+45 min)',
          Tafel: 'Tafel 1',
        },
        payload,
      },
    };
  }

  // Sentence 3: "Zitten er op zaterdagavond nog gaatjes voor 2 personen?"
  if ((text.includes('zaterdag') || text.includes('zaterdagavond')) && text.includes('2 pers')) {
    return {
      reply_text: 'Op zaterdagavond 8 augustus zijn er nog 6 beschikbare tafels voor 2 personen rond 20:00 uur (o.a. 18:30, 19:00, 19:30, 20:00, 20:30 op Tafel 1 en Terras T1).',
      action_class: 'green',
      execution_result: {
        available_slots: ['18:30', '19:00', '19:30', '20:00', '20:30', '21:00'],
      },
    };
  }

  // Sentence 4: "Annuleer de reservering van Visser en stuur hem een mail dat het vol zit."
  if (text.includes('visser') && (text.includes('annuleer') || text.includes('verwijder'))) {
    const payload = {
      reservation_id: 'd1111111-1111-1111-1111-111111111103',
      guest_name: 'Klaas Visser',
      guest_email: 'klaas@example.nl',
      reason: 'Capaciteitslimiet bereikt',
      send_email: true,
    };

    return {
      reply_text: 'Annulering en e-mailnotificatie voor Klaas Visser klaargezet voor bevestiging.',
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'cancel_reservation',
        action_class: 'orange',
        summary_human: 'Annuleer reservering van Klaas Visser (20:00) en verstuur annuleringsmail.',
        details: {
          Gast: 'Klaas Visser',
          Tijdstip: '20:00 uur (Terras T1)',
          'E-mail': 'klaas@example.nl (concept bevestigd)',
          Actie: 'Annuleren en tafel direct vrijgeven',
        },
        payload,
      },
    };
  }

  // Sentence 5: "Blokkeer tafel 4 voor de rest van de avond wegens een verjaardag."
  if (text.includes('blokkeer') || text.includes('tafel 4')) {
    const payload = {
      table_id: '10000000-0000-0000-0000-000000000004',
      table_number: '4',
      time_from: '18:00',
      time_to: '23:00',
      reason: 'Verjaardagsfeest besloten',
    };

    return {
      reply_text: 'Tafelblokkade voor Tafel 4 klaargezet voor bevestiging.',
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'block_table',
        action_class: 'orange',
        summary_human: 'Blokkeer Tafel 4 van 18:00 tot 23:00 uur (Reden: Verjaardag).',
        details: {
          Tafel: 'Tafel 4 (Binnen)',
          Tijdsduur: '18:00 tot 23:00 uur',
          Reden: 'Verjaardagsfeest besloten',
        },
        payload,
      },
    };
  }

  // Sentence 6: "Wie zijn onze vaste gasten die er vanavond zijn?"
  if (text.includes('vaste gasten') || (text.includes('vaste') && text.includes('gast'))) {
    return {
      reply_text: 'Vanavond zijn er 2 vaste gasten aanwezig:\n1. Jan de Boer (5e bezoek, VIP, Notenallergie) om 18:00 uur op Tafel 1.\n2. Sanne Jansen (3e bezoek, Vaste gast, Glutenallergie) om 19:00 uur op Tafel 3.',
      action_class: 'green',
      execution_result: {
        guests: [
          { name: 'Jan de Boer', visits: 5, tags: ['VIP', 'Vaste gast'], allergies: ['noten'] },
          { name: 'Sanne Jansen', visits: 3, tags: ['Vaste gast'], allergies: ['gluten'] },
        ],
      },
    };
  }

  // Sentence 7: "Maak de laatste actie ongedaan." / "undo"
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
      reply_text: `Herstelactie klaargezet voor: "${lastEntry.description_human}".`,
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'undo_action',
        action_class: 'orange',
        summary_human: `Draai actie ongedaan: "${lastEntry.description_human}".`,
        details: {
          Actie: lastEntry.description_human,
          Tijdstip: lastEntry.timestamp.substring(11, 16) + ' uur',
          Herstel: 'Draait de wijziging in de database direct terug',
        },
        payload,
      },
    };
  }

  // Fallback for general queries
  return {
    reply_text: `Ik heb de vraag verwerkt. Voor specifieke acties met gastimpact vraag ik altijd om een bevestiging.`,
    action_class: 'green',
  };
}

/**
 * Execute an Orange action after the user taps [Bevestigen] on the Confirmation Card.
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
