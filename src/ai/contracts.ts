export type Language = 'en' | 'ta' | 'hi' | 'ml' | 'kn';
export type VoiceLanguage = 'kn' | 'ta' | 'en';
export type InputLanguage = Language | 'auto';
export type Phrase = { text: string; roman: string; meanings: Record<Language, string> };
export type Feedback = { missing: string[]; additional: string[]; exact: boolean; explanation: string; assessment: 'transcript-only' };
export type Turn = { speaker: 'driver' | 'learner'; phrase: Phrase; originalText?: string; inputLanguage?: InputLanguage };
export type Session = { stage: number; turns: Turn[]; mistakes: number; complete: boolean; id?: string; liveView?: MissionView; advice?: string; accepted?: boolean };
export type MissionView = { prompt: Phrase; choices: Phrase[]; expected: Phrase; complete: boolean };
export type Evaluation = { success: boolean; communicationScore: number; accurateReplies: number; xp: number; vocabulary: Phrase[]; suggestion: string };
export interface SpeechToTextService {
  transcribe(input: { audio?: Blob; demoTranscript?: string; language?: InputLanguage }): Promise<{ text: string; source: 'demo' | 'recognition' | 'typed'; language?: Language }>;
}
export interface TextToSpeechService {
  synthesize(text: string, language?: VoiceLanguage): Promise<{ source: 'local' | 'sarvam'; text: string; audioUrl?: string }>;
}
export interface TranslationService {
  translate(text: string, source: InputLanguage, target: Language): Promise<Phrase>;
}
export interface ConversationService {
  start(options?: { language?: Language }): Promise<Session>;
  view(session: Session): MissionView;
  respond(session: Session, text: string, options?: { inputLanguage?: InputLanguage }): Promise<Session>;
  evaluate(session: Session, language: Language): Promise<Evaluation>;
}
export interface PronunciationFeedbackService {
  assess(expected: string, actual: string, language: Language): Promise<Feedback>;
}
export interface AITutorService {
  explain(text: string, language: Language): Promise<string>;
}
export interface AIProvider {
  mode: 'demo' | 'sarvam';
  speechToText: SpeechToTextService;
  textToSpeech: TextToSpeechService;
  translation: TranslationService;
  conversation: ConversationService;
  pronunciationFeedback: PronunciationFeedbackService;
  tutor: AITutorService;
}
