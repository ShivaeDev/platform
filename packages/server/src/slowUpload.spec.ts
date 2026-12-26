import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { echoRpc, message } from "#test/app-host/body.ts";
import { socketBody } from "#test/app-host/socketBody.ts";

socketBody.it(
	"while a long message arrives over a slow line the app says every two seconds that it is still here, then answers it, and says nothing on a quiet line",
	[echoRpc],
	function* ({ heard, openSocket, secondsPass, sendSocketPart, socketAnswer }) {
		const note = message("a long note ".repeat(1000));
		yield* openSocket();
		yield* secondsPass(10);
		expect(yield* heard()).toStrictEqual([]);

		yield* sendSocketPart(note.slice(0, 5000), { last: false });
		yield* sendSocketPart(note.slice(5000, 10_000), { last: false });
		expect(yield* heard()).toStrictEqual(["still here", "still here"]);
		yield* sendSocketPart(note.slice(10_000), { last: true });

		yield* outcomes([["answer", () => socketAnswer(), { body: expect.stringContaining("accepted"), connection: "open" }]]);
	},
);
