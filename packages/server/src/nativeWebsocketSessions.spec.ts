import { expect } from "vitest";
import { app, passwordMember } from "@shivaedev/identity/test-support/app/story.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";

const alice = passwordMember("alice");
const REFUSED = { code: 1008, reason: "Authentication required" };

app.it(
	"alice's phone receives live values over one headerless socket, and catches up on a change it missed once it resumes",
	[alice],
	function* ({ announceChange, shellConnects, shellRenames, shellResumes, shellShows, shellSignsIn, shellSocketUrls }) {
		yield* shellSignsIn("alice");
		yield* shellConnects("alice");
		expect(yield* shellShows("profile", '"name":"alice"')).toBe('"name":"alice"');

		yield* shellRenames("Alice on the phone");
		yield* announceChange();
		expect(yield* shellShows("profile", "Alice on the phone")).toBe("Alice on the phone");

		yield* shellRenames("Alice after a pause");
		yield* shellResumes();
		yield* outcomes([
			["after the pause", () => shellShows("profile", "Alice after a pause"), "Alice after a pause"],
			["sockets", () => shellSocketUrls(), ["/rpc?auth=frame"]],
		]);
	},
);

app.it(
	"a first frame with a bearer that is invented, expired or malformed, or above eight kilobytes, closes the socket with a policy violation",
	[alice, passwordMember("bob")],
	function* ({ credentialOf, expireStoredSessions, socketAfterFrame }) {
		const token = yield* credentialOf("alice");
		const valid = JSON.stringify({ _tag: "Authenticate", token: yield* credentialOf("bob") });
		yield* expireStoredSessions("alice");
		yield* outcomes([
			["an invented bearer", () => socketAfterFrame(JSON.stringify({ _tag: "Authenticate", token: "invalid.signature" })), REFUSED],
			["an expired bearer", () => socketAfterFrame(JSON.stringify({ _tag: "Authenticate", token })), REFUSED],
			["a bearer with a line break", () => socketAfterFrame(JSON.stringify({ _tag: "Authenticate", token: "invalid\r\ncredential" })), REFUSED],
			["a frame that is not JSON", () => socketAfterFrame("not JSON"), REFUSED],
			["bob's valid bearer in a frame above eight kilobytes", () => socketAfterFrame(valid.padEnd(8193)), REFUSED],
		]);
	},
);

app.it("a socket that sends no first frame closes after five seconds", [], function* ({ socketWithoutFrame }) {
	expect(yield* socketWithoutFrame()).toStrictEqual(REFUSED);
});

app.it("a bearer in the first frame opens only what its user may read", [alice], function* ({ becomes, shellConnects, shellShows, shellSignsIn }) {
	yield* becomes("alice", "guest");
	yield* shellSignsIn("alice");
	yield* shellConnects("alice");

	yield* outcomes([
		["her own profile", () => shellShows("profile", '"role":"guest"'), '"role":"guest"'],
		["the members' note", () => shellShows("note", "failed with query read denied"), "failed with query read denied"],
	]);
});

app.it(
	"once alice signs out, the check closes her phone's socket with a policy violation",
	[alice],
	function* ({ recheckPasses, shellConnects, shellShows, shellSignsIn, shellSignsOut, shellSocketClosing }) {
		yield* shellSignsIn("alice");
		yield* shellConnects("alice");
		yield* shellShows("profile", "alice");

		yield* shellSignsOut();
		yield* recheckPasses();

		expect(yield* shellSocketClosing()).toStrictEqual(REFUSED);
	},
);

app.it(
	"while the session storage is down, the check closes her phone's socket with an internal error",
	[alice],
	function* ({ recheckPasses, sessionStorageFails, shellConnects, shellShows, shellSignsIn, shellSocketClosing }) {
		yield* shellSignsIn("alice");
		yield* shellConnects("alice");
		yield* shellShows("profile", "alice");

		yield* sessionStorageFails();
		yield* recheckPasses();

		expect(yield* shellSocketClosing()).toStrictEqual({ code: 1011, reason: "Authentication unavailable" });
	},
);
