import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { echoRpc, largestAcceptedMessage, message, oversizedBatch } from "#test/app-host/body.ts";
import { socketBody } from "#test/app-host/socketBody.ts";
import { configuration, environment, startupFails } from "#test/app-host/story.ts";

for (const { config, env, limit, name } of [
	{ config: {}, env: {}, limit: 1024 * 1024, name: "the 1 MiB default" },
	{ config: {}, env: { "MAX_BODY_SIZE": "256" }, limit: 256, name: "MAX_BODY_SIZE" },
	{
		config: { maxBodySize: 2 * 1024 * 1024 },
		env: { "MAX_BODY_SIZE": "256" },
		limit: 2 * 1024 * 1024,
		name: "config.maxBodySize over MAX_BODY_SIZE",
	},
]) {
	socketBody.it(
		`under ${name}, an RPC call that fills the limit is answered and a larger batch is refused before any handler runs`,
		[echoRpc, configuration(config), environment(env)],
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
	"a socket message over the limit closes the connection before any handler runs, and the host warns once with the limit and nothing of the message",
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
							"An RPC message exceeded the 256-byte body limit at /rpc, so the host closed the socket with code 1009. Raise maxBodySize or MAX_BODY_SIZE if the application sends larger messages.",
					},
				],
			],
		]);
	},
);

for (const [setting, answer, trait] of [
	["MAX_BODY_SIZE=10MB", "failed with wrong setting", environment({ "MAX_BODY_SIZE": "10MB" })],
	["config.maxBodySize 0", "failed with config error", configuration({ maxBodySize: 0 })],
] as const) {
	socketBody.it(`${setting} stops the start`, [startupFails, trait], function* ({ startup }) {
		expect(yield* startup()).toBe(answer);
	});
}
