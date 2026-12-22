import { jwt, magicLink } from "better-auth/plugins";
import { expect } from "vitest";
import { betterAuthOauthProvider } from "#server/better-auth/adapters/oauthProvider.ts";
import { declares, servedAddresses } from "#test/better-auth/servedAddresses.ts";

const EVERY_APP = [
	"/error",
	"/get-session",
	"/list-sessions",
	"/revoke-other-sessions",
	"/revoke-session",
	"/revoke-sessions",
	"/sign-out",
	"/update-session",
	"/update-user",
];
const PASSWORDS = [
	"/change-email",
	"/change-password",
	"/request-password-reset",
	"/reset-password",
	"/reset-password/:token",
	"/send-verification-email",
	"/sign-in/email",
	"/sign-up/email",
	"/verify-email",
];
const GITHUB = ["/callback/:id", "/sign-in/social"];
const MAGIC_LINKS = ["/magic-link/verify", "/sign-in/magic-link"];
const AGENTS = [
	"/jwks",
	"/oauth2/authorize",
	"/oauth2/consent",
	"/oauth2/continue",
	"/oauth2/introspect",
	"/oauth2/public-client",
	"/oauth2/register",
	"/oauth2/revoke",
	"/oauth2/token",
];

const emailAndPassword = { enabled: true };
const socialProviders = { github: { clientId: "story-client", clientSecret: "story-secret" } };

for (const [offer, declared, open] of [
	["passwords", { emailAndPassword }, [...EVERY_APP, ...PASSWORDS]],
	["GitHub sign-in", { socialProviders }, [...EVERY_APP, ...GITHUB]],
	[
		"passwords, GitHub sign-in and magic links",
		{ emailAndPassword, plugins: [magicLink({ sendMagicLink: () => Promise.resolve() })], socialProviders },
		[...EVERY_APP, ...PASSWORDS, ...GITHUB, ...MAGIC_LINKS],
	],
	[
		"GitHub sign-in and access for agents",
		{
			plugins: [jwt(), betterAuthOauthProvider({ consentPage: "/consent", loginPage: "/sign-in", resource: "http://localhost/mcp" })],
			socialProviders,
		},
		[...EVERY_APP, ...GITHUB, ...AGENTS],
	],
] as const) {
	servedAddresses.it(
		`an app that declares ${offer} serves only the addresses that ${offer}, sessions and profiles need`,
		[declares(offer, declared)],
		function* ({ served }) {
			expect(yield* served()).toStrictEqual([...open].sort());
		},
	);
}
