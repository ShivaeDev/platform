import { Effect, Schema } from "effect";
import { Command } from "effect/ui";
import { recordPage } from "@shivaedev/contract/lastSteps.ts";

// Keeps the pattern of the address, and never what stands in it, for what somebody may send about the app.
export const RecordPage = Command.make("RecordPage", { args: { pattern: Schema.String } }, ({ pattern }) => Effect.sync(() => recordPage(pattern)));
