# Swalpa · ಸ್ವಲ್ಪ | Speak Kannada, powered by Sarvam AI

**Sarvam Year-End Hackathon** · [Sarvam products](#sarvam-products-used) · [What you can do](#what-you-can-do) · [Run locally](#run-locally) · [Build log](#build-log)

*Swalpa* means “a little”. Practise a Bengaluru conversation before you need it: speak your own language, see and hear it in Kannada, and get a real reply from a 3D character.

**[Try Swalpa live](https://swalpa-kannada-ten.vercel.app/)** · **[▶ Watch the demo video](https://youtu.be/JmS_729-6dc)** · 5 minutes

<p align="center">
  <img src="docs/images/home.png" width="49%" alt="Home screen with six cassette tapes, one for each place in Bengaluru">
  <img src="docs/images/talk.jpg" width="49%" alt="Chat with Ravi the auto driver, with each line in Kannada, English letters and English">
</p>

## Sarvam products used

Every live AI feature in Swalpa runs on Sarvam.

| Sarvam product | What it does in Swalpa | Code |
| --- | --- | --- |
| **Saaras v4** · speech to text | Hears you in 11 languages. In verbatim mode, it checks each word when you repeat a Kannada line, and every word it hears earns a leaderboard point. | [server/app.ts](server/app.ts) · [heard.ts](src/arcade/heard.ts) |
| **Sarvam 105B** · chat model | Puts your sentence into spoken Kannada, plays the character and suggests what to say next. | [server/arcade.ts](server/arcade.ts) · [arcadeTranslation.ts](server/arcadeTranslation.ts) |
| **Sarvam Prism** · decisions | Scores whether the Kannada means the same as what you said. Also spots bad language, picks the character’s mood and checks leaderboard nicknames. | [server/arcade.ts](server/arcade.ts) |
| **Bulbul v3** · text to speech | Gives each character their own voice, and starts speaking before the clip is finished. | [server/app.ts](server/app.ts) · [characters.ts](src/arcade/characters.ts) |
| **Voice Cloning** | Plays your Kannada line in your own voice, with your consent. | [server/personal.ts](server/personal.ts) |
| **Dictate** | Cleans up your spoken story in My day before it becomes Kannada lines. | [server/snap.ts](server/snap.ts) |
| **Document AI** · reads documents | Reads the Kannada on a photo of a sign or menu. | [server/snap.ts](server/snap.ts) |
| **Token Factory** · GLM 5.3 Flash | Names the thing in your photo for Snap & learn. | [server/snap.ts](server/snap.ts) |
| **Translate v1, Transliterate and Language ID** | Translate gives a second translation when the first scores low. Transliterate turns a message typed in English letters, such as “eppadi irukkeenga”, into its own script. Language ID works out which language you typed. | [arcadeTranslation.ts](server/arcadeTranslation.ts) |

**One spoken turn** · You speak → **Saaras** writes it down → **Sarvam 105B** translates it and replies in character → **Prism** checks the meaning → **Bulbul** speaks the reply.

<p align="center">
  <img src="docs/images/sarvam-at-work.jpg" width="75%" alt="A chat with Ravi, with a timeline of Saaras, Prism, Sarvam 105B and Bulbul under his reply">
</p>

Open **Sarvam at work** under any reply to see this happen, with the real time each product took.

More detail, with the API path for each: [docs/SARVAM.md](docs/SARVAM.md).

## What you can do

- **Start** · Pick one of six tapes. Tap a star to hear a word, learn five words with pictures, or play a quick finding game.
- **Talk** · Speak or type to any of six characters. Tap **Say the line** to practise the Kannada aloud.
- **Use your own language** · English, Hindi, Tamil, Telugu, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia or Kannada. The menus change too.
- **Snap & learn** · Upload a photo and learn its Kannada name with two useful sentences.
- **Read a sign** · Photograph a Kannada sign or menu. Find out what it says, and learn to say it.
- **My day** · Talk about your day, say in Tamil, and learn to tell it in Kannada.
- **Make the chat yours** · Change the colour and doodles. Hide the English or the pronunciation when you want a challenge.
- **How to use** · A short guide in every menu language, one tap away at the top of the screen.
- **Sarvam at work** · See which Sarvam products made each reply.
- **Leaderboard** · Earn points for stars and for Kannada words said aloud. Pick a nickname to join.
- **My voice** · Record 12 seconds and hear yourself speak Kannada. Delete it whenever you like.

<p align="center">
  <img src="docs/images/snap.jpg" width="49%" alt="A photo of brinjals with the Kannada word badanekaayi">
  <img src="docs/images/my-day.jpg" width="49%" alt="A story told in Tamil turned into short Kannada lines">
</p>
<p align="center">
  <img src="docs/images/colours.jpg" width="49%" alt="Choosing a chat colour and doodles">
  <img src="docs/images/languages.jpg" width="49%" alt="The home screen in Hindi">
</p>

| Talk to | Try saying |
| --- | --- |
| **Ravi** · Auto driver | “Can you take me to the metro station for ₹120?” |
| **Nisha** · Teammate | “Could you review my code after lunch?” |
| **Lakshmi** · Vegetable seller | “How much for half a kilo of tomatoes?” |
| **Prakash** · Bus conductor | “Two tickets to Majestic, please.” |
| **Kavya** · School teacher | “What is today’s homework?” |
| **Dr. Arun** · Doctor | “I have had a fever since yesterday.” |

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
cp -n server/.env.example server/.env
```

Set `SARVAM_API_KEY` in `server/.env`, keep `AI_ENABLED=true`, then:

```sh
npm run dev:voice -- --host 127.0.0.1 --port 5195 --strictPort
```

Open [Swalpa locally](http://127.0.0.1:5195/) in Chrome. Restart the server after changing the key, and keep it out of Git. Live requests use Sarvam credits, and recordings are sent to Sarvam for recognition.

Without a key, use the illustration game, greeting playback and bundled warm-ups. The live chats need the server.

## Host it for free on Vercel

1. In [Vercel](https://vercel.com/new), import this repository. Leave the build settings as they are.
2. Add an environment variable named `SARVAM_API_KEY` with your key, then deploy.
3. Open the project’s **Storage** tab, create a free **Neon** Postgres database in Singapore and connect it to the project. This adds `DATABASE_URL`.
4. Redeploy from the **Deployments** tab so the app picks up the database. The tables are made the first time they are needed.

All visitors share your Sarvam credits, up to 1,000 requests a day. Change that with `AI_DAILY_REQUEST_LIMIT`. Requests are counted beside the chat, so the database never slows a reply and a few may slip past the limit. Without the database, the limit is only approximate and progress stays in the browser. **My voice** recordings stay in each visitor’s browser, not on the server or in your Sarvam workspace.

[render.yaml](render.yaml) also works on Render’s free plan. Add `DATABASE_URL` there to save progress.

## How progress is saved

Stars, words and saved sentences are kept in the browser first, so the app still works offline. With a database, they are also saved online under a private 12-character code. Type that code in **Settings** on another device to continue there. Progress from both devices is joined, and nothing earned is lost.

There are no accounts or emails, and a name only if a learner joins the leaderboard. The database holds a fingerprint of the code, not the code itself. Chats, photos and recordings are not stored in it. A sentence is stored only if the learner adds it to review.

To use it on your computer, put a Postgres address in `DATABASE_URL` in `server/.env`. See [server/database.ts](server/database.ts).

## Check the build

```sh
npm test
npm run build
node tapes.browser.mjs  # run the app on port 5195 first
npm run test:arcade
npm run test:3d
npm run test:chats
```

The browser checks use Google Chrome and simulated Sarvam replies, so they do not measure live accuracy. More in [START-HERE.md](START-HERE.md).

Kannada text should be reviewed by a native speaker before a wider release. Characters, prices and school or clinic details are fictional.

## Build log

| Day | Focus | Status |
| --- | --- | --- |
| **Day 1** · Dec 25 | Four characters, live Kannada conversations and photo lessons | Done |
| **Day 2** · Dec 26 | New cassette home, 3D characters, 11 languages, Snap & learn, My day, more Sarvam products and progress saved in a database | Done |
| **Day 3** · Dec 27 | Leaderboard scored by Saaras, with nicknames checked by Prism, and a How to use guide | Done |
| **Day 4** · Dec 28 | Read Kannada signs with Document AI, and install Swalpa on a phone | Done |
| **Day 5** · Dec 29 | A live view of Sarvam at work in every chat turn | Done |

### Day 5 · See Sarvam at work

- **Every chat turn shows its work.** Open **Sarvam at work** under a reply to see which products ran, in what order and for how long.
- **The timings are real.** The server times each Sarvam request. Bulbul is timed in the browser, from the request until the voice starts.
- **You can see things overlap.** Checks that run side by side appear side by side, which is how Swalpa keeps the wait short.

### Day 4 · Read the signs around you

<p align="center">
  <img src="docs/images/sign.jpg" width="70%" alt="A yellow Kannada road sign, with its meaning in English and each line to learn">
</p>

Open **Snap & learn → A sign** and photograph a Kannada sign, or try the sample. Four Sarvam products work on it:

1. **Document AI** reads the Kannada in the photo.
2. **Sarvam 105B** explains it in your language and picks the lines worth learning. Swalpa drops any line that is not on the sign.
3. **Prism** checks each meaning.
4. **Bulbul** reads the lines aloud, and **Saaras** listens when you repeat them.

**On your phone** · Add Swalpa to your home screen from **Settings**. Chat buttons are easier to tap, and the cassette fits when the phone is held sideways.

### Day 3 · Speak to climb the leaderboard

<p align="center">
  <img src="docs/images/leaderboard.jpg" width="70%" alt="The leaderboard, with points for stars and for Kannada words said aloud">
</p>

- **Saaras keeps score.** Tap **Say the line** and earn a point for each Kannada word it hears. Repeating a line only counts when you do better. Stars are worth 10 points.
- **Prism guards the board.** It reads every nickname in any language before others can see it.
- **New here?** Tap **How to use** at the top. It explains the app step by step, in 11 languages, and names the Sarvam products behind each one.
- **Joining is a choice.** Only the nickname and points are public. You can take your name off at any time.

Points are for fun. They come from the learner’s browser, so they are not proof of a skill.

### Day 2 · What changed

- A new home screen with six cassette tapes and 18 picture challenges.
- 3D characters, plus two new people to talk to: Kavya the teacher and Dr. Arun.
- Speak in 11 languages, up from three.
- Two more Sarvam products, Dictate and Token Factory, and Bulbul now streams for faster replies.
- A meaning score on each translation, and a word-by-word check when you say a line.
- Chat colours, doodles, and buttons to hide text.
- Progress saved in Postgres, with a private code to continue on another device.
- The old lesson screens and their media are gone, so the project is much smaller.
