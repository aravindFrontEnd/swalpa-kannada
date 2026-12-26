import { drivers, type Line } from "./ride.ts";
import { lines } from "./lines.ts";

export type Character = {
  name: string;
  role: string;
  speaker: "neha" | "ishita" | "kavya" | "ratan" | "aditya";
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
    greeting: lines.nisha,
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
    greeting: lines.lakshmi,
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
    greeting: lines.prakash,
    suggestions: [
      "One ticket to Majestic, please.",
      "How much is the ticket?",
      "Can I pay by UPI?",
      "Tell me when we reach my stop.",
    ],
  },
  5: {
    name: "Kavya",
    role: "School teacher",
    speaker: "kavya",
    title: "School",
    hint: "Ask about homework, exams, leave or how your child is doing.",
    action: "Talk to Kavya|காவ்யாவுடன் பேசு|काव्या से बात करें|കാവ്യയോട് സംസാരിക്കൂ",
    greeting: lines.kavya,
    suggestions: [
      "What is today’s homework?",
      "I didn’t understand this lesson.",
      "When is the exam?",
      "Can I take leave tomorrow?",
    ],
  },
  6: {
    name: "Dr. Arun",
    role: "Doctor",
    speaker: "aditya",
    title: "Doctor’s clinic",
    hint: "Say what hurts and since when, and ask what to do next.",
    action:
      "Talk to Dr. Arun|டாக்டர் அருணுடன் பேசு|डॉ. अरुण से बात करें|ഡോ. അരുണിനോട് സംസാരിക്കൂ",
    greeting: lines.arun,
    suggestions: [
      "I have had a fever since yesterday.",
      "I have a headache.",
      "When should I come back?",
      "What is the consultation fee?",
    ],
  },
};
export function character(id: number): Character | undefined {
  return people[id];
}

// Both streaming and replay must use the same speaker as the cache key.
export function chatSpeaker(scenario: number, driver = 0) {
  if (scenario === 0) return driver === 0 || driver === 1 ? drivers[driver].speaker : undefined;
  return character(scenario)?.speaker;
}
