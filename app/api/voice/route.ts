import type { NextRequest } from "next/server";

const VOICE: Record<string, string> = { agent: "nova", caller: "onyx", user: "onyx" };
const LONGEST = 600;

/**
 * Hands one line and the visitor's own key to the AI gateway and gives back the sound. A browser can't
 * call this gateway route itself: it needs a header the gateway doesn't allow from web pages. Nothing is
 * kept or logged here, and the address is fixed, so this can't be used to reach anything else.
 */
export async function POST(request: NextRequest) {
  const key = request.headers.get("authorization");
  if (!key?.startsWith("Bearer ") || key.length > 400) return Response.json({ error: "No key." }, { status: 401 });
  if (request.headers.get("sec-fetch-site") !== "same-origin") return Response.json({ error: "Not from this site." }, { status: 403 });
  const body = (await request.json().catch(() => null)) as { text?: unknown; who?: unknown } | null;
  if (typeof body?.text !== "string" || !body.text.trim() || body.text.length > LONGEST || typeof body.who !== "string" || !Object.hasOwn(VOICE, body.who))
    return Response.json({ error: `Send text of up to ${LONGEST} characters and who is speaking.` }, { status: 400 });

  const reply = await fetch("https://ai-gateway.vercel.sh/v4/ai/speech-model", {
    method: "POST",
    headers: {
      authorization: key,
      "content-type": "application/json",
      "ai-gateway-protocol-version": "0.0.1",
      "ai-speech-model-specification-version": "4",
      "ai-model-id": "openai/tts-1",
    },
    body: JSON.stringify({ text: body.text, voice: VOICE[body.who], outputFormat: "mp3" }),
    signal: request.signal,
  }).catch(() => null);
  if (!reply?.ok) return Response.json({ error: "The gateway said no." }, { status: reply?.status ?? 502 });
  const { audio } = (await reply.json()) as { audio?: string };
  if (!audio) return Response.json({ error: "The gateway sent no sound." }, { status: 502 });
  return new Response(Buffer.from(audio, "base64"), { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
}
