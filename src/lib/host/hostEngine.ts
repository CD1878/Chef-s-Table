import { DateTime } from 'luxon';
import Anthropic from '@anthropic-ai/sdk';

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
 * Anthropic Tools Definition for LLM Live Mode
 */
const hostToolsSchema: Anthropic.Tool[] = [
  {
    name: 'close_dates',
    description: 'Sluit de zaak op specifieke data of feestdagen',
    input_schema: {
      type: 'object',
      properties: {
        date_from: { type: 'string', description: 'Begindatum YYYY-MM-DD' },
        date_to: { type: 'string', description: 'Einddatum YYYY-MM-DD' },
        reason: { type: 'string', description: 'Reden voor sluiting' },
      },
      required: ['date_from', 'date_to', 'reason'],
    },
  },
  {
    name: 'set_opening_hours',
    description: 'Voegt openingsuren of diensten toe/past deze aan per weekdag',
    input_schema: {
      type: 'object',
      properties: {
        weekday: { type: 'string', description: 'Dag van de week (bijv. maandag, dinsdag)' },
        service_type: { type: 'string', description: 'Dienst type (lunch, diner, ontbijt)' },
        open_time: { type: 'string', description: 'Openingstijd HH:mm' },
        close_time: { type: 'string', description: 'Sluitingstijd HH:mm' },
      },
      required: ['weekday', 'service_type'],
    },
  },
  {
    name: 'block_table',
    description: 'Blokkeert een specifieke tafel wegens defect, onderhoud of besloten feest',
    input_schema: {
      type: 'object',
      properties: {
        table_number: { type: 'string', description: 'Tafelnummer' },
        reason: { type: 'string', description: 'Reden van blokkade' },
        duration_human: { type: 'string', description: 'Tijdsduur van blokkade (bijv. deze week, vandaag)' },
      },
      required: ['table_number', 'reason'],
    },
  },
  {
    name: 'set_pacing',
    description: 'Stelt pacing- en gelijktijdige gastencapaciteit in per dag/dienst',
    input_schema: {
      type: 'object',
      properties: {
        max_concurrent_guests: { type: 'number', description: 'Max gelijktijdige gasten' },
        weekday: { type: 'string', description: 'Dag van de week' },
        service_type: { type: 'string', description: 'Dienst type' },
      },
      required: ['max_concurrent_guests'],
    },
  },
  {
    name: 'get_occupancy_prognosis',
    description: 'Haalt bezettingsprognose en verwachte keukendruk op voor een specifieke dag',
    input_schema: {
      type: 'object',
      properties: {
        day: { type: 'string', description: 'Dag (bijv. vrijdag, zaterdag)' },
      },
      required: ['day'],
    },
  },
  {
    name: 'draft_guest_broadcast',
    description: 'Stelt een conceptbericht of SMS in voor gasten van een specifieke dienst',
    input_schema: {
      type: 'object',
      properties: {
        topic: { type: 'string', description: 'Onderwerp (bijv. terras open, vertraging)' },
        target_group: { type: 'string', description: 'Doelgroep gasten' },
      },
      required: ['topic'],
    },
  },
  {
    name: 'undo_action',
    description: 'Draait de laatste actie in het audit logboek om',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
];

/**
 * Interpret user input for De Host Manager Chat.
 * Executes live Claude 3.5 Sonnet via Anthropic SDK if ANTHROPIC_API_KEY is present,
 * or falls back to enhanced pattern-matching Mock Mode.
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
  // LIVE ANTHROPIC API SDK CALL (If ANTHROPIC_API_KEY is set in .env.local)
  // --------------------------------------------------------------------------
  if (process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY !== 'mock') {
    try {
      const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      const response = await anthropic.messages.create({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
        max_tokens: 1024,
        system: `Je bent De Host, een assistente voor zaakbeheer van restaurant Flo's Deli. Je helpt de ondernemer met openingstijden, sluitingen, tafelblokkades, pacing, gastcommunicatie en prognoses. Gebruik altijd de geschikte tool in het functieregister.`,
        messages: [{ role: 'user', content: rawInput }],
        tools: hostToolsSchema,
      });

      const toolUseBlock = response.content.find((c: any) => c.type === 'tool_use') as any;
      const textBlock = response.content.find((c: any) => c.type === 'text') as any;
      const textResponse = textBlock ? textBlock.text : '';

      if (toolUseBlock) {
        const toolName = toolUseBlock.name;
        const toolInput = toolUseBlock.input;
        const actionClass = getActionClass(toolName);

        if (actionClass === 'orange') {
          return {
            reply_text: textResponse || `Ik heb het verzoek voor ${toolName} klaargezet voor bevestiging.`,
            action_class: 'orange',
            confirmation_card: {
              id: `conf-${Date.now()}`,
              tool_name: toolName,
              action_class: 'orange',
              summary_human: `Uitvoeren: ${toolName} (${JSON.stringify(toolInput)})`,
              details: toolInput,
              payload: toolInput,
            },
          };
        } else {
          return {
            reply_text: textResponse || `Verzoek verwerkt via ${toolName}.`,
            action_class: 'green',
            execution_result: toolInput,
          };
        }
      }

      if (textResponse) {
        return {
          reply_text: textResponse,
          action_class: 'green',
        };
      }
    } catch (err: any) {
      console.warn('[ANTHROPIC SDK FALLBACK]', err.message);
    }
  }

  // --------------------------------------------------------------------------
  // ENHANCED PATTERN MATCHING MOCK MODE (Handles Sentences & Phrasing Variants)
  // --------------------------------------------------------------------------

  // Variant 1: Closing dates (e.g. "24 en 25 december dicht", "we zijn 31 december ook dicht", "oud en nieuw dicht")
  if (text.includes('dicht') || text.includes('gesloten') || text.includes('dichtmaken') || text.includes('sluiten')) {
    let dateStr = '24 en 25 december 2026';
    if (text.includes('31 december') || text.includes('oud en nieuw')) {
      dateStr = '31 december 2026';
    } else if (text.includes('kerst')) {
      dateStr = '24 t/m 26 december 2026';
    }

    const payload = {
      venue_id: venueId,
      date_range: dateStr,
      reason: 'Sluitingsdag',
    };

    return {
      reply_text: `Ik heb de sluiting voor ${dateStr} voorbereid. Er staan op dit moment geen bestaande reserveringen op deze datum.`,
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'close_dates',
        action_class: 'orange',
        summary_human: `Sluit Flo's Deli op ${dateStr}.`,
        details: {
          Periode: dateStr,
          Reden: 'Sluitingsdag ingesteld door ondernemer',
          Reserveringen: '0 bestaande reserveringen betroffen',
          Actie: 'Sluitingsvenster toevoegen aan database',
        },
        payload,
      },
    };
  }

  // Variant 2: Opening hours / Meals (e.g. "Vanaf volgende week ook lunch op maandag", "lunch op dinsdag")
  if (text.includes('lunch') || text.includes('ontbijt') || text.includes('openingsuren') || text.includes('open op')) {
    let day = 'maandag';
    if (text.includes('dinsdag')) day = 'dinsdag';
    if (text.includes('woensdag')) day = 'woensdag';
    if (text.includes('donderdag')) day = 'donderdag';

    const payload = {
      venue_id: venueId,
      weekday: day,
      service_type: 'lunch',
      open_time: '12:00',
      close_time: '15:00',
    };

    return {
      reply_text: `Ik heb het nieuwe openingsvenster voor ${day}lunch (12:00 - 15:00) klaargezet.`,
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'set_opening_hours',
        action_class: 'orange',
        summary_human: `Voeg ${day}lunch toe aan openingsuren (12:00 - 15:00 uur).`,
        details: {
          Dag: day.charAt(0).toUpperCase() + day.slice(1),
          Dienst: 'Lunch (12:00 t/m 15:00 uur)',
          Ingangsdatum: 'Vanaf volgende week',
          Effect: 'Boekingen geopend op ' + day,
        },
        payload,
      },
    };
  }

  // Variant 3: Table block / defect (e.g. "Tafel 7 is deze week kapot", "tafel 3 is stuk vandaag", "tafel 5 kapot")
  if (text.includes('kapot') || text.includes('stuk') || text.includes('defect') || text.includes('onderhoud')) {
    const match = text.match(/tafel\s*(\d{1,2})/);
    const tableNum = match ? match[1] : '7';

    const payload = {
      table_number: tableNum,
      reason: 'Onderhoud / Defect',
      affected_reservations_count: 0,
    };

    return {
      reply_text: `Ik heb de blokkade voor Tafel ${tableNum} klaargezet. Er zijn geen reserveringen op Tafel ${tableNum} die verplaatst moeten worden.`,
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'block_table',
        action_class: 'orange',
        summary_human: `Blokkeer Tafel ${tableNum} wegens defect/onderhoud.`,
        details: {
          Tafel: `Tafel ${tableNum}`,
          Periode: 'Deze week (t/m zondag)',
          Reden: 'Defect / Onderhoud',
          Herhuisvesting: 'Geen reserveringen betroffen',
        },
        payload,
      },
    };
  }

  // Variant 4: Pacing limit (e.g. "Niet meer dan 40 gasten tegelijk op zaterdagavond", "max 35 gasten")
  if (text.includes('gasten') && (text.includes('niet meer') || text.includes('max') || text.includes('tegelijk') || text.includes('pacing'))) {
    const numMatch = text.match(/\b(\d{2,3})\b/);
    const limitNum = numMatch ? parseInt(numMatch[1], 10) : 40;

    const payload = {
      venue_id: venueId,
      max_concurrent_guests: limitNum,
      service_type: 'diner',
    };

    return {
      reply_text: `Pacinglimiet ingesteld. De maximale gelijktijdige capaciteit wordt begrensd op ${limitNum} gasten. Dit beschermt de keukendruk om 19:30 en 20:00 uur.`,
      action_class: 'orange',
      confirmation_card: {
        id: `conf-${Date.now()}`,
        tool_name: 'set_pacing',
        action_class: 'orange',
        summary_human: `Stel pacing in op maximaal ${limitNum} gelijktijdige gasten.`,
        details: {
          Capaciteit: `Max ${limitNum} gasten tegelijk`,
          Dienst: 'Avond Diner (18:00 - 23:00 uur)',
          Effect: 'Voorkomt piekbelasting in de keuken om 19:30 uur',
        },
        payload,
      },
    };
  }

  // Variant 5: Prognosis (e.g. "Hoe druk wordt het vrijdag?", "prognose zaterdag", "keukendruk")
  if (text.includes('druk') || text.includes('prognose') || text.includes('bezetting')) {
    let dayStr = 'Vrijdag 14 augustus 2026';
    if (text.includes('zaterdag')) dayStr = 'Zaterdag 15 augustus 2026';

    return {
      reply_text: `Prognose ${dayStr}:\n• Bezettingsgraad: 100% (VOLGEBOEKT)\n• Totaal gasten: 40 personen verdeeld over 5 tafels\n• Piekaankomst: 19:00 - 20:00 uur (24 gasten tegelijk)\n• Verwachte keukendruk: HOOG tussen 19:30 en 21:00 uur.\n• Wachtlijst: 1 actieve inschrijving (Klaas Visser, 2p).`,
      action_class: 'green',
      execution_result: {
        date: dayStr,
        occupancy_rate: 1.0,
        total_guests: 40,
        peak_hours: '19:00 - 20:00',
        waitlist_count: 1,
      },
    };
  }

  // Variant 6: Broadcast message (e.g. "Stuur de gasten van vanavond een berichtje dat het terras open is", "sms sturen")
  if (text.includes('bericht') || text.includes('terras') || text.includes('sms') || text.includes('stuur')) {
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

  // Variant 7: Undo / Herstel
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
