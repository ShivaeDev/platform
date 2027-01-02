import type { BetterAuthPlugin, GenericEndpointContext } from "better-auth";
import { APIError, createAuthMiddleware, dispatchAuthEndpoint, verifyPassword } from "better-auth/api";
import { Clock, Effect, Option, Schema } from "effect";
import { presentSession } from "#server/better-auth/adapters/presentSession.ts";
import { recentSignIn } from "#server/better-auth/recentSignIn.ts";
import { MAILS_CODES } from "#server/better-auth/signInCode.ts";

const SignedIn = Schema.Struct({
	session: Schema.Struct({ createdAt: Schema.Date }),
	user: Schema.Struct({ emailVerified: Schema.Boolean, id: Schema.String, isAnonymous: Schema.optionalKey(Schema.NullOr(Schema.Boolean)) }),
});

async function confirmPassword(ctx: GenericEndpointContext) {
	const password: unknown = ctx.body?.password;
	if (typeof password !== "string" || password.length === 0 || password.length > ctx.context.password.config.maxPasswordLength) {
		throw new APIError("BAD_REQUEST", { code: "INVALID_PASSWORD", message: "Current password is required" });
	}
	// Bearer conversion finishes after before hooks, so verification needs its own dispatch.
	await dispatchAuthEndpoint(verifyPassword, { asResponse: false, body: { password }, context: ctx.context, headers: ctx.headers });
}

async function signedIn(ctx: GenericEndpointContext) {
	return Option.getOrThrowWith(Schema.decodeUnknownOption(SignedIn)(await presentSession(ctx)), () => new APIError("UNAUTHORIZED"));
}

async function confirmPerson(ctx: GenericEndpointContext) {
	const { session: opened, user } = await signedIn(ctx);
	const accounts = await ctx.context.internalAdapter.findAccounts(user.id);
	if (!ctx.context.hasPlugin(MAILS_CODES) && accounts.some(({ password }) => typeof password === "string")) {
		await confirmPassword(ctx);
		return;
	}
	const now = await Effect.runPromise(Clock.currentTimeMillis);
	if (!recentSignIn(opened.createdAt, ctx.context.sessionConfig.freshAge, now)) {
		throw new APIError("FORBIDDEN", { code: "SESSION_NOT_FRESH", message: "Sign in again first" });
	}
}

// Whoever adds a provider account can sign in with it for good. An unconfirmed address may be somebody else's, who would later share the account
// with that way in. A guest has no confirmed address and signs up instead.
async function guardLink(ctx: GenericEndpointContext) {
	const { user } = await signedIn(ctx);
	if (!user.emailVerified) {
		throw new APIError("FORBIDDEN", { message: "Confirm your email address first" });
	}
	await confirmPerson(ctx);
}

async function guardNewAddress(ctx: GenericEndpointContext) {
	if (!ctx.context.hasPlugin(MAILS_CODES)) {
		await confirmPassword(ctx);
		return;
	}
	if ((await signedIn(ctx)).user.isAnonymous === true) {
		throw new APIError("FORBIDDEN", { code: "GUEST_HAS_NO_ADDRESS", message: "Sign in with your email address instead." });
	}
	await confirmPerson(ctx);
}

export const accountChanges = {
	hooks: {
		before: [
			{
				handler: createAuthMiddleware(guardNewAddress),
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
