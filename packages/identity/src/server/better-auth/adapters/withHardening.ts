import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware, dispatchAuthEndpoint, verifyPassword } from "better-auth/api";
import { servedAddresses } from "#server/better-auth/servedAddresses.ts";

const accountChanges = {
	hooks: {
		before: [
			{
				handler: createAuthMiddleware(async (ctx) => {
					const password: unknown = ctx.body?.password;
					if (typeof password !== "string" || password.length === 0 || password.length > ctx.context.password.config.maxPasswordLength) {
						throw new APIError("BAD_REQUEST", { code: "INVALID_PASSWORD", message: "Current password is required" });
					}
					// Bearer conversion finishes after before hooks, so verification needs its own dispatch.
					await dispatchAuthEndpoint(verifyPassword, { asResponse: false, body: { password }, context: ctx.context, headers: ctx.headers });
				}),
				matcher: (ctx) => ctx.path === "/change-email",
			},
			{
				handler: createAuthMiddleware((ctx) => Promise.resolve({ context: { body: { ...ctx.body, revokeOtherSessions: true } } })),
				matcher: (ctx) => ctx.path === "/change-password",
			},
		],
	},
	id: "identity-account-changes",
} satisfies BetterAuthPlugin;

export function withHardening<TOptions extends BetterAuthOptions>(options: TOptions): TOptions {
	return {
		...options,
		emailAndPassword: options.emailAndPassword && {
			...options.emailAndPassword,
			revokeSessionsOnPasswordReset: true,
		},
		plugins: [servedAddresses, ...(options.plugins ?? []), accountChanges],
	};
}
