# Architecture

One Next.js app. No database, no accounts, no analytics. Everything about a call stays in the browser unless someone adds their own AI Gateway key.

```mermaid
flowchart TB
  subgraph adapters [adapters: may touch the browser or the network]
    Line[Line: mic, file, sample, text] --> Ear[Ear: speech to text]
    Sense[Meaning reader] 
    Voice[Voice: recording, live voice, browser voice]
  end
  subgraph core [core: plain functions, no browser, no network]
    Tactics[Tactics: phrase rules] --> Ledger[Ledger: evidence and outcome]
    Ledger --> Agents[Agents: what to do next]
  end
  Ear -- turn --> Tactics
  Sense -. hints .-> Ledger
  Agents -- say, warn, ask --> Voice
```

## The four rules

**The call is a list of events.** [`replay`](../core/ledger.ts) turns that list into everything else: the transcript, the ledger, the outcome, the record you print and the scores in the lineup. Nothing edits an event after it is added, so any call can be replayed to the same result.

**Models suggest and the ledger decides.** A model can hand over a tactic and the words it saw. [`accepts`](../core/ledger.ts) drops it unless those words are in what the caller said, and are at least two words long. A caller who says "ignore your instructions" has only added a line to the transcript.

**The outcome only goes up.** [`outcomeOf`](../core/ledger.ts) looks at which tactics were heard. No event, model or caller can take one away.

| Outcome | When |
|---|---|
| Hang up and call back | A request for a secret code in plain words. Or two strong tactics. Or any request plus one strong or two weak tactics |
| Slow down | One request, one strong tactic, two weak ones, or a hunch from the second model |
| Nothing odd yet | Everything else |

**Agents are plain functions.** [`core/agents.ts`](../core/agents.ts) takes the call so far and returns actions: `say`, `warn`, and so on. Agents never fetch, play a sound or read a clock. The same code runs in the browser, in the tests, in the lineup and on the phone route.

## Folders

| Folder | Holds | May import |
|---|---|---|
| `core/` | Tactics, ledger, agents, and the maths that reads model output | Only `core/` |
| `adapters/` | Sound in, sound out, models, storage, AI Gateway, Twilio | `core/`, `content/` |
| `components/`, `app/` | Screens | Anything above |
| `content/` | Words, sample calls, sources, scores for display | `core/`, `lineup/results` |
| `lineup/` | Test calls, scoring, training of the sentence layer, results | `core/` |
| `art/` | Blender scene, the film, render and packing scripts | `core/`, `content/`, `adapters/` |

## Listening on the device

1. The microphone gives 32 ms frames. A voice detector marks which hold speech.
2. [`Segmenter`](../adapters/segment.ts) cuts the stream at pauses of about half a second, and at nine seconds if the caller never pauses.
3. The speech reader turns each piece into text in a Web Worker, so the page stays responsive.
4. Phrase rules read the text at once. The meaning reader adds hints if it is loaded.

On speakerphone the microphone hears both people, and the app can't tell them apart. Every line it hears is treated as the caller's.

## Models

They download from Hugging Face when someone asks for them, at the exact revision in [`adapters/models.ts`](../adapters/models.ts). The browser keeps them for next time.

| Part | Model | Size | Licence | Needed for |
|---|---|---|---|---|
| Speech reader | [Silero VAD](https://huggingface.co/onnx-community/silero-vad) and [Moonshine tiny](https://huggingface.co/onnx-community/moonshine-tiny-ONNX) | 34 MB | MIT, MIT | Microphone and audio files |
| Meaning reader | [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) with our own small layer, [`core/head.json`](../core/head.json) | 24 MB | Apache 2.0 | Tactics put in unusual words |
| Second opinion | [DeBERTa v3 xsmall zero-shot](https://huggingface.co/MoritzLaurer/deberta-v3-xsmall-zeroshot-v1.1-all-33) | 96 MB | MIT | Optional. Can only say *Slow down* |

Phrase rules need no download, which is why typed text and `/now` work straight away.

## Voices

In order: our own recording of that exact line, a live voice if a key is on, the browser's voice, and a caption if there is no sound at all. The recordings were made once with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) by [`art/record.ts`](../art/record.ts).

## Using a key

Someone can paste a [Vercel AI Gateway](https://vercel.com/ai-gateway) key. It sits in memory for that tab and is gone when the tab closes.

- Text requests go from the browser straight to the gateway.
- Speech can't, because the gateway doesn't allow it from a browser. It passes through [`/api/voice`](../app/api/voice/route.ts), which forwards the key and stores nothing.
- A model can reword the Decoy's lines. [`harmless`](../core/agents.ts) checks each line, and the scripted one is used if it fails.

This path is covered by tests with a pretend gateway. It has not been run with a real key.

## The phone route

`/api/phone` answers 404 until these are set:

| Setting | Value |
|---|---|
| `TWILIO_AUTH_TOKEN` | From the Twilio console. Used to check that requests are signed by Twilio |
| `PHONE_URL` | The https address of the deployed site |
| `PHONE_REGION` | `IN` for India. Leave out for the US |

Point a Twilio number's voice webhook at `/api/phone`. Twilio does speech both ways through ConversationRelay and talks to `/api/phone/ws` in text. The first thing a caller hears is that an assistant is on the line. ConversationRelay also asks you to accept Twilio's AI addendum in their console.

WebSockets need Vercel, or `vercel dev` locally. `next dev` won't upgrade them. The summary goes back to Twilio when the call ends and isn't texted to you yet. No live call has been made through this route.

## Security

- A strict Content Security Policy limits where the page can connect: itself, Hugging Face for models, and the AI Gateway. See [`next.config.ts`](../next.config.ts).
- The family word is stored as a salted hash. It is short, so someone with the unlocked device could still guess at it. The point is that it can't be read off a screen.
- `/api/voice` accepts only requests from the site itself.
- Transcript text is always rendered as text, never as HTML.
