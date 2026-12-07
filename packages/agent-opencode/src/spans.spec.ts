import { expect } from "@effect/vitest";
import { openCode } from "#test/opencodeStory.ts";

openCode.it("traced operations are named after the package", [], function* ({ listModels, operationSpans, start }) {
	yield* start("alice", "hello");
	yield* listModels();

	expect(yield* operationSpans()).toStrictEqual([
		"AgentOpencode.makeOpencodeServer",
		"AgentOpencode.openOpencodeSession",
		"AgentOpencode.listOpencodeModels",
	]);
});
