import { isTongue, type Tongue } from '../src/languages.ts';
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
export function tongue(value: unknown): Tongue {
  if (!isTongue(value)) throw new ApiError(400, 'Unsupported language.');
  return value;
}
/** A reply is still good without these. */
const extras = new Set(['next', 'joke', 'punch']);
/** Sarvam sometimes finishes a reply, then writes blank space instead of the last brackets. Close it here. */
export function closeJson(content: string): string {
  const open: string[] = [];
  for (const [token] of content.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]]/gs))
    if (token === '{') open.push('}'); else if (token === '[') open.push(']'); else if (token === '}' || token === ']') open.pop();
  return content.trimEnd().replace(/,$/, '') + open.reverse().join('');
}

// Validator covers the small JSON Schema subset used in arcade.ts. Fail before rendering
// model text when provider output does not match it.
export function validate(value: unknown, schema: any): void {
  const fail = () => { throw new ApiError(502, 'Sarvam returned an unexpected response. Please retry.'); };
  if (schema.type === 'boolean') { if (typeof value !== 'boolean') fail(); return; }
  if (schema.type === 'string') {
    if (typeof value !== 'string' || value.trim().length < schema.minLength || value.length > schema.maxLength) fail();
    return;
  }
  if (schema.type === 'array') {
    if (!Array.isArray(value) || value.length < schema.minItems || value.length > schema.maxItems) return fail();
    value.forEach(item => validate(item, schema.items)); return;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fail();
  const record = value as Record<string, unknown>;
  if (schema.required.some((key: string) => !(key in record) && !extras.has(key))) return fail();
  for (const key of Object.keys(record)) {
    if (!(key in schema.properties)) return fail();
    try { validate(record[key], schema.properties[key]); }
    catch (error) {
      if (!extras.has(key)) throw error;
      delete record[key];
    }
  }
}
