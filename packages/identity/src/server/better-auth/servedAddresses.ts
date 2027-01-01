import type { AuthContext, BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { ASK_CODE_PATH, MORE_CODES_PATH, USE_CODE_PATH } from "#mailedCode.ts";
import { MAILS_CODES } from "#server/better-auth/signInCode.ts";

const everyApp = new Set(["/error", "/get-session", "/sign-out", "/update-user"]);
const passwordApp = new Set([
	"/change-email",
	"/change-password",
	"/request-password-reset",
	"/reset-password",
	"/reset-password/:token",
	"/send-verification-email",
	"/sign-in/email",
	"/sign-up/email",
	"/verify-email",
]);
const providerApp = new Set(["/callback/:id", "/sign-in/social"]);
const linkingApp = new Set(["/link-social"]);
const neededFromPlugin: ReadonlyMap<string, ReadonlySet<string>> = new Map([
	["admin", new Set<string>()],
	["anonymous", new Set(["/sign-in/anonymous"])],
	[MAILS_CODES, new Set([ASK_CODE_PATH, MORE_CODES_PATH, USE_CODE_PATH, "/change-email", "/verify-email"])],
	["jwt", new Set(["/jwks"])],
	[
		"oauth-provider",
		new Set([
			"/.well-known/oauth-authorization-server",
			"/oauth2/authorize",
			"/oauth2/consent",
			"/oauth2/continue",
			"/oauth2/introspect",
			"/oauth2/public-client-prelogin",
			"/oauth2/register",
			"/oauth2/revoke",
			"/oauth2/token",
		]),
	],
]);

function needs({ options: { account, emailAndPassword, plugins = [] }, socialProviders }: AuthContext, path: string) {
	return (
		everyApp.has(path)
		|| (emailAndPassword?.enabled === true && passwordApp.has(path))
		|| (socialProviders.length > 0 && providerApp.has(path))
		|| (account?.accountLinking?.allowDifferentEmails === true && linkingApp.has(path))
		|| plugins.some(
			({ endpoints = {}, id }) => neededFromPlugin.get(id)?.has(path) ?? Object.values(endpoints).some((endpoint) => endpoint.path === path),
		)
	);
}

// Better Auth's own `disabledPaths` closes what it lists and serves the rest, and it cannot close an address with a parameter.
// This refuses what no list above names, so an address that an update of Better Auth adds stays closed until an application needs it.
export const servedAddresses = {
	hooks: {
		before: [
			{
				handler: createAuthMiddleware(() => Promise.reject(new APIError("NOT_FOUND"))),
				// Only a call over HTTP carries its request; the server's own `auth.api` calls pass.
				matcher: ({ context, path, request }) => request !== undefined && path !== undefined && !needs(context, path),
			},
		],
	},
	id: "identity-served-addresses",
} satisfies BetterAuthPlugin;
