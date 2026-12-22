import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sealing } from "#test/sealing.ts";
import { SEAL_VECTOR } from "#test/sealVector.ts";

const { key, message, sealed } = SEAL_VECTOR;
const OTHER_KEY = "HxwdHh8AAQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRo=";
const CHANGED = `${sealed.slice(0, 40)}${sealed[40] === "A" ? "B" : "A"}${sealed.slice(41)}`;

sealing.it(
	"a message is sealed to the bytes that a phone's AES-256-GCM expects, and only the unchanged text opens, with only its key",
	[],
	function* ({ open, seal, sealFixedExample }) {
		const first = yield* seal(key, message);

		const second = yield* seal(key, message);

		yield* outcomes([
			["the fixed example, sealed", () => sealFixedExample(), sealed],
			["the fixed example, opened", () => open(key, sealed), message],
			["another key", () => open(OTHER_KEY, sealed), "does not open"],
			["one byte changed", () => open(key, CHANGED), "does not open"],
			["cut short", () => open(key, sealed.slice(0, 32)), "does not open"],
			["the same message sealed again", second, expect.not.stringContaining(first)],
		]);
	},
);
