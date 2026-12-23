import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { echoRpc, message } from "#test/app-host/body.ts";
import { socketBody } from "#test/app-host/socketBody.ts";

socketBody.it("an app answers over a compressed socket", [echoRpc], function* ({ openSocket, sendSocketMessage, socketAnswer, socketExtensions }) {
	yield* openSocket();
	yield* sendSocketMessage(message("short note"));

	yield* outcomes([
		["answer", () => socketAnswer(), { body: expect.stringContaining("accepted"), connection: "open" }],
		["extensions", () => socketExtensions(), "permessage-deflate"],
	]);
});
