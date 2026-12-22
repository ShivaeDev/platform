import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { crashedBefore, regularFile, unixHost } from "#test/unix-host/story.ts";

unixHost.it(
	"a host replaces the socket file a crash left, keeps the new one to its own user and from a second host, answers calls and live queries on it, and removes it when it stops",
	[crashedBefore],
	function* ({ follow, listensOn, nextResult, read, save, socketFile, starts, stops }) {
		yield* outcomes([
			["the start", () => starts(), "started"],
			["what it listens on", () => listensOn(), "the socket file alone"],
			["the socket file", () => socketFile(), { mode: 0o600, type: "Socket" }],
			["a second host", () => starts(), "A listener is already running at app.sock. Stop it before starting another."],
			["a call", () => read(), "Original"],
		]);
		yield* follow();
		expect(yield* nextResult()).toBe("Original");

		yield* save("Saved over the socket");

		expect(yield* nextResult()).toBe("Saved over the socket");
		yield* stops();
		yield* outcomes([
			["the socket file after the stop", () => socketFile(), "missing"],
			["a start with a port as well", () => starts("beside a port"), "started"],
			["what it listens on now", () => listensOn(), "a port and the socket file"],
			["a call to the socket file", () => read(), "Original"],
		]);
	},
);

unixHost.it("a host refuses to start where a regular file is, and keeps the file", [regularFile], function* ({ fileContents, starts }) {
	yield* outcomes([
		["the start", () => starts(), "The Unix socket path is not a socket: app.sock"],
		["the file", () => fileContents(), "Keep this file"],
	]);
});
