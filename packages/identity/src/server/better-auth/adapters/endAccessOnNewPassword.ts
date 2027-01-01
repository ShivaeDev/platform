import type { AuthContext, BetterAuthOptions, BetterAuthPlugin, User } from "better-auth";
import { createAuthMiddleware, isAPIError } from "better-auth/api";

interface Storage {
	readonly internalAdapter: Pick<AuthContext["internalAdapter"], "deleteAccount" | "deleteUserSessions" | "findAccounts" | "updateUser">;
}

// Somebody else may have made an account whose address nobody confirmed, and the owner of the address is here now. Only the new password leads there from now on,
// and whoever came in by an older way since it was set goes too.
async function handToOwner({ internalAdapter }: Storage, userId: string) {
	for (const { id, providerId } of await internalAdapter.findAccounts(userId)) {
		if (providerId !== "credential") {
			await internalAdapter.deleteAccount(id);
		}
	}
	await internalAdapter.deleteUserSessions(userId);
	await internalAdapter.updateUser(userId, { emailVerified: true });
}

export function endAccessOnNewPassword(
	declared: BetterAuthOptions["emailAndPassword"],
	endAccess: (userId: string, signal: AbortSignal | undefined) => Promise<void>,
	storage: () => Promise<Storage>,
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
				if (!data.user.emailVerified) {
					await handToOwner(await storage(), data.user.id);
				}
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
