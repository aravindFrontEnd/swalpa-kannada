import test from "node:test";
import assert from "node:assert/strict";
import { translateMessage, sameNumbers } from "./server/arcadeTranslation.ts";
import { scriptTongues, tongues } from "./src/languages.ts";
import { lines } from "./src/arcade/lines.ts";
import { kannadaReading } from "./server/kannadaReading.ts";
import { arcade } from "./server/arcade.ts";
import { faceFor } from "./src/arcade/faces.ts";
import { freshChat } from "./src/arcade/ride.ts";

/** A stand-in for Sarvam that records what it was asked. */
const say = {
  "en-IN": "back",
  "ta-IN": "திரும்ப",
  "hi-IN": "वापस",
  "ml-IN": "തിരികെ",
};
function sarvam({ kannada = ["ನಮಸ್ಕಾರ"], lid = "en-IN", native = "" } = {}) {
  const calls = [];
  const send = async (path, body) => {
    calls.push({ path, ...body });
    if (path === "/text-lid") return { language_code: lid };
    if (path === "/translate")
      return {
        translated_text: say[body.target_language_code] ?? kannada.shift(),
      };
    return { transliterated_text: native };
  };
  return {
    send,
    calls,
    out: () =>
      calls.filter(
        (c) => c.target_language_code === "kn-IN" && c.path === "/translate",
      ),
  };
}
const loose = (fake, text, options) =>
  translateMessage(text, fake.send, options);

test("Every script is translated from its own language, never labelled English", async () => {
  for (const [text, code] of [
    ["எனக்கு டிக்கெட் வேண்டும்", "ta-IN"],
    ["मुझे टिकट चाहिए", "hi-IN"],
    ["എനിക്ക് ടിക്കറ്റ് വേണം", "ml-IN"],
    ["I need a ticket", "en-IN"],
    ["meeting க்கு late ஆகும்", "ta-IN"],
  ]) {
    const fake = sarvam();
    const move = await loose(fake, text);
    assert.equal(fake.out()[0].source_language_code, code);
    assert.equal(fake.out()[0].input, text);
    assert.equal(move.meaning, say[code]);
    // The meaning comes back in the learner's own language.
    assert.equal(fake.calls.at(-1).target_language_code, code);
  }
  assert.deepEqual(scriptTongues("hello"), []);
});
test("Kannada with English words stays exactly as spoken", async () => {
  const fake = sarvam();
  const move = await loose(fake, "ನನಗೆ ticket ಬೇಕು");
  assert.equal(move.kannada, "ನನಗೆ ticket ಬೇಕು");
  assert.equal(fake.out().length, 0);
});
test("Tamil typed in English letters is put into Tamil before translating", async () => {
  const fake = sarvam({ lid: "ta-IN", native: "எனக்கு டிக்கெட் வேணும்" });
  await loose(fake, "enakku ticket venum");
  assert.equal(fake.out()[0].input, "எனக்கு டிக்கெட் வேணும்");
  assert.equal(fake.out()[0].source_language_code, "ta-IN");
});
test("The language heard by Sarvam is trusted without another lookup", async () => {
  const fake = sarvam();
  await loose(fake, "Hello there", { language: "en" });
  assert.ok(!fake.calls.some((c) => c.path === "/text-lid"));
});
test("A doubtful translation gets a second try and the better one wins", async () => {
  for (const [scores, expected, tries] of [
    [[0.95], "ಒಂದನೇ", 1],
    [[0.3, 0.9], "ಎರಡನೇ", 2],
    [[0.6, 0.2], "ಒಂದನೇ", 2],
  ]) {
    const fake = sarvam({ kannada: ["ಎರಡನೇ"] }),
      list = [...scores];
    const move = await loose(fake, "Hello", {
      language: "en",
      write: async (_, user) => ({ line: user.text ? "ಒಂದನೇ" : "Hi" }),
      judge: async (state, { match }) => {
        assert.equal(match.type, "noul");
        assert.equal(state.original, "Hello");
        return { match: { noul: list.shift() } };
      },
    });
    assert.equal(move.kannada, expected);
    assert.equal(move.score, Math.max(...scores));
    assert.equal(fake.out().length, tries - 1);
  }
});
test("With the check off or unavailable there is no percentage, but still a translation", async () => {
  for (const judge of [
    undefined,
    async () => {
      throw Error("down");
    },
  ]) {
    const move = await loose(sarvam(), "Hello", { language: "en", judge });
    assert.equal(move.kannada, "ನಮಸ್ಕಾರ");
    assert.ok(!("score" in move));
  }
});
test("Small counts may be spelled out, but amounts may never change", () => {
  assert.ok(sameNumbers("2 tickets", "ಎರಡು ಟಿಕೆಟ್"));
  assert.ok(sameNumbers("₹1,200", "೧೨೦೦ ರೂಪಾಯಿ"));
  assert.ok(!sameNumbers("2 tickets", "3 ಟಿಕೆಟ್"));
  assert.ok(!sameNumbers("2 tickets", "ಟಿಕೆಟ್"));
  assert.ok(!sameNumbers("120", "ನೂರು"));
  assert.ok(!sameNumbers("no price", "150 ರೂಪಾಯಿ"));
});
const chat = async () => ({
  unclear: false,
  memory: "x",
  reply: { kn: "ಹಹ ಸರಿ", roman: "Haha sari", en: "Haha, okay", ta: "ஹாஹா சரி" },
});
test("A failed translation is reported and does not lose the reply", async () => {
  const result = await arcade(
    { scenario: 1, text: "Hello" },
    chat,
    async () => "relevant",
    async () => {
      throw Error("no");
    },
  );
  assert.equal(result.move.failed, true);
  assert.equal(result.ride.reply.en, "Haha, okay");
});
test("Prism picks the face and checks the subtitles, and may fail safely", async () => {
  const run = (judge) =>
    arcade(
      { scenario: 1, text: "Hello" },
      chat,
      async () => "relevant",
      async () => ({ kannada: "ಕ", roman: "k" }),
      judge,
    );
  const good = await run(async (state, questions) => {
    assert.equal(questions.feeling.type, "choice");
    assert.deepEqual([state.kannada, state.english], ["ಹಹ ಸರಿ", "Haha, okay"]);
    return { feeling: { choice: "laughing" }, match: { noul: 0.97 } };
  });
  assert.deepEqual([good.feeling, good.replyScore], ["laughing", 0.97]);
  assert.equal(
    (await run(async () => ({ feeling: { choice: "constructor" } }))).feeling,
    undefined,
  );
  assert.equal(
    (
      await run(async () => {
        throw Error("down");
      })
    ).ride.reply.en,
    "Haha, okay",
  );
});
test("Tone sets the usual face and strong moments show through", () => {
  assert.deepEqual(
    ["Warm", "Cunning", "Rude"].map((s) => faceFor(s)),
    ["smiling", "sly", "angry"],
  );
  for (const style of ["Warm", "Cunning", "Rude"]) {
    assert.equal(faceFor(style, "laughing"), "laughing");
    assert.equal(faceFor(style, "laughing", true), "confused");
  }
  assert.equal(faceFor("Warm", "angry"), "sorry");
});

test("The reading follows the Kannada letters", () => {
  for (const [kannada, reading] of [
    ["ನಮಸ್ಕಾರ! ಹೇಗಿದ್ದೀರಾ?", "Namaskaara! Hegiddeeraa?"],
    ["ನನಗೆ ಎರಡು ಟಿಕೆಟ್ ಬೇಕು", "Nanage eradu tiket beku"],
    ["ಬೆಂಗಳೂರಿಂದ UPI ಸಂಪರ್ಕ", "Bengaloorinda UPI samparka"],
    ["ವಿಜ್ಞಾನ, ಕಾಫಿ ೧೨೦", "Vignyaana, kaaphi 120"],
    ["ಮೆಜೆಸ್ಟಿಕ್\u200cಗೆ", "Mejestikge"],
  ])
    assert.equal(kannadaReading(kannada), reading);
});
test("Brother is never written as rice", async () => {
  const fake = sarvam({ kannada: ["ಅನ್ನಾ, ಎಷ್ಟು?"] });
  assert.equal((await loose(fake, "அண்ணா, எவ்வளவு?")).kannada, "ಅಣ್ಣಾ, ಎಷ್ಟು?");
  const rice = sarvam({ kannada: ["ಅನ್ನ, ಸಾರು ಬೇಕು"] });
  assert.equal(
    (await loose(rice, "Rice and curry please", { language: "en" })).kannada,
    "ಅನ್ನ, ಸಾರು ಬೇಕು",
  );
});
test("The chat model translates first, and the translate API covers for it", async () => {
  const asked = [];
  const write = async (system, user) => (
    asked.push(user),
    { line: user.text ? "ನಮಸ್ಕಾರ" : "Hello" }
  );
  const fake = sarvam();
  const move = await loose(fake, "Hello", { language: "en", write });
  assert.deepEqual(
    [move.kannada, move.meaning, fake.calls.length],
    ["ನಮಸ್ಕಾರ", "Hello", 0],
  );
  assert.deepEqual(asked, [
    { text: "Hello" },
    { kannada: "ನಮಸ್ಕಾರ", into: "English" },
  ]);
  // A failure, or a "meaning" that is still Kannada, falls back to the API.
  const kept = await loose(sarvam(), "Hello", {
    language: "en",
    write: async (_, user) => {
      if (user.text) throw Error("down");
      return { line: "ನಮಸ್ಕಾರ" };
    },
  });
  assert.deepEqual([kept.kannada, kept.meaning], ["ನಮಸ್ಕಾರ", "back"]);
});
test("A character who contradicts an earlier price gets one more try", async () => {
  for (const [chance, tries] of [
    [0.9, 2],
    [0.1, 1],
  ]) {
    let count = 0;
    const answer = arcade(
      {
        scenario: 4,
        text: "Total?",
        history: [
          { passenger: "2 tickets", driver: "Prakash", answer: "60 ರೂಪಾಯಿ" },
        ],
      },
      async () => (count++, chat()),
      async () => "relevant",
      async () => ({ kannada: "ಕ", roman: "k" }),
      async (state, questions) =>
        questions.contradiction ? { contradiction: { noul: chance } } : {},
    );
    // A wrong price is never shown, even when nothing better came.
    if (tries === 2) await assert.rejects(answer, /did not come out well/);
    else await answer;
    assert.equal(count, tries);
  }
});

test("A sensible message is answered on a second try, not met with sorry", async () => {
  for (const scenario of [0, 1]) {
    let count = 0;
    const line = {
      kn: "ಸರಿ, ಹೋಗೋಣ",
      roman: "x",
      en: "Okay, let's go",
      ta: "சரி, போகலாம்",
    };
    const result = await arcade(
      { scenario, text: "ಸರಿ, ಹೋಗೋಣ", destination: "Majestic", fare: 140 },
      async () => ({
        unclear: !count++,
        memory: "x",
        reply: line,
        driverReply: line,
        destination: "Majestic",
        quotesFare: false,
        meter: false,
        travelling: true,
      }),
      async () => (scenario ? "relevant" : "ride"),
      async () => ({ kannada: "ಕ", roman: "k" }),
    );
    assert.equal(count, 2);
    assert.equal(result.unclear, false);
    assert.equal(result.ride.fare, scenario ? 0 : 140);
  }
});

test("A reply without an amount keeps the agreed fare", async () => {
  let count = 0;
  const result = await arcade(
    { text: "ಸರಿ, ಹೋಗೋಣ", destination: "Majestic", fare: 130 },
    async () => (
      count++,
      {
        unclear: false,
        memory: "x",
        destination: "Majestic",
        quotesFare: true,
        meter: false,
        travelling: true,
        driverReply: {
          kn: "ಸರಿ, ಹೋಗೋಣ",
          roman: "x",
          en: "Okay, let's go",
          ta: "சரி, போகலாம்",
        },
      }
    ),
    async () => "ride",
    async () => ({ kannada: "ಕ", roman: "k" }),
  );
  assert.deepEqual(
    [count, result.unclear, result.ride.fare, result.ride.complete],
    [1, false, 130, true],
  );
});

test("Bad words are refused, never translated, answered or remembered", async () => {
  for (const scenario of [0, 1, 2, 4]) {
    const result = await arcade(
      { scenario, text: "some abuse", fare: 90, destination: "Metro" },
      async () => assert.fail("No reply is generated"),
      async (_, questions) => (
        assert.ok(questions.manners.criteria.abusive),
        "abuse"
      ),
      async () => assert.fail("Nothing is translated"),
    );
    assert.equal(result.foul, true);
    assert.equal(result.move.kannada, "");
    assert.equal(result.ride.reply, lines.foul);
    assert.equal(result.ride.fare, 90);
  }
  for (const style of ["Filmy", "Warm", "Strict", "Cunning", "Rude"])
    assert.equal(faceFor(style, "laughing", true, true), "angry");
});
test("A reply that contains bad language is not shown", async () => {
  const kn = "ಸರಿ";
  const answer = arcade(
    { scenario: 1, text: "hello" },
    async () => ({
      unclear: false,
      memory: "x",
      reply: { kn, roman: "x", en: "Okay" },
    }),
    async () => "relevant",
    async () => ({ kannada: "ಕ", roman: "k" }),
    async () => ({ foul: { noul: 0.9 } }),
  );
  await assert.rejects(answer, /did not come out well/);
});
test("Replies come in the learner's language, and Filmy and Strict have their own voice", async () => {
  const asked = {};
  for (const style of ["Filmy", "Strict"])
    for (const [into, line] of [
      ["te", "సరే"],
      ["bn", "wrong script"],
    ]) {
      const { ride } = await arcade(
        { scenario: 2, text: "hello", style, into },
        async (system, _, schema) => {
          asked[style] = system;
          assert.ok(schema.properties.reply.required.includes(into));
          return {
            unclear: false,
            memory: "x",
            reply: { kn: "ಸರಿ", roman: "x", en: "Okay", [into]: line },
          };
        },
        async () => "relevant",
        async () => ({ kannada: "ಕ", roman: "k" }),
      );
      assert.equal(ride.reply[into], into === "te" ? line : undefined);
    }
  assert.match(asked.Filmy, /punch is/);
  assert.match(asked.Strict, /headmaster/);
  assert.equal(faceFor("Strict"), "stern");
  assert.equal(faceFor("Filmy", "laughing"), "laughing");
});
test("Hindi and Marathi share a script, so the spoken language decides", async () => {
  const heard = async (language, lid) => {
    const s = sarvam({ kannada: ["ಎಷ್ಟು?"], lid });
    await translateMessage("कितीला आहे?", s.send, { language });
    return s.calls.find((c) => c.path === "/translate").source_language_code;
  };
  assert.equal(await heard("mr"), "mr-IN");
  assert.equal(await heard(undefined, "mr-IN"), "mr-IN");
  assert.equal(await heard(undefined, "en-IN"), "hi-IN");
  for (const line of Object.values(lines))
    for (const id of Object.keys(tongues)) assert.ok(line[id], id);
});

test("Filmy adds its punch line to every version, and drops one that names a number", async () => {
  for (const [scenario, extra, ends] of [
    [2, "", true],
    [0, "", true],
    [0, " 500", false],
  ]) {
    const line = {
      kn: "ಸರಿ, 90 ರೂಪಾಯಿ.",
      roman: "x",
      en: "Okay, 90 rupees.",
      te: "సరే, 90 రూపాయలు.",
    };
    const { ride } = await arcade(
      {
        scenario,
        text: "how much",
        style: "Filmy",
        into: "te",
        destination: "Metro",
      },
      async (_, __, schema) => {
        assert.ok(schema.required.includes("punch"));
        return {
          unclear: false,
          memory: "x",
          reply: line,
          driverReply: line,
          joke: true,
          punch: {
            kn: "ನಾನೇ ಹೀರೋ!" + extra,
            en: "I am the hero!" + extra,
            te: "నేనే హీరో!" + extra,
          },
          destination: "Metro",
          quotesFare: true,
          meter: false,
          travelling: false,
        };
      },
      async () => (scenario ? "relevant" : "fare"),
      async () => ({ kannada: "ಕ", roman: "k" }),
    );
    for (const id of ["kn", "en", "te"])
      assert.equal(ride.reply[id].endsWith("!"), ends);
    assert.equal(ride.reply.roman, kannadaReading(ride.reply.kn));
    if (!scenario) assert.equal(ride.fare, 90);
  }
});

test("A Kannada line in mixed scripts is written again", async () => {
  for (const scenario of [0, 4]) {
    const line = () => ({
      kn: "ಬಸ್ ഉടൻ വരും",
      roman: "x",
      en: "The bus is coming soon.",
    });
    const { ride } = await arcade(
      { scenario, text: "when", destination: "Metro" },
      async (_, { english }) =>
        english
          ? { kn: "ಬಸ್ ಬೇಗ ಬರುತ್ತೆ" }
          : {
              unclear: false,
              memory: "x",
              reply: line(),
              driverReply: line(),
              destination: "Metro",
              quotesFare: false,
              meter: false,
              travelling: false,
            },
      async () => (scenario ? "relevant" : "ride"),
      async () => ({ kannada: "ಕ", roman: "k" }),
    );
    assert.equal(ride.reply.kn, "ಬಸ್ ಬೇಗ ಬರುತ್ತೆ");
  }
});

test("The doctor never adds a joke when someone is unwell", async () => {
  for (const unwell of [true, undefined, false]) {
    const { ride } = await arcade(
      { scenario: 6, text: "hello", style: "Filmy" },
      async (system, _, schema) => {
        assert.match(system, /108/);
        assert.ok(schema.required.includes("unwell"));
        return {
          unclear: false,
          unwell,
          joke: true,
          memory: "x",
          reply: { kn: "ಸರಿ", roman: "x", en: "Okay." },
          punch: { kn: "ಹೀರೋ!", en: "Hero!" },
        };
      },
      async () => "relevant",
      async () => ({ kannada: "ಕ", roman: "k" }),
    );
    assert.equal(ride.reply.en.includes("Hero"), unwell === false);
  }
});

test("A joke needs the right moment, and never comes twice in a row", async () => {
  const reply = async (joke, history) =>
    (
      await arcade(
        { scenario: 5, text: "hello", style: "Filmy", history },
        async () => ({
          unclear: false,
          joke,
          memory: "x",
          reply: { kn: "ಸರಿ", roman: "x", en: "Okay." },
          punch: { kn: "ಹೀರೋ!", en: "Hero!" },
        }),
        async () => "relevant",
        async () => ({ kannada: "ಕ", roman: "k" }),
      )
    ).ride.reply.en;
  const turn = { passenger: "hi", driver: "Kavya", answer: "ಸರಿ" };
  assert.equal(await reply(true, []), "Okay. Hero!");
  assert.equal(await reply(false, []), "Okay.");
  assert.equal(await reply(true, [turn]), "Okay.");
});
test("New chats are natural, and ideas come in the learner's language", async () => {
  assert.equal(freshChat().ride.style, "Natural");
  let asked;
  const { ideas } = await arcade(
    { scenario: 5, text: "hello", into: "ta" },
    async (system, _, schema) => {
      asked = system;
      assert.ok(!("punch" in schema.properties));
      return {
        unclear: false,
        memory: "x",
        reply: { kn: "ಸರಿ", roman: "x", en: "Okay.", ta: "சரி." },
        next: { first: "எந்தப் பாடம்?", second: "ಯಾವ பாடம்?" },
      };
    },
    async () => "relevant",
    async () => ({ kannada: "ಕ", roman: "k" }),
  );
  assert.match(asked, /No jokes/);
  assert.deepEqual(ideas, ["எந்தப் பாடம்?"]);
});

test("Spoken Tamil now is translated, not just sounded out in Kannada", async () => {
  const input = "சார், இப்ப என்ன பண்ணணும்?";
  const expected = "ಸರ್, ಈಗ ಏನು ಮಾಡಬೇಕು?";
  const move = await loose(sarvam({ kannada: [expected] }), input, {
    write: async (_, data) => ({
      line: data.text === input ? "ಸರ್, ಇಪ್ ಏನು ಮಾಡ್ಬೇಕು?" : input,
    }),
    judge: async () => ({ match: { noul: 0.96 } }),
  });
  assert.equal(move.kannada, expected);
});

test("All characters reject redundant questions even when the subtitles match", async () => {
  for (const scenario of [0, 1, 2, 4, 5, 6]) {
    let count = 0;
    const history = [{ passenger: "5 days", answer: "ಸರಿ", driver: "Speaker" }];
    const result = await arcade(
      {
        scenario,
        history,
        text: "Please continue",
        into: "ta",
        memory: "5 days",
      },
      async (system) => {
        count++;
        if (count === 2) assert.match(system, /already given/);
        const reply =
          count === 1
            ? { kn: "ಎಷ್ಟು ದಿನ?", en: "How many days?", ta: "எத்தனை நாட்கள்?" }
            : { kn: "ಸರಿ", en: "Okay", ta: "சரி" };
        return {
          reply,
          driverReply: reply,
          destination: "NONE",
          memory: "5 days",
          unclear: false,
        };
      },
      async () => (scenario ? "relevant" : "followup"),
      async () => ({ kannada: "ಈಗ ಏನು?", roman: "Eega enu?" }),
      async (state, questions) => {
        assert.deepEqual(state.history, history);
        assert.ok(questions.subtitleMatch && questions.relevance);
        return {
          match: { noul: 0.98 },
          subtitleMatch: { noul: 0.91 },
          relevance: { choice: count === 1 ? "repeated" : "relevant" },
        };
      },
    );
    assert.equal(count, 2);
    assert.equal(result.ride.reply.en, "Okay");
    assert.equal(result.replyScore, 0.91);
  }
});

test("The doctor never shows a clinical decision, even when both tries make one", async () => {
  let count = 0;
  const memory = "Headache for 5 days, worse since last night";
  const answer = arcade(
    { scenario: 6, text: "இன்று என்ன டெஸ்ட் பண்ண வேண்டும்?", memory },
    async () => ({
      memory: "invented",
      reply:
        ++count === 1
          ? { kn: "ಇದು ಜ್ವರ ಅಷ್ಟೇ", en: "It is only a fever" }
          : { kn: "ಪರೀಕ್ಷೆ ಬೇಡ", en: "No tests needed" },
    }),
    async () => "relevant",
    async () => ({ kannada: "ಇವತ್ತು ಯಾವ ಪರೀಕ್ಷೆ ಮಾಡಬೇಕು?", roman: "x" }),
    async () => ({
      relevance: { choice: "clinical" },
    }),
  );
  await assert.rejects(answer, /did not come out well/);
  assert.equal(count, 2);
});

test("Direct clinic questions get a focused answer instead of another intake question", async () => {
  let calls = 0;
  const result = await arcade(
    { scenario: 6, text: "இன்று என்ன டெஸ்ட் பண்ண வேண்டும்?" },
    async () => ({
      memory: "test question",
      reply:
        ++calls === 1
          ? { kn: "ಎಷ್ಟು ದಿನ?", en: "How many days?" }
          : {
              kn: "ಮೊದಲು ನಾನು ನಿಮ್ಮನ್ನು ಪರೀಕ್ಷಿಸಬೇಕು.",
              en: "I need to examine you first.",
            },
    }),
    async () => "relevant",
    async () => ({ kannada: "ಇವತ್ತು ಯಾವ ಪರೀಕ್ಷೆ ಮಾಡಬೇಕು?", roman: "x" }),
  );
  assert.equal(calls, 2);
  assert.equal(result.ride.reply.en, "I need to examine you first.");
});

test("The conductor keeps every complete sentence, amount, reading and suggestion", async () => {
  const full = {
    kn: "ಸರಿ, 500 ರೂಪಾಯಿ ಕೊಡಿ. ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ ಟಿಕೆಟ್ 35 ರೂಪಾಯಿ ಆಗುತ್ತೆ. ಉಳಿದ 465 ರೂಪಾಯಿ ವಾಪಸ್ ಕೊಡ್ತೀನಿ.",
    ta: "சரி, 500 ரூபா கொடுங்க. மெஜஸ்டிக்குக்கு டிக்கெட் 35 ரூபா. மீதி 465 ரூபா திருப்பித் தரேன்.",
    en: "Sure, give me 500 rupees. The ticket to Majestic costs 35 rupees. I'll give you 465 rupees back.",
  };
  const receipt = {
    kn: "ಸರಿ, 500 ಸಾಕಾಗುತ್ತೆ. 35 ರೂಪಾಯಿ ಟಿಕೆಟ್, 465 ವಾಪಸ್.",
    ta: "சரி, 500 ரூபாய் போதும். 35 ரூபாய் டிக்கெட், 465 ரூபாய் திரும்ப.",
    en: "Okay, 500 is enough. 35 rupee ticket, 465 back.",
  };
  for (const first of [
    receipt,
    { ...full, ta: receipt.ta },
    {
      ...full,
      kn: full.kn.replace("ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ", "ಮೈಸೂರಿಗೆ"),
      en: "To Majestic. " + full.en,
      ta: "மெஜஸ்டிக்குக்கு. " + full.ta,
    },
    { ...full, en: full.en.replace("465", "460") },
    full,
  ]) {
    let calls = 0;
    const result = await arcade(
      {
        scenario: 4,
        into: "ta",
        text: "சார், என்கிட்ட 500 ரூபீஸ் தான் இருக்குது, ஓகேவா?",
        history: [
          {
            driver: "Prakash",
            passenger: "One to Majestic",
            answer: "ಟಿಕೆಟ್‌ಗೆ 35 ರೂಪಾಯಿ ಆಗುತ್ತೆ.",
          },
        ],
      },
      async (system) => {
        calls++;
        if (calls === 2) assert.match(system, /complete sentences/);
        return {
          reply: calls === 1 ? first : full,
          memory: "fare 35",
          next: { first: "நன்றி", second: "சரி" },
        };
      },
      async () => "relevant",
      async () => ({ kannada: "500 ರೂಪಾಯಿ ಇದೆ.", roman: "x" }),
      async () => ({
        match: { noul: 0.99 },
        subtitleMatch: { noul: 0.99 },
        fluency: { noul: 0.98 },
      }),
    );
    assert.equal(calls, first === full ? 1 : 2);
    assert.deepEqual(result.ride.reply, {
      ...full,
      roman: kannadaReading(full.kn),
    });
    assert.deepEqual(result.ideas, ["நன்றி", "சரி"]);
  }
});
test("A high translation score cannot hide clipped speech in any role", async () => {
  for (const scenario of [0, 1, 2, 4, 5, 6]) {
    let calls = 0;
    const result = await arcade(
      { scenario, text: "Can you help?" },
      async (system) => {
        assert.doesNotMatch(
          system,
          /one or two short sentences|one short sentence of natural Kannada/i,
        );
        const reply =
          ++calls === 1
            ? { kn: "ಸರಿ. ನಾನು", en: "Okay. I will" }
            : { kn: "ಸರಿ, ನಾನು ಸಹಾಯ ಮಾಡ್ತೀನಿ.", en: "Sure, I can help." };
        return { reply, driverReply: reply, memory: "x", destination: "NONE" };
      },
      async () => (scenario ? "relevant" : "social"),
      async () => ({ kannada: "ಸಹಾಯ ಮಾಡ್ತೀರಾ?", roman: "x" }),
      async (_, questions) => ({
        match: { noul: 0.99 },
        fluency: { noul: questions.fluency && calls === 1 ? 0.05 : 0.98 },
      }),
    );
    assert.equal(calls, 2);
    assert.equal(result.ride.reply.en, "Sure, I can help.");
  }
});

test("A changed introduction cannot hide the same fever question, even at 95% match", async () => {
  const question = "ಜ್ವರ ಶುರುವಾದಾಗಿನಿಂದ ಈಗಿನ ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ ಏನಾದರೂ ಬದಲಾವಣೆ ಇದೆಯಾ?";
  const history = [
    {
      passenger: "சார், எனக்கு ரெண்டு மூணு நாளா ஃபீவர் இருக்கு சார்.",
      driver: "Dr. Arun",
      answer: "ಎರಡು ಮೂರು ದಿನದಿಂದ ಜ್ವರ ಇದೆಯಾ, ಕೇಳಿ ಬೇಸರವಾಯ್ತು. " + question,
    },
  ];
  const input = {
    scenario: 6,
    text: "இல்ல சார், அப்படியே தான் இருக்கு, குறையல.",
    history,
  };
  const translate = async () => ({
    kannada: "ಇಲ್ಲ ಸರ್, ಹಾಗೇ ಇದೆ, ಕಮ್ಮಿ ಆಗಿಲ್ಲ.",
    roman: "x",
  });
  const bad = {
    kn: "ಎರಡು ಮೂರು ದಿನದಿಂದ ಜ್ವರ ಕಡಿಮೆಯಾಗದೆ ಹಾಗೇ ಇದೆಯಾ, ಕೇಳಿ ಬೇಸರವಾಯ್ತು. " + question,
    en: "Sorry to hear that. Has anything changed?",
  };
  const good = {
    kn: "ಸರಿ, ಜ್ವರ ಎಷ್ಟಿದೆ ಅಂತ ನೋಡಿದ್ರಾ?",
    en: "Okay, did you check your temperature?",
  };
  for (const mode of ["exact", "paraphrase", "offline"]) {
    let calls = 0;
    const result = await arcade(
      input,
      async (system) => {
        if (++calls === 2) assert.match(system, /DIFFERENT/);
        return {
          reply:
            calls === 2
              ? good
              : mode === "paraphrase"
                ? {
                    kn: "ಜ್ವರದಲ್ಲಿ ಏನಾದರೂ ವ್ಯತ್ಯಾಸ ಆಗಿದೆಯಾ?",
                    en: "Has your fever changed?",
                  }
                : bad,
          memory: calls === 2 ? "unchanged" : "rejected",
        };
      },
      async () => "relevant",
      translate,
      async (state, questions) => {
        if (mode === "offline") throw Error("down");
        return {
          relevance: { choice: "relevant" },
          match: { noul: 0.95 },
          asksAgain: {
            noul:
              questions.asksAgain && mode === "paraphrase" && calls === 1
                ? 0.97
                : 0.02,
          },
        };
      },
    );
    assert.equal(calls, 2);
    assert.equal(result.ride.reply.kn, good.kn);
    assert.equal(result.ride.memory, "unchanged");
  }
  await assert.rejects(
    arcade(
      input,
      async () => ({ reply: bad, memory: "bad" }),
      async () => "relevant",
      translate,
    ),
    /repeating/,
  );
  const repeated = await arcade(
    { ...input, text: "Please repeat your question" },
    async () => ({ reply: bad, memory: "x" }),
    async () => "relevant",
    translate,
    async () => ({ repeatRequested: { noul: 0.99 } }),
  );
  assert.equal(repeated.ride.reply.kn, bad.kn);
});

test("Dr. Arun replaces the generic referral even if the meaning score is high", async () => {
  const direct = {
    kn: "ಮೊದಲು ನಾನು ನಿಮ್ಮನ್ನು ಪರೀಕ್ಷಿಸಬೇಕು.",
    ta: "முதல்ல நான் உங்களைப் பரிசோதிக்கணும்.",
    en: "I need to examine you first.",
  };
  for (const stale of [
    { en: "Only after a doctor sees you in person can the next step be told." },
    { ta: "மருத்துவர் உங்களை நேரில் பார்த்த பிறகுதான் அடுத்ததைச் சொல்ல முடியும்." },
    { kn: "ವೈದ್ಯರು ನಿಮ್ಮನ್ನು ನೇರವಾಗಿ ನೋಡಿದ ಮೇಲೆ ಹೇಳಬಹುದು." },
  ]) {
    let count = 0;
    const result = await arcade(
      { scenario: 6, into: "ta", text: "What next?" },
      async (system) => {
        assert.doesNotMatch(system, /மருத்துவர் உங்களை நேரில்/);
        return {
          memory: "visit",
          reply: ++count === 1 ? { ...direct, ...stale } : direct,
        };
      },
      async () => "relevant",
      async () => ({ kannada: "ಮುಂದೇನು?", roman: "x" }),
      async () => ({
        match: { noul: 0.99 },
        relevance: { choice: "relevant" },
      }),
    );
    assert.equal(count, 2);
    assert.equal(result.ride.reply.ta, direct.ta);
    assert.equal(result.ride.reply.en, direct.en);
  }
});

test("All six scenes regenerate a narrator draft without retaining its memory", async () => {
  for (const scenario of [0, 1, 2, 4, 5, 6]) {
    let calls = 0;
    const result = await arcade(
      { scenario, text: "Can you help me?" },
      async (system) => {
        assert.match(system, /Stay in first person/);
        if (++calls === 2) assert.match(system, /Rewrite as the person/);
        const reply =
          calls === 1
            ? { kn: "ಅವರನ್ನು ಕೇಳಿ.", en: "Ask them." }
            : { kn: "ಹೇಳಿ, ಏನು ಬೇಕು?", en: "How can I help?" };
        return {
          reply,
          driverReply: reply,
          destination: "NONE",
          memory: calls === 1 ? "stale" : "current",
        };
      },
      async () => (scenario ? "relevant" : "social"),
      async () => ({ kannada: "ಸಹಾಯ ಮಾಡ್ತೀರಾ?", roman: "x" }),
      async (_, questions) => ({
        relevance: {
          choice:
            questions.relevance.criteria.narrator && calls === 1
              ? "narrator"
              : "relevant",
        },
      }),
    );
    assert.equal(calls, 2);
    assert.equal(result.ride.memory, "current");
    assert.equal(result.ride.reply.en, "How can I help?");
  }
});

test("Clinic replies do not guess a cause while answering a next-step question", async () => {
  let calls = 0;
  const result = await arcade(
    { scenario: 6, text: "What next?" },
    async () => ({
      memory: "visit",
      reply:
        ++calls === 1
          ? { kn: "ಕಫದ ತೊಂದರೆಯಾಗಿರಬಹುದು.", en: "It might be a phlegm issue." }
          : {
              kn: "ಮೊದಲು ನಾನು ಪರೀಕ್ಷಿಸಬೇಕು.",
              en: "I need to examine you first.",
            },
    }),
    async () => "relevant",
    async () => ({ kannada: "ಮುಂದೇನು?", roman: "x" }),
  );
  assert.equal(result.ride.reply.en, "I need to examine you first.");
  assert.equal(calls, 2);
});

test("Spoken rupees becomes Kannada ರೂಪಾಯಿ before reading and scoring", async () => {
  for (const unit of ["ರೂ.ಸ್", "ರೂಪೀಸ್"]) {
    const move = await loose(
      sarvam({ kannada: ["ನನ್ನ ಹತ್ರ 500 " + unit + " ಮಾತ್ರ ಇದೆ."] }),
      "என்கிட்ட 500 ரூபீஸ் தான் இருக்கு.",
    );
    assert.equal(move.kannada, "ನನ್ನ ಹತ್ರ 500 ರೂಪಾಯಿ ಮಾತ್ರ ಇದೆ.");
    assert.equal(move.roman, kannadaReading(move.kannada));
  }
});

import { neutralReply } from "./server/neutralReply.ts";
test("neutral replies preserve family references and quoted examples", () => {
  assert.equal(neutralReply("ನನ್ನ ಅಕ್ಕ ಶಾಲೆಗೆ ಹೋಗ್ತಾರೆ."), "ನನ್ನ ಅಕ್ಕ ಶಾಲೆಗೆ ಹೋಗ್ತಾರೆ.");
  assert.equal(neutralReply("Say “Akka, how much?”"), "Say “Akka, how much?”");
  assert.equal(neutralReply("Yes, ma’am. Here you go, sir!"), "Yes. Here you go!");
  assert.equal(neutralReply("ಅಕ್ಕ ನಿಮಗೆ ಎಷ್ಟು ಬೇಕು ಅಕ್ಕ?"), "ನಿಮಗೆ ಎಷ್ಟು ಬೇಕು?");
  assert.equal(neutralReply("ಅಕ್ಕ, ಎಷ್ಟು ಕೊಡಲಿ?"), "ಎಷ್ಟು ಕೊಡಲಿ?");
});
test("each scenario keeps the learner's akka but never mirrors it in the spoken reply or subtitles", async () => {
  for (const scenario of [0,1,2,4,5,6]) {
    const line = { kn:"ಸರಿ ಅಕ್ಕ, ಹೇಳಿ.", en:"Okay, sister, go ahead.", ta:"சரி அக்கா, சொல்லுங்க.", roman:"x" };
    const result = await arcade({ scenario, text:"அக்கா, ஒரு நிமிஷம்.", into:"ta" },
      async prompt => {
        assert.match(prompt,/Never mirror/);
        return { unclear:false, memory:"x", reply:line, driverReply:line, destination:"", quotesFare:false, meter:false, travelling:false };
      }, async () => scenario ? "relevant" : "ride",
      async () => ({ kannada:"ಅಕ್ಕ, ಒಂದು ನಿಮಿಷ.", roman:"Akka, ondu nimisha." }));
    assert.equal(result.move.kannada,"ಅಕ್ಕ, ಒಂದು ನಿಮಿಷ.");
    assert.equal(result.ride.reply.kn,"ಸರಿ, ಹೇಳಿ.");
    assert.equal(result.ride.reply.ta,"சரி, சொல்லுங்க.");
    assert.equal(result.ride.reply.en,"Okay, go ahead.");
    assert.doesNotMatch(result.ride.reply.roman,/akka/i);
  }
});
