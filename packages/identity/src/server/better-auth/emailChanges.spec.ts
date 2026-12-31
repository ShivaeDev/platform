import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { newAddressesConfirmedFirst, sendsEmails, unconfirmed } from "#test/app/emailTraits.ts";
import { app, passwordMember, signedIn } from "#test/app/story.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

const NEW_PASSWORD = "alice-newer-password";
const REFUSED = "INVALID_PASSWORD";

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
	"with the current password an address that was never confirmed changes at once, in a browser and on the phone",
	[sendsEmails(), unconfirmed("alice", "dana")],
	function* ({ changesEmail, storedEmails }) {
		yield* outcomes([
			["alice", () => changesEmail({ cookie: "alice" }, CURRENT_PASSWORD), "accepted"],
			["dana, on her phone", () => changesEmail({ bearer: "dana" }, CURRENT_PASSWORD), "accepted"],
			["the addresses", () => storedEmails(), ["new-by-phone@example.test", "new@example.test"]],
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
			["bob confirms", () => opensLink("ConfirmNewAddress"), goesOn],
			["the address", () => storedEmails(), ["bob-new@example.test"]],
		]);
	},
);

app.it(
	"alice, who mistyped her address at sign-up, corrects it through the link sent to the right one, and that confirms it",
	[sendsEmails(), newAddressesConfirmedFirst, unconfirmed("alice")],
	function* ({ clientChangesEmail, opensLink, sees }) {
		yield* outcomes([
			["alice asks", () => clientChangesEmail("alice"), "accepted"],
			["before", () => sees({ cookie: "alice" }), { user: { email: "alice@example.test", emailVerified: false } }],
			["the link", () => opensLink("ConfirmNewAddress"), { body: "", location: "/settings", status: 302 }],
			["after", () => sees({ cookie: "alice" }), { user: { email: "alice-new@example.test", emailVerified: true } }],
		]);
	},
);

app.it(
	"a new password ends the link to a new address that was asked for before it, and not the one that alice asks for afterwards",
	[sendsEmails(), newAddressesConfirmedFirst, unconfirmed("alice")],
	function* ({ changesEmail, changesPassword, clientChangesEmail, opensLink, storedEmails, windowsPass }) {
		const spent = { body: "", location: "/settings?error=INVALID_TOKEN", status: 302 };
		yield* clientChangesEmail("alice");
		yield* windowsPass("5 minutes");
		yield* outcomes([
			["alice changes her password", () => changesPassword({ cookie: "alice" }, NEW_PASSWORD), "accepted"],
			["the older link", () => opensLink("ConfirmNewAddress"), spent],
		]);

		yield* windowsPass("5 minutes");
		yield* changesEmail({ cookie: "the browser that changed it" }, NEW_PASSWORD);
		yield* opensLink("ConfirmNewAddress");

		expect(yield* storedEmails()).toStrictEqual(["new@example.test"]);
	},
);

app.it(
	"a link to a new address that was asked for before alice set a new password through her email leaves her address as it is",
	[sendsEmails(), newAddressesConfirmedFirst, unconfirmed("alice")],
	function* ({ clientChangesEmail, forgotPassword, opensLink, resetsPassword, storedEmails, windowsPass }) {
		yield* clientChangesEmail("alice");
		yield* windowsPass("5 minutes");
		yield* forgotPassword("alice");
		yield* resetsPassword(NEW_PASSWORD);

		yield* opensLink("ConfirmNewAddress");

		expect(yield* storedEmails()).toStrictEqual(["alice@example.test"]);
	},
);
