# Limits

What this can't do, and what the scores can't tell you.

## It misses scams

On the 24 calls kept back for scoring, the Listener warned before the dangerous request in 9 of 13 scams. The goal was 85%. Four people in thirteen would have heard the request with no warning first.

*Nothing odd yet* means nothing was noticed. It doesn't mean the caller is honest.

## It doubts honest callers

The Listener told people to slow down on 4 of 11 honest calls in the same set, and to hang up on none. On two public sets of machine-written calls it slowed down 26 of 80 and 35 of 80 honest ones. Most of that comes from the second model, which you can leave off.

## The scores flatter it

- We wrote the held-back calls. Real callers are messier. Research on real scam calls found that detectors trained on written ones lose much of their precision ([2609.29528](https://arxiv.org/abs/2609.29528)).
- The held-back calls were scored twice. The first attempt caught 3 of 13 early. We then added the second model, with its cutoff set on other calls, and scored again. A third set of calls would be a fairer test.
- 13 scams is a small number. One call either way moves the score by almost eight points.
- The plain keyword list does very well on the public sets. Those calls were written by machines that lean on the same few words.
- Scores come from clean text. Mistakes in turning speech into text are not counted.

## Not tested

- Accents, noisy rooms, bad speakers and people talking over each other
- Any language but English
- A real AI Gateway key
- A live phone call through the phone route
- Use by older people, or by anyone during a real scam

## Limits of the setting

- **It can't get inside a phone call.** iPhones don't let other apps hear call audio. The app listens through a microphone while the call is on speaker, usually on a second device.
- **It can't tell voices apart.** On the microphone, your words and the caller's go into one stream, and the app treats all of it as the caller.
- **It won't judge whether a voice is real.** Fake-voice detectors do badly on phone audio ([2508.10949](https://arxiv.org/abs/2508.10949)), and so do people ([2602.20061](https://arxiv.org/abs/2602.20061)).
- **Consent laws differ.** Some places need everyone on a call to agree to recording, and courts are still deciding how that applies to live transcription. This is not legal advice.
