import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { createAuthEndpoint } from "better-auth/api";
import { lastLoginMethod } from "better-auth/plugins";
import { Effect } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import type { AuthDeclaration } from "#server/better-auth/define.ts";
import type { ProviderKeys } from "#server/better-auth/providerKeys.ts";
import { pluginsServedFrom } from "#server/better-auth/servedPlugin.ts";
import { LAST_SIGN_IN_COOKIE, SIGN_IN_OFFERS_PATH, type SignInOffers } from "#signInOffers.ts";

type Ways = Pick<AuthDeclaration, "codes" | "signUp">;

function offers({ codes, signUp }: Ways) {
	return {
		endpoints: {
			offeredSignIns: createAuthEndpoint(SIGN_IN_OFFERS_PATH, { method: "GET" }, (ctx) => {
				const { options, socialProviders } = ctx.context;
				return ctx.json({
					changesEmail: options.user?.changeEmail?.enabled === true && options.emailVerification?.sendVerificationEmail !== undefined,
					codes: codes === true ? { signUp: signUp !== false } : null,
					password: options.emailAndPassword?.enabled === true,
					providers: socialProviders.map(({ id, name }) => ({ id, name })),
					resetsPassword: options.emailAndPassword?.enabled === true && options.emailAndPassword.sendResetPassword !== undefined,
				} satisfies SignInOffers);
			}),
		},
		id: "identity-sign-in-offers",
	} satisfies BetterAuthPlugin;
}

// Nobody makes an account at a provider either, and somebody who has one still comes in with it.
function closed({ emailAndPassword, socialProviders = {} }: Pick<BetterAuthOptions, "emailAndPassword" | "socialProviders">) {
	const providers = Object.entries(socialProviders).map(([id, own]) => [
		id,
		typeof own === "function" ? async () => ({ ...(await own()), disableSignUp: true }) : { ...own, disableSignUp: true },
	]);
	return {
		...(emailAndPassword && { emailAndPassword: { ...emailAndPassword, disableSignUp: true } }),
		socialProviders: Object.fromEntries(providers),
	};
}

// An address that nobody confirmed never reaches the account that has it: Better Auth joins the two only when both the provider and this app
// have confirmed it. A signed-in person may add a provider account with another address.
export const providerOptions = Effect.fnUntraced(function* <TOptions extends BetterAuthOptions>(options: TOptions, keys: ProviderKeys, ways: Ways) {
	const { origin } = yield* publicOrigin;
	const plugins = [...pluginsServedFrom(origin, options.plugins), offers(ways)];
	const withProviders: TOptions =
		Object.keys(keys).length === 0
			? { ...options, plugins }
			: {
					...options,
					account: { ...options.account, accountLinking: { ...options.account?.accountLinking, allowDifferentEmails: true } },
					plugins: [...plugins, lastLoginMethod({ cookieName: LAST_SIGN_IN_COOKIE })],
					socialProviders: { ...options.socialProviders, ...keys },
				};
	const changeEmail = { enabled: ways.codes === true, ...options.user?.changeEmail };
	return { ...withProviders, ...(ways.signUp === false && closed(withProviders)), user: { ...options.user, changeEmail } };
});
