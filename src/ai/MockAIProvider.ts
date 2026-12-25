import {presetAudio} from '../lessonAudio.ts';
import { autoSteps, finalPrompt, library, tips } from './autoContent.ts';
import type { AIProvider, Session } from './contracts.ts';
import { compareTranscript, same } from './transcriptFeedback.ts';
export class MockAIProvider implements AIProvider {
  readonly mode = 'demo' as const;
  speechToText: AIProvider['speechToText'] = {
    async transcribe({ demoTranscript }) {
      if (!demoTranscript?.trim()) throw new Error('Demo mode uses a typed sample transcript; microphone recognition is not connected.');
      return { text: demoTranscript.trim(), source: 'demo' };
    },
  };
  textToSpeech: AIProvider['textToSpeech'] = {
    async synthesize(text,language="kn") {
      return { source: 'local', text, audioUrl: language==='kn'?presetAudio(text):undefined };
    },
  };
  translation: AIProvider['translation'] = {
    async translate(text, source, target) {
      const entry = library.find(p => source === 'auto' ? Object.values(p.meanings).some(value => same(value, text)) : same(p.meanings[source], text));
      if (!entry || !entry.meanings[target]) throw new Error('This phrase is outside the offline demo dictionary.');
      return structuredClone(entry);
    },
  };
  pronunciationFeedback: AIProvider['pronunciationFeedback'] = {
    async assess(expected, actual, language) {
      return compareTranscript(expected, actual, language);
    },
  };
  tutor: AIProvider['tutor'] = {
    async explain(_text, language) { return tips[language]; },
  };
  conversation: AIProvider['conversation'] = {
    async start() { return { stage: 0, turns: [{ speaker: 'driver', phrase: autoSteps[0].prompt }], mistakes: 0, complete: false }; },
    view(session) {
      const step = autoSteps[Math.min(session.stage, autoSteps.length - 1)];
      return structuredClone({ ...step, prompt: session.complete ? finalPrompt : step.prompt, complete: session.complete });
    },
    async respond(session, text) {
      if (session.complete) return structuredClone(session);
      const step = autoSteps[session.stage];
      if (!step) throw new Error('Invalid conversation stage.');
      // Deliberately bounded: no fabricated semantic understanding in demo mode.
      if (!same(step.expected.text, text)) return { ...structuredClone(session), mistakes: session.mistakes + 1 };
      const stage = session.stage + 1, complete = stage === autoSteps.length;
      const result: Session = { ...session, stage, complete, turns: [...session.turns,
        { speaker: 'learner', phrase: step.expected },
        { speaker: 'driver', phrase: complete ? finalPrompt : autoSteps[stage].prompt }] };
      return structuredClone(result);
    },
    async evaluate(session, language) {
      return { success: session.complete, communicationScore: session.complete ? Math.max(50, 100 - session.mistakes * 10) : 0,
        accurateReplies: session.stage, xp: session.complete ? 20 : 0,
        vocabulary: library.filter(p => ['ಹೌದು', 'ನೂರು ರೂಪಾಯಿ ಆಗುತ್ತೆ', 'ಮೀಟರ್ ಹಾಕಿ, ದಯವಿಟ್ಟು'].includes(p.text)), suggestion: tips[language] };
    },
  };
}
