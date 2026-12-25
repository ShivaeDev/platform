import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { Effect } from "effect";
import type { RememberVisitor } from "#server/better-auth/rememberVisitor.ts";

export const accountPreferenceOptions = Effect.fnUntraced(function* <TOptions extends BetterAuthOptions>(
	options: TOptions,
	remember: RememberVisitor,
) {
	const services = yield* Effect.context<never>();
	const capture = createAuthMiddleware(async (context) => {
		const session = context.context.newSession ?? context.context.session;
		if (session !== null && session !== undefined) {
			await Effect.runPromiseWith(services)(remember(session.user.id, context.headers), { signal: context.request?.signal });
		}
	});
	const plugin = {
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
	return { ...options, plugins: [...(options.plugins ?? []), plugin] } satisfies BetterAuthOptions;
});
