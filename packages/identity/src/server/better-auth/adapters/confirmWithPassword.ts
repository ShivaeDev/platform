import type { BetterAuthPlugin, GenericEndpointContext } from "better-auth";
import { APIError, createAuthMiddleware, verifyEmail } from "better-auth/api";
import { verifyJWT } from "better-auth/crypto";
import { Option, Schema } from "effect";
import { authRefusals } from "#authRefusal.ts";
import { memberHere } from "#server/better-auth/adapters/memberHere.ts";

const Link = Schema.Struct({
	email: Schema.String,
	requestType: Schema.optionalKey(Schema.String),
	updateTo: Schema.optionalKey(Schema.String),
	userId: Schema.String,
});
const SigningIn = Schema.Struct({ confirmationToken: Schema.String, email: Schema.String, password: Schema.String });
const signingIn = Schema.decodeUnknownOption(SigningIn);
const signedUp = Schema.decodeUnknownOption(Schema.Struct({ user: Schema.Struct({ id: Schema.String }) }));

function signUpCookie(ctx: GenericEndpointContext) {
	return ctx.context.createAuthCookie("signed_up", { maxAge: 3600 });
}

async function opened(ctx: GenericEndpointContext, token: string) {
	const link = Option.getOrUndefined(Schema.decodeUnknownOption(Link)(await verifyJWT(token, ctx.context.secret)));
	const found = link && (await ctx.context.internalAdapter.findUserByEmail(link.email, { includeAccounts: true }));
	return link && found && found.user.id === link.userId ? { ...found, link } : undefined;
}

const guardLink = createAuthMiddleware(async (ctx) => {
	const account = await opened(ctx, String(ctx.query?.token));
	if (account === undefined || account.link.requestType === "change-email-confirmation") {
		return;
	}
	const { link, user } = account;
	const reader = await memberHere(ctx);
	if (Option.isSome(reader)) {
		if (reader.value.id !== user.id) {
			throw new APIError("UNAUTHORIZED", { code: "INVALID_USER", message: "This link is for another account" });
		}
		return;
	}
	const { attributes: _, name } = signUpCookie(ctx);
	const confirmed = user.emailVerified && link.updateTo === undefined;
	if (!confirmed && (await ctx.getSignedCookie(name, ctx.context.secret)) !== user.id) {
		throw new APIError("UNAUTHORIZED", { code: authRefusals.signInToConfirm.wire, message: "Sign in to confirm your email address" });
	}
});

const rememberSignUp = createAuthMiddleware(async (ctx) => {
	const created = signedUp(ctx.context.returned);
	if (Option.isSome(created)) {
		const { attributes, name } = signUpCookie(ctx);
		await ctx.setSignedCookie(name, created.value.user.id, ctx.context.secret, attributes);
	}
});

// An app may refuse a sign-in until the address is confirmed, so the link that waits for this sign-in is used before it.
const confirmAtSignIn = createAuthMiddleware(async (ctx) => {
	const typed = Option.getOrUndefined(signingIn(ctx.body));
	const account = typed && (await opened(ctx, typed.confirmationToken));
	if (!account || account.user.emailVerified || account.link.updateTo !== undefined || account.user.email !== typed.email.toLowerCase()) {
		return;
	}
	const hash = account.accounts.find(({ providerId }) => providerId === "credential")?.password;
	const { config, verify } = ctx.context.password;
	if (hash && typed.password.length <= config.maxPasswordLength && (await verify({ hash, password: typed.password }))) {
		const { emailVerification, ...options } = ctx.context.options;
		await verifyEmail({
			context: { ...ctx.context, options: { ...options, emailVerification: { ...emailVerification, autoSignInAfterVerification: false } } },
			headers: ctx.headers,
			query: { token: typed.confirmationToken },
		});
	}
});

// Whoever opens a mail may never have asked for the account it is about. A link therefore confirms an address only together with the password:
// where its account is signed in, in the browser that signed up, or with the next sign-in.
export const confirmWithPassword = {
	hooks: {
		after: [{ handler: rememberSignUp, matcher: ({ path }) => path === "/sign-up/email" }],
		before: [
			{ handler: guardLink, matcher: ({ path }) => path === "/verify-email" },
			{ handler: confirmAtSignIn, matcher: ({ path }) => path === "/sign-in/email" },
		],
	},
	id: "identity-confirm-with-password",
} satisfies BetterAuthPlugin;
