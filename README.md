<a href="https://whos-asking-gamma.vercel.app"><img src="app/opengraph-image.jpg" alt="A green front door held on a brass chain. Beside it: Who's asking? Six voice agents that stand between you and a scam call."></a>

A caller wants a code, money or a promise to keep quiet. These agents listen with you, mark the words that gave it away, and tell you when to hang up. It runs in your browser, with no account.

**[Try it at whos-asking-gamma.vercel.app](https://whos-asking-gamma.vercel.app)**. On a call right now? **[Open this instead](https://whos-asking-gamma.vercel.app/now)**.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/call-dark.svg">
  <img src="docs/pictures/call-light.svg" width="100%" alt="A caller says: this is the electricity office, your power goes off tonight. The Interrupter answers: before we go on, who's asking? The outcome moves from nothing odd yet, to slow down, to hang up and call back.">
</picture>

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

The Sparring partner plays a short, softened scam so you can both practise saying no. It takes a couple of minutes and nobody is keeping score.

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

```mermaid
flowchart LR
  Line["Line<br>mic, file, sample, text, phone"] --> Ear["Ear<br>speech to text"]
  Ear --> Ledger["Ledger<br>tactics, with the exact words"]
  Models["Small models"] -. "may add evidence,<br>never remove it" .-> Ledger
  Ledger --> Agent["Agent<br>one of six"]
  Agent --> Voice["Voice and screen"]
```

An agent is a plain function from the call so far to a few actions, so the same six run in the browser, in the tests and on the phone route. [ARCHITECTURE.md](docs/ARCHITECTURE.md) has the parts and the rules between them. [CONTRIBUTING.md](CONTRIBUTING.md) shows how to add a phrase, a call or an agent.

| Command | What it does |
|---|---|
| `npm test` | Unit tests |
| `npm run build && npm run e2e` | Browser tests, including accessibility and a check that nothing said in a call is sent anywhere |
| `npm run lineup` | Scores every agent again |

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

| | Stands | Does | Won't |
|---|---|---|---|
| <img src="docs/pictures/peephole.webp" width="96" alt="A brass peephole"><br>**Screener** | Before you | Answers first, asks who and why, hands you one line | Share your name, your number or whether you're home |
| <img src="docs/pictures/glass.webp" width="96" alt="A glass held to a door"><br>**Listener** | Beside you | Follows the call and warns you quietly | Speak to the caller |
| <img src="docs/pictures/bell.webp" width="96" alt="A brass desk bell"><br>**Interrupter** | In the call | Speaks up at the risky moment with one question the caller can be checked on | Accuse the caller or argue |
| <img src="docs/pictures/chain.webp" width="96" alt="A door on its chain"><br>**Verifier** | Between you and "family" | Asks for the family word, then has you call back | Reveal the word, or accept a voice as proof |
| <img src="docs/pictures/false-door.webp" width="96" alt="A door that opens onto bricks"><br>**Decoy** | Instead of you | Keeps the caller busy with nothing useful | Use real details, make threats or start a call |
| <img src="docs/pictures/lock.webp" width="96" alt="A clear practice lock with its key"><br>**Sparring partner** | Before any call | Plays a gentle practice scam and shows where you gave ground | Copy real people or brands, or write scripts to take away |

They have three things they can tell you: *Nothing odd yet*, *Slow down*, and *Hang up and call back*. "Safe" isn't one of them.

It also won't say whether a voice is fake. Detectors do badly on realistic phone audio and so do people, so the agents watch what the caller asks for.

## How well it works

On the 24 held-back calls, the Listener warned before the dangerous request in **9 of 13 scams**. The goal was 85%, which would have been 12, so it missed. It told people to hang up on **0 of 11** honest calls and to slow down on 4.

On two public sets of machine-written calls it slowed down 26 and 35 of 80 honest calls, which is too many. That comes from an optional second model, and you can leave it off.

We wrote the held-back calls ourselves and scored them twice. Accents, bad speakers and noisy rooms are untested. The phone route has tests but has never taken a live call. [All the scores](https://whos-asking-gamma.vercel.app/lineup), misses included.

## Privacy

Sound becomes text on your device and is then dropped. If you add your own AI Gateway key for livelier voices, the words of the call go to Vercel and the model provider, and the settings say so before you switch it on. The [privacy page](https://whos-asking-gamma.vercel.app/privacy) covers consent laws too.

## Credits

Pictures and film were made in Blender from [one script](art/house.py). Voices are synthetic, from [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). The typeface is Schibsted Grotesk. Models and their licences are listed in [ARCHITECTURE.md](docs/ARCHITECTURE.md#models).

MIT. See [LICENSE](LICENSE).
