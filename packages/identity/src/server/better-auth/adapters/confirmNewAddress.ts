import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { Option } from "effect";
import { type EmailToken, readEmailToken } from "#server/better-auth/emailToken.ts";

const VERIFY = "/verify-email";

// Whoever signed up with somebody else's address may have asked for a new one, and that link must not outlive the password that the owner of the address then sets.
const refuseOlderThanPassword = createAuthMiddleware(async (ctx) => {
	const { iat, updateTo, userId } = Option.getOrElse(readEmailToken(String(ctx.query?.token)), (): EmailToken => ({}));
	if (iat === undefined || updateTo === undefined || userId === undefined) {
		return undefined;
	}
	const account = await ctx.context.internalAdapter.findCredentialAccount(userId);
	const changed = account !== null && account.updatedAt > account.createdAt && account.updatedAt.getTime() >= iat * 1000;
	return changed ? { context: { query: { ...ctx.query, token: "older-than-the-password" } } } : undefined;
});

// Only a link that was sent to the new address changes it on this path, so opening the link proves the address. Better Auth keeps the old address's state.
export const confirmNewAddress = {
	hooks: { before: [{ handler: refuseOlderThanPassword, matcher: ({ path }) => path === VERIFY }] },
	id: "identity-confirm-new-address",
	init: () => ({
		options: {
			databaseHooks: {
				user: {
					update: {
						before: (user, ctx) => Promise.resolve(ctx?.path === VERIFY && user.email !== undefined ? { data: { emailVerified: true } } : undefined),
					},
				},
			},
		},
	}),
} satisfies BetterAuthPlugin;
