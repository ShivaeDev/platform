import { Effect, Option } from "effect";
import { HttpServerRequest } from "effect/http";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

export interface AskedBy {
	readonly person?: string;
	readonly visitor: boolean;
}

// `/`, a page like sign-up and an invitation are the built page to a visitor without a session and the app to one with a session. A visitor without cookies has none.
// The app is safe for anyone since it checks again in the browser, so nobody is taken for signed out when the lookup fails.
export const askedBy = Effect.fn("Server.askedBy")(function* () {
	const request = yield* HttpServerRequest.HttpServerRequest;
	if (request.headers.cookie === undefined || request.headers.cookie === "") {
		return { visitor: true } satisfies AskedBy;
	}
	const { provider } = yield* SessionPolicy;
	return yield* provider.get(request.headers).pipe(
		Effect.map(Option.match({ onNone: (): AskedBy => ({ visitor: true }), onSome: ({ user }): AskedBy => ({ person: user.id, visitor: false }) })),
		Effect.catchTag("AuthUnavailable", () => Effect.succeed<AskedBy>({ visitor: false })),
	);
});
