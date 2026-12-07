import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { columnKeys } from "#test/columnKeys.ts";

columnKeys.it(
	"a value sealed through columnKeyTestLayer opens in the story and in a host started with COLUMN_ENCRYPTION_TEST_KEY, and not under another key",
	[],
	function* ({ opened, seals, storedText }) {
		yield* seals("ghp_installation_token");

		yield* outcomes([
			["stored column text", () => storedText(), expect.not.stringContaining("ghp_installation_token")],
			["opened by the story", () => opened("the story"), "ghp_installation_token"],
			["opened by the host", () => opened("a host started with COLUMN_ENCRYPTION_TEST_KEY"), "ghp_installation_token"],
			["opened under another key", () => opened("a host started with another key"), "refused"],
		]);
	},
);
