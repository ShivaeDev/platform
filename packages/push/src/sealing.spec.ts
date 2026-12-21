import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sealing } from "#test/sealing.ts";
import { SEAL_VECTOR } from "#test/sealVector.ts";

const OTHER_KEY = "HxwdHh8AAQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRo=";
const MESSAGE = { a: "answer-token", b: "The fern needs water", c: "usual", i: "message-1", t: "Water the plants" };

sealing.it("sealing the fixed example gives the bytes Node's AES-256-GCM gives, nonce first and tag last", [], function* ({ sealFixedExample }) {
	expect(yield* sealFixedExample()).toBe(SEAL_VECTOR.sealed);
});

sealing.it("the fixed example opens to its message with its key", [], function* ({ open }) {
	expect(yield* open(SEAL_VECTOR.key, SEAL_VECTOR.sealed)).toStrictEqual(SEAL_VECTOR.message);
});

sealing.it("a sealed message opens with its device key and not with another key", [], function* ({ open, seal }) {
	const sealed = yield* seal(SEAL_VECTOR.key, MESSAGE);

	yield* outcomes([
		["with its key", () => open(SEAL_VECTOR.key, sealed), MESSAGE],
		["with another key", () => open(OTHER_KEY, sealed), "does not open"],
	]);
});

sealing.it("two seals of one message differ, because each draws its own nonce", [], function* ({ seal }) {
	const first = yield* seal(SEAL_VECTOR.key, MESSAGE);

	const second = yield* seal(SEAL_VECTOR.key, MESSAGE);

	expect(second).not.toBe(first);
});
