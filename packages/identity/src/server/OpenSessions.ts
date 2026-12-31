import { Context, type Effect } from "effect";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";

// Whether somebody is still signed in with a session, for work that goes on after the request, such as a message to the phone it is on.
export class OpenSessions extends Context.Service<
	OpenSessions,
	{ readonly isOpen: (sessionId: string) => Effect.Effect<boolean, AuthUnavailable> }
>()("@shivaedev/identity/OpenSessions") {}
