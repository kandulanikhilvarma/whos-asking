# Contributing

The most useful thing you can bring is a call the agents get wrong.

## Report a miss

Open an issue with the words that were said, retyped with names, numbers and companies changed. Say which outcome you got and which you expected. Honest calls that were doubted matter as much as scams that got through.

## Add a phrase

1. Find the tactic in [`core/tactics.ts`](core/tactics.ts).
2. Add a failing test to `tests/unit/ledger.test.ts`: one line a scammer would say and one honest line that sounds like it.
3. Change the pattern until both pass.
4. Run `npm run lineup` and include what changed. If honest calls got worse, say so.

Don't tune against [`calls-held.ts`](lineup/calls-held.ts). If a call in it leads to a change, move it to `calls-round1.ts` and write a new one.

## Add an agent

1. Add its id to `AgentId` in [`core/types.ts`](core/types.ts).
2. Add it to `AGENTS` in [`core/agents.ts`](core/agents.ts): what opens the call, and how it reacts to each turn. It must stay a plain function.
3. Add its page text to [`content/agents.ts`](content/agents.ts). Say what it won't do.
4. Run `npm run lineup`, so it is scored like the rest.

## Before you send it

```sh
npm run lint && npm run typecheck && npm test
npm run build && npm run e2e
```

`MODELS=1 npm run e2e -- models` also downloads the real speech models and plays a recorded call into the microphone.
