import { emailOTP } from "better-auth/plugins/email-otp";
import { twoFactor } from "better-auth/plugins/two-factor";
import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { allowedList, githubEntries } from "#test/app/signInTraits.ts";
import { app } from "#test/app/story.ts";

const NOT_A_GITHUB_ID = /^config error: .*github:.*numeric GitHub account id.*digits only.*AUTH_ALLOWED_ACCOUNTS/u;

const PAGE = "https://app.example.test";
const emails = {
	deliver: () => Effect.void,
	routes: { AccountAlreadyExists: PAGE, ApproveEmailChange: PAGE, ConfirmAccount: PAGE, ConfirmNewAddress: PAGE, ResetPassword: PAGE },
};

app.it(
	"an app that is set up wrong does not start, and says which setting to correct",
	[allowedList(githubEntries("alice"))],
	function* ({ losesImageColumn, startsWith }) {
		yield* outcomes([
			["set up right", () => startsWith({}), "started"],
			["no secret", () => startsWith({ env: { "BETTER_AUTH_SECRET": undefined } }), expect.stringMatching(/^config error: .*BETTER_AUTH_SECRET/u)],
			[
				"no public address in production",
				() => startsWith({ env: { "NODE_ENV": "production" } }),
				expect.stringMatching(/^config error: .*PUBLIC_URL/u),
			],
			[
				"a GitHub login on the list",
				() => startsWith({ env: { "AUTH_ALLOWED_ACCOUNTS": "github:1001,github:octocat" } }),
				expect.stringMatching(NOT_A_GITHUB_ID),
			],
			["no account id", () => startsWith({ env: { "AUTH_ALLOWED_ACCOUNTS": "github" } }), expect.stringMatching(NOT_A_GITHUB_ID)],
			[
				"a list of one comma",
				() => startsWith({ env: { "AUTH_ALLOWED_ACCOUNTS": "," } }),
				expect.stringMatching(/^config error: .*AUTH_ALLOWED_ACCOUNTS/u),
			],
			["an empty list", () => startsWith({ env: { "AUTH_ALLOWED_ACCOUNTS": "" } }), expect.stringMatching(/^config error: .*AUTH_ALLOWED_ACCOUNTS/u)],
			["every phone app", () => startsWith({ nativeOrigins: ["*"] }), expect.stringContaining('nativeOrigins names "*"')],
			[
				"a pattern of phone apps",
				() => startsWith({ nativeOrigins: ["https://*.example"] }),
				expect.stringContaining('nativeOrigins names "https://*.example"'),
			],
			[
				"a phone app with a path",
				() => startsWith({ nativeOrigins: ["capacitor://localhost/path"] }),
				expect.stringContaining('nativeOrigins names "capacitor://localhost/path"'),
			],
			["codes without mails", () => startsWith({ codes: true }), expect.stringContaining("because `codes` are sent by mail")],
			[
				"codes beside passwords",
				() => startsWith({ codes: true, mount: { emails }, options: { emailAndPassword: { enabled: true } } }),
				expect.stringContaining("with `codes` nobody has a password"),
			],
			[
				"codes past a second factor",
				() => startsWith({ codes: true, mount: { emails }, options: { plugins: [twoFactor()] } }),
				expect.stringContaining("Take twoFactor() or `codes` out"),
			],
			[
				"Better Auth's own codes",
				() => startsWith({ options: { plugins: [emailOTP({ "sendVerificationOTP": () => Promise.resolve() })] } }),
				expect.stringContaining("Take emailOTP() out of the plugins"),
			],
			["a file as phone app", () => startsWith({ nativeOrigins: ["file://"] }), expect.stringContaining('nativeOrigins names "file://"')],
			["an opaque phone app", () => startsWith({ nativeOrigins: ["null"] }), expect.stringContaining('nativeOrigins names "null"')],
		]);
		yield* losesImageColumn();
		expect(yield* startsWith({})).toMatch(/^auth unavailable/u);
	},
);
