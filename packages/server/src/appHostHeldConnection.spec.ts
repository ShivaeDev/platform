import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { heldConnection } from "#test/app-host/heldConnection.ts";

heldConnection.it(
	"a host that stops during a download finishes it and is gone at once, though the visitor keeps the connection open",
	[],
	function* ({ downloaded, hostStops }) {
		const ending = yield* hostStops();

		yield* outcomes([
			["host", ending, "stopped"],
			["download", () => downloaded(), "whole"],
		]);
	},
);
