import { jwt, username } from "better-auth/plugins";
import { expect } from "vitest";
import { betterAuthOauthProvider } from "#server/better-auth/adapters/oauthProvider.ts";
import { declares, servedAddresses } from "#test/better-auth/servedAddresses.ts";

const EVERY_APP = [
	"/error",
	"/get-session",
	"/list-sessions",
	"/offered-sign-ins",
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
const USER_NAMES = ["/is-username-available", "/sign-in/username"];
const AGENTS = [
	"/jwks",
	"/oauth2/authorize",
	"/oauth2/consent",
	"/oauth2/continue",
	"/oauth2/introspect",
	"/oauth2/public-client-prelogin",
	"/oauth2/register",
	"/oauth2/revoke",
	"/oauth2/token",
];

const agents = betterAuthOauthProvider({ consentPage: "/consent", loginPage: "/sign-in", resource: "http://localhost/mcp" });
const emailAndPassword = { enabled: true };
const socialProviders = { github: { clientId: "story-client", clientSecret: "story-secret" } };

servedAddresses.it(
	"an app with passwords and user names serves only the addresses that they, sessions and profiles need",
	[declares("passwords and the username plugin", { emailAndPassword, plugins: [username()] })],
	function* ({ served }) {
		expect(yield* served()).toStrictEqual(new Set([...EVERY_APP, ...PASSWORDS, ...USER_NAMES]));
	},
);

servedAddresses.it(
	"an app with GitHub sign-in and access for agents serves only the addresses that they, sessions and profiles need",
	[declares("GitHub sign-in and access for agents", { plugins: [jwt(), agents], socialProviders })],
	function* ({ served }) {
		expect(yield* served()).toStrictEqual(new Set([...EVERY_APP, ...GITHUB, ...AGENTS]));
	},
);
