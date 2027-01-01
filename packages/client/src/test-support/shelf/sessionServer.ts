import { Effect } from "effect";
import type { VerifiedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { sessionOf } from "#test/shelf/people.ts";

export interface SignedIn {
	answers?: () => void;
	as: VerifiedSession | null;
	readonly guestsAskedFor: string[];
	isSilent: boolean;
	// How often it fails to say who a new guest is.
	misses: number;
}

export function sessionServer(signedIn: SignedIn): typeof globalThis.fetch {
	function answer() {
		return Response.json(signedIn.as);
	}
	return (input) => {
		if (String(input).endsWith("/sign-in/anonymous")) {
			signedIn.as = sessionOf("Guest", false);
			signedIn.guestsAskedFor.push(signedIn.as.user.name);
			signedIn.isSilent = false;
			// Whatever waits for a next turn gets it, as with an answer from the network.
			return Effect.runPromise(Effect.as(Effect.yieldNow, answer()));
		}
		if (signedIn.isSilent) {
			return new Promise((resolve) => {
				signedIn.answers = () => resolve(answer());
			});
		}
		if (signedIn.as?.user.id === "Guest" && signedIn.misses > 0) {
			signedIn.misses -= 1;
			return Promise.resolve(new Response("{}", { status: 503 }));
		}
		return Promise.resolve(answer());
	};
}
