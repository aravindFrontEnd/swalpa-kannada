# How Swalpa uses Sarvam AI

Every call goes from the Swalpa server to `api.sarvam.ai`. The API key stays on the server and never reaches the browser.

| Product | Model | API path | Used in |
| --- | --- | --- | --- |
| Saaras | `saaras:v4` | `/speech-to-text` | Talk, Say the line |
| Sarvam 105B | `sarvam-105b-conversations` | `/v2/chat/completions` | Talk, Snap & learn, My day |
| Sarvam Prism | `sarvam-prism` | `/v2/systemone` | Meaning score, bad language, character mood, nicknames |
| Bulbul | `bulbul:v3` | `/text-to-speech/stream`, `/text-to-speech` | Every spoken line |
| Document AI | | `/doc-ai/v1/job/parse` | Kannada signs and menus |
| Token Factory | `glm5.3-flash` | `/v2/chat/completions` | Photos in Snap & learn |
| Dictate | | `/v2/dictate` | My day |
| Voice Cloning | | `/voices/clone` | My voice |
| Translate | `sarvam-translate:v1` | `/translate` | Second translation when the first scores low |
| Transliterate | | `/transliterate` | Messages typed in English letters, turned into their own script |
| Language ID | | `/text-lid` | Working out the language of a typed message |

The chat, photo and speech models can be changed in `server/.env`. See [server/.env.example](../server/.env.example).

## Talk

1. You tap the mic and speak. **Saaras** writes down what you said and detects the language.
2. **Sarvam 105B** puts your sentence into spoken Kannada and answers as the character, using the recent conversation.
3. **Prism** scores whether each Kannada line keeps its meaning. If your line scores low, **Translate** gives a second version.
4. **Bulbul** speaks the reply in the character’s voice, starting before the whole clip is ready.

If you type in English letters instead, such as “eppadi irukkeenga”, **Language ID** finds the language and **Transliterate** turns it into its own script first.

The Kannada reading in English letters comes from Swalpa’s own code, [kannadaReading.ts](../server/kannadaReading.ts). Swalpa also checks that numbers such as ₹120 survive the translation.

## Say the line

Repeat the Kannada line aloud. **Saaras** runs in verbatim mode, and Swalpa marks the words it did not hear. It checks words, not accent. Each word heard is worth a point on the leaderboard.

## Leaderboard

Before a nickname is shown to anyone, **Prism** answers how clean its language is. An abusive one is refused.

## Snap & learn

A vision model on **Token Factory** names the thing in your photo. **Sarvam 105B** writes the Kannada word and two sentences, **Prism** checks them, and **Bulbul** reads them aloud.

## My day

Speak for up to 20 seconds. **Dictate** turns it into clean text, and **Sarvam 105B** makes short Kannada lines you can practise.

## My voice

Record 12 seconds, listen back and give consent. The recording stays in the learner’s browser. When they tap **My Kannada**, it goes to **Voice Cloning** as `ref_audio` with that one line, so no voice is saved in your Sarvam workspace. **Delete my voice** removes the recording from the browser.

## Read a sign

**Document AI** reads the Kannada in the photo as a short job: Swalpa sends the picture, waits for it to finish and collects the text. **Sarvam 105B** then writes a summary and picks up to four lines. Swalpa checks that each line really is on the sign. **Prism** scores each meaning.

## Sarvam at work

The chat sends `trace: true`, and the server returns a short list of the Sarvam requests behind that answer: product, start and time taken. It holds no text, audio or keys. Bulbul is timed in the browser, from the request until the voice starts.
