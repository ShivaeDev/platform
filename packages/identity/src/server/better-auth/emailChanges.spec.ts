import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sendsEmails, unconfirmed } from "#test/app/emailTraits.ts";
import { app, configured, passwordMember, signedIn } from "#test/app/story.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

const NEW_PASSWORD = "alice-newer-password";
const REFUSED = "INVALID_PASSWORD";
const atOnce = { enabled: true, updateEmailWithoutVerification: true };
const changesAtOnce = configured("the app wants an address to change without a link", { options: { user: { changeEmail: atOnce } } });

app.it(
	"nobody changes an address without the current password, in a browser or on the phone, and no email leaves",
	[sendsEmails(), unconfirmed("alice"), passwordMember("bob"), signedIn("carol")],
	function* ({ changesEmail, clientChangesEmail, sentEmails, storedEmails }) {
		const alice = { cookie: "alice" };
		yield* outcomes([
			["no password", () => changesEmail(alice, undefined), REFUSED],
			["an empty one", () => changesEmail(alice, ""), REFUSED],
			["one that is too long", () => changesEmail(alice, "a".repeat(129)), REFUSED],
			["a wrong one", () => changesEmail(alice, "wrong-password"), REFUSED],
			["none, on alice's phone", () => changesEmail({ bearer: "alice" }, undefined), REFUSED],
			["a wrong one, on alice's phone", () => changesEmail({ bearer: "alice" }, "wrong-password"), REFUSED],
			["bob, whose address is confirmed", () => changesEmail({ cookie: "bob" }, "wrong-password"), REFUSED],
			[
				"bob, in the app's client",
				() => clientChangesEmail("bob", "wrong-password"),
				"BadRequest INVALID_PASSWORD at password: The password is incorrect.",
			],
			["carol, who has only GitHub", () => changesEmail({ cookie: "carol" }, CURRENT_PASSWORD), REFUSED],
			["a stranger", () => changesEmail({}, CURRENT_PASSWORD), "UNAUTHORIZED"],
			["the addresses", () => storedEmails(), ["alice@example.test", "bob@example.test", "carol@example.test"]],
			["the emails", () => sentEmails(), []],
		]);
	},
);

app.it(
	"with the current password an address that was never confirmed gets a link, in a browser and on the phone, and stays as it is until then, whatever the app sets",
	[sendsEmails(), changesAtOnce, unconfirmed("alice", "dana")],
	function* ({ changesEmail, sentEmails, storedEmails }) {
		yield* outcomes([
			["alice", () => changesEmail({ cookie: "alice" }, CURRENT_PASSWORD), "accepted"],
			["dana, on her phone", () => changesEmail({ bearer: "dana" }, CURRENT_PASSWORD), "accepted"],
			["the mails", () => sentEmails(), ["ConfirmNewAddress to new", "ConfirmNewAddress to new-by-phone"]],
			["the addresses", () => storedEmails(), ["alice@example.test", "dana@example.test"]],
		]);
	},
);

app.it(
	"a confirmed address changes only after bob has approved it at the old address and confirmed it at the new one",
	[sendsEmails(), passwordMember("bob")],
	function* ({ clientChangesEmail, opensLink, storedEmails }) {
		const goesOn = { body: "", location: "/settings", status: 302 };
		yield* outcomes([
			["bob asks", () => clientChangesEmail("bob"), "accepted"],
			["bob approves", () => opensLink("ApproveEmailChange"), goesOn],
			["the address", () => storedEmails(), ["bob@example.test"]],
			[
				"the new link where nobody is signed in",
				() => opensLink("ConfirmNewAddress"),
				{ body: expect.stringContaining("sign_in_to_confirm"), status: 401 },
			],
			["the address", () => storedEmails(), ["bob@example.test"]],
			["bob confirms", () => opensLink("ConfirmNewAddress", { cookie: "bob" }), goesOn],
			["the address", () => storedEmails(), ["bob-new@example.test"]],
		]);
	},
);

app.it(
	"alice, who mistyped her address at sign-up, corrects it through the link sent to the right one, and that confirms it",
	[sendsEmails(), unconfirmed("alice")],
	function* ({ clientChangesEmail, opensLink, sees }) {
		yield* outcomes([
			["alice asks", () => clientChangesEmail("alice"), "accepted"],
			["before", () => sees({ cookie: "alice" }), { user: { email: "alice@example.test", emailVerified: false } }],
			["the link", () => opensLink("ConfirmNewAddress", { cookie: "alice" }), { body: "", location: "/settings", status: 302 }],
			["after", () => sees({ cookie: "alice" }), { user: { email: "alice-new@example.test", emailVerified: true } }],
		]);
	},
);

app.it(
	"a new password ends the link to a new address that was asked for before it, and not the one that alice asks for afterwards",
	[sendsEmails(), unconfirmed("alice")],
	function* ({ changesEmail, changesPassword, clientChangesEmail, opensLink, storedEmails, timePasses }) {
		const spent = { body: "", location: "/settings?error=INVALID_TOKEN", status: 302 };
		yield* clientChangesEmail("alice");
		yield* timePasses("5 minutes");
		yield* outcomes([
			["alice changes her password", () => changesPassword({ cookie: "alice" }, NEW_PASSWORD), "accepted"],
			["the older link", () => opensLink("ConfirmNewAddress", { cookie: "the browser that changed it" }), spent],
		]);

		yield* timePasses("5 minutes");
		yield* changesEmail({ cookie: "the browser that changed it" }, NEW_PASSWORD);
		yield* opensLink("ConfirmNewAddress", { cookie: "the browser that changed it" });

		expect(yield* storedEmails()).toStrictEqual(["new@example.test"]);
	},
);

app.it(
	"a link to a new address that was asked for before alice set a new password through her email leaves her address as it is",
	[sendsEmails(), unconfirmed("alice")],
	function* ({ clientChangesEmail, forgotPassword, opensLink, resetsPassword, storedEmails, timePasses }) {
		yield* clientChangesEmail("alice");
		yield* timePasses("5 minutes");
		yield* forgotPassword("alice");
		yield* resetsPassword(NEW_PASSWORD);

		yield* opensLink("ConfirmNewAddress");

		expect(yield* storedEmails()).toStrictEqual(["alice@example.test"]);
	},
);

app.it(
	"bob mistypes his new address: he is told to wait before he corrects it, and then gets a mail for the right one",
	[sendsEmails(), passwordMember("bob")],
	function* ({ asksForEmail, mailbox, opensLink, storedEmails, timePasses }) {
		yield* outcomes([
			["the typo", () => asksForEmail("bob", "ApproveEmailChange", { newAddress: "bbo" }), "accepted"],
			["corrected at once", () => asksForEmail("bob", "ApproveEmailChange", { newAddress: "bobby" }), "RATE_LIMITED"],
		]);
		yield* opensLink("ApproveEmailChange");
		yield* timePasses("1 minute");

		yield* outcomes([["corrected later", () => asksForEmail("bob", "ApproveEmailChange", { newAddress: "bobby" }), "accepted"]]);
		yield* opensLink("ApproveEmailChange");
		yield* opensLink("ConfirmNewAddress", { cookie: "bob" });

		yield* outcomes([
			["the address", () => storedEmails(), ["bobby@example.test"]],
			["who was written to", () => mailbox().map(({ to }) => to), ["bob@example.test", "bbo@example.test", "bob@example.test", "bobby@example.test"]],
		]);
	},
);
