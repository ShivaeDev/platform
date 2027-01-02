import type { BetterAuthOptions, BetterAuthPlugin, User } from "better-auth";
import { createAuthMiddleware, isAPIError } from "better-auth/api";
import { Effect } from "effect";
import type { accessEnds } from "#server/better-auth/accessEnds.ts";
import { handToOwner, type OwnerStorage } from "#server/better-auth/adapters/handToOwner.ts";
import type { hookRuntime } from "#server/better-auth/adapters/hookRuntime.ts";

export function endAccessOnNewPassword(
	declared: BetterAuthOptions["emailAndPassword"],
	endAccess: (userId: string, signal: AbortSignal | undefined) => Promise<void>,
	storage: () => Promise<OwnerStorage>,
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
					await handToOwner(await storage(), data.user.id, "password");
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

// For the hooks of Better Auth, which wait for a Promise.
export function endsAccess<R>(
	lostAccess: ReturnType<typeof accessEnds>,
	{ runHook }: Pick<Effect.Success<ReturnType<typeof hookRuntime<R>>>, "runHook">,
) {
	return (userId: string, signal: AbortSignal | undefined): Promise<void> => runHook(() => Effect.orDie(lostAccess(userId)), signal);
}
