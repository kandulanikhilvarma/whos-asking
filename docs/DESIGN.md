# Design

## One idea

A phone call is someone at your door. Each agent is a piece of door hardware, and each outcome is a position of the door: open, on the chain, shut. That idea names the product, sets the palette, and decides what gets modelled in Blender.

It also keeps out the usual pictures for this subject. There are no shields, padlocks, glowing waveforms, hooded figures or robots.

## Who it is for

Someone on a call they feel odd about, possibly older, possibly frightened. So:

- `/now` works with no download and no setup, in larger type.
- A warning is one sentence about the words, then one thing to do. It never comments on the person.
- The tone is a colleague at the next desk. It doesn't scold, and it doesn't praise.
- Nothing says "safe". The calmest outcome is *Nothing odd yet*.

## Colour

| Name | Light | Dark | Used for |
|---|---|---|---|
| Paper | `#f2f4f1` | `#0e1714` | Page |
| Ink | `#12201b` | `#e7ede8` | Text |
| Door | `#0f5b45` | `#0f5b45` | Buttons, the door |
| Door, lit | `#077857` | `#12805f` | Marks in the lineup |
| Brass | `#b8892b` | `#b8892b` | Pictures only. Too pale for text |
| Pause | `#f3e2b3` | `#f3e2b3` | *Slow down*, and marked words |
| Stop | `#c8321f` | `#c8321f` | *Hang up and call back*, and nothing else |

An outcome is always a word and a shape as well as a colour. The three marks in the lineup stay apart under the common kinds of colour blindness. The amber one is under 3:1 against the light page, so every row also gives the counts in words.

## Type

Schibsted Grotesk throughout, served from our own address. Body text is 17px and can be raised twice in settings. Headlines go up to 104px on the home page.

## Shape and movement

Corners are 3px. There are no card shadows and no gradients. One thing moves: the door, on its hinge, in under half a second. With reduced motion on, it changes position without moving, and clips show a still.

## Pictures

Every picture is one house. [`art/house.py`](../art/house.py) builds the door, phone, bell, chain and the rest from numbers, so a hinge moved once is moved everywhere. [`art/render.sh`](../art/render.sh) renders it and [`art/pack.ts`](../art/pack.ts) makes the web files.

The film is 65 seconds at 30 pictures a second. Blender renders only the frames where something in the house moves. [`art/film/`](../art/film/) adds the words, the slow camera, the music and the product, whose screens are taken from the running site and never redrawn. The words are part of the picture, timed to the voice, in lamp yellow for callers and mint for agents. Captions are there too, off until asked for. Script, captions and written version come from one file, [`content/film.ts`](../content/film.ts).

## Reach

Targets are at least 44px. Everything works from a keyboard and at 320px wide. Warnings are announced to screen readers, and *Hang up* interrupts whatever is being read. Browser tests run axe on every page in both themes.
