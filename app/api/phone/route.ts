import { answer, phoneSetup, signed } from "@/adapters/phone";

/** Twilio calls this when the phone rings. Until the settings are filled in, it isn't there. */
export async function POST(request: Request) {
  const setup = phoneSetup(process.env);
  if (!setup) return new Response("Not found", { status: 404 });
  const fields = Object.fromEntries(new URLSearchParams(await request.text()));
  if (!signed(setup.token, `${setup.site}/api/phone`, fields, request.headers.get("x-twilio-signature"))) return new Response("Bad signature", { status: 403 });
  return new Response(answer(setup), { headers: { "content-type": "text/xml" } });
}
