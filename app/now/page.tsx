import type { Metadata } from "next";
import { Now } from "./Now";

export const metadata: Metadata = {
  title: "I'm on a call now",
  description: "Tap what the caller is asking for and get one clear answer. No setup and nothing to download.",
};

export default function Page() {
  return <Now />;
}
