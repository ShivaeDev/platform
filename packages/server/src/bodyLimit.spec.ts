import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { echoRpc, largestAcceptedMessage, message, oversizedBatch } from "#test/app-host/body.ts";
import { socketBody } from "#test/app-host/socketBody.ts";
import { configuration, environment, startupFails } from "#test/app-host/story.ts";

for (const { env, limit, name } of [
	{ env: {}, limit: 1024 * 1024, name: "the 1 MiB default" },
	{ env: { "MAX_BODY_SIZE": "256" }, limit: 256, name: "MAX_BODY_SIZE" },
]) {
	socketBody.it(
		`under ${name}, an RPC call that fills the limit is answered and a larger batch is refused before any handler runs`,
		[echoRpc, environment(env)],
		function* ({ handledCalls, postNdjson, responseKind }) {
			const accepted = largestAcceptedMessage(limit);
			yield* postNdjson(accepted.body);
			expect(yield* handledCalls()).toStrictEqual([accepted.text]);

			yield* postNdjson(oversizedBatch(limit));

			yield* outcomes([
				["handled calls", () => handledCalls(), [accepted.text]],
				["response", () => responseKind(), "client error"],
			]);
		},
	);
}

socketBody.it(
	"a socket message over the limit of the config, which goes before MAX_BODY_SIZE, closes the connection before any handler runs, and the host warns once with the limit and nothing of the message",
	[echoRpc, configuration({ maxBodySize: 256 }), environment({ "MAX_BODY_SIZE": "1048576" })],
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
							"An RPC message exceeded the 256-byte body limit at /rpc, so the host closed the socket with code 1009. Raise maxBodySize or MAX_BODY_SIZE if the application sends larger messages.",
					},
				],
			],
		]);
	},
);

socketBody.it("config.maxBodySize 0 stops the start", [startupFails, configuration({ maxBodySize: 0 })], function* ({ startup }) {
	expect(yield* startup()).toBe("failed with config error");
});
