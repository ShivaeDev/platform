import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { APP_ORIGIN } from "#test/authEmailHost.ts";
import { aliceAccount, authEmails, branded, ownResetCopy, queueUnavailable } from "#test/authEmails.ts";

const CONFIRMS = "/api/auth/verify-email";
const ALICE = "alice@example.test";

authEmails.it(
	"alice confirms her account, resets her password, signs up again and changes her address, and each email leads to the usual page, or confirms by itself and leads home",
	[ownResetCopy, aliceAccount],
	function* ({ nextEmail, openLink, request }) {
		yield* request("ConfirmAccount");
		const confirmation = yield* nextEmail();
		const confirmed = yield* openLink(confirmation);
		yield* request("ResetPassword");
		const reset = yield* nextEmail();
		yield* request("AccountAlreadyExists");
		const existing = yield* nextEmail();
		yield* request("ApproveEmailChange");
		const approval = yield* nextEmail();
		const approved = yield* openLink(approval);
		const newAddress = yield* nextEmail();

		function page(path: string) {
			return `${APP_ORIGIN}${path}`;
		}
		const { from, html, link, text } = confirmation;
		const token = expect.stringMatching(/./u);
		yield* outcomes([
			["1. confirm the account", confirmation, { address: page(CONFIRMS), subject: "Confirm your account", to: ALICE, token }],
			["1. sender", from, "Accounts <onboarding@resend.dev>"],
			[
				"1. text",
				text,
				`Confirm this email address to finish setting up your account.\n\nConfirm your account: ${link}\n\nIf you did not create an account, you can ignore this email.`,
			],
			[
				"1. HTML",
				html,
				[
					"<p>Confirm this email address to finish setting up your account.</p>",
					`<p><a href="${link.replaceAll("&", "&amp;")}">Confirm your account</a></p>`,
					"<p>If you did not create an account, you can ignore this email.</p>",
				].join("\n"),
			],
			["1. where the link leads", confirmed, "/"],
			["2. reset the password", reset, { address: page("/reset-password"), subject: "Reset your Example password", to: ALICE, token }],
			["2. text", reset.text, `Pick a new Example password.\n\nChoose a password: ${reset.link}`],
			[
				"2. HTML without a footer",
				reset.html,
				`<p>Pick a new Example password.</p>\n<p><a href="${reset.link.replaceAll("&", "&amp;")}">Choose a password</a></p>`,
			],
			["3. sign up again", existing, { address: page("/sign-in"), subject: "Sign in to your account", to: ALICE, token: null }],
			["4. approve the new address", approval, { address: page(CONFIRMS), subject: "Approve your email change", to: ALICE, token }],
			["4. where the link leads", approved, "/"],
			[
				"5. confirm the new address",
				newAddress,
				{ address: page(CONFIRMS), subject: "Confirm your new email address", to: "alice-new@example.test", token },
			],
		]);
	},
);

authEmails.it(
	"the app's layout, copy and page replace the defaults, with everything in the HTML escaped, and its own window decides when alice gets a second email",
	[branded, aliceAccount],
	function* ({ emailsSent, nextEmail, request, timePasses }) {
		yield* request("ConfirmAccount");
		const confirmation = yield* nextEmail();
		yield* request("ResetPassword");
		const reset = yield* nextEmail();
		yield* timePasses("1 second");
		const confirmedAgain = yield* request("ConfirmAccount");
		const confirmationsLater = yield* emailsSent();
		yield* request("ResetPassword");
		const resetsLater = yield* emailsSent();

		yield* outcomes([
			["confirmation subject", confirmation.subject, "Confirm <your> Example account"],
			["confirmation text", confirmation.text, `Welcome, <b>Alice</b> & Bob's friends.\n\nSay "Confirm": ${confirmation.link}`],
			[
				"confirmation HTML",
				confirmation.html,
				[
					"<html><head><title>Confirm &lt;your&gt; Example account</title></head><body>",
					"<p>Welcome, &lt;b&gt;Alice&lt;/b&gt; &amp; Bob's friends.</p>",
					`<a class="button" href="${confirmation.link.replaceAll("&", "&amp;")}">Say &quot;Confirm&quot;</a>`,
					"<footer>No footer</footer>",
					"</body></html>",
				].join(""),
			],
			["an email without its own copy", reset.subject, "Reset your password"],
			["the page that the app named", reset.address, `${APP_ORIGIN}/new-password`],
			["a second confirmation request within the default minute", confirmedAgain, "accepted"],
			["emails after it", confirmationsLater, 2],
			["emails after a second reset request, once the app's own window passed", resetsLater, 3],
		]);
	},
);

authEmails.it(
	"alice's reset request says EMAIL_UNAVAILABLE when the queue refuses its job",
	[aliceAccount, queueUnavailable],
	function* ({ request }) {
		expect(yield* request("ResetPassword")).toBe("refused: EMAIL_UNAVAILABLE");
	},
);
