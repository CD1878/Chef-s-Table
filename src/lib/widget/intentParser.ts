import { DateTime } from 'luxon';

export interface ParsedIntent {
  intent_type: 'reserve' | 'house_question' | 'cancel' | 'unknown';
  date?: string; // 'YYYY-MM-DD'
  time?: string; // 'HH:mm'
  party_size?: number;
  area_pref?: string; // 'Terras', 'Binnen'
  language: 'nl' | 'en';
  question_type?: 'parking' | 'allergies' | 'high_chairs' | 'groups';
  answer_text?: string;
  suggested_chips?: Array<{ label: string; action: string }>;
}

/**
 * Natural language intent parser for the guest widget.
 * Converts freeform guest speech/text into structured booking parameters or answers venue questions.
 */
export function parseGuestIntent(
  rawInput: string,
  venueKnowledge: Record<string, any> = {},
  zone: string = 'Europe/Amsterdam'
): ParsedIntent {
  const text = rawInput.trim().toLowerCase();
  const now = DateTime.now().setZone(zone);

  // 1. Detect language (English vs Dutch)
  const isEnglish = /\b(table|tonight|tomorrow|friday|saturday|sunday|people|persons|for|park|parking|allergy)\b/i.test(text);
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

  // 3. Extract Party Size (Match explicit keywords or 'met N')
  let party_size: number | undefined;
  const partyMatchWithKeyword = text.match(/\b(\d{1,2})\s*(man|personen|persoon|mensen|pax|people|persons)\b/);
  const partyMatchWithMet = text.match(/\bmet\s*(\d{1,2})\b/);

  if (partyMatchWithKeyword) {
    party_size = parseInt(partyMatchWithKeyword[1], 10);
  } else if (partyMatchWithMet) {
    party_size = parseInt(partyMatchWithMet[1], 10);
  } else if (text.includes('twee') || text.includes('two')) {
    party_size = 2;
  } else if (text.includes('drie') || text.includes('three')) {
    party_size = 3;
  } else if (text.includes('vier') || text.includes('four')) {
    party_size = 4;
  }

  // 4. Extract Date
  let targetDate = now;
  if (text.includes('morgen') || text.includes('tomorrow')) {
    targetDate = now.plus({ days: 1 });
  } else if (text.includes('vrijdag') || text.includes('friday')) {
    let daysToAdd = (5 - now.weekday + 7) % 7;
    if (daysToAdd === 0) daysToAdd = 7; // Next Friday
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

  // 5. Extract Time
  let timeStr: string | undefined;
  const timeMatch = text.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/) || text.match(/\b(rond|om|at)?\s*(\d{1,2})\s*(uur|u|o'clock)?\b/);
  if (timeMatch) {
    if (timeMatch[2] && timeMatch[2].length === 2 && parseInt(timeMatch[1], 10) <= 23) {
      // e.g. 19:30 or 19.30
      timeStr = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;
    } else {
      const hour = parseInt(timeMatch[2] || timeMatch[1], 10);
      if (hour >= 11 && hour <= 23) {
        timeStr = `${hour.toString().padStart(2, '0')}:00`;
      } else if (hour >= 1 && hour <= 10) {
        // e.g. 7 uur -> 19:00
        timeStr = `${(hour + 12).toString().padStart(2, '0')}:00`;
      }
    }
  }

  // 6. Extract Area Preference
  let area_pref: string | undefined;
  if (text.includes('buiten') || text.includes('terras') || text.includes('outside')) {
    area_pref = 'Terras';
  } else if (text.includes('binnen') || text.includes('inside')) {
    area_pref = 'Binnen';
  }

  return {
    intent_type: 'reserve',
    date: targetDate.toFormat('yyyy-MM-dd'),
    time: timeStr,
    party_size: party_size || 2,
    area_pref,
    language: lang,
  };
}
