import { MockAIProvider } from './MockAIProvider.ts';
import { SarvamAIProvider } from './SarvamAIProvider.ts';
import type { AIProvider } from './contracts.ts';
export function createAIProvider(name = 'mock'): AIProvider {
  if (name === 'mock') return new MockAIProvider();
  if (name === 'sarvam') return new SarvamAIProvider();
  throw new Error(`Unknown AI provider: ${name}`);
}
export async function detectProvider(signal: AbortSignal): Promise<AIProvider> {
  const override = import.meta.env?.VITE_AI_PROVIDER;
  if (override === 'mock' || override === 'sarvam') return createAIProvider(override);
  try {
    const response = await fetch('/api/status', { signal: AbortSignal.any([signal, AbortSignal.timeout(2500)]) });
    if (response.ok) {
      const status = await response.json();
      if (status?.enabled && status.configured) return createAIProvider('sarvam');
    }
  } catch {
    // The static build also works without the local voice server.
  }
  return createAIProvider('mock');
}
