import { upgradeWebSocket, type WebSocketData } from "@vercel/functions";
import { goodbyeTime, PhoneCall, phoneSetup, signed } from "@/adapters/phone";

/** The live side of a phone call: Twilio's transcript comes in, the Screener's words go out. */
export async function GET(request: Request) {
  const setup = phoneSetup(process.env);
  if (!setup) return new Response("Not found", { status: 404 });
  const socket = `${setup.site.replace(/^https/, "wss")}/api/phone/ws`;
  if (!signed(setup.token, socket, {}, request.headers.get("x-twilio-signature"))) return new Response("Bad signature", { status: 403 });

  return upgradeWebSocket((ws) => {
    const call = new PhoneCall(setup.region);
    ws.on("message", (data: WebSocketData) => {
      let spoken = 0;
      for (const out of call.read(String(data))) {
        if (out.type === "text") {
          spoken += goodbyeTime(out.token);
          ws.send(JSON.stringify(out));
        } else setTimeout(() => ws.send(JSON.stringify(out)), spoken);
      }
    });
  });
}
