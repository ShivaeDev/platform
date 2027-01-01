import { Effect, Exit, Request, RequestResolver } from "effect";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";

export interface StoredSessions {
	readonly findSessions: (tokens: string[]) => Promise<readonly { readonly session: { readonly token: string }; readonly user: unknown }[]>;
}

class OpenSession extends Request.TaggedClass("OpenSession")<{ readonly token: string }, unknown, AuthUnavailable> {}

// A change wakes every open page that shows it at once, and each of them asks for its session before it answers. Their questions go to the
// database as one that starts after the last of them, so nobody gets an answer from before the change.
export function openSessionsByToken(storage: () => Promise<StoredSessions>) {
	const resolver = RequestResolver.make<OpenSession>((entries) =>
		Effect.map(
			fromStorage(async () => (await storage()).findSessions(entries.map(({ request }) => request.token))),
			(found) => {
				const byToken = new Map(found.map((stored) => [stored.session.token, stored]));
				for (const entry of entries) {
					entry.completeUnsafe(Exit.succeed(byToken.get(entry.request.token) ?? null));
				}
			},
		),
	);
	return (token: string) => Effect.request(new OpenSession({ token }), resolver);
}
