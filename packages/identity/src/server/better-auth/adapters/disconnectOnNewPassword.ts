import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware, isAPIError } from "better-auth/api";
import { deleteGrants, type GrantStorage } from "#server/better-auth/adapters/oauthGrants.ts";

// Whoever knew the old password may have connected a client with it, so a new one ends the clients as it ends the sessions.
export function disconnectOnNewPassword<TOptions extends BetterAuthOptions>(options: TOptions, storage: () => Promise<GrantStorage>): TOptions {
	const { emailAndPassword, plugins } = options;
	if (plugins?.some(({ id }) => id === "oauth-provider") !== true) {
		return options;
	}
	const disconnectOnChange = {
		hooks: {
			after: [
				{
					handler: createAuthMiddleware(async (ctx) => {
						// This runs after a refusal too, and a session older than a day has then been renewed, so a new session alone proves no change.
						const { newSession, returned } = ctx.context;
						if (newSession !== null && !isAPIError(returned)) {
							await deleteGrants(await storage(), newSession.user.id);
						}
					}),
					matcher: ({ path }) => path === "/change-password",
				},
			],
		},
		id: "identity-disconnect-on-password-change",
	} satisfies BetterAuthPlugin;
	return {
		...options,
		emailAndPassword: {
			...emailAndPassword,
			enabled: emailAndPassword?.enabled ?? false,
			onPasswordReset: async (data, request) => {
				await deleteGrants(await storage(), data.user.id);
				await emailAndPassword?.onPasswordReset?.(data, request);
			},
		},
		plugins: [...plugins, disconnectOnChange],
	};
}
