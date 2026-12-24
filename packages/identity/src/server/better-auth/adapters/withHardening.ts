import type { BetterAuthOptions, BetterAuthPlugin, GenericEndpointContext } from "better-auth";
import { APIError, createAuthMiddleware, dispatchAuthEndpoint, getSession, verifyPassword } from "better-auth/api";
import { Option, Schema } from "effect";
import { servedAddresses } from "#server/better-auth/servedAddresses.ts";

const SignedIn = Schema.Struct({
	user: Schema.Struct({ emailVerified: Schema.Boolean, id: Schema.String }),
});

async function confirmPassword(ctx: GenericEndpointContext) {
	const password: unknown = ctx.body?.password;
	if (typeof password !== "string" || password.length === 0 || password.length > ctx.context.password.config.maxPasswordLength) {
		throw new APIError("BAD_REQUEST", { code: "INVALID_PASSWORD", message: "Current password is required" });
	}
	// Bearer conversion finishes after before hooks, so verification needs its own dispatch.
	await dispatchAuthEndpoint(verifyPassword, { asResponse: false, body: { password }, context: ctx.context, headers: ctx.headers });
}

// Whoever adds a provider account can sign in with it for good, so it takes the password of an account that has one. An unconfirmed address
// may be somebody else's, who would later share the account with that way in. A guest has no confirmed address and signs up instead.
async function guardLink(ctx: GenericEndpointContext) {
	const query = { disableRefresh: true };
	const session = await dispatchAuthEndpoint(getSession(), { asResponse: false, context: ctx.context, headers: ctx.headers, query });
	const { user } = Option.getOrThrowWith(Schema.decodeUnknownOption(SignedIn)(session), () => new APIError("UNAUTHORIZED"));
	if (!user.emailVerified) {
		throw new APIError("FORBIDDEN", { message: "Confirm your email address first" });
	}
	const accounts = await ctx.context.internalAdapter.findAccounts(user.id);
	if (accounts.some(({ password }) => typeof password === "string")) {
		await confirmPassword(ctx);
	}
}

const accountChanges = {
	hooks: {
		before: [
			{
				handler: createAuthMiddleware(confirmPassword),
				matcher: (ctx) => ctx.path === "/change-email",
			},
			{
				handler: createAuthMiddleware(guardLink),
				matcher: (ctx) => ctx.path === "/link-social",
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
