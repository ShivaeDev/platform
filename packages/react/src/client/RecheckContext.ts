import { Effect } from "effect";
import { createContext } from "react";
import type { RegisteredSession } from "#client/module.ts";

export interface SharedRecheck {
	readonly answer: Effect.Effect<RegisteredSession | null, unknown>;
	readonly ask: () => void;
}

export const RecheckContext = createContext<SharedRecheck>({ answer: Effect.succeed(null), ask: () => undefined });
