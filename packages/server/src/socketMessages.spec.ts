import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { host, takesMessagesOf } from "#test/app-host/story.ts";

const MEBIBYTE = 1024 * 1024;

host.it("an app takes a call of just under 1 MiB, and refuses a larger one before any handler runs", [], function* ({ calls, logs }) {
	const most = "x".repeat(MEBIBYTE - 1000);
	expect(yield* calls(({ echo }) => echo({ text: most }))).toBe(most);

	yield* calls(({ echo }) => echo({ text: "x".repeat(MEBIBYTE) }));

	yield* outcomes([["handled", () => logs({ message: "echoed" }), [{ message: `echoed ${most.length} characters` }]]]);
});

host.it(
	"an app that allows 20 MiB answers a message of 17 MiB",
	[takesMessagesOf(20 * MEBIBYTE)],
	function* ({ opensSocket, socketAnswer, socketSends }) {
		yield* opensSocket();
		yield* socketSends("x".repeat(17 * MEBIBYTE));

		expect(yield* socketAnswer()).toContain("Success");
	},
);

host.it(
	"a socket message over the app's own limit closes the connection before any handler runs, and the host warns once with the limit and nothing of the message",
	[takesMessagesOf(256)],
	function* ({ leaks, logs, opensSocket, socketAnswer, socketSends, warns }) {
		yield* opensSocket();
		yield* socketSends("short note");
		expect(yield* socketAnswer()).toContain("short note");

		yield* socketSends("long private note ".repeat(20));

		yield* outcomes([
			["connection", () => socketAnswer(), "closed with 1009"],
			[
				"warnings",
				() => warns(),
				[
					{
						annotations: { "rpc.maxBodySize": 256, "url.path": "/rpc" },
						message:
							"An RPC message exceeded the 256-byte body limit at /rpc, so the host closed the socket with code 1009. Raise maxBodySize if the application sends larger messages.",
					},
				],
			],
			["handled", () => logs({ message: "echoed" }), [{ message: "echoed 10 characters" }]],
			["the message", () => leaks("long private note"), []],
		]);
	},
);

host.it(
	"while a long message arrives over a slow line the app says every two seconds that it is still here, then answers it, and says nothing on a quiet line",
	[],
	function* ({ opensSocket, quietSecondsPass, socketAnswer, socketHeard, socketSendsSlowly }) {
		yield* opensSocket();
		yield* quietSecondsPass(10);
		expect(yield* socketHeard()).toStrictEqual([]);

		yield* socketSendsSlowly("a long note ".repeat(1000));

		yield* outcomes([
			["while it arrives", () => socketAnswer(), "still here"],
			["two seconds later", () => socketAnswer(), "still here"],
			["once it is there", () => socketAnswer(), expect.stringContaining("a long note")],
		]);
	},
);

host.it(
	"an app compresses its long answers and keeps no compressor for a page that stays open",
	[],
	function* ({ compressorsBesideTheClients, opensSocket, socketAnswer, socketSends }) {
		expect(yield* opensSocket()).toBe("permessage-deflate");

		yield* socketSends("a long note ".repeat(200));
		yield* socketSends("another note ".repeat(200));

		yield* outcomes([
			["the first answer", () => socketAnswer(), expect.stringContaining("a long note ")],
			["the second", () => socketAnswer(), expect.stringContaining("another note ")],
			["compressors beside the client's own", () => compressorsBesideTheClients(), 0],
		]);
	},
);

host.it(
	"an open page still gets its answer when a message packs small and unpacks large, and when it stays large",
	[],
	function* ({ opensSocket, socketAnswer, socketSends }) {
		const repeated = "x".repeat(200_000);
		const varied = Array.from({ length: 2000 }, (_, line) => line * 7919).join(" ");
		yield* opensSocket();
		yield* socketSends("short note");
		expect(yield* socketAnswer()).toContain("short note");

		yield* socketSends(repeated);
		expect(yield* socketAnswer()).toContain(repeated);

		yield* socketSends(varied);
		expect(yield* socketAnswer()).toContain(varied);
	},
);
