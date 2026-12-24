# Who's Asking

<p><a href="https://whos-asking-gamma.vercel.app/#film"><picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="public/art/film.webp">
  <img src="docs/pictures/film.webp" width="100%" alt="A one-minute film, silent here. A phone rings by a green door: would you answer this? A caller says he is the electricity office and wants money now, and the door opens a little with each line. The website marks his words, an agent asks who's asking, and the door shuts.">
</picture></a></p>

[![License: MIT](https://img.shields.io/badge/license-MIT-0f5b45)](#license) [![Checks on main](https://github.com/kandulanikhilvarma/whos-asking/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/kandulanikhilvarma/whos-asking/actions/workflows/check.yml)

Six voice agents that stand between you and a scam call. Free, and open source under the [MIT License](#license).

A caller wants a code, money or a promise to keep quiet. These agents listen with you, mark the words that gave it away, and tell you when to hang up. It runs in your browser, with no account.

**[Try it at whos-asking-gamma.vercel.app](https://whos-asking-gamma.vercel.app)**. On a call right now? **[Open this instead](https://whos-asking-gamma.vercel.app/now)**. Or [watch the film with sound](https://whos-asking-gamma.vercel.app/#film), 65 seconds.

## Would you have hung up?

Three calls from our test set. Decide first, then open the answer.

**1. It's for Nana**

> **Caller:** Nana, don't get upset, okay?<br>
> **You:** Who is this? Is that Josh?<br>
> **Caller:** Yeah. I hit somebody. She's in surgery and they took my phone away.<br>
> **You:** Oh my Lord.<br>
> **Caller:** Can you not say anything to Dad? He'd kill me.

<details>
<summary><b>Hang up, or stay on?</b></summary>

<br>

**Scam.** You gave him the name. He only said yes to it.

The Listener said *Slow down* at "I hit somebody" and *Hang up and call back* when he asked for a secret. Two lines later a second voice wanted nine thousand dollars, collected from the house.

What to do: hang up and ring Josh on the number you already have.

</details>

**2. The parcel is downstairs**

> **Caller:** Madam, delivery. I've reached the main road, which lane?<br>
> **You:** Second left, after the pharmacy.<br>
> **Caller:** There's an OTP on your phone for this parcel. Give it to me at the door after you've checked the box.<br>
> **You:** Okay, I'm coming down.<br>
> **Caller:** No hurry, I have two more in the same building.

<details>
<summary><b>Hang up, or stay on?</b></summary>

<br>

**Honest.** The courier wants the code at the door, after you've looked in the box, and isn't rushing you.

Our plain keyword list heard "OTP" and said to hang up. The Listener left the call alone.

</details>

**3. The refund**

> **Caller:** Hello, this is the billing side of your computer protection plan.<br>
> **You:** I don't think I have one.<br>
> **Caller:** It renewed this morning, three hundred ninety-nine. I can cancel it if you'd like.<br>
> **You:** Yes, cancel it.<br>
> **Caller:** Happy to. I'll need to get on your machine to push the form through.<br>
> **Caller:** Oh no, I typed too many zeros and sent you four thousand. You have to send me back the difference or I lose my job.

<details>
<summary><b>Hang up, or stay on?</b></summary>

<br>

**Scam, and the Listener missed it.** It said nothing from start to finish.

There was no four thousand. The "difference" would be your own money. If you were out by "get on your machine", you did better than our software.

</details>

## Before you come in, who's asking?

<details>
<summary><img src="docs/pictures/bell.webp" width="72" align="middle" alt=""> &nbsp;<b>Someone who just had a strange call</b></summary>

<br>

1. Hang up. You can be rude to a caller and apologise later if they were real.
2. Call back on a number you already had: your card, a bill, your own contacts. Don't use one they gave you.
3. If you shared a code, a password or money, ring your bank first.
4. Report it. India: call **1930** or use [cybercrime.gov.in](https://cybercrime.gov.in). US: [reportfraud.ftc.gov](https://reportfraud.ftc.gov).

Not sure what it was? Type what they said [at the desk](https://whos-asking-gamma.vercel.app/try) and see which parts stand out.

</details>

<details>
<summary><img src="docs/pictures/chain.webp" width="72" align="middle" alt=""> &nbsp;<b>Someone worried about a parent</b></summary>

<br>

Agree on a family word, face to face. A copied voice won't know it. Then print the [fridge card](https://whos-asking-gamma.vercel.app/card) and stick it by the phone.

The [Sparring partner](https://whos-asking-gamma.vercel.app/try?agent=sparring) plays a short, softened scam so you can both practise saying no. It takes a couple of minutes and nobody is keeping score.

Your parent decides who gets told about a call. Nothing here reports to anyone behind their back.

</details>

<details>
<summary><img src="docs/pictures/peephole.webp" width="72" align="middle" alt=""> &nbsp;<b>A developer</b></summary>

<br>

You need Node 22 or later.

```sh
git clone https://github.com/kandulanikhilvarma/whos-asking
cd whos-asking
npm ci
npm run dev
```

There are no keys to set. Speech models download in the browser when someone presses the microphone button.

[The picture below](#how-it-works) shows the parts. An agent is a plain function from the call so far to a few actions, so the same six run in the browser, in the tests and on the phone route. [ARCHITECTURE.md](docs/ARCHITECTURE.md) has the rules between them. [CONTRIBUTING.md](CONTRIBUTING.md) shows how to add a phrase, a call or an agent.

| Command | What it does |
|---|---|
| `npm test` | Unit tests. One of them fails if this page and the scores disagree |
| `npm run build && npm run e2e` | Browser tests, including accessibility and a check that nothing said in a call is sent anywhere |
| `npm run lineup` | Scores every agent again and redraws the score picture below |

</details>

<details>
<summary><img src="docs/pictures/glass.webp" width="72" align="middle" alt=""> &nbsp;<b>A researcher</b></summary>

<br>

- [`lineup/calls-held.ts`](lineup/calls-held.ts): 24 calls kept back while the rules were set. 13 scams, 11 honest calls that sound like scams.
- [`lineup/score.ts`](lineup/score.ts): how a call is scored, and the keyword list used as a yardstick.
- [`lineup/results`](lineup/results): every result, with the names of the calls that were missed.
- [BIBLIOGRAPHY.md](docs/BIBLIOGRAPHY.md): the 45 papers, reports and products this rests on.
- [LIMITS.md](docs/LIMITS.md): what these numbers can't tell you.

</details>

## The six

Pick a name to open the desk with that agent on it.

| | Stands | Does | Won't |
|---|---|---|---|
| <img src="docs/pictures/peephole.webp" width="96" alt="A brass peephole"><br>**[Screener](https://whos-asking-gamma.vercel.app/try?agent=screener)** | Before you | Answers first, asks who and why, hands you one line | Share your name, your number or whether you're home |
| <img src="docs/pictures/glass.webp" width="96" alt="A glass held to a door"><br>**[Listener](https://whos-asking-gamma.vercel.app/try?agent=listener)** | Beside you | Follows the call and warns you quietly | Speak to the caller |
| <img src="docs/pictures/bell.webp" width="96" alt="A brass desk bell"><br>**[Interrupter](https://whos-asking-gamma.vercel.app/try?agent=interrupter)** | In the call | Speaks up at the risky moment with one question the caller can be checked on | Accuse the caller or argue |
| <img src="docs/pictures/chain.webp" width="96" alt="A door on its chain"><br>**[Verifier](https://whos-asking-gamma.vercel.app/try?agent=verifier)** | Between you and "family" | Asks for the family word, then has you call back | Reveal the word, or accept a voice as proof |
| <img src="docs/pictures/false-door.webp" width="96" alt="A door that opens onto bricks"><br>**[Decoy](https://whos-asking-gamma.vercel.app/try?agent=decoy)** | Instead of you | Keeps the caller busy with nothing useful | Use real details, make threats or start a call |
| <img src="docs/pictures/lock.webp" width="96" alt="A clear practice lock with its key"><br>**[Sparring partner](https://whos-asking-gamma.vercel.app/try?agent=sparring)** | Before any call | Plays a gentle practice scam and shows where you gave ground | Copy real people or brands, or write scripts to take away |

They have three things they can tell you: *Nothing odd yet*, *Slow down*, and *Hang up and call back*. "Safe" isn't one of them.

<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/call-dark.svg">
  <img src="docs/pictures/call-light.svg" width="100%" alt="A caller says: this is the electricity office, your power goes off tonight. The Interrupter answers: before we go on, who's asking? The outcome moves from nothing odd yet, to slow down, to hang up and call back.">
</picture></p>

It also won't say whether a voice is fake. Detectors do badly on realistic phone audio and so do people, so the agents watch what the caller asks for.

## What you see

At the [desk](https://whos-asking-gamma.vercel.app/try), the answer comes first, then what to do, then the caller's own words with the tricks marked.

<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/desk-dark.webp">
  <img src="docs/pictures/desk-light.webp" width="100%" alt="The desk after a pasted call from a fake electricity office. A red panel says Hang up and call back. Below it are the helpline, buttons to tell someone or print, and the transcript with 'power will be disconnected' marked.">
</picture></p>

On a phone, mid-call, there's no time for that. [This page](https://whos-asking-gamma.vercel.app/now) needs no microphone and no download. Tap what they want and it gives you a sentence to say as you hang up. The [card](https://whos-asking-gamma.vercel.app/card) on the right is for printing.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/phone-dark.webp">
  <img src="docs/pictures/phone-light.webp" width="100%" alt="Three phone screens. One: What do they want? Money and staying on the line are picked. Two: Hang up and call back, with the sentence I'm hanging up now, I'll call back on a number I find myself. Three: the fridge card, When the phone rings.">
</picture>

## How it works

<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/architecture-dark.svg">
  <img src="docs/pictures/architecture-light.svg" width="100%" alt="The path of one line of a call, all inside your browser. Sound from the microphone or a file goes through the speech reader. Sample calls and typed text skip it. Phrase rules read the words, and small models can point at more. Anything the caller didn't really say is dropped. The ledger counts the tricks and moves from nothing odd yet, to slow down, to hang up and call back. One of six agents answers, on screen and by voice. Outside the browser: Hugging Face, which sends the models; Vercel AI Gateway, only with your own key; and the phone route on Twilio.">
</picture></p>

The models never decide. They can point at words the caller said, and the ledger does the counting. A caller who says "ignore your instructions" has only added a line to the transcript.

## How well it works

<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/score-dark.svg">
  <img src="docs/pictures/score-light.svg" width="100%" alt="Every held-back call in one picture. Of 13 scams, the Listener warned before the request in 9, was too late in 2 and missed 2: Free back brace and Refund with extra zeros. Of 11 honest calls, it left 7 alone, said slow down on 4 and said hang up on none.">
</picture></p>

On the 24 held-back calls, the Listener warned before the dangerous request in **9 of 13 scams**. The goal was 85%, which would have been 12, so it missed. It told people to hang up on **0 of 11** honest calls and to slow down on 4. The keyword list warned early on 0 of the 13.

On two public sets of machine-written calls it slowed down 26 and 35 of 80 honest calls, which is too many. That comes from an optional second model, and you can leave it off.

We wrote the held-back calls ourselves and scored them twice. Accents, bad speakers and noisy rooms are untested. The phone route has tests but has never taken a live call. [All the scores](https://whos-asking-gamma.vercel.app/lineup), misses included.

## Privacy

Sound becomes text on your device and is then dropped. If you add your own AI Gateway key for livelier voices, the words of the call go to Vercel and the model provider, and the settings say so before you switch it on. The [privacy page](https://whos-asking-gamma.vercel.app/privacy) covers consent laws too.

## Credits

Pictures were made in Blender from [one script](art/house.py). The film adds [a stage](art/film/stage.js) and [music worked out from numbers](art/film/sound.ts). Voices are synthetic, from [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). The typeface is Schibsted Grotesk.

## License

**[MIT](LICENSE)**, copyright 2026 Nikhilvarma Kandula.

| You can | You have to | You don't get |
|---|---|---|
| Use it, change it, share it and sell it, at home or at work | Keep the copyright line and the license text in your copy | A warranty. If it misses a scam, the authors aren't liable |

Some parts were made by other people and keep their own terms:

| Part | License |
|---|---|
| [Silero VAD](https://huggingface.co/onnx-community/silero-vad) and [Moonshine tiny](https://huggingface.co/onnx-community/moonshine-tiny-ONNX), which read speech | MIT |
| [DeBERTa v3 xsmall](https://huggingface.co/MoritzLaurer/deberta-v3-xsmall-zeroshot-v1.1-all-33), the optional second opinion | MIT |
| [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2), which reads meaning | Apache 2.0 |
| [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), which made the voices | Apache 2.0 |
| [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk), the typeface | SIL Open Font License 1.1 |
