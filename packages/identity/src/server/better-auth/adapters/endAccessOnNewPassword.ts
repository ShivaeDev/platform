import type { BetterAuthOptions, BetterAuthPlugin, User } from "better-auth";
import { createAuthMiddleware, isAPIError } from "better-auth/api";

export function endAccessOnNewPassword(
	declared: BetterAuthOptions["emailAndPassword"],
	endAccess: (userId: string, signal: AbortSignal | undefined) => Promise<void>,
) {
	const endOnChange = createAuthMiddleware(async (ctx) => {
		// This runs after a refusal too, and a session older than a day has then been renewed, so a new session alone proves no change.
		const { newSession, returned } = ctx.context;
		if (newSession !== null && !isAPIError(returned)) {
			await endAccess(newSession.user.id, ctx.request?.signal);
		}
	});
	return {
		emailAndPassword: declared && {
			...declared,
			onPasswordReset: async (data: { readonly user: User }, request?: Request) => {
				await endAccess(data.user.id, request?.signal);
				await declared.onPasswordReset?.(data, request);
			},
			revokeSessionsOnPasswordReset: true,
		},
		plugin: {
			hooks: { after: [{ handler: endOnChange, matcher: ({ path }) => path === "/change-password" }] },
			id: "identity-end-access-on-password-change",
		} satisfies BetterAuthPlugin,
	};
}
