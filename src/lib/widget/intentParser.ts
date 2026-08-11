import { DateTime } from 'luxon';

export interface ParsedIntent {
  intent_type: 'reserve' | 'house_question' | 'cancel' | 'unknown';
  date?: string; // 'YYYY-MM-DD'
  time?: string; // 'HH:mm' target time requested by guest
  party_size?: number; // undefined if guest did NOT specify party size!
  area_pref?: string; // 'Terras', 'Binnen'
  language: 'nl' | 'en';
  question_type?: 'parking' | 'allergies' | 'high_chairs' | 'groups';
  answer_text?: string;
  suggested_chips?: Array<{ label: string; action: string }>;
  missing_fields?: Array<'party_size' | 'time' | 'date'>;
}

/**
 * Structural natural language intent parser for the guest widget.
 * NEVER assumes or invents party_size when omitted in guest input.
 */
export function parseGuestIntent(
  rawInput: string,
  venueKnowledge: Record<string, any> = {},
  zone: string = 'Europe/Amsterdam'
): ParsedIntent {
  const text = rawInput.trim().toLowerCase();
  const now = DateTime.now().setZone(zone);

  // 1. Detect language (English vs Dutch)
  const isEnglish = /\b(table|tonight|tomorrow|friday|saturday|sunday|people|persons|for|park|parking|allergy|lunch)\b/i.test(text);
  const lang: 'nl' | 'en' = isEnglish ? 'en' : 'nl';

  // 2. House Knowledge Questions
  if (text.includes('park') || text.includes('parkeren')) {
    return {
      intent_type: 'house_question',
      question_type: 'parking',
      language: lang,
      answer_text: venueKnowledge.parking || (lang === 'en' ? 'Paid street parking or Q-Park Europarking a 5-minute walk away.' : 'Betaald parkeren op de gracht of Q-Park Europarking op 5 min lopen.'),
      suggested_chips: [
        { label: lang === 'en' ? 'Book a table' : 'Tafel reserveren', action: 'start_booking' },
      ],
    };
  }

  if (text.includes('allerg') || text.includes('vegan') || text.includes('gluten')) {
    return {
      intent_type: 'house_question',
      question_type: 'allergies',
      language: lang,
      answer_text: venueKnowledge.allergies || (lang === 'en' ? 'Vegetarian, vegan, and gluten-free options available.' : 'Vegetarisch, vegan en glutenvrij opties beschikbaar op de kaart.'),
      suggested_chips: [
        { label: lang === 'en' ? 'Book a table' : 'Tafel reserveren', action: 'start_booking' },
      ],
    };
  }

  // 3. Extract Party Size (ONLY when explicitly stated by guest!)
  let party_size: number | undefined;

  const partyWithKeyword = text.match(/\b(\d{1,2})\s*(persoon|personen|pers|man|mensen|pax|people|persons|p)\b/);
  const partyWithMet = text.match(/\bmet\s*(\d{1,2})\b/);
  const partyWithVoor = text.match(/\b(voor|for)\s*(\d{1,2})\b/);

  if (partyWithKeyword) {
    party_size = parseInt(partyWithKeyword[1], 10);
  } else if (partyWithMet) {
    party_size = parseInt(partyWithMet[1], 10);
  } else if (partyWithVoor) {
    party_size = parseInt(partyWithVoor[2], 10);
  } else if (text.includes('tweeën') || text.includes('twee') || text.includes('two')) {
    party_size = 2;
  } else if (text.includes('drieën') || text.includes('drie') || text.includes('three')) {
    party_size = 3;
  } else if (text.includes('vieren') || text.includes('vier') || text.includes('four')) {
    party_size = 4;
  }

  if (party_size !== undefined && (party_size <= 0 || party_size > 30)) {
    party_size = undefined;
  }

  // 4. Extract Target Time (e.g. "20:00", "8 uur", "rond 8", "8pm", "half 8")
  let targetTime: string | undefined;

  const timeExactMatch = text.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/);
  const timeSingleDigitMatch = text.match(/\b([01]?\d|2[0-3])[:.](\d)\b/);
  const timePmMatch = text.match(/\b(\d{1,2})\s*pm\b/);
  const timeHalfMatch = text.match(/\bhalf\s*(\d{1,2})\b/);
  const timeUurMatch = text.match(/\b(\d{1,2})\s*(uur|u|o'clock)\b/);
  const timeRondMatch = text.match(/\b(rond|om|at|omstreeks)\s*(\d{1,2})\b/);

  const isEveningKeyword = text.includes('vanavond') || text.includes('vanavondn') || text.includes('vrijdagavond') || text.includes('zaterdagavond') || text.includes('zondagavond') || text.includes('tonight') || text.includes("'s avonds");

  if (timeExactMatch) {
    const hour = timeExactMatch[1].padStart(2, '0');
    const min = timeExactMatch[2];
    targetTime = `${hour}:${min}`;
  } else if (timeSingleDigitMatch) {
    const hour = timeSingleDigitMatch[1].padStart(2, '0');
    const min = timeSingleDigitMatch[2] + '0';
    targetTime = `${hour}:${min}`;
  } else if (timePmMatch) {
    const hour = (parseInt(timePmMatch[1], 10) + 12).toString().padStart(2, '0');
    targetTime = `${hour}:00`;
  } else if (timeHalfMatch) {
    const h = parseInt(timeHalfMatch[1], 10);
    const finalHour = h < 12 ? (h - 1 + 12).toString().padStart(2, '0') : (h - 1).toString().padStart(2, '0');
    targetTime = `${finalHour}:30`;
  } else if (timeUurMatch) {
    const h = parseInt(timeUurMatch[1], 10);
    if (h >= 11 && h <= 23) {
      targetTime = `${h.toString().padStart(2, '0')}:00`;
    } else if (h >= 1 && h <= 10) {
      targetTime = `${(h + 12).toString().padStart(2, '0')}:00`;
    }
  } else if (timeRondMatch) {
    const h = parseInt(timeRondMatch[2], 10);
    if (h >= 11 && h <= 23) {
      targetTime = `${h.toString().padStart(2, '0')}:00`;
    } else if (h >= 1 && h <= 10) {
      targetTime = `${(h + 12).toString().padStart(2, '0')}:00`;
    }
  } else if (text.includes('lunch')) {
    targetTime = '12:30';
  } else if (isEveningKeyword) {
    targetTime = '20:00';
  }

  // 5. Extract Date
  let targetDate = now;
  if (text.includes('morgen') || text.includes('tomorrow')) {
    targetDate = now.plus({ days: 1 });
  } else if (text.includes('vrijdag') || text.includes('friday')) {
    let daysToAdd = (5 - now.weekday + 7) % 7;
    if (daysToAdd === 0) daysToAdd = 7;
    targetDate = now.plus({ days: daysToAdd });
  } else if (text.includes('zaterdag') || text.includes('saturday')) {
    let daysToAdd = (6 - now.weekday + 7) % 7;
    if (daysToAdd === 0) daysToAdd = 7;
    targetDate = now.plus({ days: daysToAdd });
  } else if (text.includes('zondag') || text.includes('sunday')) {
    let daysToAdd = (7 - now.weekday + 7) % 7;
    if (daysToAdd === 0) daysToAdd = 7;
    targetDate = now.plus({ days: daysToAdd });
  }

  // 6. Extract Area Preference
  let area_pref: string | undefined;
  if (text.includes('buiten') || text.includes('terras') || text.includes('outside')) {
    area_pref = 'Terras';
  } else if (text.includes('binnen') || text.includes('inside')) {
    area_pref = 'Binnen';
  }

  // 7. Track Missing Fields
  const missing_fields: Array<'party_size' | 'time' | 'date'> = [];
  if (party_size === undefined) missing_fields.push('party_size');

  return {
    intent_type: 'reserve',
    date: targetDate.toFormat('yyyy-MM-dd'),
    time: targetTime,
    party_size,
    area_pref,
    language: lang,
    missing_fields: missing_fields.length > 0 ? missing_fields : undefined,
  };
}
