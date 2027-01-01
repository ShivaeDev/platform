import type { BetterAuthPlugin, GenericEndpointContext } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { Clock, Effect, Option, Schema } from "effect";
import { presentSession } from "#server/better-auth/adapters/presentSession.ts";
import { type EmailToken, readEmailToken } from "#server/better-auth/emailToken.ts";
import { MAILS_CODES } from "#server/better-auth/signInCode.ts";

const VERIFY = "/verify-email";
const HOUR = 3600;
const reader = Schema.decodeUnknownOption(Schema.Struct({ user: Schema.Struct({ id: Schema.String }) }));

function provenBy(userId: string) {
	return `identity-address-proven:${userId}`;
}

export async function endAddressChanges({ context }: GenericEndpointContext, userId: string) {
	const now = await Effect.runPromise(Clock.currentTimeMillis);
	const expiresAt = new Date(now + (context.options.emailVerification?.expiresIn ?? HOUR) * 1000);
	await context.internalAdapter.createVerificationValue({ expiresAt, identifier: provenBy(userId), value: String(now) });
}

// Whoever signed up with somebody else's address may have asked for a new one, and that link must not outlive the password that the owner of the address then sets, or the owner's first code.
const refuseOlderThanPassword = createAuthMiddleware(async (ctx) => {
	const { iat, updateTo, userId } = Option.getOrElse(readEmailToken(String(ctx.query?.token)), (): EmailToken => ({}));
	if (iat === undefined || updateTo === undefined || userId === undefined) {
		return undefined;
	}
	const account = await ctx.context.internalAdapter.findCredentialAccount(userId);
	const changed = account !== null && account.updatedAt > account.createdAt && account.updatedAt.getTime() >= iat * 1000;
	const proven = await ctx.context.internalAdapter.findVerificationValue(provenBy(userId));
	return changed || Number(proven?.value ?? 0) >= iat * 1000 ? { context: { query: { ...ctx.query, token: "older-than-the-password" } } } : undefined;
});

async function confirmedBy(ctx: GenericEndpointContext) {
	const { userId } = Option.getOrElse(readEmailToken(String(ctx.query?.token)), (): EmailToken => ({}));
	return !ctx.context.hasPlugin(MAILS_CODES) || Option.exists(reader(await presentSession(ctx)), ({ user }) => user.id === userId);
}

// Only a link that was sent to the new address changes it on this path, so opening the link proves the address. Better Auth keeps the old address's state.
// Its owner may have pressed what somebody else asked for, in a browser without that person's session. With codes the address then stays unconfirmed,
// and the first code ends what the other one had.
export const confirmNewAddress = {
	hooks: { before: [{ handler: refuseOlderThanPassword, matcher: ({ path }) => path === VERIFY }] },
	id: "identity-confirm-new-address",
	init: () => ({
		options: {
			databaseHooks: {
				user: {
					update: {
						before: async (user, ctx) =>
							ctx?.path === VERIFY && user.email !== undefined ? { data: { emailVerified: await confirmedBy(ctx) } } : undefined,
					},
				},
			},
		},
	}),
} satisfies BetterAuthPlugin;
