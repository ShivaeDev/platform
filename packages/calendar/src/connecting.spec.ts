import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { calendar, withoutGoogle, withoutSecret } from "#test/calendar.ts";

calendar.it(
	"anna connects her Google account from the web or from her phone, and the database never shows Google's token",
	[],
	function* ({ agreeAtGoogle, atGoogle, connection, finish, googleTokens, startConnecting, storedText }) {
		const before = yield* connection("anna");
		const page = yield* startConnecting("anna");
		const landedOn = yield* agreeAtGoogle(page, "anna@gmail");
		const result = yield* finish("anna", landedOn);
		const onPhone = yield* agreeAtGoogle(yield* startConnecting("bob", "com.example.notes://calendar"), "bob@gmail");
		const [token] = yield* googleTokens("anna@gmail");

		yield* outcomes([
			["before", before, "not connected"],
			[
				"what Google is asked for",
				Object.fromEntries(new URL(page).searchParams),
				{
					"access_type": "offline",
					"client_id": "client-id",
					"prompt": "consent",
					"redirect_uri": expect.stringMatching(/^http:\/\/127\.0\.0\.1:\d+\/calendar\/callback$/u),
					"response_type": "code",
					"scope": "https://www.googleapis.com/auth/calendar.freebusy https://www.googleapis.com/auth/calendar.app.created",
					"state": expect.stringMatching(/^[\w-]{43}$/u),
				},
			],
			["her browser is back in the app", landedOn, expect.stringMatching(/^\/settings\/calendar\?state=[\w-]{43}&code=code-\d+$/u)],
			["a phone is back in its app", onPhone, expect.stringMatching(/^com\.example\.notes:\/\/calendar\?state=[\w-]{43}&code=code-\d+$/u)],
			["result", result, "connected"],
			["after", () => connection("anna"), "connected"],
			["the app's own calendar at Google", () => atGoogle("anna@gmail"), [{ events: [], name: "Notes" }]],
			["the database", () => storedText(), expect.not.stringContaining(token ?? "no token")],
		]);
	},
);

calendar.it(
	"a person who declines or leaves out a permission is not connected",
	[],
	function* ({ connect, connection, finish, land, startConnecting }) {
		const state = new URL(yield* startConnecting("anna")).searchParams.get("state") ?? "";
		const declined = yield* finish("anna", yield* land(`/calendar/callback?state=${state}&error=access_denied`));

		yield* outcomes([
			["declined", declined, "declined"],
			["without busy times", () => connect("anna", "anna@gmail", { without: "busy times" }), "declined"],
			["without the app's own calendar", () => connect("anna", "anna@gmail", { without: "own calendar" }), "declined"],
			["anna", () => connection("anna"), "not connected"],
		]);
	},
);

calendar.it(
	"mallory cannot get anna's calendar with a link of their own, and an answer counts once and for ten minutes",
	[],
	function* ({ agreeAtGoogle, connection, finish, land, returnTo, startConnecting, timePasses }) {
		const sentToAnna = yield* agreeAtGoogle(yield* startConnecting("mallory"), "anna@gmail");
		const byAnna = yield* finish("anna", sentToAnna);
		const own = yield* agreeAtGoogle(yield* startConnecting("anna"), "anna@gmail");
		yield* finish("anna", own);
		const again = yield* finish("anna", own);
		const slow = yield* agreeAtGoogle(yield* startConnecting("bob"), "bob@gmail");
		yield* timePasses("10 minutes");

		yield* outcomes([
			["anna opens mallory's link", byAnna, "expired"],
			["mallory", () => connection("mallory"), "not connected"],
			["the same answer again", again, "expired"],
			["after ten minutes", () => finish("bob", slow), "expired"],
			["a state the app never made", () => land("/calendar/callback?state=made-up&code=code-1"), expect.stringMatching(/^410 This link is too old/u)],
			["an answer that would go to another website", () => returnTo("mallory", "https://mallory.example/collect"), "refused"],
		]);
	},
);

calendar.it(
	"disconnecting takes the app's access away at Google, and is done although Google is down",
	[],
	function* ({ connect, connection, disconnect, googleRefusesToRevoke, googleTokens, logged }) {
		yield* connect("anna", "anna@gmail");
		yield* connect("bob", "bob@gmail");
		yield* disconnect("anna");
		yield* googleRefusesToRevoke();
		yield* disconnect("bob");

		yield* outcomes([
			["anna", () => connection("anna"), "not connected"],
			["access that anna's Google account still gives", () => googleTokens("anna@gmail"), []],
			["bob", () => connection("bob"), "not connected"],
			["log", () => logged(), ["Google still lists the app of a calendar that was disconnected"]],
		]);
	},
);

calendar.it("an app without a Google client starts and offers no calendar", [withoutGoogle], function* ({ connection, started }) {
	yield* outcomes([
		["start", () => started(), "started"],
		["anna", () => connection("anna"), "not offered"],
	]);
});

calendar.it("an app with a Google client but no secret does not start", [withoutSecret], function* ({ started }) {
	expect(yield* started()).toContain("GOOGLE_CALENDAR_CLIENT_SECRET");
});

calendar.it("both tables mark their owner, so an account's export and erasure find them", [], function* ({ ownedTables }) {
	expect(yield* ownedTables()).toStrictEqual(["calendar_connections.owner", "calendar_sign_ins.owner"]);
});
