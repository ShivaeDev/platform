import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { APP_PAGE, sendsEmails, unconfirmed } from "#test/app/emailTraits.ts";
import { secondServer } from "#test/app/signInTraits.ts";
import { app, passwordMember, siblingOrigins } from "#test/app/story.ts";

const OTHER_SITE = "https://other.example.test";
const INVITATION = "/invite?code=team%2Fone#accept";
const REFUSED = "INVALID_REDIRECT_URL";
const people = [unconfirmed("alice"), passwordMember("bob")];

app.it(
	"each kind of email reaches the app with its person, its own page and where the person wants to go on, and its link stands in no log and no trace",
	[sendsEmails(), ...people],
	function* ({ asksForEmail, diagnosticMentions, hostStops, mailbox, mailSecrets }) {
		const further = { returnTo: INVITATION };
		yield* outcomes([
			["alice confirms her account", () => asksForEmail("alice", "ConfirmAccount", further), "accepted"],
			["alice forgot her password", () => asksForEmail("alice", "ResetPassword", further), "accepted"],
			["alice signs up once more", () => asksForEmail("alice", "AccountAlreadyExists", further), "accepted"],
			["bob wants a new address", () => asksForEmail("bob", "ApproveEmailChange", further), "accepted"],
			["bob approves it", () => asksForEmail("bob", "ConfirmNewAddress"), "HTTP 302"],
		]);

		const alice = { carriesItsToken: true, query: { from: "email" }, ...further, to: "alice@example.test" };
		const bob = { carriesItsToken: true, newAddress: "bob-new@example.test", query: {}, ...further };
		expect(yield* mailbox()).toStrictEqual([
			{ ...alice, kind: "ConfirmAccount", page: `${APP_PAGE}/confirm-the-account` },
			{ ...alice, kind: "ResetPassword", page: `${APP_PAGE}/new-password` },
			{ kind: "AccountAlreadyExists", page: `${APP_PAGE}/sign-in`, query: { from: "email" }, ...further, to: "alice@example.test" },
			{ ...bob, kind: "ApproveEmailChange", page: `${APP_PAGE}/approve-the-change`, to: "bob@example.test" },
			{ ...bob, kind: "ConfirmNewAddress", page: `${APP_PAGE}/confirm-the-address`, to: "bob-new@example.test" },
		]);
		yield* hostStops();
		const secrets = yield* mailSecrets();
		yield* outcomes([
			["where the app wrote the emails down", () => diagnosticMentions("ConfirmNewAddress"), ["logs", "spans"]],
			["where their links and tokens stand", () => Effect.forEach(secrets, diagnosticMentions), Array.from({ length: 9 }, () => [])],
		]);
	},
);

app.it(
	"an email leads on only within the app, even to a site from which people may sign in",
	[sendsEmails(), siblingOrigins([APP_PAGE, OTHER_SITE]), ...people],
	function* ({ continuesAt }) {
		const nowhere = "the app's own page";
		yield* outcomes([
			["a path", () => continuesAt("alice", INVITATION), INVITATION],
			["a page of the app", () => continuesAt("alice", `${APP_PAGE}${INVITATION}`), `${APP_PAGE}${INVITATION}`],
			["the other site", () => continuesAt("alice", `${OTHER_SITE}/invite`), nowhere],
			["the other site without its protocol", () => continuesAt("alice", "//other.example.test/invite"), REFUSED],
			["a script", () => continuesAt("alice", "javascript:alert(1)"), REFUSED],
		]);
	},
);

app.it(
	"a second request within a minute is accepted but sends nothing, even for another address, and holds back no other person or kind",
	[sendsEmails(), ...people],
	function* ({ asksForEmail, sentEmails, windowsPass }) {
		const firstEmails = ["ApproveEmailChange to bob", "ResetPassword to bob", "ResetPassword to alice"];
		yield* outcomes([
			["bob wants a new address", () => asksForEmail("bob", "ApproveEmailChange"), "accepted"],
			["bob wants yet another", () => asksForEmail("bob", "ApproveEmailChange", { newAddress: "bob-other" }), "accepted"],
			["bob forgot his password", () => asksForEmail("bob", "ResetPassword"), "accepted"],
			["alice forgot hers", () => asksForEmail("alice", "ResetPassword"), "accepted"],
			["the emails", () => sentEmails(), firstEmails],
		]);

		yield* windowsPass("50 seconds");
		yield* asksForEmail("bob", "ResetPassword");
		expect(yield* sentEmails()).toStrictEqual(firstEmails);
		yield* windowsPass("10 seconds");
		yield* asksForEmail("bob", "ResetPassword");
		expect(yield* sentEmails()).toStrictEqual([...firstEmails, "ResetPassword to bob"]);
	},
);

app.it(
	"each kind waits for its own window, and a kind without one for the window of all",
	[sendsEmails({ window: "3 minutes", windows: { ConfirmAccount: "2 minutes", ResetPassword: "4 minutes" } }), ...people],
	function* ({ asksForEmail, sentEmails, windowsPass }) {
		const askForAll = Effect.forEach(["ConfirmAccount", "AccountAlreadyExists", "ResetPassword"] as const, (kind) => asksForEmail("alice", kind));
		yield* askForAll;
		yield* windowsPass("150 seconds");
		yield* askForAll;
		yield* windowsPass("60 seconds");
		yield* askForAll;
		yield* windowsPass("60 seconds");
		yield* asksForEmail("alice", "ResetPassword");

		expect(yield* sentEmails()).toStrictEqual([
			"ConfirmAccount to alice",
			"AccountAlreadyExists to alice",
			"ResetPassword to alice",
			"ConfirmAccount to alice",
			"AccountAlreadyExists to alice",
			"ResetPassword to alice",
		]);
	},
);

app.it(
	"two servers that are asked at the same time send one email together, and both accept",
	[sendsEmails(), secondServer, ...people],
	function* ({ asksForEmail, sentEmails }) {
		const asks = [asksForEmail("alice", "ResetPassword"), asksForEmail("alice", "ResetPassword", { on: "the second server" })];

		yield* outcomes([
			["the answers", () => Effect.all(asks, { concurrency: "unbounded" }), ["accepted", "accepted"]],
			["the emails", () => sentEmails(), ["ResetPassword to alice"]],
		]);
	},
);

app.it(
	"an email that fails or is still on its way when the caller leaves counts as sent until its window is over",
	[sendsEmails(), ...people],
	function* ({ asksForEmail, callerLeaves, mailServiceIs, sentEmails, windowsPass }) {
		yield* mailServiceIs("down");
		yield* outcomes([
			["while the mail is down", () => asksForEmail("alice", "ResetPassword"), "MAIL_UNAVAILABLE"],
			["bob, who leaves", () => callerLeaves("the app's mail service", asksForEmail("bob", "ResetPassword")), "interrupted"],
		]);
		yield* mailServiceIs("up");
		yield* outcomes([
			["alice again", () => asksForEmail("alice", "ResetPassword"), "accepted"],
			["bob again", () => asksForEmail("bob", "ResetPassword"), "accepted"],
			["the emails", () => sentEmails(), []],
		]);

		yield* windowsPass("1 minute");
		yield* asksForEmail("alice", "ResetPassword");
		yield* asksForEmail("bob", "ResetPassword");
		expect(yield* sentEmails()).toStrictEqual(["ResetPassword to alice", "ResetPassword to bob"]);
	},
);
