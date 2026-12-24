import { Effect, Option } from "effect";
import { HttpServerRequest } from "effect/http";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

// `/`, a page like sign-up and an invitation are the built page to a visitor without a session and the app to one with a session. A visitor without cookies has none.
// The app is safe for anyone since it checks again in the browser, so nobody is taken for signed out when the lookup fails.
export const askedByVisitor = Effect.fn("Server.askedByVisitor")(function* () {
	const request = yield* HttpServerRequest.HttpServerRequest;
	if (request.headers.cookie === undefined || request.headers.cookie === "") {
		return true;
	}
	const policy = yield* Effect.serviceOption(SessionPolicy);
	if (Option.isNone(policy)) {
		return true;
	}
	return yield* policy.value.provider.get(request.headers).pipe(
		Effect.map(Option.isNone),
		Effect.catchTag("AuthUnavailable", () => Effect.succeed(false)),
	);
});
