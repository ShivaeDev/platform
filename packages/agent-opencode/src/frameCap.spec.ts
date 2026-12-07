import { expect } from "@effect/vitest";
import { openCode } from "#test/opencodeStory.ts";

openCode.it("an event frame of 1 MiB still reaches its session", [], function* ({ emit, emitOfSize, eventStream, start }) {
	yield* start("alice", "first");

	yield* emitOfSize("session-1", "story.large", 1);
	yield* emit("session-1", "story.barrier");

	expect(yield* eventStream("alice")).toStrictEqual({ kinds: ["POST /session", "story.large", "story.barrier"], outcome: "delivered" });
});

openCode.it("an event frame past 16 MiB fails the session's events as a protocol failure", [], function* ({ emit, emitOfSize, eventStream, start }) {
	yield* start("alice", "first");

	yield* emitOfSize("session-1", "story.large", 17);
	yield* emit("session-1", "story.barrier");

	expect(yield* eventStream("alice")).toStrictEqual({
		message: "OpenCode sent an event line longer than 16 MiB",
		outcome: "protocol failure",
	});
});
