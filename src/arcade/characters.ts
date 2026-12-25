import type { Line } from "./ride.ts";

export type Character = {
  name: string;
  role: string;
  speaker: string;
  title: string;
  hint: string;
  action: string;
  greeting: Line;
  suggestions: string[];
};
const people: Record<number, Character> = {
  1: {
    name: "Nisha",
    role: "Teammate",
    speaker: "neha",
    title: "IT office",
    hint: "Ask for a code review, explain a blocker or plan your next meeting.",
    action: "Talk to Nisha|நிஷாவுடன் பேசு|निशा से बात करें|നിഷയോട് സംസാരിക്കൂ",
    greeting: {
      kn: "ನಮಸ್ಕಾರ! ಇವತ್ತು ಯಾವ ಕೆಲಸ ಮಾಡ್ತಿದ್ದೀರಾ?",
      roman: "Namaskara! Ivattu yaava kelasa maadtiddira?",
      en: "Hi! What are you working on today?",
      ta: "வணக்கம்! இன்று என்ன வேலை செய்கிறீர்கள்?",
    },
    suggestions: [
      "Could you review my code?",
      "I’m stuck on a bug.",
      "Can we meet after lunch?",
      "Could you repeat that?",
    ],
  },
  2: {
    name: "Lakshmi",
    role: "Vegetable seller",
    speaker: "ishita",
    title: "Market",
    hint: "Ask the price, bargain and buy vegetables by weight.",
    action: "Talk to Lakshmi|லட்சுமியுடன் பேசு|लक्ष्मी से बात करें|ലക്ഷ്മിയോട് സംസാരിക്കൂ",
    greeting: {
      kn: "ಬನ್ನಿ! ಯಾವ ತರಕಾರಿ ಬೇಕು?",
      roman: "Banni! Yaava tarakaari beku?",
      en: "Welcome! Which vegetables would you like?",
      ta: "வாங்க! என்ன காய்கறி வேண்டும்?",
    },
    suggestions: [
      "How much for a kilo of tomatoes?",
      "Half a kilo, please.",
      "Can you lower the price?",
      "What’s the total?",
    ],
  },
  4: {
    name: "Prakash",
    role: "Conductor",
    speaker: "ratan",
    title: "City bus",
    hint: "Buy a ticket, ask about your stop or check how to pay.",
    action: "Talk to Prakash|பிரகாஷுடன் பேசு|प्रकाश से बात करें|പ്രകാശിനോട് സംസാരിക്കൂ",
    greeting: {
      kn: "ಟಿಕೆಟ್ ತಗೊಳ್ಳಿ! ಎಲ್ಲಿಗೆ ಹೋಗಬೇಕು?",
      roman: "Ticket tagolli! Ellige hogabeku?",
      en: "Tickets, please! Where are you going?",
      ta: "டிக்கெட் வாங்குங்கள்! எங்கே போக வேண்டும்?",
    },
    suggestions: [
      "One ticket to Majestic, please.",
      "How much is the ticket?",
      "Can I pay by UPI?",
      "Tell me when we reach my stop.",
    ],
  },
};
export function character(id: number): Character | undefined {
  return people[id];
}
