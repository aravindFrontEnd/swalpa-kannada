# Pictures for the warm-up

All 18 illustrations are included in public/photos/words. The prompts below are for regenerating them.

1. In ChatGPT, attach `public/worlds.webp` and send the **style message** once.
2. Send one picture prompt at a time, in the same chat.
3. Save each picture under the name shown, such as `ticket.png`, in a folder called `new-pictures`.
4. Run `node add-pictures.mjs`. It shrinks them, puts them in place and lists any still missing.

## Style message (send first)

> I am making pictures for a Kannada learning game. Match the look of the attached image: cute 3D clay characters, soft rounded shapes, bright cheerful colours, warm daylight, Bengaluru setting. For every picture I ask for: square 1:1, one clear subject in the centre filling most of the frame, simple softly blurred background, readable at a very small size. Never include any text, letters, numbers, logos or watermarks. Reply "ready" and wait for my first picture.

## Picture prompts

| Save as | Word | Prompt |
| --- | --- | --- |
| `go.png` | ಹೋಗಿ · go | A green and yellow auto-rickshaw driving forward along a clear road, seen from slightly behind, the smiling driver pointing ahead. Small motion lines. |
| `left.png` | ಎಡ · left | A road seen from behind an auto-rickshaw that is turning left at a junction. One huge glossy orange arrow on the road bends clearly to the LEFT side of the picture. |
| `right.png` | ಬಲ · right | A road seen from behind an auto-rickshaw that is turning right at a junction. One huge glossy green arrow on the road bends clearly to the RIGHT side of the picture. |
| `stop.png` | ನಿಲ್ಲಿಸಿ · please stop | A friendly passenger beside a road holding one open palm forward to stop an auto-rickshaw, which has halted in front of them. The open palm is the largest thing in the picture. |
| `how-much.png` | ಎಷ್ಟು · how much | A curious customer with raised eyebrows and an open upturned hand, holding a few plain rupee-coloured notes and coins with no markings, asking a price. |
| `hello.png` | ನಮಸ್ಕಾರ · hello | A smiling woman in a purple and yellow saree with both palms pressed together in a namaskara greeting, facing us. |
| `work.png` | ಕೆಲಸ · work | An office worker with glasses typing happily on a laptop at a tidy desk. The laptop screen faces away from us. |
| `help.png` | ಸಹಾಯ · help | One person reaching down a hand to help another person climb up a step. The two joined hands are in the centre. |
| `coffee.png` | ಕಾಫಿ · coffee | South Indian filter coffee in a shiny steel tumbler and davara, frothy on top, with gentle steam. |
| `tomorrow.png` | ನಾಳೆ · tomorrow | A plain wall calendar with blank squares. One square glows as today, and a big curved arrow jumps FORWARD to the next square on its right, where a small sun is rising. |
| `yesterday.png` | ನಿನ್ನೆ · yesterday | A plain wall calendar with blank squares. One square glows as today, and a big curved arrow jumps BACK to the previous square on its left, which is faded with a small moon. |
| `vegetables.png` | ತರಕಾರಿ · vegetables | A wicker basket overflowing with mixed vegetables: tomato, carrot, brinjal, green beans, onion and cabbage. |
| `half.png` | ಅರ್ಧ · half | One tomato cut cleanly into two equal halves on a wooden board. One half is bright and pulled forward, the other is faded behind it. |
| `one.png` | ಒಂದು · one | A smiling bus passenger holding up exactly one finger, the hand large and close to us. |
| `ticket.png` | ಟಿಕೆಟ್ · ticket | A hand holding up one blank yellow bus ticket with punched edges, a blue city bus softly blurred behind. |
| `sorry.png` | ಕ್ಷಮಿಸಿ · sorry | A school student with an apologetic face, one hand on their chest, beside a small spilled cup of pencils. |
| `here.png` | ಇಲ್ಲಿ · here | A seated clinic patient pointing one finger at their own knee, with a soft glowing circle around the exact spot. Calm and friendly, no injury shown. |
| `slowly.png` | ನಿಧಾನವಾಗಿ · slowly | A cheerful tortoise walking calmly along a garden path, with a snail beside it. |

If a picture comes back with writing on it, reply: *Same picture, but remove every letter and number.* Check that `left` and `right` really point the correct way, because image tools often swap them.
