import { Context, type Effect, type Scope } from "effect";
import type { BrowserCheckError } from "#BrowserCheckError.ts";
import type { BrowserPage } from "#BrowserPage.ts";
import type { Look } from "#Look.ts";

export interface Difference {
	readonly picture: Uint8Array;
	readonly share: number;
}

export interface BrowserSession {
	readonly compare: (earlier: Uint8Array, now: Uint8Array) => Effect.Effect<Difference, BrowserCheckError>;
	readonly newPage: (look?: Look) => Effect.Effect<BrowserPage, BrowserCheckError>;
	readonly reach: (url: string) => Effect.Effect<void, BrowserCheckError>;
	readonly signIn: (url: string, email: string, password: string) => Effect.Effect<void, BrowserCheckError>;
}

export class Browser extends Context.Service<
	Browser,
	{
		readonly open: Effect.Effect<BrowserSession, BrowserCheckError, Scope.Scope>;
	}
>()("@shivaedev/browser-check/Browser") {}
