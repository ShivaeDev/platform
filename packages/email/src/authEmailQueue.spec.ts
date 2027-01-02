import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { APP_ORIGIN } from "#test/authEmailHost.ts";
import { aliceAccount, authEmails, branded, ownResetCopy, queueUnavailable, signsInWithCodes } from "#test/authEmails.ts";

const CONFIRMS = "/confirm-email";
const ALICE = "alice@example.test";

authEmails.it(
	"alice confirms her account, resets her password, signs up again and changes her address, and each email leads to the usual page with a token that the server accepts",
	[ownResetCopy, aliceAccount],
	function* ({ nextEmail, opensLink, request }) {
		yield* request("ConfirmAccount");
		const confirmation = yield* nextEmail();
		const confirmed = yield* opensLink(confirmation);
		yield* request("ResetPassword");
		const reset = yield* nextEmail();
		yield* request("AccountAlreadyExists");
		const existing = yield* nextEmail();
		yield* request("ApproveEmailChange");
		const approval = yield* nextEmail();
		const approved = yield* opensLink(approval);
		const newAddress = yield* nextEmail();

		function page(path: string) {
			return `${APP_ORIGIN}${path}`;
		}
		const { from, html, link, text } = confirmation;
		const token = expect.stringMatching(/./u);
		yield* outcomes([
			["1. confirm the account", confirmation, { address: page(CONFIRMS), subject: "Confirm your Example account", to: ALICE, token }],
			["1. sender", from, "Accounts <onboarding@resend.dev>"],
			[
				"1. text",
				text,
				`Confirm this email address to finish setting up your account.\n\nConfirm your account: ${link}\n\nIf you did not create an account, you can ignore this email.`,
			],
			["1. the link in the HTML", html, expect.stringContaining(`href="${link.replaceAll("&", "&amp;")}"`)],
			["1. the token", confirmed, "accepted"],
			["2. reset the password", reset, { address: page("/reset-password"), subject: "Reset your Example password", to: ALICE, token }],
			["2. text", reset.text, `Pick a new Example password.\n\nChoose a password: ${reset.link}`],
			["2. HTML without a footer", reset.html, expect.not.stringContaining('class="quiet"')],
			["3. sign up again", existing, { address: page("/sign-in"), subject: "Sign in to Example", to: ALICE, token: null }],
			["4. approve the new address", approval, { address: page(CONFIRMS), subject: "Approve your Example email change", to: ALICE, token }],
			["4. the step", approval.link, expect.stringContaining("/confirm-email?step=approve&")],
			["4. the token", approved, "accepted"],
			[
				"5. confirm the new address",
				newAddress,
				{ address: page(CONFIRMS), subject: "Confirm your new Example email address", to: "alice-new@example.test", token },
			],
		]);
	},
);

authEmails.it(
	"the app's copy replaces the default, with everything in the HTML escaped, and its own window decides when alice gets a second email",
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
			["its title", confirmation.html, expect.stringContaining("<title>Confirm &lt;your&gt; Example account</title>")],
			["its words", confirmation.html, expect.stringContaining("Welcome, &lt;b&gt;Alice&lt;/b&gt; &amp; Bob's friends.")],
			["its button", confirmation.html, expect.stringContaining(">Say &quot;Confirm&quot;</a>")],
			["an email without its own copy", reset.subject, "Reset your Example password"],
			["the page that it opens", reset.address, `${APP_ORIGIN}/reset-password`],
			["a second confirmation request within the default minute", confirmedAgain, "accepted"],
			["emails after it", confirmationsLater, 2],
			["emails after a second reset request, once the app's own window passed", resetsLater, 3],
		]);
	},
);

authEmails.it(
	"the mail with a code names the app and its site, shows the code in the subject and large in the words, and has no link that somebody could press instead",
	[signsInWithCodes],
	function* ({ codeEmail }) {
		yield* outcomes([
			[
				"the mail",
				() => codeEmail(),
				{
					html: expect.not.stringContaining("href="),
					subject: "<code> is your code for Example",
					text: `Type this code only on ${new URL(APP_ORIGIN).host}, on the page where you asked for it. It works for 10 minutes.\nNever tell it to anyone, not even to us.\n\n<code>\n\nIf you did not ask for it, you can ignore this email.`,
					to: ALICE,
				},
			],
		]);
	},
);

authEmails.it("the last code brings a second mail, whose link lets alice ask for more", [signsInWithCodes], function* ({ tenthCodeEmails }) {
	yield* outcomes([
		["after ten codes", () => tenthCodeEmails(), [{ link: "/api/auth/more-sign-in-codes", subject: "More codes for Example", to: ALICE }]],
	]);
});

authEmails.it(
	"alice's reset request says EMAIL_UNAVAILABLE when the queue refuses its job",
	[aliceAccount, queueUnavailable],
	function* ({ request }) {
		expect(yield* request("ResetPassword")).toBe("refused: EMAIL_UNAVAILABLE");
	},
);
