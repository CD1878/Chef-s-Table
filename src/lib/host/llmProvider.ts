import { GoogleGenAI, Type } from '@google/genai';
import Anthropic from '@anthropic-ai/sdk';

export interface HostLLMResult {
  reply_text: string;
  tool_name?: string;
  tool_args?: Record<string, any>;
}

// Gemini Function Declarations
const geminiFunctionDeclarations: any[] = [
  {
    name: 'close_dates',
    description: 'Sluit de zaak op specifieke data of feestdagen',
    parameters: {
      type: Type.OBJECT,
      properties: {
        date_from: { type: Type.STRING, description: 'Begindatum YYYY-MM-DD' },
        date_to: { type: Type.STRING, description: 'Einddatum YYYY-MM-DD' },
        reason: { type: Type.STRING, description: 'Reden voor sluiting' },
      },
      required: ['date_from', 'date_to', 'reason'],
    },
  },
  {
    name: 'set_opening_hours',
    description: 'Voegt openingsuren of diensten toe/past deze aan per weekdag',
    parameters: {
      type: Type.OBJECT,
      properties: {
        weekday: { type: Type.STRING, description: 'Dag van de week (bijv. maandag, dinsdag)' },
        service_type: { type: Type.STRING, description: 'Dienst type (lunch, diner, ontbijt)' },
        open_time: { type: Type.STRING, description: 'Openingstijd HH:mm' },
        close_time: { type: Type.STRING, description: 'Sluitingstijd HH:mm' },
      },
      required: ['weekday', 'service_type'],
    },
  },
  {
    name: 'block_table',
    description: 'Blokkeert een specifieke tafel wegens defect, onderhoud of besloten feest',
    parameters: {
      type: Type.OBJECT,
      properties: {
        table_number: { type: Type.STRING, description: 'Tafelnummer' },
        reason: { type: Type.STRING, description: 'Reden van blokkade' },
        duration_human: { type: Type.STRING, description: 'Tijdsduur van blokkade (bijv. deze week, vandaag)' },
      },
      required: ['table_number', 'reason'],
    },
  },
  {
    name: 'set_pacing',
    description: 'Stelt pacing- en gelijktijdige gastencapaciteit in per dag/dienst',
    parameters: {
      type: Type.OBJECT,
      properties: {
        max_concurrent_guests: { type: Type.NUMBER, description: 'Max gelijktijdige gasten' },
        weekday: { type: Type.STRING, description: 'Dag van de week' },
        service_type: { type: Type.STRING, description: 'Dienst type' },
      },
      required: ['max_concurrent_guests'],
    },
  },
  {
    name: 'get_occupancy_prognosis',
    description: 'Haalt bezettingsprognose en verwachte keukendruk op voor een specifieke dag',
    parameters: {
      type: Type.OBJECT,
      properties: {
        day: { type: Type.STRING, description: 'Dag (bijv. vrijdag, zaterdag)' },
      },
      required: ['day'],
    },
  },
  {
    name: 'draft_guest_broadcast',
    description: 'Stelt een conceptbericht of SMS in voor gasten van een specifieke dienst',
    parameters: {
      type: Type.OBJECT,
      properties: {
        topic: { type: Type.STRING, description: 'Onderwerp (bijv. terras open, vertraging)' },
        target_group: { type: Type.STRING, description: 'Doelgroep gasten' },
      },
      required: ['topic'],
    },
  },
  {
    name: 'undo_action',
    description: 'Draait de laatste actie in het audit logboek om',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
];

// Anthropic Tools Specification
const anthropicToolsSchema: Anthropic.Tool[] = [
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

const SYSTEM_PROMPT = `Je bent Chef's Table Host, een assistente voor zaakbeheer van het restaurant. Je helpt de ondernemer met openingstijden, sluitingen, tafelblokkades, pacing, gastcommunicatie en prognoses. Gebruik altijd de geschikte tool in het functieregister.`;

export async function callLLMProvider(rawInput: string): Promise<HostLLMResult | null> {
  const provider = (process.env.LLM_PROVIDER || 'google').toLowerCase();

  // 1. GOOGLE GEMINI PROVIDER (DEFAULT)
  if (provider === 'google') {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'mock') {
      return null; // Fallback to Mock Mode
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const modelName = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
      const response = await ai.models.generateContent({
        model: modelName,
        contents: rawInput,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          tools: [{ functionDeclarations: geminiFunctionDeclarations }],
        },
      });

      const functionCalls = response.functionCalls;
      if (functionCalls && functionCalls.length > 0) {
        const call = functionCalls[0];
        return {
          reply_text: response.text || `Ik heb het verzoek voor ${call.name} klaargezet.`,
          tool_name: call.name,
          tool_args: call.args as Record<string, any>,
        };
      }

      return {
        reply_text: response.text || 'Verzoek verwerkt.',
      };
    } catch (err: any) {
      console.warn('[GEMINI SDK ERROR]', err.message);
      return null; // Fallback to Mock Mode
    }
  }

  // 2. ANTHROPIC CLAUDE PROVIDER (FALLBACK / OPTIONAL)
  if (provider === 'anthropic') {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey || apiKey === 'mock') {
      return null; // Fallback to Mock Mode
    }

    try {
      const anthropic = new Anthropic({ apiKey });
      const modelName = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6';
      const response = await anthropic.messages.create({
        model: modelName,
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: rawInput }],
        tools: anthropicToolsSchema,
      });

      const toolUseBlock = response.content.find((c: any) => c.type === 'tool_use') as any;
      const textBlock = response.content.find((c: any) => c.type === 'text') as any;
      const textResponse = textBlock ? textBlock.text : '';

      if (toolUseBlock) {
        return {
          reply_text: textResponse || `Ik heb het verzoek voor ${toolUseBlock.name} klaargezet.`,
          tool_name: toolUseBlock.name,
          tool_args: toolUseBlock.input,
        };
      }

      return {
        reply_text: textResponse || 'Verzoek verwerkt.',
      };
    } catch (err: any) {
      console.warn('[ANTHROPIC SDK ERROR]', err.message);
      return null; // Fallback to Mock Mode
    }
  }

  return null;
}
