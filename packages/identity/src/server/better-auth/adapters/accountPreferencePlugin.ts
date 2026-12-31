import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { Effect } from "effect";
import type { RememberVisitor } from "#server/better-auth/rememberVisitor.ts";

export const accountPreferencePlugin = Effect.fnUntraced(function* (remember: RememberVisitor) {
	const services = yield* Effect.context<never>();
	const capture = createAuthMiddleware(async (context) => {
		const session = context.context.newSession ?? context.context.session;
		if (session !== null && session !== undefined) {
			await Effect.runPromiseWith(services)(remember(session.user.id, context.headers), { signal: context.request?.signal });
		}
	});
	return {
		hooks: {
			after: [
				{
					handler: capture,
					matcher: (context) => context.path === "/get-session" || (context.context.newSession !== null && context.context.newSession !== undefined),
				},
			],
		},
		id: "identity-account-preferences",
	} satisfies BetterAuthPlugin;
});
