"use client";

import { useSearchParams } from "next/navigation";
import { AGENTS } from "@/core/agents";
import type { AgentId } from "@/core/types";
import { Desk } from "./Desk";

/** Lets a link such as /try?agent=decoy open with that agent chosen. */
export function DeskFromLink() {
  const asked = useSearchParams().get("agent");
  return <Desk first={asked && Object.hasOwn(AGENTS, asked) ? (asked as AgentId) : undefined} />;
}
