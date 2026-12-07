import type { AuthContext } from "better-auth";
import { symmetricEncrypt } from "better-auth/crypto";
import { Effect } from "effect";

export type LinkContext = Pick<AuthContext, "internalAdapter" | "options" | "secretConfig">;

export interface ProviderAccount {
	readonly accessToken?: string | undefined;
	readonly accessTokenExpiresAt?: Date | undefined;
	readonly accountId: string;
	readonly idToken?: string | undefined;
	readonly providerId: string;
	readonly refreshToken?: string | undefined;
	readonly refreshTokenExpiresAt?: Date | undefined;
	readonly scopes?: readonly string[] | undefined;
}

// Mirrors Better Auth's setTokenUtil, whose AuthContext parameter rejects an instance typed by its own options, so tokens decrypt the way the OAuth callback's do.
function storedToken(context: LinkContext, token: string | undefined) {
	return context.options.account?.encryptOAuthTokens && token ? symmetricEncrypt({ data: token, key: context.secretConfig }) : Promise.resolve(token);
}

export const linkAccount = Effect.fnUntraced(function* (context: LinkContext, userId: string, account: ProviderAccount) {
	const { accessToken, refreshToken, scopes, ...fields } = account;
	yield* Effect.promise(async () =>
		context.internalAdapter.createAccount({
			...fields,
			accessToken: await storedToken(context, accessToken),
			refreshToken: await storedToken(context, refreshToken),
			scope: scopes?.join(","),
			userId,
		}),
	);
});

export const storedProviderAccounts = Effect.fnUntraced(function* (
	auth: { readonly $context: Promise<Pick<AuthContext, "internalAdapter">> },
	userId: string,
) {
	const { internalAdapter } = yield* Effect.promise(() => auth.$context);
	const accounts = yield* Effect.promise(() => internalAdapter.findAccounts(userId));
	return accounts.map(({ providerId, accountId, accessToken, refreshToken, idToken, password }) => ({
		accountId,
		hasAccessToken: Boolean(accessToken),
		hasIdToken: Boolean(idToken),
		hasPassword: Boolean(password),
		hasRefreshToken: Boolean(refreshToken),
		providerId,
	}));
});
