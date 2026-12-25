# Swalpa

Use Node 24. Run `npm ci` in a fresh copy. If server/.env is absent, copy server/.env.example to server/.env and set SARVAM_API_KEY there. Keep it server-side. Start with `npm run dev:voice -- --host 127.0.0.1 --port 5174 --strictPort`. Open http://127.0.0.1:5174 in Chrome.

## Word of the day

The illustrated card is just under the welcome banner. Open it to match a picture, complete a Kannada sentence and try listening, reading or recall. Each local calendar day brings another word. There are 330 illustrated words in the rotation. Leave and resume in the same browser, or replay a completed round. The first completion earns 15 XP once per day. Use **Read instead** when you cannot listen.

**Learn → Picture lessons** includes 292 illustrated words. Open a card and tap either thumbnail to switch between two AI-generated pictures. Colours use swatches and numbers use counting dots. In each eight-word round, missed words return alongside new ones. A correct first attempt counts toward the category total. Progress is saved in this browser and shared across overlapping categories.

For maintainers, run `node photo-assets.mjs` and then `node lesson-assets.mjs` after changing picture sheets. Review generated pictures, translations and examples with a Kannada speaker before publishing.

**Learn → Vocabulary** searches 490 entries in Kannada, Roman spelling, English, Tamil, Hindi and Malayalam. Open **In a sentence** to see a usage example. Choose **Practice** on an illustrated entry to do another round. Extra rounds leave the daily score and place unchanged.

## Choose a scenario

- Choose **Scenarios** on the home screen. Auto ride, IT office, Market and City bus each have a conversation and a five-item practice round. **Talk to Ravi**, **Talk to Nisha**, **Talk to Lakshmi** and **Talk to Prakash** open separate live voice conversations. Guided chat and word practice remain available.
- Open **Learn → Kannada alphabet → Build letters & numbers** to practise combinations and trace shapes. Generated joins include rare forms. Shape overlap measures coverage. Stroke order and pronunciation are ungraded.
- Open **Learn → Colors** to pick an arbitrary colour and see the nearest of 100 swatches. **More shades** expands the list. **Find a word** searches the vocabulary and translations.
- In **Arcade**, choose Warm, Cunning or Rude. Ask about the auto ride or make brief small talk. Matching Kannada words in a learner's own turn count towards conversation practice. English and Tamil inputs still work.
- Open **Learn** or **Practice** for large print and due reviews. Missed words come back first. Correct reviews double the interval up to 30 days.

## Storage and costs

Browser progress belongs to the browser profile and origin. The server seeds server/data/lessons.sqlite with static cards and examples. The production build includes 588 Sarvam Bulbul Kannada recordings for offline playback, including all 330 daily words. The default voice is Shubh. The source archive excludes personal settings, recordings of learners and credentials. Arcade, unsaved text and extra letter combinations can use paid services.

On first playback, a new phrase needs a connection to Sarvam. The browser saves up to 128 generated clips in IndexedDB for reuse for 30 days. These clips may contain spoken chat content. Clear site data to remove them and any local learning progress. Expired entries are ignored and removed on the next write. The voice cache excludes your microphone recordings. Kannada lesson clips also persist in SQLite on the local server. Neither database needs a separate account.

The cache distinguishes text, language, speaker and model. After changing SARVAM_TTS_VOICE or SARVAM_TTS_MODEL, restart the server and rebuild the client. If the selected voice differs from the bundled voice, playback needs live generation until you export matching clips.

The vocabulary started with this app's lesson content. Sarvam generated example drafts. The saved examples include edited and hand-written lines. A native speaker should review the wording, pronunciation and translations before wider release.

- Run `node prepare-examples.mjs` and `node prepare-lessons.mjs` for free missing-item counts. A fresh copy can use the bundled lessons without regenerating anything.
- Only for new content, `node --use-system-ca prepare-examples.mjs --generate 5` requests up to five missing examples directly from Sarvam. This uses provider credits outside the running app's usage counter. Review the output in src/presets.json and check any rejected rows in server/data.
- With the local server running, `node prepare-lessons.mjs --generate 5` requests up to five missing Kannada voice clips. Once the batch finishes, `node export-voice.mjs` packages cached clips for release. Build again after changes. Bulk estimates exclude mechanically generated joins.
- `node export-catalogue.mjs` creates artifacts/vocabulary.json with words, examples and media paths relative to public/. It also creates artifacts/catalogue.sql for optional PostgreSQL import. The SQL file enables row level security with no public access policy. Runtime storage remains local.

## Checks

Run `npm run build` and `node --test daily.test.mjs learning.test.mjs ai.test.mjs arcade.test.mjs server/server.test.mjs`. With Chrome installed, run `node verify-daily.mjs`, `node verify-library.mjs`, `node verify-learning.mjs`, `node verify-topics.mjs`, `node verify-alphabet.mjs`, `node verify-offline.mjs` `node scenarios.browser.mjs` and `node arcade.browser.mjs`. Run `npm test` and `node voice-cache.browser.mjs` with the dev server running on port 5174. Regenerate illustrations and the manifest with `node lesson-assets.mjs` before building if the sheets change.

## Hear your Kannada translation in your voice

Choose **Profile → Set up my voice** or open setup next to a translated message in Talk to Ravi. Select Tamil, English or Kannada and read the passage for 12 seconds. Review the sample. Only save your own voice if you consent to Sarvam storing the sample and creating a reusable voice in your workspace. People in that workspace can access the voice. Use a private browser profile and a trusted workspace.

In Talk to Ravi or Guided auto ride, **Original** replays your recording, **Kannada** plays the standard voice and **My Kannada** uses the clone. Generated personal audio stays in memory for up to 24 distinct phrases until the page reloads or you disconnect. Creating and using a clone requires access to Sarvam's beta voice cloning API and may use credits.

The browser holds a local access token. The development server keeps a corresponding voice ID in server/data. Disconnect through **Profile → Manage my voice** before clearing site data. To remove the saved voice from Sarvam, find the displayed Swalpa name in Content Studio → Voice Library → My voices and delete it there. Do not deploy this local development server as a shared multi-user service.

Run `node personal.browser.mjs` after building to check the flow in Chrome with a simulated microphone and mock responses.

## Other live conversations

Open **Scenarios** and select a person. Switch on sound to hear the saved Kannada greeting. Speak in Tamil, Kannada or English, or type a message. Tap Kannada, Tamil or English on a character’s message to hear their voice. The tone selector changes how they respond.

| Scenario | Character | Bulbul v3 speaker | Try saying |
| --- | --- | --- | --- |
| IT office | Nisha, teammate | neha | Can you review my code after lunch? |
| Market | Lakshmi, vegetable seller | ishita | How much for half a kilo of tomatoes? |
| City bus | Prakash, conductor | ratan | Two tickets to Majestic, please. |

Prices and travel details are fictional. Each role uses a separate chat history and topic check with Prism. Sarvam 105B generates each in-character reply, including fictional prices and counteroffers. Saaras handles recordings and Bulbul reads the replies. Only the selected role responds. Changing roles keeps existing conversations in this tab. New chat clears the current conversation only. The first three Kannada greetings are packaged with the app. Live turns use Sarvam credits.


## Live conversation flow

In Auto, IT office, Market and City bus, Prism checks the topic. The character sees the latest message, up to 12 recent turns and a short summary. The driver also sees ride details. Prices are fictional and generated in conversation. Greetings, suggested prompts and the clarification for unclear messages are still predefined. Guided lessons remain separate.

Sarvam Translate v1 receives only the latest Tamil or English message. Kannada input skips translation. Sarvam Transliterate produces the Latin reading from the Kannada text. The server checks numeric amounts in both outputs and reuses successful translations through its in-memory cache (up to 24 hours, cleared on restart). If a driver response contains conflicting prices, the ride state stays unchanged. A fresh translated text turn normally uses four Sarvam requests. Speech recognition and new audio playback may cost extra.
