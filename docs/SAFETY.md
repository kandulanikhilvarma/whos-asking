# Safety

Two of the agents could be misused if built carelessly. This is how each one is held back, and where in the code.

## Decoy

It keeps a caller talking, so it must never become a tool for bothering people.

- It only answers. Nothing in the project can place a call.
- Its details are invented, and it never gives out numbers, links or addresses. [`harmless`](../core/agents.ts) checks every line a model suggests and falls back to the script.
- If someone sincerely asks whether it is an assistant, it says yes.
- It makes no threats and claims no authority.

## Sparring partner

It plays a scammer, so it must not teach anyone to be one.

- Practice calls are short, softened and written in advance. No model writes them.
- They name no real person, bank or company.
- There is no button to export or edit a practice script.
- You can stop at any point, and the practice ends by showing which lines worked on you.

## Verifier

- It never says the family word, or hints at it.
- The right word isn't proof. It still asks you to call back.
- The word is kept as a salted hash on your device.

## Everyone

- An agent can be wrong, so none of them acts for you. It can't hang up, pay, report or message anyone.
- Telling a relative is your choice each time. The app opens your own messages with a note you can edit.
- Test calls, including the ones in [`lineup/`](../lineup), are invented. Please don't add recordings or transcripts of real people.

Found a way round any of this? See [SECURITY.md](../SECURITY.md).
