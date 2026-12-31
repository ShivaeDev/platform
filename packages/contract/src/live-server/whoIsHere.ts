import { Effect } from "effect";
import { recordRead } from "@shivaedev/changes/readRecorder.ts";
import type { initialize } from "#live-server/initialize.ts";

export interface OpenPage {
	readonly personId: string | undefined;
}

export function whoIsHere({ openPages, openPagesKey }: Effect.Success<typeof initialize>) {
	return Effect.fn("LiveServer.whoIsHere")(function* () {
		yield* recordRead([openPagesKey]);
		return [...openPages.values()].map(({ personId }): OpenPage => ({ personId }));
	});
}
