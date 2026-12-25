export const drivers = [{ name: "Ravi" }, { name: "Manju" }];
export type Line = { kn: string; roman: string; en: string; ta: string };
export type Move = { kannada: string; roman: string };
export type Turn = {
  original: string;
  style?: DriverStyle;
  move: Move;
  driver: string;
  reply: Line;
  recording?: string;
  unclear?: boolean;
};
export const styles = ["Warm", "Cunning", "Rude"] as const;
export type DriverStyle = (typeof styles)[number];
export function driverStyle(value: unknown): DriverStyle {
  return styles.find((style) => style === value) ?? "Warm";
}
export function initial(style: DriverStyle = "Warm") {
  return {
    driver: 0,
    style,
    destination: "",
    fare: 0,
    meter: false,
    complete: false,
    memory: "",
    reply:
      style === "Rude"
        ? {
            kn: "ಎಲ್ಲಿಗೆ? ಬೇಗ ಹೇಳಿ.",
            roman: "Ellige? Bega heli.",
            en: "Where to? Make it quick.",
            ta: "எங்கே? சீக்கிரம் சொல்லுங்க.",
          }
        : style === "Cunning"
          ? {
              kn: "ಎಲ್ಲಿಗೆ ಹೋಗಬೇಕು? ದರ ಮಾತಾಡೋಣ.",
              roman: "Ellige hogabeku? Dara maatadona.",
              en: "Where to? Let’s talk price.",
              ta: "எங்கே போகணும்? விலையைப் பேசலாம்.",
            }
          : {
              kn: "ನಮಸ್ಕಾರ! ಹೇಗಿದ್ದೀರಾ?",
              roman: "Namaskara! Hegiddira?",
              en: "Hello! How are you?",
              ta: "வணக்கம்! எப்படி இருக்கிறீர்கள்?",
            },
  };
}
export type Ride = ReturnType<typeof initial>;
export const prompts = {
  hello: "How is your day going?",
  traffic: "How’s the traffic today?",
  repeat: "Could you say that again?",
  meter: "Could we use the meter?",
  change: "Call another auto",
};
export const storageKey = "swalpa.arcade.chat.v2";
export const freshChat = (style: DriverStyle = "Warm") => ({
  ride: initial(style),
  history: [] as Turn[],
});
export type Conversation = ReturnType<typeof freshChat>;
export function restoreChat(key = storageKey): Conversation {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || "null");
    if (saved && drivers[saved.ride.driver] && Array.isArray(saved.history))
      return {
        ...saved,
        ride: { ...saved.ride, style: driverStyle(saved.ride.style) },
      };
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  return freshChat();
}
export function saveChat(chat: Conversation, key = storageKey) {
  try {
    if (!chat.history.length) sessionStorage.removeItem(key);
    else
      sessionStorage.setItem(
        key,
        JSON.stringify(chat, (key, value) =>
          key === "recording" ? undefined : value,
        ),
      );
  } catch {
    /* Keep the conversation usable in memory. */
  }
}
export function recentTurns(turns: Turn[]) {
  return turns
    .filter((turn) => !turn.unclear)
    .slice(-12)
    .map(({ original, driver, reply }) => ({
      passenger: original,
      driver,
      answer: reply.kn,
    }));
}
