import { Effect, Option } from "effect";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { Ledger } from "#test/notes-app/ledger.ts";

export const initialize = Effect.gen(function* () {
	const viewer = yield* CurrentViewer;
	const user = yield* Effect.serviceOption(SessionUser);
	const visitor = Option.match(viewer, { onNone: () => "nobody", onSome: ({ id }) => id });
	(yield* Ledger).push(`a visit began for ${visitor}`);
	return { role: Option.match(user, { onNone: () => "no role", onSome: ({ role }) => role ?? "no role" }), visitor };
});
