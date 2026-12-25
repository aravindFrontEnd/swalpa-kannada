import type { Feedback, Language } from './contracts.ts';
import { retryTips } from './autoContent.ts';
export const tokens = (text: string) => text.normalize('NFC').replace(/[.,!?।]/g, '').trim().split(/\s+/u).filter(Boolean);
export const same = (a: string, b: string) => tokens(a).join(' ') === tokens(b).join(' ');
export function compareTranscript(expected: string, actual: string, language: Language): Feedback {
  const remaining = tokens(actual), missing: string[] = [];
  for (const token of tokens(expected)) {
    const index = remaining.indexOf(token);
    if (index < 0) missing.push(token); else remaining.splice(index, 1);
  }
  return { missing, additional: remaining, exact: same(expected, actual), explanation: retryTips[language], assessment: 'transcript-only' };
}
