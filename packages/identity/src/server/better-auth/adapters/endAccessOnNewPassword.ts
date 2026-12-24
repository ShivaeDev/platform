import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware, isAPIError } from "better-auth/api";
import { deleteGrants, type GrantStorage } from "#server/better-auth/adapters/oauthGrants.ts";

// Whoever knew the old password or holds a lost phone may have connected a client, asked for a copy or get notifications, so a new password ends all of it, as it ends the sessions.
export function endAccessOnNewPassword<TOptions extends BetterAuthOptions>(
	options: TOptions,
	access: {
		readonly forgetAccess: (userId: string, signal: AbortSignal | undefined) => Promise<void>;
		readonly storage: () => Promise<GrantStorage>;
	},
): TOptions {
	const { emailAndPassword, plugins = [] } = options;
	const connectsClients = plugins.some(({ id }) => id === "oauth-provider");
	async function endAccess(userId: string, signal: AbortSignal | undefined) {
		if (connectsClients) {
			await deleteGrants(await access.storage(), userId);
		}
		await access.forgetAccess(userId, signal);
	}
	const endOnChange = {
		hooks: {
			after: [
				{
					handler: createAuthMiddleware(async (ctx) => {
						// This runs after a refusal too, and a session older than a day has then been renewed, so a new session alone proves no change.
						const { newSession, returned } = ctx.context;
						if (newSession !== null && !isAPIError(returned)) {
							await endAccess(newSession.user.id, ctx.request?.signal);
						}
					}),
					matcher: ({ path }) => path === "/change-password",
				},
			],
		},
		id: "identity-end-access-on-password-change",
	} satisfies BetterAuthPlugin;
	return {
		...options,
		emailAndPassword: emailAndPassword && {
			...emailAndPassword,
			onPasswordReset: async (data, request) => {
				await endAccess(data.user.id, request?.signal);
				await emailAndPassword.onPasswordReset?.(data, request);
			},
		},
		plugins: [...plugins, endOnChange],
	};
}
