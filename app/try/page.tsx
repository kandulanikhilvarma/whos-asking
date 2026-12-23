import type { Metadata } from "next";
import { Suspense } from "react";
import { DeskFromLink } from "@/components/desk/DeskFromLink";
import css from "./try.module.css";

export const metadata: Metadata = {
  title: "Try the agents",
  description: "Play a sample scam call, use your microphone, or paste what a caller said. Everything runs on your device.",
};

export default function Try() {
  return (
    <div className={`wrap ${css.page}`}>
      <h1 className={css.title}>Put someone on the door</h1>
      <Suspense>
        <DeskFromLink />
      </Suspense>
    </div>
  );
}
