import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { signedIn, trustsProxy } from "#test/notes-app/traits.ts";

const byProxy = { host: "internal.example", "x-forwarded-host": "notes.example", "x-forwarded-proto": "https" };
const EVIL = "https://evil.example";

notesApp.it(
	"each request that the app refuses for where it comes from leaves one warning with its origin and the reason, and a request it answers leaves none",
	[signedIn("alice")],
	function* ({ asksFor, opensSocket, posts, logs, postsPageError }) {
		yield* posts("alice", {});
		yield* posts("alice", { origin: EVIL });
		yield* posts("alice", { ...byProxy, origin: "https://notes.example" });
		yield* posts("alice", { "content-type": "application/json" });
		yield* opensSocket("alice", { ...byProxy });
		yield* asksFor("/rpc", { headers: { host: "127.0.0.1:3000", origin: EVIL }, method: "OPTIONS" });
		yield* postsPageError("alice", "Cannot open the note", { headers: { host: "127.0.0.1:3000", origin: EVIL } });

		const unnamed = "this machine is not called internal.example, and TRUSTED_PROXY names no proxy on it";
		yield* outcomes([
			[
				"warnings",
				() => Effect.map(logs({ level: "Warn" }), (warnings) => warnings.map(({ message }) => message.replace(/127\.0\.0\.1:\d+/u, "<the app>"))),
				[
					`Refused a request from ${EVIL}: the app is at http://<the app>`,
					`Refused a request from https://notes.example: ${unnamed}`,
					"Refused a request without an origin: its content type is application/json",
					`Refused a request without an origin: ${unnamed}`,
					`Refused a request from ${EVIL}: the app is at http://<the app>`,
					`Refused a request from ${EVIL}: the app is at http://<the app>`,
				],
			],
		]);
	},
);

notesApp.it(
	"behind the proxy the app trusts, the warning names the address the proxy forwards for",
	[signedIn("alice"), trustsProxy("127.0.0.1")],
	function* ({ logs, posts }) {
		yield* posts("alice", { ...byProxy, origin: EVIL });

		yield* outcomes([
			["warnings", () => logs({ level: "Warn" }), [{ message: `Refused a request from ${EVIL}: the proxy forwards it for https://notes.example` }]],
		]);
	},
);

notesApp.it(
	"a call that an older app still makes is logged as an error under its operation with the reason and without what was in it, and a stranger's made-up name makes no entry of its own",
	[signedIn("alice")],
	function* ({ callsTogether, leaks, logs }) {
		const renamed = { payload: { text: "Call Bob" }, tag: "notes.rename" };
		const outgrown = { payload: { colour: "Call Bob" }, tag: "theme.save" };

		yield* callsTogether([outgrown], "alice");
		yield* callsTogether([renamed], "alice");
		yield* callsTogether([renamed, outgrown], "nobody");

		const message = "Turned away a call that this version of the app does not take";
		const missing = { annotations: { "rpc.method": "theme.save" }, details: { reason: 'Missing key\n  at ["theme"]' }, message };
		const unknown = { details: { reason: "Unknown request tag: notes.rename" }, message };
		yield* outcomes([
			[
				"errors",
				() => logs({ level: "Error" }),
				[missing, { ...unknown, annotations: { "rpc.method": "notes.rename" } }, { ...unknown, annotations: {} }, missing],
			],
			["leaked into the log", () => leaks("Call Bob"), []],
		]);
	},
);
