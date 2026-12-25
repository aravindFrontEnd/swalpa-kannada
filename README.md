# Swalpa · ಸ್ವಲ್ಪ | Spoken Kannada with Sarvam AI

**Sarvam Year-End Hackathon** · [Sarvam integrations](#how-swalpa-uses-sarvam-ai) · [Run locally](#run-locally) · [Four-day build log](#four-days-of-swalpa)

Practise a Bengaluru conversation before you need it. Speak in Tamil, English or Kannada, see how to say it in Kannada, and hear the other person respond. Try bargaining with an auto driver, asking a teammate for a code review, buying vegetables or catching a bus.

> **One live Sarvam test** · The passenger had already asked Ravi for a free ride to the metro. Then they made a new offer.
>
> **Passenger · Tamil** — அண்ணா, 120 ரூபீஸ்க்கு வரீங்களா?<br>
> **Sarvam Translate · Kannada** — ಅಣ್ಣ, 120 ರೂಪಾಯಿಗಳಿಗೆ ಬರುತ್ತೀಯಾ?<br>
> **Sarvam 105B** — Ravi countered with **₹140** and remembered the metro destination.

The learner’s offer stayed **₹120**. The driver’s counteroffer was generated for that conversation. Try the same prompt with a different driver personality and compare the reply.

<p align="center">
  <img src="docs/images/scenarios.png" width="30%" alt="Choose an auto ride, IT office, market or city bus conversation">
  <img src="docs/images/ravi.png" width="30%" alt="Ravi greets the learner in Kannada with Tamil and English playback options">
  <img src="docs/images/vegetables.png" width="30%" alt="Photo cards for Kannada vegetables with a progress tracker">
</p>

## How Swalpa uses Sarvam AI

| Sarvam product | What it does for the learner | Inspect the code |
| --- | --- | --- |
| **Saaras v4** | Turns a voice recording into a transcript so the learner can see what was heard. | [Speech to text](server/app.ts#L187-L206) |
| **Sarvam Prism** | Distinguishes a price question from a counteroffer, small talk or an unrelated request. | [Intent categories](server/arcade.ts#L49-L68) · [Decision API](server/app.ts#L110-L114) |
| **Sarvam 105B** | Plays the character. Ravi can negotiate using the destination, current fare, personality and recent turns. | [Chat request](server/app.ts#L91-L100) · [Driver role](server/arcade.ts#L200-L217) |
| **Sarvam Translate v1** | Translates the latest Tamil or English sentence into Kannada. Transliterate adds a Latin-script reading. | [Translation and pronunciation](server/arcadeTranslation.ts#L29-L62) |
| **Bulbul v3** | Reads the character’s reply in Kannada, Tamil or English. Learners can replay a line at their own pace. | [Speech synthesis](server/app.ts#L165-L184) · [Character voices](src/arcade/characters.ts) |

**Why separate translation from conversation?** In an early test, the Kannada translation repeated the previous request for a free ride. The character receives the [last 12 turns](src/arcade/ride.ts#L91-L100) and a summary. The translator receives just the latest message. Swalpa [checks explicit numbers](server/arcadeTranslation.ts#L5-L26) before displaying a translation. [See the ₹120 regression test](arcade.test.mjs#L172-L204).

**Optional personal voice** · With explicit consent, learners can [create a voice profile](server/personal.ts#L15-L44) and use **My Kannada** to [hear their translated sentence in their own cloned voice](server/personal.ts#L53-L85).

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

## Check the build

```sh
node --test *.test.mjs server/server.test.mjs
npm run build
npm run test:arcade
```

The browser checks use local Google Chrome and simulated provider responses. They do not verify live model accuracy. See [the demo guide](ARCADE-DEMO.md) and [lesson preparation and voice setup](START-HERE.md).

Lesson text and generated illustrations are drafts for review with Kannada speakers. Progress is stored in the current browser. Tracing measures shape coverage and does not grade stroke order or pronunciation.
