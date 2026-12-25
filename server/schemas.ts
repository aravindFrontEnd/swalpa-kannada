import type { Language, Phrase } from '../src/ai/contracts.ts';
export const languages: Language[] = ['en', 'ta', 'hi', 'ml', 'kn'];
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
export function object(value: unknown): Record<string, any> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError(400, 'Expected a JSON object.');
  return value as Record<string, any>;
}
export function text(value: unknown, max = 500): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new ApiError(400, `Enter between 1 and ${max} characters.`);
  return value.trim();
}
export function language(value: unknown): Language {
  if (!languages.includes(value as Language)) throw new ApiError(400, 'Unsupported teaching language.');
  return value as Language;
}
const shortString = { type: 'string', minLength: 1, maxLength: 500 };
export const phraseSchema = {
  type: 'object', additionalProperties: false, required: ['text', 'roman', 'meanings'],
  properties: { text: shortString, roman: shortString,
    meanings: { type: 'object', additionalProperties: false, required: languages,
      properties: Object.fromEntries(languages.map(lang => [lang, shortString])) } },
};
export const turnSchema = {
  type: 'object', additionalProperties: false, required: ['accepted', 'reply', 'advice', 'learner'],
  properties: { accepted: { type: 'boolean' }, reply: phraseSchema, learner: phraseSchema, advice: shortString },
};
export const explanationSchema = { type: 'object', additionalProperties: false, required: ['explanation'], properties: { explanation: { type: 'string', minLength: 1, maxLength: 1500 } } };

// Validator covers the small JSON Schema subset used above. Fail before rendering
// model text or advancing objectives when provider output does not match it.
export function validate(value: unknown, schema: any): void {
  const fail = () => { throw new ApiError(502, 'Sarvam returned an unexpected response. Please retry or use Offline demo.'); };
  if (schema.type === 'boolean') { if (typeof value !== 'boolean') fail(); return; }
  if (schema.type === 'string') {
    if (typeof value !== 'string' || value.trim().length < schema.minLength || value.length > schema.maxLength) fail();
    return;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fail();
  const record = value as Record<string, unknown>;
  if (schema.required.some((key: string) => !(key in record))) return fail();
  for (const key of Object.keys(record)) {
    if (!(key in schema.properties)) return fail();
    validate(record[key], schema.properties[key]);
  }
}
export function validatedPhrase(value: unknown): Phrase { validate(value, phraseSchema); return value as Phrase; }
