import { magicLink } from "better-auth/plugins";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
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

const CLOSED = HttpStatus.fromLiteral("NotFound");
// What a visitor without a session or a filled-in form gets from an address that is served.
const OPEN = expect.toBeOneOf([
	HttpStatus.fromLiteral("Ok"),
	HttpStatus.fromLiteral("Found"),
	HttpStatus.fromLiteral("BadRequest"),
	HttpStatus.fromLiteral("Unauthorized"),
]);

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
] as const) {
	servedAddresses.it(
		`an app that declares ${offer} serves only the addresses that ${offer}, sessions and profiles need`,
		[declares(offer, declared)],
		function* ({ addresses, visit }) {
			yield* outcomes(addresses().map((address) => [address.path, () => visit(address), open.includes(address.path) ? OPEN : CLOSED] as const));
		},
	);
}
