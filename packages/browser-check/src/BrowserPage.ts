import type { Effect } from "effect";
import type { BrowserCheckError } from "#BrowserCheckError.ts";

export interface BrowserPage {
	readonly checkText: (text: string) => Effect.Effect<void, BrowserCheckError>;
	readonly scrollToEnd: Effect.Effect<boolean, BrowserCheckError>;
	readonly uncaughtErrors: Effect.Effect<readonly string[]>;
	readonly visit: (url: string) => Effect.Effect<void, BrowserCheckError>;
	readonly wholePage: Effect.Effect<Uint8Array, BrowserCheckError>;
	readonly window: Effect.Effect<Uint8Array, BrowserCheckError>;
}
