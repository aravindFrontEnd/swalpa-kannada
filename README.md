# Swalpa · ಸ್ವಲ್ಪ

**Practise Kannada for the next conversation you’ll have in Bengaluru.**

How do you ask an auto driver to take you to the metro for ₹120? Start in Tamil, English or Kannada. Swalpa keeps your words alongside the Kannada translation and a pronunciation guide. Listen to the driver’s reply, then make your next offer.

<p align="center">
  <img src="docs/images/scenarios.png" width="30%" alt="Choose an auto ride, IT office, market or city bus conversation">
  <img src="docs/images/ravi.png" width="30%" alt="Ravi greets the learner in Kannada with Tamil and English playback options">
  <img src="docs/images/vegetables.png" width="30%" alt="Photo cards for Kannada vegetables with a progress tracker">
</p>

## Four days of Swalpa

| Date · IST | Focus | Progress |
| --- | --- | --- |
| Day 1 · Dec 25 | [Meet the four characters](#day-1--meet-the-four-characters) | Local build passed · 40 tests passed |
| Day 2 · Dec 26 | Follow a Tamil counteroffer through translation and negotiation | Planned |
| Day 3 · Dec 27 | Explore photo quizzes, word recall and offline audio | Planned |
| Day 4 · Dec 28 | Rehearse the demo and verify setup from a clean checkout | Planned |

### Day 1 · Meet the four characters

This first snapshot includes the working app. The four-day log follows what we demonstrate and test each day.

| Open **Scenarios** | Try saying |
| --- | --- |
| **Ravi** · Auto driver | “Can you take me to the metro station for ₹120?” |
| **Nisha** · Teammate | “Could you review my code after lunch?” |
| **Lakshmi** · Vegetable seller | “How much for half a kilo of tomatoes?” |
| **Prakash** · Bus conductor | “Two tickets to Majestic, please.” |

Select **Talk to Ravi**, choose a driver personality and tap **Speak your reply** or **Type instead**. Try changing the offer while keeping the destination. Fares are fictional. Guided practice is available separately.

## Run locally

Use Node.js 24 and npm. From the project root, install dependencies and create a server configuration if you don’t have one.

```sh
npm ci
cp -n server/.env.example server/.env
```

For live conversations, set `SARVAM_API_KEY` in `server/.env`, keep `AI_ENABLED=true` and run the following command.

```sh
npm run dev:voice -- --host 127.0.0.1 --port 5174 --strictPort
```

Open [Swalpa locally](http://127.0.0.1:5174/). Restart the server after changing the key. Keep it out of client settings and Git. The local API listens on port 8787. Live requests may incur charges. Recordings sent for recognition go to Sarvam.

**Without a key**, run `npm run dev`, open the URL Vite prints and try **Learn → Picture lessons**. For an offline build run `npm run build` followed by `npm run preview`. Load it once while connected so the service worker can cache the lessons. A static deployment alone cannot run the live voice backend.

## Where Sarvam fits

| Product | Role in a live turn | Implementation |
| --- | --- | --- |
| Saaras | Transcribes the learner’s recording | [Speech recognition](server/app.ts) |
| Sarvam Prism | Checks the latest message against the scenario and recent context | [Topic checks](server/arcade.ts) |
| Sarvam Translate | Translates just the latest Tamil or English message into Kannada. Transliterate supplies its Latin reading | [Translation](server/arcadeTranslation.ts) |
| Sarvam 105B | Generates the character’s response using the conversation summary and up to 12 recent turns | [Conversation logic](server/arcade.ts) |
| Bulbul | Speaks replies and supplies reusable lesson audio | [Speech synthesis](server/app.ts) · [Lesson audio](src/lessonAudio.ts) |

The separation matters when bargaining. Ravi needs to remember the destination. The translator needs only the new offer. If a translation changes an explicit number, the app blocks it.

## Check the build

```sh
node --test *.test.mjs server/server.test.mjs
npm run build
npm run test:arcade
```

The browser checks use local Google Chrome and simulated provider responses. They do not verify live model accuracy. See [the demo guide](ARCADE-DEMO.md) and [lesson preparation and voice setup](START-HERE.md).

Lesson text and generated illustrations are drafts for review with Kannada speakers. Progress is stored in the current browser. Tracing measures shape coverage and does not grade stroke order or pronunciation.
