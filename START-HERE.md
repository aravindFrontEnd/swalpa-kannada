# How Swalpa works

Setup is in [README.md](README.md). What to show is in [ARCADE-DEMO.md](ARCADE-DEMO.md).

## The screens

- **Home** · Tap any star to hear a word, or tap the character for a greeting. Play & find asks you to locate three objects. Open the star counter to see all six tapes. **Talk to…** opens the live chat. **Words** opens a lesson for that place: five words, each with a picture, a sentence and a turn to say it aloud. An optional quiz follows.
- **Chat** · On a laptop, the character is on the left and the full conversation scrolls on the right. On a phone, the character is on top and the chat is below. The arrow gives the chat the whole screen.
- **Settings** · Your own voice, and saving words for offline.

## In a chat

The green bubble shows what you said and how to say it in Kannada. The white bubble is the reply: Kannada, its reading, then the meaning in your language and in English. **You could say** gives two ideas that fit the last reply.

The reply appears and is spoken as soon as it is ready. The Kannada for your own sentence follows when its translation has been checked.

- **Now you say it** · Say the Kannada line aloud. Words Sarvam did not hear are underlined, and you can try again. It checks words, not accent.
- **Tone** · New chats are **Natural**: a straight answer, like a real person. Warm, Strict, Cunning, Rude and Filmy are choices. Filmy adds a joke only when it fits, and never twice in a row.
- **I speak** · Auto detects the language. Pick one if it guesses wrong.
- **Accuracy check** · Sarvam Prism answers whether the Kannada means the same, with a percentage. Tap it to read what the Kannada says when translated back. A reply with a low score is still shown, with its percentage. It covers the translation, not whether the microphone heard you correctly. **No** uses fewer requests.
- **Bad words** · Hidden, never translated or answered, and left out of the chat memory and the recap.
- **Finish** · A recap of the sentences worth keeping. **Add to review** brings them back later on the home screen.

Dr. Arun is for language practice only: no diagnosis, medicine names or doses, no jokes when someone is unwell, and 108 for emergencies.

## Your own voice

**Settings → Set up my voice** records 12 seconds. You review it before anything is uploaded. Saving it creates a reusable voice in your Sarvam workspace, which others in that workspace can use. **My Kannada** in a chat then plays your sentence in that voice. Disconnect in Settings, and delete the voice itself in Sarvam's Content Studio.

## Where things are

| To change | Open |
| --- | --- |
| A character's job, tone and rules | `situations` and `roles` in `server/arcade.ts` |
| Greetings and first suggestions | `src/arcade/characters.ts`, `src/arcade/ride.ts`, `src/arcade/lines.ts` |
| Languages | `src/languages.ts` |
| Faces | `src/arcade/faces.ts`, `src/arcade/three/person.ts` |
| 3D scenes | `src/arcade/three/worlds.ts` |
| Lesson words, sentences and pass rule | `src/lessons.ts`, `lessonLines` in `src/content.ts` |
| Lesson pictures | `IMAGE-PROMPTS.md`, then `node add-pictures.mjs` |
| Review words | `src/learning.ts`, `src/cards.json` |
| Cassette illustrations and object positions | `public/worlds.webp`, `src/worlds.ts`, `src/TapeLibrary.tsx` |

After adding voice clips, run `node compress-media.mjs` (needs ffmpeg).

## Storage

Chats stay in the browser tab. Saved sentences and progress stay in the browser, and are also saved online when `DATABASE_URL` is set. Up to 128 generated voice clips are kept for 30 days. `server/index.ts` runs on your computer. `server/vercel.ts` runs the public site.

## Checks

`npm test` runs the unit tests. After `npm run build`, these run in Chrome: `test:arcade`, `test:recap`, `test:load`, `test:3d`, `test:voice`, `test:lesson` and `test:chats`. `node voice-cache.browser.mjs` needs the dev server on port 5174.

## Snap & learn

On the first screen, choose **Snap & learn**.

- **A thing** · Photograph any object. Learn its Kannada name and two sentences.
- **My day** · Talk about your day in any language, for up to 20 seconds. Learn to tell it in Kannada.

Each photo or story uses Sarvam credits. `SARVAM_VISION_MODEL` in `server/.env` changes the model that sees photos.

## Characters follow you

You can talk to any character about anything, in any of the 11 languages. Say “I want to learn Kannada” and they start teaching. Only bad language is stopped. If a reply does not come out well, the app says so and keeps your message to send again.
