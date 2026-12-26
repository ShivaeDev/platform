import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { echoRpc, largestAcceptedMessage, message, oversizedBatch } from "#test/app-host/body.ts";
import { socketBody } from "#test/app-host/socketBody.ts";
import { configuration } from "#test/app-host/story.ts";

const MEBIBYTE = 1024 * 1024;
const DEFAULT_LIMIT = MEBIBYTE;

socketBody.it(
	"under the 1 MiB default, an RPC call that fills the limit is answered and a larger batch is refused before any handler runs",
	[echoRpc],
	function* ({ handledCalls, postNdjson, responseKind }) {
		const accepted = largestAcceptedMessage(DEFAULT_LIMIT);
		yield* postNdjson(accepted.body);
		expect(yield* handledCalls()).toStrictEqual([accepted.text]);

		yield* postNdjson(oversizedBatch(DEFAULT_LIMIT));

		yield* outcomes([
			["handled calls", () => handledCalls(), [accepted.text]],
			["response", () => responseKind(), "client error"],
		]);
	},
);

socketBody.it(
	"an app that allows 20 MiB answers a message of 17 MiB",
	[echoRpc, configuration({ maxBodySize: 20 * MEBIBYTE })],
	function* ({ openSocket, sendSocketMessage, socketAnswer }) {
		yield* openSocket();
		yield* sendSocketMessage(message("x".repeat(17 * MEBIBYTE)));

		expect(yield* socketAnswer()).toMatchObject({ connection: "open" });
	},
);

socketBody.it(
	"a socket message over the app's own limit closes the connection before any handler runs, and the host warns once with the limit and nothing of the message",
	[echoRpc, configuration({ maxBodySize: 256 })],
	function* ({ handledCalls, openSocket, recordedWarnings, sendSocketMessage, socketAnswer }) {
		yield* openSocket();
		yield* sendSocketMessage(message("short note"));
		expect(yield* socketAnswer()).toMatchObject({ body: expect.stringContaining("accepted"), connection: "open" });

		yield* sendSocketMessage(message("long private note ".repeat(20)));

		yield* outcomes([
			["connection", () => socketAnswer(), { code: 1009, connection: "closed", error: "SocketError", reason: "SocketCloseError" }],
			["handled calls", () => handledCalls(), ["short note"]],
			[
				"recorded host warnings",
				() => recordedWarnings(),
				[
					{
						annotations: { "rpc.maxBodySize": 256, "url.path": "/rpc" },
						message:
							"An RPC message exceeded the 256-byte body limit at /rpc, so the host closed the socket with code 1009. Raise maxBodySize if the application sends larger messages.",
					},
				],
			],
		]);
	},
);
