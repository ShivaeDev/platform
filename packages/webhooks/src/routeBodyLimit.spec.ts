import { expect } from "vitest";
import { inbox } from "#test/story.ts";

inbox.it("the route answers a 400-byte delivery over the host's 256-byte limit with 413 Payload Too Large", [], function* ({ answer, deliver }) {
	yield* deliver("a signed issue 42 delivery of 400 bytes");

	expect(yield* answer()).toBe("413 Payload Too Large problem: Request bodies are limited to 256 bytes");
});
