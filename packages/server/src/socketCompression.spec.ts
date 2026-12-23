import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { echoRpc, message } from "#test/app-host/body.ts";
import { socketBody } from "#test/app-host/socketBody.ts";

socketBody.it("an app answers over a compressed socket", [echoRpc], function* ({ openSocket, sendSocketMessage, socketAnswer, socketExtensions }) {
	const note = "a long note ".repeat(200);
	yield* openSocket();
	yield* sendSocketMessage(message(note));

	yield* outcomes([
		["answer", () => socketAnswer(), { body: expect.stringContaining(note), connection: "open" }],
		["extensions", () => socketExtensions(), "permessage-deflate"],
	]);
});
